"""Hace que los enlaces de los correos apunten a este computador dentro de la red Wi-Fi (para abrirlos en el celular).

    python manage.py usar_red            # FRONTEND_URL=http://<IP de este equipo>:5173
    python manage.py usar_red --local    # vuelve a http://localhost:5173

Hay que reiniciar la API después. Si cambias de red, la IP cambia: vuelve a ejecutarlo.
"""
import socket

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from .obtener_token_gmail import fijar_variable_env


def ip_local() -> str:
    """IP de la interfaz que sale a la red. `connect` en UDP no envía ningún paquete."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.connect(('10.255.255.255', 1))
        return s.getsockname()[0]


class Command(BaseCommand):
    help = 'Apunta FRONTEND_URL (enlaces de los correos) a la IP de este equipo en la red local.'

    def add_arguments(self, parser):
        parser.add_argument('--local', action='store_true', help='Vuelve a http://localhost:5173')
        parser.add_argument('--puerto', type=int, default=5173)

    def handle(self, *args, **o):
        if o['local']:
            host = 'localhost'
        else:
            try:
                host = ip_local()
            except OSError:
                raise CommandError('Este computador no está conectado a ninguna red.')
            if host.startswith('127.'):
                raise CommandError('Este computador no está conectado a ninguna red.')
        url = f'http://{host}:{o["puerto"]}'
        fijar_variable_env(settings.BASE_DIR / '.env', 'FRONTEND_URL', url)
        self.stdout.write(self.style.SUCCESS(f'FRONTEND_URL={url}\nReinicia la API para que lo tome.'))
