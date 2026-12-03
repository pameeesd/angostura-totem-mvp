#!/usr/bin/env bash
# Comando de build en Render (Web Service, raíz: apps/api). Start command:
#   gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 60
set -o errexit
pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate --no-input
