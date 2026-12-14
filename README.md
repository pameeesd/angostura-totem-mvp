# Tótem Angostura del Biobío · MVP

Sistema turístico del Centro de Visitantes Angostura (Quilaco y Santa Bárbara):

- **Tótem táctil** (`/`): mapa interactivo, catálogo de pymes, fichas y asistente Quibar. Pantalla horizontal 16:9 de 43".
- **Formulario de registro de pymes** (`/registro`): se abre desde cualquier dispositivo (QR o enlace), en español e inglés.
- **Panel del guía** (`/admin`): bandeja de solicitudes, revisión y dictamen (aprobar, observar, rechazar), edición directa e historial.
- **API** (`apps/api`): Django 5 + DRF + PostgreSQL. Puesta en marcha y endpoints en [`apps/api/README.md`](apps/api/README.md).

Los requisitos y decisiones están en [`docs/`](docs/) (empieza por [`docs/requisitos.md`](docs/requisitos.md)).

## Requisitos

- Node.js 20 o superior y npm.
- Python 3.11 o superior (para la API).
- Una **clave de MapTiler Cloud** (gratuita).

## Puesta en marcha

```bash
cd apps/web
npm install
cp .env.example .env.local      # en Windows PowerShell: Copy-Item .env.example .env.local
# edita .env.local y pega tu clave en VITE_MAPTILER_KEY
npm run dev
```

En otra terminal, levanta la API (ver [`apps/api/README.md`](apps/api/README.md)): `python manage.py runserver`.
Vite reenvía `/api` a `http://localhost:8000`. Para mostrar el tótem sin backend, pon `VITE_MODO_DEMO=true` en `.env.local`.

Abre `http://localhost:5173/` (tótem), `http://localhost:5173/registro` (formulario) o `http://localhost:5173/admin` (panel del guía).

## Clave de MapTiler (obligatoria)

**Cada persona que clone este repositorio debe crear y usar su propia clave.** La clave **no** se versiona: vive en
`apps/web/.env.local`, que está ignorado por git. Sin ella, los mapas muestran el mensaje
«Falta configurar la clave del mapa» y no cargan.

1. Crea una cuenta en <https://cloud.maptiler.com/> y genera una clave en **Account → API keys**.
2. En la configuración de la clave, restringe los **Allowed HTTP origins** a donde corre la app
   (por ejemplo `http://localhost:5173`), para que nadie más pueda usarla.
3. Pégala en `apps/web/.env.local`:

   ```
   VITE_MAPTILER_KEY=tu_clave_aqui
   ```

4. Reinicia `npm run dev` después de cambiar variables de entorno.

> Nunca subas `.env.local` ni pegues la clave en el código, en issues o en capturas.
> El formulario de registro también usa la clave para ubicar la dirección escrita (geocodificación de MapTiler).

## Variables de entorno

Se definen en `apps/web/.env.local` (plantilla: [`apps/web/.env.example`](apps/web/.env.example)).

| Variable | Para qué sirve | Por defecto |
|---|---|---|
| `VITE_MAPTILER_KEY` | Clave de MapTiler (**obligatoria**) | — |
| `VITE_MAPTILER_STYLE` | Estilo del mapa del tótem | `outdoor-v2` |
| `VITE_REGISTRO_MAP_STYLE` | Estilo del mapa del formulario (calles y lugares) | `streets-v2` |
| `VITE_IDLE_MS` | Inactividad del tótem antes del aviso (ms) | `120000` |
| `VITE_REGISTRO_URL` | URL pública del formulario que codifica el QR del tótem | `<origen>/registro` |

En el tótem real, `VITE_REGISTRO_URL` debe ser una dirección accesible desde el teléfono de quien escanea
(no `localhost`).

## Probar desde un celular (misma red Wi-Fi)

El QR del tótem no puede apuntar a `localhost`. Con el computador y el celular en la **misma red**:

1. API (en `apps/api`): `python manage.py usar_red` (apunta los enlaces de los correos a la IP del equipo) y luego
   `python manage.py runserver`.
2. Front (en `apps/web`): `npm run dev:red`. El QR pasa a mostrar `http://<IP>:5173/registro`.
3. Si Windows pregunta por Node.js en el firewall, permítelo para la red en uso.

Cosas a saber: en este modo cualquiera en esa red puede abrir el tótem y la API de desarrollo (úsalo solo en redes de
confianza); las redes de empresas o públicas suelen impedir que los equipos se vean entre sí (usa el punto de acceso
de un celular); si cambias de red, repite los pasos. Para volver: `python manage.py usar_red --local` y `npm run dev`.
Si la IP detectada no es la correcta, define `VITE_LAN_IP` en `apps/web/.env.local`.

## Qué está simulado todavía

- **Ubicación del tótem**: provisional (`TOTEM` en `apps/web/src/data/places.ts`).
- **Formulario de registro**: la sugerencia de IA es simulada. Para probar el error de
  envío: `?envio=error`; el de la IA: `?ia=error`.
- **Correos**: sin las claves de Gmail se imprimen en la consola de la API (ver `apps/api/README.md`).
- **QR de las fichas** del tótem: ilustrativo (falta el enlace real de cada ficha).
- Los datos de `python manage.py cargar_demo` son **ficticios**.

## Estructura

```
apps/api/           API Django + DRF (pymes, solicitudes, auditoría, sesión del guía)
apps/web/           Front React + TypeScript + Vite
  src/screens, components, hooks, i18n   Tótem
  src/registro/                          Formulario de registro de pymes
  src/admin/                             Panel del guía
  src/assets, backgrounds, data          Imágenes y GeoJSON
  public/map/pins                        Íconos de categorías
docs/               Requisitos, arquitectura, decisiones y guía de interacción táctil
```

## Comandos útiles

```bash
npm run dev       # servidor de desarrollo
npm run build     # compila para producción (tsc + vite build)
npx tsc -p .      # solo revisa tipos
```
