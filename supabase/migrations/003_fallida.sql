-- =========================================================
-- Misiones: estado "fallida" (botón "Misión fallida")
-- Ejecutar UNA vez en Supabase > SQL Editor
-- =========================================================
alter table public.misiones drop constraint if exists misiones_estado_check;
alter table public.misiones add constraint misiones_estado_check
  check (estado in ('pendiente', 'aceptada', 'rechazada', 'cumplida', 'fallida'));
