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

## Despliegue en Render + Supabase

1. **Supabase**: crea el proyecto y copia la cadena del *Session pooler* (puerto 5432) con `?sslmode=require`.
2. **Render → New Web Service**, raíz `apps/api`:
   - Build command: `./build.sh`
   - Start command: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 60`
   - Variables: `DJANGO_DEBUG=false`, `DJANGO_SECRET_KEY`, `DATABASE_URL`, `CSRF_TRUSTED_ORIGINS` (URL del front),
     `RESEND_API_KEY`, `DEFAULT_FROM_EMAIL` (dominio verificado en Resend), `DEMO_RESET_ENABLED=false`.
3. Crea la cuenta del guía desde la *Shell* de Render: `python manage.py crear_guia correo@… --nombre "…"`.
4. **Frontend**, dos opciones:
   - *Recomendada*: Static Site de Render con una regla *Rewrite* `/api/*` → `https://<tu-api>.onrender.com/api/*`.
     El navegador ve un solo dominio y no hace falta CORS (`VITE_API_URL` vacía).
   - Dominios separados: `VITE_API_URL=https://<tu-api>.onrender.com` en el front y, en la API,
     `CORS_ALLOWED_ORIGINS=<url del front>` y `COOKIE_SAMESITE=None`.

## Pendiente (no incluido todavía)

- Subida de fotos de la oferta (sugerido: Supabase Storage).
- Enlace con token para que la pyme actualice su ficha (ADR-04 §3, RF-08.3).
- Sugerencia de descripción con IA (el formulario la sigue simulando).
- Correos en inglés para quien llenó el formulario en inglés.
