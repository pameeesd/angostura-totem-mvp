"""Comprueba Supabase Storage: sube una imagen mínima y la vuelve a leer por su dirección pública."""
import base64
import uuid
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from pymes import almacen

# PNG de 1×1 píxel
PIXEL = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')


class Command(BaseCommand):
    help = 'Sube una imagen de prueba a Supabase Storage y verifica que se pueda ver.'

    def handle(self, *args, **opciones):
        if not (settings.SUPABASE_URL and settings.SUPABASE_SERVICE_KEY):
            raise CommandError('Faltan SUPABASE_URL y SUPABASE_SERVICE_KEY en apps/api/.env')
        ruta = f'prueba-{uuid.uuid4().hex}.png'
        try:
            almacen.guardar(ruta, PIXEL, 'image/png')
        except almacen.AlmacenError as e:
            raise CommandError(f'{e} Revisa la URL, la clave y que exista el bucket «{settings.SUPABASE_BUCKET}» '
                               '(el motivo exacto aparece arriba).')
        direccion = almacen.url('supabase', ruta)
        try:
            with urlopen(direccion, timeout=30) as r:
                ok = r.read() == PIXEL
        except (HTTPError, URLError, TimeoutError) as e:
            raise CommandError(f'La foto se subió, pero no se puede ver ({e}). ¿El bucket está marcado como público?')
        if not ok:
            raise CommandError('La foto se subió, pero el contenido leído no coincide.')
        self.stdout.write(self.style.SUCCESS(f'Listo: Supabase Storage funciona.\n{direccion}'))
        self.stdout.write(f'Puedes borrar el archivo {ruta} desde el panel de Supabase.')
