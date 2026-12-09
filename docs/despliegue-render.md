# Despliegue en Render (Blueprint)

El archivo [`render.yaml`](../render.yaml) crea dos servicios gratuitos desde este repositorio:

| Servicio | Qué es | Dirección esperada |
|---|---|---|
| `angostura-api` | API Django (catálogo, formulario, panel del guía) conectada a Supabase | `https://angostura-api.onrender.com` |
| `angostura-totem` | Tótem (`/`), formulario de registro (`/registro`) y panel del guía (`/admin`) | `https://angostura-totem.onrender.com` |

El sitio del tótem reenvía `/api/*` a la API, así que el navegador ve un solo dominio (sin CORS). Cada push a
`main` vuelve a desplegar los dos servicios.

## Antes de empezar

- La base de Supabase debe estar activa (el plan gratis la pausa tras 7 días sin uso).
- Ten a mano, **sin pegarlos en chats ni en git**, los valores de `apps/api/.env` y `apps/web/.env.local`.

## Pasos

1. Entra a <https://dashboard.render.com> → **New** → **Blueprint**.
2. Conecta GitHub si te lo pide y elige el repositorio `angostura-totem-mvp` (rama `main`).
3. Render lee `render.yaml` y muestra los dos servicios. Completa las variables que pide (tabla de abajo).
4. Pulsa **Apply** / **Deploy Blueprint**. La primera vez tarda unos minutos (la API instala dependencias y
   ejecuta `migrate`, que en Supabase ya está al día).
5. Revisa las direcciones que asignó Render. **Si no son exactamente las de la tabla de arriba** (Render agrega
   un sufijo cuando el nombre ya existe):
   - en `render.yaml`, cambia el destino de la regla `/api/*` y súbelo con un commit;
   - en la API, corrige `CSRF_TRUSTED_ORIGINS` y `FRONTEND_URL` (Environment → Save → se redepliega).
6. En MapTiler (<https://cloud.maptiler.com/account/keys/>), agrega la dirección del tótem a **Allowed HTTP
   origins** de tu clave, en una línea nueva: `angostura-totem.onrender.com`. Sin esto el mapa no carga.
7. Crea la cuenta del guía en la API: servicio `angostura-api` → **Shell** →
   `python manage.py crear_guia correo@ejemplo.cl --nombre "Nombre"` (pide la contraseña; escríbela tú).

## Variables que pide el Blueprint

**`angostura-api`** (los valores están en `apps/api/.env`):

| Variable | Valor |
|---|---|
| `DATABASE_URL` | La misma de tu `.env` (Supabase, *Session pooler*, puerto 5432) |
| `CSRF_TRUSTED_ORIGINS` | `https://angostura-totem.onrender.com` |
| `FRONTEND_URL` | `https://angostura-totem.onrender.com` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Las de tu `.env` (fotos de las ofertas) |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_SENDER` | Las de tu `.env`. Si se dejan vacías, los correos solo quedan en el log |
| `REPLY_TO_EMAIL` | Opcional: correo del Centro de Visitantes. Puede quedar vacía |

Ya vienen fijadas en el Blueprint: `DJANGO_DEBUG=false`, `DJANGO_SECRET_KEY` (aleatoria), `DEMO_RESET_ENABLED=false`,
`PYTHON_VERSION`, `SUPABASE_BUCKET=ofertas`. `MAPTILER_KEY` **no** se usa en Render: solo sirve para cargar el
catálogo desde un computador.

**`angostura-totem`**:

| Variable | Valor |
|---|---|
| `VITE_MAPTILER_KEY` | La de `apps/web/.env.local` |

Las demás `VITE_*` ya vienen fijadas. Se incrustan al construir: si cambias una, usa **Manual Deploy**.

## Comprobar que quedó bien

- `https://angostura-api.onrender.com/api/v1/salud/` → `{"ok": true}`
- `https://angostura-totem.onrender.com/api/v1/catalogo/` → lista de fichas publicadas (pasa por la reescritura)
- `https://angostura-totem.onrender.com/` → tótem con el mapa y las pymes
- `https://angostura-totem.onrender.com/registro` → formulario; en el paso 5, al escribir una dirección
  aparecen coincidencias
- `https://angostura-totem.onrender.com/admin` → ingreso del guía

## Plan gratis: qué esperar

- La API **se duerme tras 15 minutos sin uso**; la primera visita después tarda ~1 minuto. Para el tótem en el
  Centro de Visitantes conviene un monitor externo que llame a `/api/v1/salud/` cada 10 minutos, o el plan
  Starter (ver `docs/arquitectura.md`).
- La Gmail API en modo *Prueba* caduca la clave cada 7 días (ver `apps/api/README.md`, «Renovar la clave»).
