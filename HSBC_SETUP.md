# 🏦 HSBC Payout Setup vía Mercado Pago Business — Newme Caps

> ⚠️ **AVISO DE SEGURIDAD IMPORTANTE**:
> - El número de **tarjeta de débito (16 dígitos)** que compartiste NO debe ir en código ni `.env`.
> - Para recibir depósitos de Mercado Pago a tu HSBC necesitas la **CLABE interbancaria (18 dígitos)**, NO el número de tarjeta.
> - La CLABE se configura **dentro del panel de Mercado Pago Business**, NUNCA en nuestro backend.
> - El backend nunca debe tocar tu información bancaria — Mercado Pago se encarga de todo.

---

## 1. Cómo obtener tu CLABE HSBC México

Tres opciones:

**Opción A — App HSBC México (más rápido):**
1. Abre la app HSBC.
2. Toca **"Cuentas" → "Detalles de la cuenta"**.
3. Verás tu **CLABE interbancaria** (18 dígitos, distinta al número de tarjeta).
4. Copia esos 18 dígitos.

**Opción B — Internet Banking HSBC:**
1. Ingresa a https://www.hsbc.com.mx.
2. Inicia sesión → **"Mi posición"** → selecciona tu cuenta de cheques o ahorro.
3. La **CLABE** aparece junto al número de cuenta.

**Opción C — Sucursal o llamada:**
- Llama al 800-HSBC (4722) y pide tu CLABE.

---

## 2. Crear cuenta de Mercado Pago Business

Si aún no tienes:
1. Ve a https://www.mercadopago.com.mx.
2. Crea cuenta con tu correo `aaronadrianlopeszcamacho@gmail.com`.
3. Activa el modo **Business** (con RFC si es persona moral, o CURP+RFC si persona física con actividad empresarial).
4. Verifica tu identidad con INE/Pasaporte.

> ⚠️ La cuenta MP Business y la cuenta HSBC deben estar **a nombre del mismo titular**, o MP rechazará los retiros.

---

## 3. Vincular CLABE HSBC en Mercado Pago

1. Inicia sesión en MP Business.
2. Ve a **"Tu negocio"** (menú lateral) → **"Cobros y retiros"** → **"Cuentas bancarias"**.
3. Haz clic en **"Agregar cuenta bancaria"**.
4. Selecciona:
   - **Banco**: HSBC México
   - **Tipo**: Cheques o Ahorro (lo que sea tu cuenta)
   - **CLABE**: pega los 18 dígitos
5. MP enviará un **micro-depósito de validación** (entre $0.01–$2.00 MXN) en 1-2 días hábiles.
6. Confírmalo desde HSBC y marca la cuenta como **"principal para retiros"**.

---

## 4. Configurar retiros automáticos a HSBC

1. En el mismo panel MP, ve a **"Retiros automáticos"**.
2. Elige periodicidad:
   - **Diario** — flujo constante (recomendado cuando ya tengas volumen).
   - **Semanal** — balance entre liquidez y operación.
   - **Manual** — tú decides cada cuándo (recomendado al inicio).
3. Define monto mínimo (ej. **$500 MXN**).

> 💡 Tip: comienza en **Manual** durante las primeras 2-4 semanas para conciliar contablemente.

---

## 5. Conectar Mercado Pago al backend Newme Caps

1. Obtén tus credenciales **production** en https://www.mercadopago.com.mx/developers/panel/credentials.
2. Edita `/app/backend/.env`:
   ```
   MP_ACCESS_TOKEN="APP_USR-tu-token-real"
   MP_PUBLIC_KEY="APP_USR-tu-public-key"
   MP_WEBHOOK_SECRET="opcional-para-validar-hmac"
   ```
3. Reinicia: `sudo supervisorctl restart backend`.
4. A partir de aquí, `POST /api/checkout` deja de mockear y crea Preferences reales en MP.

---

## 6. Notificaciones reales (Resend + Twilio)

Cuando obtengas las llaves, también ponlas en `/app/backend/.env`:

### Resend (Email) — https://resend.com
```
RESEND_API_KEY="re_tu_api_key_aqui"
SENDER_EMAIL="onboarding@resend.dev"   # o tu dominio verificado
```

> En **modo prueba** de Resend, los emails solo se envían a la dirección con la que te registraste (`aaronadrianlopeszcamacho@gmail.com`) hasta que verifiques un dominio propio.

### Twilio WhatsApp — https://console.twilio.com
```
TWILIO_ACCOUNT_SID="ACxxxxx..."
TWILIO_AUTH_TOKEN="xxxxx..."
TWILIO_WHATSAPP_FROM="whatsapp:+14155238886"   # sandbox de Twilio
```

Para usar el **sandbox de WhatsApp de Twilio**:
1. Console Twilio → Messaging → Try it out → **Send a WhatsApp message**.
2. Envía el código que Twilio te muestra (ej. `join planet-mountain`) por WhatsApp desde **+5216971164396** al número `+14155238886`.
3. Tu número queda registrado y empezarás a recibir notificaciones reales.

Para **producción** (sin sandbox): solicita aprobación de tu **WhatsApp Business Sender** dentro de Twilio (toma 1-3 semanas).

---

## 7. Conciliación contable y SAT

- MP puede generar **CFDI** automáticamente desde su panel "Facturación".
- Si vendes en USD a USA, MP convierte a MXN al tipo de cambio del día antes de depositar a HSBC (a menos que actives **cuenta MP en USD**, disponible solo en planes Enterprise).
- Considera consultar a un contador especializado en **e-commerce cross-border** para temas de:
  - Régimen fiscal (RESICO vs. Persona Moral)
  - Pedimentos de exportación para envíos a USA
  - Tax nexus en estados de USA si superas thresholds (ej. $100K en ventas o 200 transacciones en algunos estados)

---

## 8. Tu configuración actual (resumen)

| Concepto | Valor |
|----------|-------|
| Admin email (notificaciones) | `aaronadrianlopeszcamacho@gmail.com` |
| WhatsApp admin | `+5216971164396` |
| Cuenta MP Business | ⏳ Por crear |
| CLABE HSBC en MP | ⏳ Por vincular |
| Resend API key | ⏳ Por obtener |
| Twilio credentials | ⏳ Por obtener |
| MP_ACCESS_TOKEN | ⏳ Por obtener |

---

## Soporte

- Mercado Pago Business: https://www.mercadopago.com.mx/ayuda
- HSBC México empresas: **800 HSBC (4722)**
- Resend docs: https://resend.com/docs
- Twilio WhatsApp docs: https://www.twilio.com/docs/whatsapp
