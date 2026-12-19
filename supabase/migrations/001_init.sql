-- =========================================================
-- Misiones: esquema inicial
-- Ejecutar en Supabase > SQL Editor (proyecto nuevo)
-- =========================================================

-- ---------- PERFILES ----------
-- Un perfil por usuario de Auth, para poder elegir a quién mandar la misión.
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  created_at timestamptz not null default now()
);

alter table public.perfiles enable row level security;

-- Cualquier usuario logueado ve los perfiles (la app es para 2 personas).
create policy "perfiles visibles para usuarios logueados"
  on public.perfiles for select
  to authenticated
  using (true);

create policy "cada uno edita su perfil"
  on public.perfiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Crear el perfil automáticamente al registrarse.
create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.perfiles (id, nombre)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- ---------- MISIONES ----------
create table if not exists public.misiones (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 120),
  descripcion text,
  tipo text not null default 'tarea' check (tipo in ('tarea', 'ubicacion')),
  de_usuario uuid not null references public.perfiles (id) on delete cascade default auth.uid(),
  para_usuario uuid not null references public.perfiles (id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'cumplida')),
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  -- Si es de ubicación, tiene que tener coordenadas.
  constraint ubicacion_con_coordenadas check (
    tipo = 'tarea' or (lat is not null and lng is not null)
  )
);

create index if not exists misiones_para_idx on public.misiones (para_usuario, estado);
create index if not exists misiones_de_idx on public.misiones (de_usuario, estado);

alter table public.misiones enable row level security;

-- Ver: solo las que mandé o recibí.
create policy "ver mis misiones"
  on public.misiones for select
  to authenticated
  using (auth.uid() = de_usuario or auth.uid() = para_usuario);

-- Crear: solo a mi nombre.
create policy "crear misiones propias"
  on public.misiones for insert
  to authenticated
  with check (auth.uid() = de_usuario);

-- Actualizar: quien la recibe (para marcarla cumplida) o quien la mandó (para editarla).
create policy "actualizar mis misiones"
  on public.misiones for update
  to authenticated
  using (auth.uid() = de_usuario or auth.uid() = para_usuario)
  with check (auth.uid() = de_usuario or auth.uid() = para_usuario);

-- Borrar: solo quien la mandó.
create policy "borrar misiones enviadas"
  on public.misiones for delete
  to authenticated
  using (auth.uid() = de_usuario);

-- completed_at se llena solo al cambiar el estado.
create or replace function public.set_completed_at()
returns trigger
language plpgsql
as $$
begin
  if new.estado = 'cumplida' and old.estado <> 'cumplida' then
    new.completed_at := now();
  elsif new.estado = 'pendiente' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists misiones_completed_at on public.misiones;
create trigger misiones_completed_at
  before update on public.misiones
  for each row execute function public.set_completed_at();

-- ---------- REALTIME ----------
-- Realtime respeta RLS: cada uno recibe solo los eventos de sus misiones.
alter publication supabase_realtime add table public.misiones;
