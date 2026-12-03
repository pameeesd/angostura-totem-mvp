# Prepara y levanta la API del Tótem Angostura (Django) en Windows.
# Guárdalo en la carpeta del proyecto (la que contiene "apps", "docs" y "README.md") y ejecútalo con:
#   powershell -ExecutionPolicy Bypass -File .\configurar-backend.ps1

$ErrorActionPreference = 'Stop'

function Paso($titulo, [scriptblock]$accion) {
    Write-Host ""
    Write-Host "==> $titulo" -ForegroundColor Cyan
    & $accion
    if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "Falló el paso: $titulo. Copia el error de arriba y envíaselo a Claude." -ForegroundColor Red
        exit 1
    }
}

$api = Join-Path $PSScriptRoot 'apps\api'
if (-not (Test-Path (Join-Path $api 'manage.py'))) {
    Write-Host "No encuentro apps\api. Guarda este script en la carpeta que contiene 'apps', 'docs' y 'README.md'." -ForegroundColor Red
    exit 1
}
Set-Location $api

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Host "No encuentro Python. Instálalo desde https://www.python.org/downloads/ (marca 'Add python.exe to PATH')." -ForegroundColor Red
    exit 1
}

$py = Join-Path $api '.venv\Scripts\python.exe'

if (-not (Test-Path $py)) { Paso 'Creando el entorno virtual (.venv)' { python -m venv .venv } }
Paso 'Instalando dependencias (puede tardar 1 o 2 minutos)' { & $py -m pip install --disable-pip-version-check -r requirements.txt }

if (-not (Test-Path '.env')) {
    Copy-Item '.env.example' '.env'
    Write-Host "Se creó apps\api\.env (base de datos local SQLite)."
}

Paso 'Creando las migraciones' { & $py manage.py makemigrations pymes }
Paso 'Creando las tablas de la base de datos' { & $py manage.py migrate }
Paso 'Cargando los datos de demostración' { & $py manage.py cargar_demo --reset }

Write-Host ""
$crear = Read-Host '¿Crear la cuenta del guía para entrar a /admin? (s/n)'
if ($crear -match '^[sS]') {
    $correo = Read-Host 'Correo del guía [Enter = guia@angostura.cl]'
    if (-not $correo.Trim()) { $correo = 'guia@angostura.cl' }
    $nombre = Read-Host 'Nombre visible [Enter = Guía Demo]'
    if (-not $nombre.Trim()) { $nombre = 'Guía Demo' }
    Write-Host 'La contraseña debe tener al menos 10 caracteres (no se ve mientras escribes).'
    Paso 'Creando la cuenta del guía' { & $py manage.py crear_guia $correo --nombre $nombre }
}

Paso 'Ejecutando las pruebas' { & $py manage.py test pymes }

Write-Host ""
Write-Host 'Todo listo. La API queda corriendo en http://localhost:8000 (detenla con Ctrl + C).' -ForegroundColor Green
Write-Host 'En OTRA terminal: cd apps\web ; npm install ; npm run dev' -ForegroundColor Green
& $py manage.py runserver
