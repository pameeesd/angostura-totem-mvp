# API del Tótem Angostura (Django 5 + DRF)

Backend del tótem, del formulario de registro y del panel del guía (ADR-01). Por defecto usa SQLite para
partir sin instalar nada; en Render se conecta a PostgreSQL de Supabase con `DATABASE_URL`.

## Puesta en marcha (desarrollo)

```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate            # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env                 # Windows: Copy-Item .env.example .env

python manage.py migrate                # crea las tablas, las categorías y el grupo «Guías»
python manage.py cargar_demo --reset    # datos ficticios (las mismas pymes de ejemplo del frontend)
python manage.py crear_guia guia@angostura.cl --nombre "Guía Demo"   # pide la contraseña
python manage.py test                   # pruebas de las reglas de negocio
python manage.py runserver              # http://localhost:8000
```

En otra terminal, el frontend (`apps/web`) con `npm run dev`: Vite reenvía `/api` a `localhost:8000`.
Abre `http://localhost:5173/admin` y entra con la cuenta del guía.

## Endpoints (`/api/v1/`)

| Método | Ruta | Acceso | Uso |
|---|---|---|---|
| GET | `catalogo/` | público | Fichas **PUBLICADAS** para el mapa, el catálogo y el asistente (RF-10). Forma `Place`. |
| GET | `categorias/` | público | Categorías del tótem. |
| POST | `solicitudes/` | público, 20/h por IP | Formulario de registro (`FormData` tal cual). Responde `{ id: "ANG-2026-0001" }`. |
| POST | `solicitudes/corregir/abrir/` | público, 20/h por IP | `{ token }` → ficha precargada para corregir. No gasta el enlace. 404 si no sirve. |
| PUT | `solicitudes/corregir/` | público, 20/h por IP | `{ token, …FormData }` → aplica la corrección, ficha vuelve a PENDIENTE, gasta el enlace. |
| POST | `fotos/` | público, 100/h por IP | multipart `archivo` (JPG, PNG o WebP, máx. 5 MB). Responde `{ id, url, name }`. |
| GET | `salud/` | público | Keep-alive de Render. |
| GET | `auth/me/` | público | Sesión actual + token CSRF. |
| POST | `auth/login/` · `auth/logout/` | público / sesión | Sesión de Django (cookie HttpOnly). |
| GET | `admin/solicitudes/` · `admin/solicitudes/{id}/` | guía | Bandeja y detalle. Forma `Request`. |
| PATCH | `admin/solicitudes/{id}/` | guía | Edición directa (nombre, contacto, dirección, descripciones, categoría). **No** acepta coordenadas. |
| PATCH | `admin/solicitudes/{id}/verificaciones/` | guía | `{ rut, location }` |
| POST | `admin/solicitudes/{id}/aprobar/` | guía | `{ categoria }` → PUBLICADA (409 si falta algo de RN-02) |
| POST | `…/observar/` · `…/rechazar/` · `…/inactivar/` · `…/reactivar/` | guía | Dictamen. Correo al solicitante. |
| POST | `admin/demo/restablecer/` | guía | Solo con `DEMO_RESET_ENABLED=true`. |

Las reglas (estados permitidos, verificaciones obligatorias, territorio, ficha completa, auditoría con valores
anteriores) están en `pymes/servicios.py`; el frontend no puede saltárselas.

## Correo (API de Gmail)

La API envía correos al solicitante (acuse de recibo, observación, rechazo, aprobación) por la **API de Gmail**
(HTTPS + OAuth 2.0), porque Render gratis bloquea el SMTP. Todos los correos salen de **una cuenta de Gmail**
(`GMAIL_SENDER`), que autoriza el envío una sola vez. Sin las claves, los correos solo se **imprimen en la consola**
de `runserver` (útil para desarrollar). No se necesita dominio propio.

> No confundir con la cuenta del **guía** (`crear_guia`): esa es un usuario de Django para entrar a `/admin`.
> La cuenta de Gmail solo es el remitente.

### Configuración inicial (se hace una vez)

Los nombres de los menús de Google Cloud pueden variar un poco.

1. En <https://console.cloud.google.com/> crea un **proyecto** nuevo (por ejemplo «Totem Angostura»).
2. **APIs y servicios → Biblioteca →** busca **Gmail API → Habilitar**.
3. **APIs y servicios → Pantalla de consentimiento de OAuth:** tipo **Externo**. Hay tres datos distintos:
   - *Nombre de la aplicación*: el que quieras (por ejemplo «Tótem Angostura»).
   - *Correo de asistencia* y *correo de contacto del desarrollador*: **tu correo de siempre** (Google te avisa ahí
     si hay un problema con la app). No es el remitente.
   - *Usuarios de prueba*: **la cuenta de Gmail que enviará los correos** (el remitente). Escríbela completa y sin
     errores: si no está en la lista, Google no te deja autorizarla mientras la app esté en *Testing*.

   En *Permisos* agrega `https://www.googleapis.com/auth/gmail.send`.
