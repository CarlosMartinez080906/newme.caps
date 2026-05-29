-- ============================================
-- Newme Caps - PostgreSQL Schema (Supabase)
-- Para uso directo en el editor SQL de Supabase.
-- Reemplaza al equivalente MongoDB usado en este MVP.
-- ============================================

create extension if not exists "pgcrypto";

-- PRODUCTOS
create table if not exists productos (
  id uuid default gen_random_uuid() primary key,
  nombre text not null,
  descripcion text,
  precio_base_mxn numeric(10,2) not null,
  precio_base_usd numeric(10,2) not null,
  slug text unique not null,
  is_best_seller boolean default false,
  fecha_creacion timestamptz default now()
);

-- VARIANTES
create table if not exists variantes (
  id uuid default gen_random_uuid() primary key,
  producto_id uuid references productos(id) on delete cascade,
  color text not null,
  tipo_silueta text not null check (tipo_silueta in ('Trucker', 'Snapback', 'Dad Hat')),
  imagen_url text,
  imagen_url_hover text,
  sku text unique not null,
  stock integer default 0
);

-- ORDENES
create table if not exists ordenes (
  id uuid default gen_random_uuid() primary key,
  reference_number text unique not null,
  nombre_cliente text not null,
  correo text not null,
  telefono text,
  direccion text,
  pais text not null check (pais in ('Mexico', 'USA')),
  codigo_postal text,
  moneda text not null check (moneda in ('MXN', 'USD')),
  subtotal numeric(10,2),
  costo_envio numeric(10,2),
  total numeric(10,2),
  estado_pago text default 'pendiente',
  id_transaccion_pasarela text,
  tracking_number text,
  url_guia_envio text,
  paqueteria text,
  tipo_logistica text check (tipo_logistica in ('mercado_envios', 'internacional')),
  estado_envio text default 'Preparando',
  fecha_orden timestamptz default now()
);

-- DETALLE ORDEN
create table if not exists detalle_orden (
  id uuid default gen_random_uuid() primary key,
  orden_id uuid references ordenes(id) on delete cascade,
  variante_id uuid references variantes(id),
  cantidad integer not null,
  precio_unitario numeric(10,2) not null
);

-- INDEXES
create index if not exists idx_variantes_producto on variantes(producto_id);
create index if not exists idx_ordenes_correo on ordenes(correo);
create index if not exists idx_detalle_orden on detalle_orden(orden_id);

-- RLS (Row Level Security) base policies — adaptar según necesidad
alter table ordenes enable row level security;
create policy "ordenes_admin_full" on ordenes for all using (auth.email() = 'admin@newmecaps.com');
create policy "ordenes_public_read" on ordenes for select using (true);
