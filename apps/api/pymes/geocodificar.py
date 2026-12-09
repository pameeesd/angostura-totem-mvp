"""Búsqueda de coordenadas a partir de una dirección escrita (geocodificación), para el catálogo oficial.

Orden: MapTiler (misma empresa que el mapa; clave de servidor `MAPTILER_KEY`) y, si no encuentra nada,
Nominatim de OpenStreetMap (gratis, sin clave, máximo 1 consulta por segundo; uso por lotes pequeños, sin
autocompletado: https://operations.osmfoundation.org/policies/nominatim/).

Solo se aceptan resultados dentro de Santa Bárbara y Quilaco (BBOX). Un resultado que solo encuentra la
comuna o la región se descarta: dejaría el pin en el centro del pueblo, que es justo el error que el
catálogo marcó como «Sin coordenada válida». Toda coordenada obtenida aquí es APROXIMADA: el guía debe
validarla antes de publicar.
"""
import json
import logging
import time
import unicodedata
from dataclasses import dataclass
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

from django.conf import settings

from .constantes import BBOX, dentro_del_bbox

log = logging.getLogger(__name__)

TIMEOUT = 10
USER_AGENT = 'TotemAngostura/1.0 (carga del catalogo de pymes)'

# Tipos de resultado demasiado amplios: dejarían el pin en el centro de la comuna o de la región
TIPOS_AMPLIOS = {
    'country', 'region', 'subregion', 'county', 'municipality', 'joint_municipality', 'joint_submunicipality',
    'municipal_district', 'postal_code', 'state', 'province', 'administrative', 'city', 'town',
}


@dataclass
class Resultado:
    lat: float
    lng: float
    etiqueta: str  # lo que encontró el servicio, p. ej. «Manuel Rodríguez 335, Santa Bárbara»
    fuente: str    # 'MapTiler' o 'OpenStreetMap'
    tipo: str      # tipo de lugar encontrado (address, road, poi, locality…)

    @property
    def detalle(self) -> str:
        return f'{self.fuente} ({self.tipo}): «{self.etiqueta}»'[:200]


def _norm(s: str) -> str:
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode()
    return ' '.join(s.lower().split())


def _get_json(url: str):
    req = Request(url, headers={'User-Agent': USER_AGENT, 'Accept': 'application/json'})
    with urlopen(req, timeout=TIMEOUT) as r:  # noqa: S310 — URL fija de un servicio conocido
        return json.loads(r.read().decode('utf-8'))


def _es_solo_la_comuna(nombre: str, comuna: str) -> bool:
    n = _norm(nombre)
    return bool(comuna) and n in (_norm(comuna), _norm(f'{comuna}, Chile'))


def maptiler(direccion: str, comuna: str) -> Resultado | None:
    key = getattr(settings, 'MAPTILER_KEY', '')
    if not key:
        return None
    q = quote(f'{direccion}, {comuna}, Biobío, Chile', safe='')
    params = urlencode({
        'key': key, 'country': 'cl', 'language': 'es', 'limit': 5, 'bbox': ','.join(str(x) for x in BBOX),
    })
    data = _get_json(f'https://api.maptiler.com/geocoding/{q}.json?{params}')
    for f in data.get('features') or []:
        tipos = set(f.get('place_type') or [])
        lng, lat = (f.get('center') or [None, None])[:2]
        if lat is None or not dentro_del_bbox(lat, lng) or tipos & TIPOS_AMPLIOS:
            continue
        if _es_solo_la_comuna(f.get('text', ''), comuna):
            continue
        tipo = next(iter(tipos), 'lugar')
        return Resultado(round(lat, 6), round(lng, 6), f.get('place_name') or f.get('text', ''), 'MapTiler', tipo)
    return None


_ultima_nominatim = 0.0


def nominatim(direccion: str, comuna: str) -> Resultado | None:
    global _ultima_nominatim
    espera = 1.1 - (time.monotonic() - _ultima_nominatim)  # política de uso: 1 consulta por segundo
    if espera > 0:
        time.sleep(espera)
    params = urlencode({
        'q': f'{direccion}, {comuna}, Chile', 'format': 'jsonv2', 'countrycodes': 'cl', 'limit': 5,
        'viewbox': ','.join(str(x) for x in BBOX), 'bounded': 1, 'accept-language': 'es',
    })
    try:
        data = _get_json(f'https://nominatim.openstreetmap.org/search?{params}')
    finally:
        _ultima_nominatim = time.monotonic()
    for f in data or []:
        lat, lng = float(f['lat']), float(f['lon'])
        tipo = f.get('addresstype') or f.get('type') or 'lugar'
        if not dentro_del_bbox(lat, lng) or tipo in TIPOS_AMPLIOS or f.get('category') == 'boundary':
            continue
        if _es_solo_la_comuna(f.get('name', ''), comuna):
            continue
        return Resultado(round(lat, 6), round(lng, 6), f.get('display_name', ''), 'OpenStreetMap', tipo)
    return None


def _variantes(direccion: str, referencia: str) -> list[str]:
    """Dirección tal cual, sin «s/n», y la referencia rural (p. ej. «Villa Loncopangue, sector Loncopangue»)."""
    out = []
    for v in (direccion, direccion.replace('s/n', '').replace('S/N', ''), referencia):
        v = ' '.join((v or '').replace(' ,', ',').split()).strip(' ,')
        if v and _norm(v) not in {_norm(x) for x in out} and not _norm(v).startswith('urbano'):
            out.append(v)
    return out


def buscar(direccion: str, comuna: str, referencia: str = '') -> Resultado | None:
    """Primer resultado útil probando cada variante en MapTiler y luego en OpenStreetMap. None si no hay."""
    for proveedor in (maptiler, nominatim):
        for texto in _variantes(direccion, referencia):
            try:
                r = proveedor(texto, comuna)
            except (HTTPError, URLError, TimeoutError, ValueError, KeyError) as e:
                log.warning('Geocodificación con %s falló para «%s»: %s', proveedor.__name__, texto, e)
                break  # este proveedor no responde: se pasa al siguiente
            if r:
                return r
    return None
