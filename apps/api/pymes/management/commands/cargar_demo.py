from django.core.management.base import BaseCommand

from pymes.demo import cargar_demo


class Command(BaseCommand):
    help = 'Carga las fichas y solicitudes FICTICIAS de demostración.'

    def add_arguments(self, parser):
        parser.add_argument('--reset', action='store_true', help='Borra TODAS las pymes antes de cargar.')

    def handle(self, *args, reset=False, **opts):
        n = cargar_demo(reset=reset)
        self.stdout.write(self.style.SUCCESS(f'Listo: {n} pymes en la base de datos.'))
