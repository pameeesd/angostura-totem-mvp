"""Dónde viven los archivos de las fotos.

- Con `SUPABASE_URL` y `SUPABASE_SERVICE_KEY`: bucket público de Supabase Storage (producción).
- Sin ellas y con `FOTOS_LOCALES` (desarrollo): carpeta `media/` de la API.
- En otro caso no se guarda nada: Render borra el disco en cada despliegue y las fotos se perderían.

La clave de servicio solo la usa el servidor; nunca llega al navegador.
"""
import logging
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings

log = logging.getLogger(__name__)


class AlmacenError(Exception):
    """No se pudo guardar el archivo (→ HTTP 503)."""


def _supabase() -> bool:
    return bool(settings.SUPABASE_URL and settings.SUPABASE_SERVICE_KEY)


def guardar(ruta: str, datos: bytes, tipo: str) -> str:
    """Guarda el archivo y devuelve el nombre del almacén usado ('supabase' o 'local')."""
    if _supabase():
        clave = settings.SUPABASE_SERVICE_KEY
        cabeceras = {'apikey': clave, 'Content-Type': tipo, 'Cache-Control': 'max-age=31536000'}
        if clave.startswith('eyJ'):  # las claves antiguas (JWT) van además como Bearer; las «sb_secret_…» no
            cabeceras['Authorization'] = f'Bearer {clave}'
        url = f'{settings.SUPABASE_URL}/storage/v1/object/{settings.SUPABASE_BUCKET}/{ruta}'
        try:
            with urlopen(Request(url, data=datos, headers=cabeceras, method='POST'), timeout=30):
                pass
        except HTTPError as e:
            log.error('Supabase Storage respondió %s: %s', e.code, e.read()[:300])
            raise AlmacenError('No se pudo guardar la foto.') from e
        except (URLError, TimeoutError) as e:
            log.error('Sin conexión con Supabase Storage: %s', e)
            raise AlmacenError('No se pudo guardar la foto.') from e
        return 'supabase'
    if settings.FOTOS_LOCALES:
        destino = Path(settings.MEDIA_ROOT) / ruta
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_bytes(datos)
        return 'local'
    log.error('Fotos: faltan SUPABASE_URL y SUPABASE_SERVICE_KEY')
    raise AlmacenError('El almacenamiento de fotos no está configurado.')


def url(almacen: str, ruta: str) -> str:
    if almacen == 'supabase':
        return f'{settings.SUPABASE_URL}/storage/v1/object/public/{settings.SUPABASE_BUCKET}/{ruta}'
    return f'{settings.MEDIA_URL}{ruta}'


def tipo_de_imagen(datos: bytes) -> tuple[str, str] | None:
    """(extensión, content-type) según los primeros bytes. No se confía en el nombre ni en lo que diga el navegador."""
    if datos.startswith(b'\xff\xd8\xff'):
        return 'jpg', 'image/jpeg'
    if datos.startswith(b'\x89PNG\r\n\x1a\n'):
        return 'png', 'image/png'
    if datos[:4] == b'RIFF' and datos[8:12] == b'WEBP':
        return 'webp', 'image/webp'
    return None
