"""
Payments service: Mercado Pago integration.

Behavior:
- If MP_ACCESS_TOKEN is set: creates a real Mercado Pago Preference (Checkout Pro).
- Otherwise: returns a MOCKED init_point (the current flow).

In production, the customer is redirected to `init_point`, pays on MP,
and MP calls our webhook `/api/webhooks/pago` (notification_url).

To receive HSBC deposits: configure your HSBC México account inside
Mercado Pago Business panel → "Cuenta bancaria de retiros" (see HSBC_SETUP.md).
"""
import os
import logging
import asyncio
from typing import Optional

logger = logging.getLogger("newmecaps.payments")


async def create_preference(order: dict, backend_base_url: str, frontend_base_url: str) -> dict:
    """Create Mercado Pago Preference. Returns {init_point, preference_id, mocked}."""
    token = os.environ.get("MP_ACCESS_TOKEN", "").strip()
    if not token:
        # MOCK fallback
        return {
            "init_point": f"https://www.mercadopago.com.mx/checkout/v1/redirect?preference-id=MOCK-{order['reference_number']}",
            "preference_id": f"MP-MOCK-{order['reference_number']}",
            "mocked": True,
        }
    try:
        import mercadopago

        def _create():
            sdk = mercadopago.SDK(token)
            currency_id = "MXN" if order["moneda"] == "MXN" else "USD"
            items = [
                {
                    "title": f'{it["nombre"]} · {it["color"]} ({it["tipo_silueta"]})',
                    "quantity": int(it["cantidad"]),
                    "unit_price": float(it["precio_unitario"]),
                    "currency_id": currency_id,
                }
                for it in order["items"]
            ]
            # Add shipping as an item if > 0 (or use shipments node — kept simple)
            if order.get("costo_envio", 0) > 0:
                items.append({
                    "title": f'Envío ({order.get("paqueteria","")})',
                    "quantity": 1,
                    "unit_price": float(order["costo_envio"]),
                    "currency_id": currency_id,
                })
            pref = {
                "items": items,
                "payer": {
                    "name": order["nombre_cliente"],
                    "email": order["correo"],
                    "phone": {"number": order.get("telefono", "")},
                    "address": {"street_name": order.get("direccion", ""), "zip_code": order.get("codigo_postal", "")},
                },
                "external_reference": order["reference_number"],
                "notification_url": f"{backend_base_url}/api/webhooks/pago",
                "back_urls": {
                    "success": f"{frontend_base_url}/rastreo?ref={order['reference_number']}&email={order['correo']}",
                    "failure": f"{frontend_base_url}/checkout",
                    "pending": f"{frontend_base_url}/rastreo?ref={order['reference_number']}&email={order['correo']}",
                },
                "auto_return": "approved",
                "statement_descriptor": "NEWMECAPS",
            }
            res = sdk.preference().create(pref)
            return res

        result = await asyncio.to_thread(_create)
        body = result.get("response", {}) if isinstance(result, dict) else {}
        init_point = body.get("init_point") or body.get("sandbox_init_point")
        if not init_point:
            logger.error(f"[MP] No init_point in response: {body}")
            raise RuntimeError("MP did not return init_point")
        return {"init_point": init_point, "preference_id": body.get("id"), "mocked": False}
    except Exception as e:
        logger.error(f"[MP ERROR] {e}")
        # Graceful fallback to mock so checkout never breaks
        return {
            "init_point": f"https://www.mercadopago.com.mx/checkout/v1/redirect?preference-id=ERR-{order['reference_number']}",
            "preference_id": f"MP-ERR-{order['reference_number']}",
            "mocked": True,
            "error": str(e),
        }


async def get_payment_status(payment_id: str) -> Optional[dict]:
    """Query a payment by id (used inside webhook to validate)."""
    token = os.environ.get("MP_ACCESS_TOKEN", "").strip()
    if not token:
        return None
    try:
        import mercadopago

        def _get():
            sdk = mercadopago.SDK(token)
            return sdk.payment().get(payment_id)

        res = await asyncio.to_thread(_get)
        return res.get("response") if isinstance(res, dict) else None
    except Exception as e:
        logger.error(f"[MP payment.get ERROR] {e}")
        return None
