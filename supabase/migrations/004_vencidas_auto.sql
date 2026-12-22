-- =========================================================
-- Misiones: pasar a "fallida" automáticamente cuando vence el tiempo
-- Ejecutar UNA vez en Supabase > SQL Editor
-- =========================================================

-- Reloj interno de Postgres (incluido en Supabase, gratis)
create extension if not exists pg_cron;

-- Las que ya estén vencidas, pasan ahora
update public.misiones
set estado = 'fallida'
where estado in ('pendiente', 'aceptada')
  and vence_at is not null
  and vence_at <= now();

-- Y de ahora en más, cada minuto
select cron.schedule(
  'misiones-vencidas',
  '* * * * *',
  $$
    update public.misiones
    set estado = 'fallida'
    where estado in ('pendiente', 'aceptada')
      and vence_at is not null
      and vence_at <= now();
  $$
);
