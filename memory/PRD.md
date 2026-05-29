# Newme Caps – PRD

## Problem statement (original)
E-commerce de gorras streetwear "Newme Caps" para México y USA. Stack solicitado: HTML/CSS/JS Vanilla + Supabase + Mercado Pago + Envia.com/Skydropx + HSBC. Multi-moneda MXN/USD, multi-país, checkout con cotización dinámica de envío, rastreo público, login social, admin backoffice protegido.

## Adapted stack (Emergent platform)
- Frontend: React 19 + Tailwind + zustand + framer-motion principles + sonner toasts
- Backend: FastAPI + MongoDB (motor)
- Auth: JWT propio + bcrypt + endpoint mockeado social
- Pasarela: **MOCKED** Mercado Pago (init_point simulado, webhook simulado)
- Envíos: **MOCKED** Mercado Envíos (MX) y Envia.com/Skydropx → DHL/FedEx/UPS (USA)
- Notificaciones admin: **MOCKED** (logueadas en colección y panel)
- `/app/backend/schema.sql` incluido para migración futura a Supabase Postgres

## User personas
- Cliente MX (paga MXN, Mercado Envíos)
- Cliente USA (paga USD, DHL/FedEx/UPS)
- Admin (`admin@newmecaps.com`): control total backoffice

## Core requirements (static)
1. Multi-moneda MXN/USD, selector visible
2. Catálogo con filtros (silueta, color, búsqueda)
3. Detalle producto con zoom, variantes y modal de guía
4. Carrito drawer lateral con localStorage y barra envío gratis
5. Single-page checkout 3 pasos
6. Rastreo público con stepper animado
7. Login email/password + social (Google/Apple/Facebook MOCK)
8. Admin: pedidos, CRUD productos, notificaciones

## Implemented (2026-05-29)
- ✅ Backend completo: auth, products CRUD, shipping quote, checkout, webhook, tracking, admin
- ✅ Frontend: Home, Catálogo, Detalle, Carrito drawer, Checkout 3-step, Rastreo, Auth, Admin
- ✅ Dark mode default + toggle light + variables CSS
- ✅ Tipografías Archivo Black + Inter
- ✅ Animaciones: fadeSlideUp, drawer slide-out, stepper animado pulse, hover zoom product card
- ✅ 31/31 backend tests pasados
- ✅ Seed data: 6 productos con variantes
- ✅ Admin seeded: admin@newmecaps.com / admin123

## Backlog (P1 - integraciones reales)
- Conectar Mercado Pago (preciso ACCESS_TOKEN del usuario)
- Conectar Envia.com/Skydropx (API keys reales)
- Email/WhatsApp notification (Resend/SendGrid + Twilio)
- Subida real de imágenes a Supabase Storage con conversión .webp
- Migrar a Supabase si el usuario provee credenciales (schema.sql listo)
- HSBC payout: depende de configuración Mercado Pago Business

## Backlog (P2 - features)
- Cupones/promociones
- Wishlist
- Reviews y rating
- Programa de referidos
- Newsletter con drops semanales
- Multi-idioma (ES/EN)
