# BESO bookclub · web

Web del club de lectura BESO (Granada): libro del mes con ritmo de lectura, actividades con aforo y lista de espera, unirse al club, agenda por email y un panel para las organizadoras.

**Guía de estilo:** [`docs/GUIA-DE-ESTILO.md`](docs/GUIA-DE-ESTILO.md), con colores, letras, componentes, emails y tono. Léela antes de cambiar el diseño.

**Stack:** Next.js 16 (App Router) · Supabase (Postgres + RLS, Auth por enlace mágico, Storage) · Brevo (emails) · Vercel (hosting + cron).

## Capturas

Con los datos de ejemplo de `supabase/seed.sql`.

![Portada de la web](docs/capturas/portada.jpg)

**Votación del libro del mes:** se toca un libro, se deja el email y, al acabar el plazo, el más votado pasa solo a ser el libro del mes.

![Votación del libro del mes](docs/capturas/votacion.jpg)

**Actividades** con aforo y lista de espera:

![Actividades](docs/capturas/actividades.jpg)

**En el móvil:**

<p>
  <img src="docs/capturas/movil-portada.jpg" alt="Portada en el móvil" width="260">
  <img src="docs/capturas/movil-votacion.jpg" alt="Votación en el móvil" width="260">
  <img src="docs/capturas/movil-panel.jpg" alt="Panel en el móvil" width="260">
</p>

**Panel de las organizadoras:**

![Resumen del panel](docs/capturas/panel.jpg)
![Votación en el panel](docs/capturas/panel-votacion.jpg)

## Desarrollo local

Requisitos: Node 20+, pnpm y Docker.

```bash
pnpm install
pnpm db:start        # Supabase local en Docker (API :54321, Studio :54323, Mailpit :54324)
pnpm db:reset        # aplica migraciones + datos de ejemplo (supabase/seed.sql)
pnpm dev             # http://localhost:3000
pnpm test            # tests (ritmo de lectura, fechas)
```

- `.env.local` ya apunta al Supabase local. Sin `BREVO_API_KEY`, los emails se ven en Mailpit: <http://127.0.0.1:54324>.
- Panel: <http://localhost:3000/panel>, entra con `organizadora@besobookclub.test` y abre el enlace en Mailpit.
- Recordatorios y cierre de votaciones: `curl -H "authorization: Bearer local-cron-secret" localhost:3000/api/cron/recordatorios`.

## Cómo está organizado

```
supabase/migrations/   esquema, RLS y funciones (la lógica de plazas vive aquí)
supabase/seed.sql      datos de ejemplo solo para local
supabase/templates/    email del enlace para entrar al panel
src/app/               web pública (/, /cancelar, /baja, /privacidad, /api/calendario)
src/app/panel/         panel (entrar, auth) y (app)/ con todas sus secciones y acciones
src/app/revista/       hemeroteca (/revista) y lector de cada número (/revista/N)
src/app/api/cron/      recordatorio del día antes y cierre de votaciones (vercel.json lo lanza a diario)
src/lib/               fechas (siempre en hora de Granada), ritmo, emails y plantillas, clientes Supabase
```

### Decisiones importantes

