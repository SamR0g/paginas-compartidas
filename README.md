# Páginas Compartidas

Plataforma privada y PWA para un club de lectura. React + Vite + TypeScript + Tailwind, con Supabase (Postgres, Auth, Storage y Edge Functions) como backend.

**Estado:** Entregas 0 y 1 del MVP — base del proyecto y acceso (invitaciones por enlace, roles, perfiles, panel de integrantes e invitaciones). Biblioteca, progreso de lectura y comunidad son las siguientes entregas.

## Qué incluye

- Inicio de sesión, cierre de sesión y rutas protegidas.
- **Sin registro público.** Las cuentas solo nacen desde un enlace de invitación de un solo uso, con caducidad configurable (1 a 30 días).
- **Sin correos.** Las invitaciones y la recuperación de contraseña son enlaces que la administración copia o comparte por WhatsApp.
- Roles (administración, moderación, integrante) aplicados con políticas RLS en la base de datos, no solo ocultando botones.
- Perfil con foto (privada, recortada y recomprimida sin metadatos GPS), biografía, autor y libro favorito.
- Panel de administración separado visualmente: integrantes (rol, activar/desactivar, enlace de recuperación) e invitaciones (crear, revocar, historial).
- PWA instalable (manifest, iconos, service worker), modo claro/oscuro, aviso y pantalla de falta de conexión.

## Puesta en marcha

### 1. Proyecto de Supabase (plan gratuito)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. **Authentication → Sign In / Providers:** deja activo el proveedor *Email* y **desactiva "Allow new users to sign up"**. En la configuración de contraseñas fija la longitud mínima en **10**.
3. **SQL Editor:** pega y ejecuta `supabase/migrations/20261208000001_identity.sql`.
   Después ejecuta `supabase/migrations/20261208000002_grant_service_role_access.sql` (da permisos al `service_role` que usan las Edge Functions; sin esto crear invitaciones falla).
4. **Settings → API Keys:** si ves *Create new API keys*, créalas. Necesitas la clave **publishable** (`sb_publishable_...`). La clave *secret* **nunca** va al frontend.

### 2. Edge Functions

