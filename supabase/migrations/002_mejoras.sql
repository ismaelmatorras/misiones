-- =========================================================
-- Misiones: mejoras (dirección, horario, deadline, aceptar/rechazar)
-- Ejecutar UNA vez en Supabase > SQL Editor
-- =========================================================

alter table public.misiones
  add column if not exists direccion text,
  add column if not exists hora_desde time,
  add column if not exists hora_hasta time,
  add column if not exists vence_at timestamptz;

-- Horario: o los dos campos o ninguno
alter table public.misiones drop constraint if exists horario_completo;
alter table public.misiones add constraint horario_completo
  check ((hora_desde is null) = (hora_hasta is null));

-- Nuevos estados: pendiente (sin responder), aceptada, rechazada, cumplida
alter table public.misiones drop constraint if exists misiones_estado_check;
alter table public.misiones add constraint misiones_estado_check
  check (estado in ('pendiente', 'aceptada', 'rechazada', 'cumplida'));

-- Las misiones que ya existían y no estaban cumplidas pasan a "aceptada"
update public.misiones set estado = 'aceptada' where estado = 'pendiente';

-- completed_at: se llena al cumplir y se borra si sale de "cumplida"
create or replace function public.set_completed_at()
returns trigger
language plpgsql
as $$
begin
  if new.estado = 'cumplida' and old.estado <> 'cumplida' then
    new.completed_at := now();
  elsif new.estado <> 'cumplida' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;
