"""
Notification services for Newme Caps.

Behavior:
- If RESEND_API_KEY is set: sends real email via Resend.
- If TWILIO_* is set: sends real WhatsApp via Twilio.
- Otherwise: logs as MOCK (so the system never crashes if keys are missing).

All functions are safe to call without credentials configured.
"""
import os
import asyncio
import logging
from typing import Optional

logger = logging.getLogger("newmecaps.notifications")


async def send_admin_email(subject: str, html: str, to: Optional[str] = None) -> dict:
    """Send transactional email to admin. Falls back to MOCK if RESEND_API_KEY missing."""
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    sender = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev").strip()
    recipient = (to or os.environ.get("ADMIN_EMAIL", "")).strip()

    if not api_key or not recipient:
        logger.info(f"[MOCK EMAIL] to={recipient or 'NO_ADMIN_EMAIL'} subject={subject!r}")
        return {"status": "mocked", "reason": "missing_resend_api_key_or_recipient"}

    try:
        import resend
        resend.api_key = api_key
        params = {"from": sender, "to": [recipient], "subject": subject, "html": html}
        # Resend SDK is sync — run in thread to keep FastAPI async
        result = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"[EMAIL SENT] id={result.get('id')} to={recipient}")
        return {"status": "sent", "email_id": result.get("id")}
    except Exception as e:
        logger.error(f"[EMAIL ERROR] {e}")
        return {"status": "error", "error": str(e)}


async def send_admin_whatsapp(message: str, to: Optional[str] = None) -> dict:
    """Send WhatsApp message to admin via Twilio. Falls back to MOCK if creds missing."""
    sid = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
    token = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
    wa_from = os.environ.get("TWILIO_WHATSAPP_FROM", "").strip()
    wa_to_raw = (to or os.environ.get("ADMIN_WHATSAPP_TO", "")).strip()

    if not (sid and token and wa_from and wa_to_raw):
        logger.info(f"[MOCK WHATSAPP] to={wa_to_raw or 'NO_ADMIN_WHATSAPP'} body={message[:80]!r}")
        return {"status": "mocked", "reason": "missing_twilio_creds_or_recipient"}

    wa_to = wa_to_raw if wa_to_raw.startswith("whatsapp:") else f"whatsapp:{wa_to_raw}"

    try:
        from twilio.rest import Client

        def _send():
            client = Client(sid, token)
            return client.messages.create(from_=wa_from, to=wa_to, body=message)

        msg = await asyncio.to_thread(_send)
        logger.info(f"[WHATSAPP SENT] sid={msg.sid} to={wa_to}")
        return {"status": "sent", "message_sid": msg.sid}
    except Exception as e:
        logger.error(f"[WHATSAPP ERROR] {e}")
        return {"status": "error", "error": str(e)}


def build_order_email_html(order: dict) -> str:
    """Build HTML email body for new paid order notification."""
    items_html = "".join(
        f"""<tr>
              <td style="padding:8px;border-bottom:1px solid #eee">{it.get('nombre','')} ({it.get('color','')}, {it.get('tipo_silueta','')})</td>
              <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">x{it.get('cantidad',0)}</td>
              <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${it.get('precio_unitario',0):.2f}</td>
            </tr>"""
        for it in order.get("items", [])
    )
    pais = order.get("pais", "")
    return f"""
    <table width="100%" style="font-family:Arial,sans-serif;background:#0b0b0b;color:#fff;padding:24px">
      <tr><td>
        <h1 style="font-family:Arial Black,sans-serif;color:#39FF14;margin:0">¡NUEVA VENTA · NEWME CAPS!</h1>
        <p style="color:#a1a1aa;margin:8px 0 24px">Ref: <strong style="color:#fff">{order.get('reference_number','')}</strong></p>

        <table width="100%" style="background:#1a1a1a;padding:16px;border-radius:4px">
          <tr><td style="color:#a1a1aa">Cliente:</td><td style="color:#fff"><strong>{order.get('nombre_cliente','')}</strong></td></tr>
          <tr><td style="color:#a1a1aa">Correo:</td><td style="color:#fff">{order.get('correo','')}</td></tr>
          <tr><td style="color:#a1a1aa">Teléfono:</td><td style="color:#fff">{order.get('telefono','')}</td></tr>
          <tr><td style="color:#a1a1aa">País:</td><td style="color:#fff">{('🇲🇽 México' if pais=='Mexico' else '🇺🇸 USA')} · CP {order.get('codigo_postal','')}</td></tr>
          <tr><td style="color:#a1a1aa">Dirección:</td><td style="color:#fff">{order.get('direccion','')}</td></tr>
          <tr><td style="color:#a1a1aa">Paquetería:</td><td style="color:#fff">{order.get('paqueteria','')} · {order.get('tracking_number','')}</td></tr>
        </table>

        <h3 style="color:#fff;margin-top:24px">Artículos</h3>
        <table width="100%" style="background:#1a1a1a">{items_html}</table>

        <p style="margin-top:24px;font-size:20px;color:#39FF14"><strong>TOTAL: ${order.get('total',0):.2f} {order.get('moneda','')}</strong></p>
        <p style="color:#a1a1aa;font-size:12px;margin-top:24px">Newme Caps · Notificación automática</p>
      </td></tr>
    </table>
    """


def build_order_whatsapp_msg(order: dict) -> str:
    pais = "🇲🇽 MX" if order.get("pais") == "Mexico" else "🇺🇸 USA"
    return (
        f"🚨 *NUEVA VENTA · NEWME CAPS*\n\n"
        f"Ref: *{order.get('reference_number','')}*\n"
        f"Cliente: {order.get('nombre_cliente','')}\n"
        f"País: {pais} · CP {order.get('codigo_postal','')}\n"
        f"Total: *${order.get('total',0):.2f} {order.get('moneda','')}*\n"
        f"Paquetería: {order.get('paqueteria','')}\n"
        f"Tracking: {order.get('tracking_number','')}\n\n"
        f"Ver en backoffice 👉 /admin"
    )