Con la [CLI de Supabase](https://supabase.com/docs/guides/cli) instalada:

```bash
supabase login
supabase link --project-ref TU-PROYECTO
supabase functions deploy create-invitation check-invitation accept-invitation manage-member
```

`SUPABASE_URL` y la clave secreta las inyecta Supabase en las funciones. Opcionalmente restringe el origen permitido:

```bash
supabase secrets set APP_URL=https://tu-app.vercel.app
```

Las funciones tienen `verify_jwt = false` (ver `supabase/config.toml`) porque verifican la sesión por dentro; las claves nuevas no son JWT y el gateway no las validaría.

### 3. Primer administrador

Se crea una sola vez, a mano. Sigue los pasos de `supabase/bootstrap-admin.sql`.

### 4. Frontend en local

```bash
cp .env.example .env     # completa VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY
npm install
npm run dev
```

### 5. Desplegar en Vercel (plan gratuito)

Sube el repositorio a GitHub, impórtalo en Vercel y agrega las dos variables `VITE_...` en *Settings → Environment Variables*. `vercel.json` ya incluye la reescritura para rutas de la SPA y encabezados de seguridad. Vercel sirve HTTPS, requisito de la PWA.

### 6. Instalar en el celular

Android (Chrome): menú → *Instalar aplicación*. iPhone (Safari): *Compartir → Agregar a pantalla de inicio*.

## Notificaciones push

- Cada quien las activa por dispositivo con el interruptor **Push** de la página de Notificaciones. En iPhone/iPad primero hay que agregar la app a la pantalla de inicio (iOS 16.4+).
- Al crearse una notificación, el trigger `notifications_push` llama con `pg_net` a la Edge Function `send-push`, que manda el aviso a todos los dispositivos de esa persona con Web Push y borra las suscripciones que ya no existen.
- Las llaves VAPID y el secreto del webhook están en **Supabase Vault** (`push_vapid_public`, `push_vapid_private`, `push_hook_secret`, `push_function_url`), no en el repositorio. La llave pública también está en `src/features/push/push.ts`.
- El service worker muestra la notificación y abre la app en la página correcta (`public/push-sw.js`).

## Temporada navideña: la chimenea

Del **1 de diciembre al 6 de enero** aparece un botón de temporada en el Inicio y la tarjeta *Mi chimenea* en el Perfil (ruta `/chimenea`).

- Cada integrante tiene una sala navideña con chimenea y la personaliza: color de los calcetines, de la pared, de la alfombra y de los foquitos (tabla `fireplaces`). La pared y la alfombra se recolorean en un canvas sobre la imagen horneada usando las máscaras `mask-wall.webp` y `mask-rug.webp`, así conservan su textura y sus sombras.
- *Mandar una carta*: se elige a alguien del club, se diseña el sobre (forma, papel, color y cierre) y se escribe la carta (600 caracteres) con foto opcional y una canción **o** una nota de voz de hasta 1 minuto.
- Las cartas se abren el **31 de diciembre a las 00:00 (Guadalajara)**. Hasta entonces la base de datos no entrega ni el texto, ni los adjuntos, ni quién la mandó (función `letters_inbox()` y políticas de Storage del bucket privado `letters`). La fecha y la temporada las pone un trigger, no el navegador.
- Quien recibe una carta recibe un aviso sin remitente. Quien la mandó puede retirarla mientras siga sellada; quien la recibe puede borrarla ya abierta.
- La sala está "horneada": `scripts/render-scene.py` (numpy + OpenCV + cairocffi) renderiza la pared, el piso en perspectiva, la chimenea, el árbol, las plantas, la alfombra y la mesa con la luz del fuego y sombras en `public/scene/room.webp`, más las texturas de los calcetines y los troncos. Encima, en SVG, van el fuego, los calcetines del color de cada quien, los foquitos, la nieve de la ventana y los sobres. Si cambias el script, vuelve a correrlo y copia las posiciones que imprime (foquitos, árbol) a `FireplaceScene.tsx`.
- Migraciones: `20261217000026_letter_notification_type.sql` y `20261217000027_fireplace_letters.sql`. La nota de voz necesita `microphone=(self)` en `Permissions-Policy` (ya está en `vercel.json`).

## Cómo funciona el acceso

**Invitar:** Administración → Invitaciones → *Generar enlace* → copiar o compartir por WhatsApp. El enlace solo se muestra en ese momento: en la base de datos se guarda únicamente su hash SHA-256. Si se pierde, se revoca y se genera otro.

**Aceptar:** la persona abre el enlace, escribe nombre, correo y contraseña, y completa su perfil. Abrir el enlace no lo consume (así una vista previa de WhatsApp no lo quema); se consume al crear la cuenta, de forma atómica.

**Recuperar contraseña:** Administración → Integrantes → *Recuperación* genera un enlace de un solo uso que vence en 1 hora. También puede cambiarse desde *Perfil → Seguridad*.

**Desactivar:** corta el acceso a los datos de inmediato (RLS) y bloquea el inicio de sesión. La cuenta se puede reactivar.

## Seguridad en pocas líneas

- RLS en todas las tablas; sin sesión no se lee nada.
- `role` y `status` no son editables desde el cliente (permisos por columna + disparador de respaldo). Solo las Edge Functions los cambian.
- Una persona administradora no puede cambiar su propio rol ni desactivarse, así que siempre queda al menos una administradora activa.
- Fotos en bucket privado con URLs firmadas de 1 h, carpeta por usuario, solo JPEG/PNG/WebP, máximo 2 MB.
- El service worker solo precachea archivos estáticos: ninguna respuesta de Supabase se guarda en caché, y al cerrar sesión se vacía la caché de consultas.
- Las notas personales (próximas entregas) serán privadas dentro de la app, pero quien administra el proyecto de Supabase puede ver la base de datos. Conviene decírselo al club.

## Pruebas

```bash
npm run typecheck   # TypeScript
npm test            # 32 pruebas unitarias (Vitest)
npm run build       # compilación de producción + service worker
supabase test db    # pruebas de RLS con pgTAP (requiere supabase start)
```

## Estructura

```
src/
  app/            router, providers (auth, tema), guardas, layouts
  components/     ui/ navigation/ feedback/
  features/       auth/ invitations/ profile/ admin/   (api, hooks, schema, componentes)
  pages/          auth/ onboarding/ dashboard/ profile/ admin/
  integrations/   supabase/ (cliente y llamadas a funciones)
  hooks/ utils/ types/ styles/ test/
supabase/
  migrations/     SQL versionado
  functions/      create-invitation, check-invitation, accept-invitation, manage-member
  tests/          pruebas pgTAP
  bootstrap-admin.sql
```

## Plan gratuito de Supabase: lo que conviene saber

- Los proyectos con poca actividad pueden **pausarse tras unos 7 días**; se restauran desde el panel. Para un club que entra seguido no suele ser un problema.
- No hay descargas de respaldos en el plan gratuito. Haz un respaldo periódico con `pg_dump` o `supabase db dump`.

## Siguientes entregas

2. Biblioteca (catálogo, Google Books, biblioteca personal).
3. Progreso de lectura.
4. Comunidad (publicaciones, comentarios, reacciones).
5. Inicio dinámico y moderación.
