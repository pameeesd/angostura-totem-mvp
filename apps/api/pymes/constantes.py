"""Vocabulario común del sistema: estados, rubros, días, categorías y validación de RUT.

Los códigos coinciden con los que ya usa el frontend (`apps/web/src/registro/types.ts`,
`apps/web/src/data/categories.ts` y `apps/web/src/admin/data.ts`), para no tener que traducirlos.
"""
import re

from django.db import models


class Estado(models.TextChoices):
    """Ciclo de vida de una ficha (RN-06). Solo PUBLICADA es visible en el tótem (RF-10)."""

    PENDIENTE = 'PENDIENTE', 'Pendiente'
    OBSERVADA = 'OBSERVADA', 'Observada'
    PUBLICADA = 'PUBLICADA', 'Publicada'
    RECHAZADA = 'RECHAZADA', 'Rechazada'
    INACTIVA = 'INACTIVA', 'Inactiva'


EN_REVISION = (Estado.PENDIENTE, Estado.OBSERVADA)


class OrigenUbicacion(models.TextChoices):
    """De dónde salió el punto del mapa. Solo «formulario» lo confirmó la propia pyme (RF-11)."""

    FORMULARIO = 'formulario', 'Confirmada por quien registra'
    CATALOGO = 'catalogo', 'Tomada del catálogo oficial'
    GEOCODIFICADA = 'geocodificada', 'Buscada por la dirección (aproximada)'
    GUIA = 'guia', 'Fijada por el guía'
    SIN_UBICAR = 'sin_ubicar', 'Sin ubicar'


class Rubro(models.TextChoices):
    """Rubros del formulario de registro (`RubroId` en el frontend)."""

    ALOJ = 'aloj', 'Alojamiento'
    GASTRO = 'gastro', 'Gastronomía'
    EXP = 'exp', 'Experiencias y productos locales'
    AVENTURA = 'aventura', 'Turismo aventura'
    RELAJO = 'relajo', 'Relajo y salud'
    ARTESANIA = 'artesania', 'Artesanía'
    PATRIMONIO = 'patrimonio', 'Patrimonio y naturaleza'


class Dias(models.TextChoices):
    """Días de atención del formulario (`DaysId` en el frontend)."""

    MAR_DOM = 'tue-sun', 'Martes a domingo'
    TODOS = 'all', 'Todos los días'
    LUN_VIE = 'mon-fri', 'Lunes a viernes'
    SAB_DOM = 'sat-sun', 'Sábado y domingo'


# Texto corto para la ficha del tótem (es / en)
DIAS_CORTO = {
    Dias.MAR_DOM: ('Mar a dom', 'Tue–Sun'),
    Dias.TODOS: ('Todos los días', 'Daily'),
    Dias.LUN_VIE: ('Lun a vie', 'Mon–Fri'),
    Dias.SAB_DOM: ('Sáb y dom', 'Sat–Sun'),
}


# Categorías del tótem (slug = `CatId` del frontend). Se crean solas después de `migrate`.
CATEGORIAS = [
    # slug, nombre_es, nombre_en
    ('alojamientos', 'Alojamientos', 'Lodging'),
    ('naturaleza', 'Atractivos naturales', 'Natural attractions'),
    ('artesania', 'Productos artesanales', 'Handicrafts'),
    ('relajo', 'Relajo y salud', 'Relaxation & wellness'),
    ('restaurantes', 'Restaurantes', 'Restaurants'),
    ('aventura', 'Turismo aventura', 'Adventure tourism'),
    ('patrimonio', 'Atractivos patrimoniales', 'Heritage sites'),
]

# Categoría que se propone al guía según el rubro declarado. `exp` no tiene equivalente directo:
# el guía la elige al aprobar.
RUBRO_A_CATEGORIA = {
    Rubro.ALOJ: 'alojamientos',
    Rubro.GASTRO: 'restaurantes',
    Rubro.EXP: None,
    Rubro.AVENTURA: 'aventura',
    Rubro.RELAJO: 'relajo',
    Rubro.ARTESANIA: 'artesania',
    Rubro.PATRIMONIO: 'patrimonio',
}


