# Enciende todo el Tótem Angostura en tu computador: la API (Django) y la web (Vite).
# Uso, desde la carpeta del proyecto:
#   powershell -ExecutionPolicy Bypass -File .\iniciar-todo.ps1
# Para apagar: cierra la ventana de la API y presiona Ctrl + C en esta terminal.

$api = Join-Path $PSScriptRoot 'apps\api'
$web = Join-Path $PSScriptRoot 'apps\web'
$py  = Join-Path $api '.venv\Scripts\python.exe'

if (-not (Test-Path $py)) {
    Write-Host 'Falta instalar la API. Ejecuta primero: powershell -ExecutionPolicy Bypass -File .\configurar-backend.ps1' -ForegroundColor Red
    exit 1
}
if (-not (Test-Path (Join-Path $web 'node_modules'))) {
    Write-Host 'Falta instalar la web. Ejecuta primero: powershell -ExecutionPolicy Bypass -File .\iniciar-frontend.ps1' -ForegroundColor Red
    exit 1
}

# 1. API en una ventana aparte (queda abierta mientras la uses)
Write-Host '==> Encendiendo la API en una ventana nueva (http://127.0.0.1:8000)...' -ForegroundColor Cyan
Start-Process powershell -WorkingDirectory $api -ArgumentList '-NoExit', '-Command', "& '$py' manage.py runserver"

# 2. Abre el navegador cuando la web esté lista
Start-Job -ScriptBlock { Start-Sleep -Seconds 6; Start-Process 'http://localhost:5173/' } | Out-Null

# 3. Web en esta terminal
Write-Host '==> Encendiendo la web...' -ForegroundColor Cyan
Write-Host ''
Write-Host '   Tótem:            http://localhost:5173/' -ForegroundColor Green
Write-Host '   Formulario pymes: http://localhost:5173/registro' -ForegroundColor Green
Write-Host '   Panel del guía:   http://localhost:5173/admin   (guia@angostura.cl)' -ForegroundColor Green
Write-Host ''
Set-Location $web
npm run dev
