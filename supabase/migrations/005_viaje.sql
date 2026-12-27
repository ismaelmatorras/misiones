-- =========================================================
-- Misiones: sección VIAJE (recuerdos en el mapa)
-- Ejecutar UNA vez en Supabase > SQL Editor
-- =========================================================

-- ---------- ADMIN (quien puede agregar recuerdos) ----------
alter table public.perfiles add column if not exists es_admin boolean not null default false;

-- El primer usuario que se registró (vos) queda como admin
update public.perfiles set es_admin = true
where id = (select id from public.perfiles order by created_at limit 1);

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select coalesce((select es_admin from public.perfiles where id = auth.uid()), false);
$$;

-- ---------- RECUERDOS ----------
create table if not exists public.recuerdos (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 120),
  texto text,
  emoji text not null default '📍',
  puntaje smallint check (puntaje between 1 and 5),
  fecha date not null,
  lat double precision not null,
  lng double precision not null,
  lugar text,
  fotos text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists recuerdos_fecha_idx on public.recuerdos (fecha, created_at);

alter table public.recuerdos enable row level security;

drop policy if exists "ver recuerdos" on public.recuerdos;
create policy "ver recuerdos" on public.recuerdos
  for select to authenticated using (true);

drop policy if exists "crear recuerdos (admin)" on public.recuerdos;
create policy "crear recuerdos (admin)" on public.recuerdos
  for insert to authenticated with check (public.es_admin() and autor = auth.uid());

drop policy if exists "editar recuerdos (admin)" on public.recuerdos;
create policy "editar recuerdos (admin)" on public.recuerdos
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists "borrar recuerdos (admin)" on public.recuerdos;
create policy "borrar recuerdos (admin)" on public.recuerdos
  for delete to authenticated using (public.es_admin());

alter publication supabase_realtime add table public.recuerdos;

-- ---------- FOTOS (Storage privado) ----------
insert into storage.buckets (id, name, public)
values ('recuerdos', 'recuerdos', false)
on conflict (id) do nothing;

drop policy if exists "ver fotos recuerdos" on storage.objects;
create policy "ver fotos recuerdos" on storage.objects
  for select to authenticated using (bucket_id = 'recuerdos');

drop policy if exists "subir fotos recuerdos" on storage.objects;
create policy "subir fotos recuerdos" on storage.objects
  for insert to authenticated with check (bucket_id = 'recuerdos' and public.es_admin());

drop policy if exists "borrar fotos recuerdos" on storage.objects;
create policy "borrar fotos recuerdos" on storage.objects
  for delete to authenticated using (bucket_id = 'recuerdos' and public.es_admin());

-- Para comprobar quién quedó como admin:
select nombre, es_admin from public.perfiles order by created_at;