4. **Credenciales → Crear credenciales → ID de cliente de OAuth →** tipo **Aplicación de escritorio**. Copia el *ID de
   cliente* y el *secreto* a `apps/api/.env` como `GMAIL_CLIENT_ID` y `GMAIL_CLIENT_SECRET`, y escribe la cuenta en
   `GMAIL_SENDER`.
5. **Estado de publicación (decide una de dos):**
   - **Quedarse en «Prueba» (lo más simple, sin dominio):** funciona, pero la clave **caduca a los 7 días**. Hay que
     renovarla cada semana (ver «Renovar la clave»; anótalo en un calendario con un recordatorio cada 6 días).
   - **Publicar («En producción»):** la clave deja de caducar a los 7 días. Pero el botón *Publicar app* exige un
     nombre, correo de asistencia, **página principal y política de privacidad en un dominio propio** (Google valida
     que el dominio sea tuyo). Sin dominio, el botón queda deshabilitado.
6. Ejecuta `python manage.py obtener_token_gmail`. Se abre el navegador: elige la cuenta remitente y acepta el
   permiso. Si Google dice «no verificó esta app», pulsa **Avanzado → Continuar** (es tu propia app). El comando
   guarda `GMAIL_REFRESH_TOKEN` en `apps/api/.env` sin mostrarla.
7. Comprueba con `python manage.py probar_correo tucorreo@ejemplo.cl` (revisa también el spam).

### Renovar la clave

La clave (`GMAIL_REFRESH_TOKEN`) deja de servir si: pasan 7 días con la app en *Prueba*, alguien quita el acceso en
<https://myaccount.google.com/permissions>, se cambia la contraseña de la cuenta, o Google la revoca por inactividad.
**Síntoma:** no llegan correos y en el log de la API aparece `invalid_grant` o «La clave de Gmail caducó».

1. Si la app sigue en estado **Prueba** (paso 5), esto se repetirá cada 7 días.
2. Si en <https://myaccount.google.com/permissions> aparece la app, **quita el acceso** (así Google entrega una clave nueva).
3. Ejecuta de nuevo `python manage.py obtener_token_gmail` (paso 6). Reemplaza la línea `GMAIL_REFRESH_TOKEN` del `.env`.
4. Comprueba con `python manage.py probar_correo tucorreo@ejemplo.cl`.
5. **En Render:** copia el nuevo valor de `GMAIL_REFRESH_TOKEN` desde tu `.env` a las variables de entorno del
   servicio y vuelve a desplegar. Nunca lo pegues en el chat, en issues ni en git.

### Cambiar la cuenta remitente

Pon la nueva cuenta en `GMAIL_SENDER`, agrégala como usuario de prueba si la app aún no está publicada, y repite los
pasos 6 y 7. Si el cliente OAuth pertenece a otra cuenta de Google, repite desde el paso 1.

### Límites

Una cuenta de Gmail normal tiene un tope diario de envíos (del orden de cientos al día); el MVP envía muy pocos. Si un
día se necesita más volumen, hay que pasar a un servicio de correo transaccional con dominio propio.

## Corrección por enlace (rectificación)

Cuando el guía **observa** una solicitud, el correo al solicitante trae un enlace de un solo uso
(`{FRONTEND_URL}/registro?token=…`). Al abrirlo, el formulario aparece con sus datos ya cargados y el mensaje del
guía; al enviar, la ficha vuelve a **Pendiente**, las verificaciones de RUT y ubicación se reinician y el cambio
queda en el historial con los valores anteriores. Diseño y reglas: `docs/rectificacion-por-enlace.md`.

- El token dura 14 días (`TOKEN_CORRECCION_DIAS`), solo se guarda su hash y se invalida al usarlo o al emitir otro.
- Los correos salen en el idioma en que se llenó el formulario (`es` / `en`).
- Variable necesaria: `FRONTEND_URL` (dirección pública del formulario; en desarrollo `http://localhost:5173`).
- Esta función agregó la migración `0002_rectificacion_por_enlace` (aditiva: tabla de tokens y dos columnas con
  valor por defecto). Hay que aplicarla en cada base: `python manage.py migrate`.

## Carga del catálogo oficial de pymes

