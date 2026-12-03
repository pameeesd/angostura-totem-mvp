# Prepara y levanta el frontend del Tótem Angostura (Vite) conectado a la API local.
# Ejecútalo desde la carpeta del proyecto con:
#   powershell -ExecutionPolicy Bypass -File .\iniciar-frontend.ps1

$ErrorActionPreference = 'Stop'
$web = Join-Path $PSScriptRoot 'apps\web'
if (-not (Test-Path (Join-Path $web 'package.json'))) {
    Write-Host "No encuentro apps\web. Guarda este script en la carpeta que contiene 'apps', 'docs' y 'README.md'." -ForegroundColor Red
    exit 1
}
Set-Location $web
$envLocal = Join-Path $web '.env.local'
# UTF-8 SIN BOM: con BOM, Vite no reconoce la primera variable del archivo
$utf8SinBom = New-Object System.Text.UTF8Encoding($false)

# 1. Configuración local: se copia la de tu proyecto original (trae la clave de MapTiler)
if (-not (Test-Path $envLocal)) {
    $original = Join-Path $env:USERPROFILE 'angostura-totem\apps\web\.env.local'
    if (Test-Path $original) {
        Copy-Item $original $envLocal
        Write-Host "Se copió tu .env.local desde $original"
    } else {
        $clave = Read-Host 'No encontré tu .env.local original. Pega tu clave de MapTiler'
        [IO.File]::WriteAllText($envLocal, "VITE_MAPTILER_KEY=$clave`r`n", $utf8SinBom)
    }
}

# 2. Variables de la API: vacía = Vite reenvía /api a http://localhost:8000; sin modo demo
$contenido = Get-Content $envLocal -Raw
$lineas = @()
if ($contenido -notmatch '(?m)^\s*VITE_API_URL\s*=') { $lineas += 'VITE_API_URL=' }
if ($contenido -match '(?m)^\s*VITE_MODO_DEMO\s*=\s*true') {
    Write-Host 'Aviso: tu .env.local tiene VITE_MODO_DEMO=true; el tótem no usará la API.' -ForegroundColor Yellow
} elseif ($contenido -notmatch '(?m)^\s*VITE_MODO_DEMO\s*=') { $lineas += 'VITE_MODO_DEMO=false' }
if ($lineas.Count) {
    [IO.File]::AppendAllText($envLocal, ("`r`n# Backend (Django)`r`n" + ($lineas -join "`r`n") + "`r`n"), $utf8SinBom)
    Write-Host 'Se agregó la configuración de la API a .env.local'
}
if ((Get-Content $envLocal -Raw) -notmatch '(?m)^\s*VITE_MAPTILER_KEY\s*=\s*\S') {
    Write-Host 'Aviso: VITE_MAPTILER_KEY está vacía; los mapas no van a cargar.' -ForegroundColor Yellow
}

# 3. Dependencias y servidor
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host 'No encuentro npm. Instala Node.js 20 o superior desde https://nodejs.org/' -ForegroundColor Red
    exit 1
}
Write-Host ''
Write-Host '==> Instalando dependencias (la primera vez tarda 1 o 2 minutos)' -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { Write-Host 'Falló npm install. Envíale el error a Claude.' -ForegroundColor Red; exit 1 }

Write-Host ''
Write-Host 'Recuerda: la API debe estar corriendo en la otra terminal (manage.py runserver).' -ForegroundColor Green
Write-Host 'Tótem: http://localhost:5173/   Registro: /registro   Panel del guía: /admin' -ForegroundColor Green
npm run dev