# Territorio admitido (RN-03 / DEC-23). Códigos del formulario → nombre guardado.
COMUNAS = {'sb': 'Santa Bárbara', 'q': 'Quilaco'}
COMUNAS_VALIDAS = tuple(COMUNAS.values())

# Límites aproximados de Santa Bárbara y Quilaco con margen (mismo BBOX que el formulario):
# lng mín, lat mín, lng máx, lat máx
BBOX = (-72.3, -38.2, -71.4, -37.4)


def dentro_del_bbox(lat: float, lng: float) -> bool:
    return BBOX[0] <= lng <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]


# --- RUT (módulo 11), igual que apps/web/src/registro/validation.ts ---

def _limpiar_rut(v: str) -> str:
    return re.sub(r'[^0-9kK]', '', v or '').upper()


def rut_dv(cuerpo: str) -> str:
    suma, mul = 0, 2
    for d in reversed(cuerpo):
        suma += int(d) * mul
        mul = 2 if mul == 7 else mul + 1
    r = 11 - (suma % 11)
    return '0' if r == 11 else 'K' if r == 10 else str(r)


def rut_valido(v: str) -> bool:
    c = _limpiar_rut(v)
    if not (8 <= len(c) <= 9) or not re.fullmatch(r'\d+[0-9K]', c):
        return False
    return rut_dv(c[:-1]) == c[-1]


def formatear_rut(v: str) -> str:
    """76543210-3 → 76.543.210-3"""
    c = _limpiar_rut(v)
    if len(c) < 2:
        return c
    cuerpo = f'{int(c[:-1]):,}'.replace(',', '.')
    return f'{cuerpo}-{c[-1]}'


TELEFONO_RE = re.compile(r'^\+\d{10,13}$')


def telefono_valido(v: str) -> bool:
    """Con código de país: + y 10 a 13 dígitos (igual que el formulario)."""
    return bool(TELEFONO_RE.fullmatch(re.sub(r'[\s()-]', '', v or '')))


def precio_clp(v) -> int | None:
    """Acepta 6500, '6.500' o '$ 6.500'. Devuelve None si no es un entero positivo."""
    if isinstance(v, bool):
        return None
    if isinstance(v, int):
        return v if v > 0 else None
    d = re.sub(r'[$\s.]', '', str(v or ''))
    if not d.isdigit():
        return None
    n = int(d)
    return n if n > 0 else None


# Fotos de las ofertas
FOTO_MAX_BYTES = 5 * 1024 * 1024
FOTOS_POR_OFERTA = 5


# Redes y sitio web públicos de la ficha (todas opcionales)
REDES = ('ig', 'fb', 'web')
_HOSTS_RED = {'ig': ('instagram.com',), 'fb': ('facebook.com', 'fb.com', 'fb.me')}
_USUARIO_IG = re.compile(r'^@?([A-Za-z0-9._]{1,30})$')
_USUARIO_FB = re.compile(r'^@?([A-Za-z0-9.\-]{2,60})$')
_HOST_RE = re.compile(r'^([a-z0-9-]+\.)+[a-z]{2,}$')


def normalizar_red(tipo: str, texto: str) -> str:
    """«@tienda», «instagram.com/tienda» o una URL completa → URL https limpia. Vacío → ''.

    Lanza ValueError si no es una dirección válida de esa red (solo http/https; nada de `javascript:` ni similares).
    """
    from urllib.parse import urlsplit

    t = (texto or '').strip()
    if not t:
        return ''
    if tipo == 'ig' and (m := _USUARIO_IG.fullmatch(t)):
        return f'https://www.instagram.com/{m[1]}'
    if tipo == 'fb' and '.' not in t and '/' not in t and (m := _USUARIO_FB.fullmatch(t)):
        return f'https://www.facebook.com/{m[1]}'
    if '://' not in t:
        t = 'https://' + t
    u = urlsplit(t)
    host = (u.hostname or '').lower().removeprefix('www.')
    if u.scheme not in ('http', 'https') or not _HOST_RE.fullmatch(host) or u.username or u.password:
        raise ValueError(t)
    if tipo in _HOSTS_RED and not any(host == h or host.endswith('.' + h) for h in _HOSTS_RED[tipo]):
        raise ValueError(t)
    return f'https://{host}{u.path.rstrip("/")}' + (f'?{u.query}' if u.query and tipo == 'fb' else '')