`cargar_catalogo` lee el Excel del catálogo (hoja «Catálogo», SCRUM-23) y crea una ficha por fila. **Por defecto
es un ensayo**: muestra qué haría sin guardar nada. Con `--aplicar` guarda. Se puede repetir: las pymes que ya están
(por su ID P001…) se omiten.

```bash
python manage.py migrate                                         # migración 0004_ubicacion_catalogo
python manage.py cargar_catalogo "C:\ruta\Catálogo pymes.xlsx"            # ensayo
python manage.py cargar_catalogo "C:\ruta\Catálogo pymes.xlsx" --aplicar  # guarda
```

- **Publicadas:** «Coordenada candidata» sin advertencias en Observaciones. El resto queda **Pendiente** en el panel,
  con la observación del catálogo en el historial.
- **Sin coordenada:** se busca por la dirección (y la referencia rural) en MapTiler (`MAPTILER_KEY`, clave de
  *servidor* sin «Allowed HTTP origins») y, si no, en OpenStreetMap. Lo encontrado queda Pendiente como *ubicación
  aproximada*; lo no encontrado, *sin ubicar* (no se puede publicar hasta tener coordenadas). Se descartan los
  resultados que solo marcan el centro de la comuna.
- El catálogo no trae RUT, correo, horario ni precios: el RUT se da por revisado (fuente oficial), la ficha no
  recibe correos (no se puede «observar»), el tótem muestra «Atención previa reserva» y «Consultar precios».
- «Viajes y tours» se publica como **Turismo aventura** (el tótem no tiene esa categoría).
- `--borrar-no-catalogo` borra antes las pymes que no vienen del catálogo (datos de demostración **y solicitudes del
  formulario**). Úsalo solo si sabes que no hay solicitudes reales.

> Con datos reales, deja `DEMO_RESET_ENABLED=false`: el botón «Restablecer demo» del panel borra **todas** las pymes,
> también las del catálogo.

## Fotos de las ofertas (Supabase Storage)

El formulario sube cada foto al elegirla (la reduce a 1600 px en el navegador, lo que además descarta la ubicación
GPS) y la solicitud solo lleva sus ids. Máximo 5 por oferta. Se muestran en el panel del guía y, una vez aprobada la
ficha, en el tótem.

Configuración (una vez):

1. En Supabase: **Storage → New bucket**, nombre `ofertas`, marcado como **Public**.
2. En `apps/api/.env`: `SUPABASE_URL` (la *Project URL*, `https://xxxx.supabase.co`) y `SUPABASE_SERVICE_KEY` (clave
   `service_role` o *secret key*, en **Project Settings → API Keys**). La clave es secreta: nunca en el front, en git
   ni en el chat.
3. `python manage.py migrate` (migración `0003_fotos`) y `python manage.py probar_fotos`.

Sin esas claves, en desarrollo las fotos se guardan en `apps/api/media/` y **solo se ven en ese computador**; con la
base compartida, configúralas en todos los equipos. En producción sin claves, la subida responde 503.

Límites conocidos: el bucket es público (la dirección es imposible de adivinar, pero quien la tenga ve la foto aunque
la ficha no esté aprobada) y las fotos quitadas o nunca enviadas quedan almacenadas.

## Despliegue en Render + Supabase

1. **Supabase**: crea el proyecto y copia la cadena del *Session pooler* (puerto 5432) con `?sslmode=require`.
2. **Render → New Web Service**, raíz `apps/api`:
   - Build command: `./build.sh`
   - Start command: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 60`
   - Variables: `DJANGO_DEBUG=false`, `DJANGO_SECRET_KEY`, `DATABASE_URL`, `CSRF_TRUSTED_ORIGINS` (URL del front),
     `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_SENDER` (ver «Correo (API de Gmail)»),
     `FRONTEND_URL` (URL pública del formulario, para el enlace de corrección), `SUPABASE_URL`,
     `SUPABASE_SERVICE_KEY` (ver «Fotos de las ofertas»), `DEMO_RESET_ENABLED=false`.
3. Crea la cuenta del guía desde la *Shell* de Render: `python manage.py crear_guia correo@… --nombre "…"`.
4. **Frontend**, dos opciones:
   - *Recomendada*: Static Site de Render con una regla *Rewrite* `/api/*` → `https://<tu-api>.onrender.com/api/*`.
     El navegador ve un solo dominio y no hace falta CORS (`VITE_API_URL` vacía).
   - Dominios separados: `VITE_API_URL=https://<tu-api>.onrender.com` en el front y, en la API,
     `CORS_ALLOWED_ORIGINS=<url del front>` y `COOKIE_SAMESITE=None`.

## Pendiente (no incluido todavía)

- Limpieza de fotos que ya no están en ninguna ficha.
- Sugerencia de descripción con IA (el formulario la sigue simulando).
