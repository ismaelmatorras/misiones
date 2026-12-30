-- =========================================================
-- Misiones: REGISTRO DE GASTOS compartidos del viaje
-- Ejecutar UNA vez en Supabase > SQL Editor
-- =========================================================

create table if not exists public.gastos (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  pagador uuid not null references public.perfiles (id) on delete cascade,
  descripcion text not null check (char_length(descripcion) between 1 and 120),
  categoria text not null default 'otros',
  monto numeric(14, 2) not null check (monto > 0),
  moneda text not null default 'USD' check (moneda in ('USD', 'DOP', 'ARS')),
  -- Cuántas unidades de la moneda equivalen a 1 dólar (USD = 1)
  cotizacion numeric(14, 4) not null default 1 check (cotizacion > 0),
  monto_usd numeric(14, 2) generated always as (round(monto / cotizacion, 2)) stored,
  -- mitad: 50/50 · pagador: era solo para quien pagó · otro: era todo para el otro
  reparto text not null default 'mitad' check (reparto in ('mitad', 'pagador', 'otro')),
  fecha date not null,
  created_at timestamptz not null default now(),
  constraint usd_sin_cotizacion check (moneda <> 'USD' or cotizacion = 1)
);

create index if not exists gastos_fecha_idx on public.gastos (fecha desc, created_at desc);

alter table public.gastos enable row level security;

drop policy if exists "ver gastos" on public.gastos;
create policy "ver gastos" on public.gastos
  for select to authenticated using (true);

drop policy if exists "crear gastos (admin)" on public.gastos;
create policy "crear gastos (admin)" on public.gastos
  for insert to authenticated with check (public.es_admin() and autor = auth.uid());

drop policy if exists "editar gastos (admin)" on public.gastos;
create policy "editar gastos (admin)" on public.gastos
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists "borrar gastos (admin)" on public.gastos;
create policy "borrar gastos (admin)" on public.gastos
  for delete to authenticated using (public.es_admin());

alter publication supabase_realtime add table public.gastos;
