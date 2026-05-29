"""
Shipping service: Mercado Envíos (MX) and Skydropx (international MX→USA).

Behavior:
- Mexico orders: MOCKED Mercado Envíos quote (consistent flat rate).
- USA orders: if SKYDROPX_API_KEY is set, calls Skydropx Quotation API.
  Otherwise returns MOCK quote (DHL/FedEx/UPS).

Skydropx API ref: https://docs.skydropx.com/
The real call uses POST /quotations with origin/destination + parcel.
"""
import os
import logging
import random
import asyncio
from typing import Optional

import httpx

logger = logging.getLogger("newmecaps.shipping")

SKYDROPX_BASE_URL = os.environ.get("SKYDROPX_BASE_URL", "https://api.skydropx.com/v1")


async def quote_mexico(subtotal: float, moneda: str, codigo_postal: str) -> dict:
    """MOCKED Mercado Envíos quote."""
    free_mx = float(os.environ.get("FREE_SHIPPING_THRESHOLD_MXN", "999"))
    free_us = float(os.environ.get("FREE_SHIPPING_THRESHOLD_USD", "60"))
    base = 149.0 if moneda == "MXN" else 8.50
    threshold = free_mx if moneda == "MXN" else free_us
    if subtotal >= threshold:
        base = 0.0
    return {
        "tipo_logistica": "mercado_envios",
        "paqueteria": "Mercado Envíos",
        "costo_envio": round(base, 2),
        "moneda": moneda,
        "eta_dias": "3-5 días hábiles",
    }


async def quote_international_skydropx(subtotal: float, moneda: str, codigo_postal: str) -> Optional[dict]:
    """Real Skydropx quotation. Returns None if not configured or on error."""
    api_key = os.environ.get("SKYDROPX_API_KEY", "").strip()
    if not api_key:
        return None
    try:
        # NOTE: real implementation — adjust origin address, parcel weight/dimensions to your config
        payload = {
            "quotation": {
                "address_from": {
                    "country": "MX", "postal_code": "06600", "area_level1": "CDMX",
                    "area_level2": "Cuauhtémoc", "address1": "Newme HQ", "name": "Newme Caps",
                },
                "address_to": {
                    "country": "US", "postal_code": codigo_postal,
                    "area_level1": "", "area_level2": "", "address1": "Customer", "name": "Customer",
                },
                "parcel": {"length": 25, "width": 20, "height": 12, "weight": 0.5},
                "requested_carriers": ["dhl", "fedex", "ups"],
            }
        }
        async with httpx.AsyncClient(timeout=15) as client:
            r = await client.post(
                f"{SKYDROPX_BASE_URL}/quotations",
                headers={"Authorization": f"Token token={api_key}", "Content-Type": "application/json"},
                json=payload,
            )
            r.raise_for_status()
            data = r.json()
        # Pick cheapest rate
        rates = data.get("included", []) or data.get("rates", [])
        if not rates:
            logger.warning("[SKYDROPX] No rates returned, falling back to mock")
            return None
        cheapest = min(rates, key=lambda x: float(x.get("attributes", {}).get("total_pricing") or x.get("total_pricing") or 99999))
        attrs = cheapest.get("attributes", cheapest)
        return {
            "tipo_logistica": "internacional",
            "paqueteria": (attrs.get("provider") or attrs.get("carrier") or "DHL").upper(),
            "costo_envio": float(attrs.get("total_pricing", attrs.get("amount", 0))),
            "moneda": moneda,
            "eta_dias": attrs.get("days") or "7-12 días hábiles",
            "rate_id": cheapest.get("id"),
        }
    except Exception as e:
        logger.error(f"[SKYDROPX ERROR] {e}")
        return None


async def quote_international_mock(subtotal: float, moneda: str) -> dict:
    """MOCKED international quote (DHL/FedEx/UPS) when Skydropx not configured."""
    free_us = float(os.environ.get("FREE_SHIPPING_THRESHOLD_USD", "60"))
    free_mx = float(os.environ.get("FREE_SHIPPING_THRESHOLD_MXN", "999"))
    base = 24.99 if moneda == "USD" else 449.0
    threshold_x2 = (free_us if moneda == "USD" else free_mx) * 2
    if subtotal >= threshold_x2:
        base = base * 0.5
    return {
        "tipo_logistica": "internacional",
        "paqueteria": random.choice(["DHL", "FedEx", "UPS"]),
        "costo_envio": round(base, 2),
        "moneda": moneda,
        "eta_dias": "7-12 días hábiles",
    }


async def quote(pais: str, moneda: str, codigo_postal: str, subtotal: float) -> dict:
    if pais == "Mexico":
        return await quote_mexico(subtotal, moneda, codigo_postal)
    real = await quote_international_skydropx(subtotal, moneda, codigo_postal)
    if real:
        return real
    return await quote_international_mock(subtotal, moneda)