- **Aforo sin carreras:** apuntarse pasa por la función `inscribirse()` de Postgres, que bloquea la fila de la actividad. Con 20 peticiones simultáneas a 15 plazas entran 15 y 5 van a lista de espera.
- **Lista de espera automática:** `cancelar_inscripcion()` y `promover_espera()` pasan a confirmada a la primera en espera cuando se libera hueco (al cancelar, al quitar a alguien en el panel o al subir el aforo) y se le manda un email.
- **Datos personales:** la web pública no puede leer inscripciones ni miembros (RLS). Solo ve `actividades_publicas` (con contadores) y llama a funciones concretas. El panel usa la sesión de la organizadora y RLS (`es_organizadora()`). La clave secreta solo se usa en el servidor para emails y cron.
- **Que no se pueda saber quién está:** ningún formulario público desvela si un correo ya está en el club. `inscribirse()` y `unirse_club()` solo las llama el servidor (la primera devuelve el token de cancelación). Si el correo ya estaba, la pantalla dice lo mismo que a alguien nuevo y se le manda a su correo un recordatorio con su nombre de verdad. Unirse con un correo que ya es miembro no cambia sus datos. Entrar al panel responde siempre igual y el enlace se envía después de responder.
- **Organizadoras:** quién entra al panel se decide por email en la tabla `organizadoras` y se gestiona desde el propio panel. El registro libre de Supabase está **cerrado**: la cuenta de una organizadora la crea el servidor la primera vez que pide el enlace.
- **Horas:** se guardan en UTC y se muestran y editan siempre en `Europe/Madrid`.
- **Cierre de la votación:** al pasar `cierra_at`, `cerrar_votaciones_vencidas()` da como ganadora a la más votada y la pone como libro de ese mes (igual que «Anunciar ganadora»). Se llama al cargar la portada, al abrir «Votación» en el panel y en el cron diario, y manda un email a las organizadoras. Con empate o sin votos no anuncia ninguna: avisa para que elijan. Cada votación se revisa una vez (`cierre_revisado_at`): si se quita la ganadora no vuelve a anunciarse sola; si se alarga el plazo, sí.
- **Envíos grandes repartidos en varios días:** la agenda y el aviso de la revista van por una cola (`src/lib/cola.ts`, tablas `envios` y `cola_emails`). Al enviar sale en el momento lo que cabe en el día y el resto, en los días siguientes con el cron de las 10:00. Todos los emails se cuentan (`emails_por_dia`) y la cola deja siempre 40 libres para confirmaciones y recordatorios. El límite es `EMAILS_AL_DIA` (300 por defecto, el plan gratuito de Brevo); si se pasa a un plan de pago, se sube esa variable en Vercel. Cuando un email sale se borra su contenido de la cola, y los envíos se borran del todo a los 30 días. Los emails de una sola persona no pasan por la cola.
- **Agenda, una por mes:** antes de enviarla se apunta el mes en `agendas_enviadas` (clave primaria), así que no se puede mandar dos veces aunque dos organizadoras pulsen a la vez. La revista ya hacía lo mismo con `aviso_enviado_at`.
- **Revista:** en el panel se elige el PDF y el navegador (con `pdfjs-dist`) convierte cada página en una imagen WebP de 1000px y la sube directamente a Storage (`imagenes/magazine/…`); el PDF no pasa por el servidor ni se guarda. Para descargarlo, el botón lleva al enlace de Drive o Canva, así las descargas no gastan el tráfico del plan gratuito. Lecturas y descargas se cuentan sin guardar quién (`magazine_visitas`).

## Producción

- Web: https://beso-bookclub.vercel.app (Vercel, región `cdg1` París). Cada push a `main` se publica solo.
- Base de datos: Supabase, proyecto `beso-bookclub` en `eu-west-3` (París). Contraseña en 1Password.
- Para cambiar la config de auth de producción, no uses `supabase config push` con el `config.jsonc` local (tiene valores de desarrollo). Usa un config mínimo con `--workdir` y revísalo antes con `supabase config diff`.

## Publicar (primera vez)

1. **Supabase** (plan gratuito, región `eu-west-3`, París): crear el proyecto y luego:
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push --remote   # aplica las migraciones (NO el seed)
   ```
   Insertar la primera organizadora (SQL editor): `insert into organizadoras (email, nombre) values ('...', '...');`
   En *Authentication → Sign In / Providers* desactivar «Allow new users to sign up» (las cuentas las crea el servidor).
   En *Authentication → URL configuration* poner Site URL `https://besobookclub.es` y añadir `https://besobookclub.es/**` a Redirect URLs.
   En *Authentication → Emails*, pegar `supabase/templates/enlace.html` como plantilla de *Magic link* y configurar el SMTP de Brevo (para que el enlace de entrar no use el SMTP de pruebas de Supabase, limitado a pocos emails por hora).
2. **Brevo:** crear una cuenta, verificar el dominio (registros DNS que indica Brevo: SPF, DKIM y DMARC), crear una API key y obtener las credenciales SMTP.
3. **Vercel:** importar el repo con las variables de `.env.example`. `CRON_SECRET` es una cadena aleatoria larga (`openssl rand -hex 32`).
4. **Dominio:** apuntarlo a Vercel y usarlo en `NEXT_PUBLIC_SITE_URL`.

## Cambios de esquema

Con el CLI de Supabase 3, `db push` sin `--remote` se aplica a la base de datos **local**. Para producción hay que poner siempre `--remote`, y antes de publicar el código.

```bash
npx supabase migration new nombre_del_cambio   # escribir el SQL
pnpm db:reset                                  # probar en local
npx supabase db push --remote --dry-run        # ver qué se aplicaría en producción
npx supabase db push --remote                  # aplicar en producción (pide confirmación)
```
