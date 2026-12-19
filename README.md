# 🎯 Misiones

Agenda de misiones compartida entre dos personas, estética oscura/neón.
Next.js 15 · Supabase (Auth, Postgres + RLS, Realtime) · Tailwind 4 · Leaflet + OpenStreetMap.

## Puesta en marcha

### 1. Supabase (proyecto nuevo, aparte de habitando)
1. Crear proyecto en https://supabase.com/dashboard
2. **SQL Editor** → pegar y ejecutar `supabase/migrations/001_init.sql`
   (crea `perfiles`, `misiones`, políticas RLS, triggers y activa Realtime en `misiones`).
3. **Authentication → Sign In / Providers → Email**: dejarlo activado.
   Para probar rápido podés desactivar *Confirm email*.
4. Una vez que se registraron las dos personas: **Authentication → Settings → desactivar
   "Allow new users to sign up"**, así nadie más puede crearse cuenta.
5. **Project Settings → API**: copiar `Project URL` y `anon public key`.

### 2. Local
```bash
cp .env.local.example .env.local   # pegar URL y anon key
npm install
npm run dev                        # http://localhost:3000
```

### 3. GitHub + Vercel
```bash
git init && git add . && git commit -m "MVP misiones"
git remote add origin git@github.com:TU-USUARIO/misiones.git
git push -u origin main
```
En Vercel: *Add New Project* → importar el repo → cargar las dos variables
`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` → Deploy.
Después, en Supabase **Authentication → URL Configuration**, poner la URL de Vercel como *Site URL*.

En el celular: abrir la URL → "Agregar a pantalla de inicio" (queda como app).

## Estructura
```
supabase/migrations/001_init.sql   tablas, RLS, triggers, realtime
src/app/page.tsx                   sesión → Login o Agenda
src/components/Agenda.tsx          pestañas, carga de datos, suscripción realtime, avisos
src/components/TarjetaMision.tsx   tarjeta + botón "Misión cumplida"
src/components/NuevaMisionModal.tsx  crear misión (tarea o con ubicación)
src/components/SelectorUbicacion.tsx mapa para marcar el punto (tap / arrastrar)
src/components/MapaMisiones.tsx    mapa con pines de misiones activas
src/components/AvisoMision.tsx     banner neón al recibir una misión
src/lib/mapa.ts                    tiles oscuros, íconos de pin, colores
```

## Notas
- **Seguridad**: RLS hace que cada uno vea solo las misiones que mandó o recibió.
  Solo quien la mandó puede borrarla. `completed_at` lo pone un trigger.
- **Realtime** respeta RLS: el canal solo entrega eventos de tus misiones.
- **Avisos**: banner + sonido + vibración con la app abierta; notificación del sistema
  si la pestaña está en segundo plano. Con la app *cerrada* hace falta Web Push
  (service worker + Edge Function) → próxima versión.
- **Mapa**: tiles oscuros de CARTO sobre OpenStreetMap, sin API key. Para pasar a
  Google Maps solo cambia `MapaMisiones` / `SelectorUbicacion`.
- Si no hay otra persona registrada, podés asignarte misiones a vos mismo para probar.
