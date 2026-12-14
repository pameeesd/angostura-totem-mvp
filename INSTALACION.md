# Instalar y ver el Tótem Angostura con backend

Esta versión trae el **backend en Django** (`apps/api`) conectado a la web (`apps/web`): el tótem,
el formulario de registro de pymes y el panel del guía ya leen y guardan en una base de datos real.

Por defecto, tu computador usa una base **local (SQLite)** con datos de demostración ficticios.
No necesitas cuentas ni claves de Pablo para verlo funcionando.

---

## 1. Lo que necesitas instalado

| Programa | Versión | Cómo revisar | Descarga |
|---|---|---|---|
| Python | 3.11 o superior | `python --version` | https://www.python.org/downloads/ (en Windows marca **«Add python.exe to PATH»**) |
| Node.js | 20 o superior | `node --version` | https://nodejs.org/ |
| VS Code | cualquiera | — | https://code.visualstudio.com/ |

Y tu **clave de MapTiler** (la misma que usas para el mapa del proyecto).

> **Recomendación:** descomprime el proyecto en una carpeta **fuera de OneDrive**, por ejemplo
> `C:\proyectos\angostura-totem`. OneDrive intenta sincronizar miles de archivos y lo pone lento.

---

## 2. Instalación (solo la primera vez) — Windows

1. Descomprime el zip (clic derecho → **Extraer todo**).
2. En VS Code: **File → Open Folder…** y elige la carpeta que contiene `apps`, `docs` y `README.md`.
3. Abre una terminal: menú **Terminal → New Terminal**.
4. Pega este comando y presiona **Enter**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\configurar-backend.ps1
   ```
   - Instala la API, crea la base de datos local y carga las pymes de demostración.
   - Cuando pregunte por la cuenta del guía, responde `s`, presiona **Enter** dos veces (usa
     `guia@angostura.cl`) y escribe una contraseña de **al menos 10 caracteres** (no se ve al escribir).
   - Al final debe decir `OK` en las pruebas y quedar la API corriendo. **Ciérrala con Ctrl + C.**
5. Pega este otro comando y presiona **Enter**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\iniciar-frontend.ps1
   ```
   - Te pedirá tu **clave de MapTiler**: pégala y presiona **Enter**.
   - Instala la web (1–2 minutos). Cuando aparezca `Local: http://localhost:5173/`, **ciérrala con Ctrl + C**.

## 3. Encender todo (cada vez que quieras verlo)

En la terminal de VS Code, desde la carpeta del proyecto:

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar-todo.ps1
```

Se abre una **ventana aparte con la API** (no la cierres) y el navegador con el tótem.

## 4. Qué abrir en el navegador

| Página | Dirección | Qué probar |
|---|---|---|
| **Tótem** | http://localhost:5173/ | Mapa con los pines, listado de pymes, asistente Quibar |
| **Registro de pymes** | http://localhost:5173/registro | Enviar una solicitud de Santa Bárbara o Quilaco |
| **Panel del guía** | http://localhost:5173/admin | Entrar con `guia@angostura.cl`, revisar y aprobar solicitudes |

> Usa siempre las direcciones con **`:5173`** (la web). La de **`:8000`** es la API y trabaja por detrás.

**Prueba completa sugerida:** envía una solicitud en `/registro` → ábrela en `/admin` → marca las dos
verificaciones → **Aprobar y publicar** (elige la categoría) → en menos de un minuto aparece el pin en el tótem.

Reglas que vas a notar (son a propósito, vienen de los requisitos):
- Las solicitudes fuera de Santa Bárbara y Quilaco (p. ej. «Almacén Doña Rosa», Mulchén) **solo se pueden rechazar**.
- No se puede aprobar sin marcar las verificaciones de RUT y ubicación.
- El guía puede editar datos, pero **nunca** las coordenadas.

## 5. Para apagar

Cierra la ventana de la API y presiona **Ctrl + C** en la terminal de VS Code.

---

## Mac o Linux (sin los scripts)

```bash
# API
cd apps/api
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py cargar_demo --reset
python manage.py crear_guia guia@angostura.cl --nombre "Guia Demo"
python manage.py test pymes
python manage.py runserver

# Web (en otra terminal)
cd apps/web
printf "VITE_MAPTILER_KEY=TU_CLAVE\nVITE_API_URL=\nVITE_MODO_DEMO=false\n" > .env.local
npm install
npm run dev
```

---

## Dónde está cada cosa

| Carpeta | Qué contiene |
|---|---|
| `apps/api/pymes/models.py` | Tablas: pymes, ofertas, categorías y auditoría |
| `apps/api/pymes/servicios.py` | Reglas de negocio (aprobar, observar, rechazar, editar) |
| `apps/api/pymes/views.py` · `urls.py` | Endpoints `/api/v1/...` |
| `apps/api/pymes/tests.py` | 9 pruebas automáticas (`python manage.py test pymes`) |
| `apps/api/README.md` | Lista de endpoints y despliegue en Render + Supabase |
| `apps/web/src/lib/api.ts` | Cliente que usa la web para hablar con la API |
| `apps/web/src/data/catalog.ts` | Catálogo del tótem (lee la API cada minuto) |

**Para ver la base de datos local** (tablas y datos): instala en VS Code la extensión
**«SQLite Viewer»** y abre `apps/api/db.sqlite3`.

## Si algo falla

| Síntoma | Solución |
|---|---|
| «No se reconoce python» | Reinstala Python marcando «Add python.exe to PATH» y reabre VS Code |
| El mapa dice «Falta configurar la clave» | Revisa `apps/web/.env.local`: `VITE_MAPTILER_KEY=tu_clave`, sin comillas |
| El tótem no muestra pymes | La ventana de la API está cerrada: vuelve a correr `iniciar-todo.ps1` |
| «Correo o contraseña incorrectos» en /admin | Crea de nuevo la cuenta: en `apps/api`, `.\.venv\Scripts\python.exe manage.py crear_guia guia@angostura.cl` |
| Error 403 «CSRF» al entrar al panel | Abre la web en `http://localhost:5173` (no en otro puerto) |
