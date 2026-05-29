# HSBC Payout Setup vía Mercado Pago Business — Newme Caps

> **Importante**: No existe una API directa para "depositar a HSBC". El flujo correcto es:
> 1. Mercado Pago cobra al cliente final (tarjeta, OXXO, transferencia, etc.).
> 2. El dinero queda en tu cuenta Mercado Pago Business.
> 3. Configuras tu cuenta **HSBC México** como cuenta de retiro/depósito en el panel MP.
> 4. Mercado Pago deposita automáticamente el saldo en tu cuenta HSBC según la periodicidad que elijas (diario, semanal o manual).

---

## 1. Requisitos previos

- Tener una cuenta de **Mercado Pago Business** (no personal).
- Tener una cuenta bancaria **HSBC México** a nombre del mismo titular (persona física o moral) que la cuenta MP.
- CLABE interbancaria de 18 dígitos de tu cuenta HSBC (la consigues en HSBC móvil / Internet Banking).

---

## 2. Configurar la cuenta HSBC en Mercado Pago

1. Inicia sesión en https://www.mercadopago.com.mx con tu cuenta Business.
2. Ve a **"Tu negocio" → "Cobros y retiros" → "Cuentas bancarias"**.
3. Haz clic en **"Agregar cuenta bancaria"**.
4. Selecciona:
   - **Banco**: HSBC México
   - **Tipo**: Cuenta de cheques o ahorro
   - **CLABE**: 18 dígitos de tu cuenta HSBC
5. Mercado Pago hará un micro-depósito de validación (suele tardar 1-2 días hábiles). Confírmalo desde tu HSBC.
6. Una vez verificada, marca la cuenta HSBC como **"cuenta principal de retiros"**.

## 3. Activar retiros automáticos

1. En el mismo panel, ve a **"Retiros automáticos"**.
2. Elige la periodicidad:
   - **Diario**: ideal si manejas alto volumen y quieres flujo constante.
   - **Semanal**: balance entre liquidez y menor fricción contable.
   - **Manual**: tú decides cuándo retirar (recomendado al inicio).
3. Define un monto mínimo (ej. $500 MXN) antes de que se dispare el retiro.

---

## 4. Conexión técnica con Newme Caps (backend)

En `/app/backend/.env` configura:

```
MP_ACCESS_TOKEN="APP_USR-..."        # Mercado Pago Business
MP_PUBLIC_KEY="APP_USR-..."
MP_WEBHOOK_SECRET=""                 # opcional, para validar HMAC del webhook
```

Cómo obtenerlas:
1. https://www.mercadopago.com.mx/developers/panel/credentials
2. Copia **Production credentials** (no test) si vas a operar real.
3. Reinicia el backend: `sudo supervisorctl restart backend`.

A partir de este momento, `POST /api/checkout` creará Preferences reales en Mercado Pago en lugar de mockear. Los clientes serán redirigidos al checkout oficial de MP en MXN o USD según la elección de moneda.

---

## 5. Conciliación contable y SAT

- MP genera **CFDI** (facturas) automáticamente si activas la opción "Facturación con MP" en tu panel.
- Cada depósito a HSBC se etiqueta con el folio del lote MP — útil para conciliar contabilidad.
- Para ventas a USA en USD: MP las convierte a MXN al tipo de cambio del día antes de depositarlas en HSBC (o puedes habilitar **cuenta en USD** si tu plan MP lo permite).

---

## 6. Pruebas antes de producción

1. Usa credenciales **TEST** (`TEST-...`) primero.
2. Tarjetas de prueba MX: https://www.mercadopago.com.mx/developers/es/docs/checkout-pro/additional-content/your-integrations/test/cards
3. Cuando un pago test sea "approved", verifica que:
   - El webhook `/api/webhooks/pago` se reciba.
   - La orden cambie a `pagado` en MongoDB.
   - El stock se decremente.
   - Lleguen Email (Resend) y WhatsApp (Twilio) al admin.
4. Una vez validado, cambia a credenciales de **producción**.

---

## 7. Notas legales

- Tu cuenta MP Business debe estar **a nombre de la misma persona o razón social** que la cuenta HSBC, o MP rechazará los retiros.
- Si vendes a USA, considera:
  - **Trámites SAT**: facturación de exportación (con clave de pedimento) o régimen RESICO según volumen.
  - **Tax en USA**: si superas el threshold de nexus en algún estado, podrías necesitar registrarte en sus tax authorities (consultar con contador internacional).

---

## Soporte

- Mercado Pago Business soporte: https://www.mercadopago.com.mx/ayuda
- HSBC México empresas: 800 HSBC (4722)
