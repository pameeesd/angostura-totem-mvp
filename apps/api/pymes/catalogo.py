"""Carga del catálogo oficial de pymes (Excel de SCRUM-23) a la base de datos.

Fuente: angosturadelbiobio.cl (datos autorizados por Colbún) y el mural del Centro de Visitantes. El catálogo
no trae RUT, correo, horarios ni precios: las fichas quedan sin ellos («Atención previa reserva», «Consultar
precios») y el RUT se da por revisado porque la fuente es oficial (se deja constancia en el historial).

Reglas de publicación:
- «Coordenada candidata» sin advertencias en Observaciones → PUBLICADA (aparece en el tótem).
- Coordenada aproximada o dudosa, o con advertencias («confirmar», «revisar», «fuera»…) → PENDIENTE.
- Sin coordenada → se busca por la dirección (pymes/geocodificar.py). Si se encuentra, PENDIENTE con ubicación
  aproximada; si no, PENDIENTE «sin ubicar». En ambos casos el guía valida antes de publicar.
- Fuera de Santa Bárbara y Quilaco, o comuna por confirmar → PENDIENTE (no se puede aprobar, RN-03).
"""
import re
import unicodedata
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal

from django.db import transaction

from . import geocodificar
from .constantes import COMUNAS_VALIDAS, Estado, OrigenUbicacion, dentro_del_bbox, normalizar_red, telefono_valido
from .models import Pyme
from .servicios import registrar

HOJA = 'Catálogo'
AUTOR = 'Carga del catálogo oficial'

# Categoría del catálogo → (categoría del tótem, rubro del formulario)
CATEGORIAS = {
    'alojamiento': ('alojamientos', 'aloj'),
    'restaurante': ('restaurantes', 'gastro'),
    'productos artesanales': ('artesania', 'artesania'),
    'turismo aventura': ('aventura', 'aventura'),
    'viajes y tours': ('aventura', 'aventura'),  # el tótem no tiene «Viajes y tours»
    'relajo y salud': ('relajo', 'relajo'),
}

ESTADOS_CON_COORDENADA = {'coordenada candidata', 'confirmada en mapa', 'coordenada aproximada', 'coordenada dudosa'}
ESTADOS_PUBLICABLES = {'coordenada candidata', 'confirmada en mapa'}
ADVERTENCIAS = ('confirmar', 'revisar', 'fuera', 'descartado', 'distinta', 'no esta en el sitio oficial')


def _norm(s) -> str:
    s = unicodedata.normalize('NFKD', str(s or '')).encode('ascii', 'ignore').decode()
    return ' '.join(s.lower().split())


def _texto(v) -> str:
    v = '' if v is None else str(v).strip()
    return '' if v in ('—', '-', '–') else v


def telefonos(texto: str) -> list[str]:
    """«+56 9 7177 2060 / +56 9 9822 7013» o formatos antiguos («76931164», «43 197 4198», «cel. 9689 3187»)
    → lista en formato +56 9 1234 5678 / +56 43 123 4567. Los que no se puedan interpretar se omiten."""
    out = []
    for parte in re.split(r'[/;]', texto or ''):
        d = re.sub(r'\D', '', re.sub(r'\(.*?\)', '', parte))
        if d.startswith('56'):
            d = d[2:]
        if len(d) == 8 and d[0] in '56789':  # celular antiguo de 8 dígitos: se antepone el 9
            d = '9' + d
        if len(d) != 9:
            continue
        num = f'+56 9 {d[1:5]} {d[5:]}' if d[0] == '9' else f'+56 {d[:2]} {d[2:5]} {d[5:]}'
        if telefono_valido(num) and num not in out:
            out.append(num)
    return out


def canales(texto: str) -> list[str]:
    """Íconos de redes que muestra el tótem a partir de «instagram.com/…; facebook.com/…; sitio.cl»."""
    r = []
    for parte in re.split(r'[;,\s]+', (texto or '').lower()):
        if not parte or parte in ('—', '-'):
            continue
        c = 'ig' if ('instagram' in parte or parte.startswith('@')) else 'fb' if 'facebook' in parte else 'web'
        if c not in r:
            r.append(c)
    return r


def enlaces(texto: str) -> dict[str, str]:
    """«instagram.com/x; facebook.com/y; sitio.cl» → {'ig': 'https://www.instagram.com/x', 'fb': …, 'web': …}.
    Si una red aparece dos veces se queda la primera; lo que no se pueda interpretar se omite."""
    r = {}
    for parte in re.split(r'[;,\s]+', texto or ''):
        p = parte.strip()
        if not p or p in ('—', '-', '–'):
            continue
        low = p.lower()
        tipo = 'ig' if ('instagram' in low or low.startswith('@')) else 'fb' if ('facebook' in low or 'fb.com' in low) else 'web'
        if tipo in r:
            continue
        try:
            r[tipo] = normalizar_red(tipo, p)
        except ValueError:
            continue
    return r


def _descripcion(servicios: str) -> str:
    s = servicios.strip()
    if s and s[-1] not in '.!?':
        s += '.'
    return s[:1].upper() + s[1:]


def _decimal(v) -> Decimal | None:
    try:
        return Decimal(str(v)).quantize(Decimal('0.000001'))
    except Exception:  # noqa: BLE001 — celda vacía o texto
        return None


@dataclass
class Fila:
    ref: str
    nombre: str
    categoria: str
    rubro: str
    comuna: str
    direccion: str
    referencia: str
    telefonos: list[str]
    canales: list[str]
    descripcion: str
    estado_ubicacion: str
    origen_coordenada: str
    lat: Decimal | None
    lng: Decimal | None
    fuente: str
    url: str
    fecha: str
    observaciones: str
    avisos: list[str] = field(default_factory=list)  # problemas al interpretar la fila
    enlaces: dict[str, str] = field(default_factory=dict)  # direcciones de sus redes y sitio web


def leer(ruta) -> list[Fila]:
    import openpyxl  # solo se necesita para cargar el catálogo

    wb = openpyxl.load_workbook(ruta, read_only=True, data_only=True)
    if HOJA not in wb.sheetnames:
        raise ValueError(f'El archivo no tiene la hoja «{HOJA}». Hojas: {", ".join(wb.sheetnames)}')
    filas = wb[HOJA].iter_rows(values_only=True)
    cab = [_texto(c) for c in next(filas)]
    out = []
    for valores in filas:
        d = dict(zip(cab, valores))
        ref = _texto(d.get('ID'))
        if not ref:
            continue
        cat_txt = _texto(d.get('Categoría'))
        categoria, rubro = CATEGORIAS.get(_norm(cat_txt), (None, None))
        tel_txt = _texto(d.get('Teléfono / WhatsApp'))
        fecha = d.get('Fecha de extracción')
        f = Fila(
            ref=ref,
            nombre=_texto(d.get('Nombre')),
            categoria=categoria,
            rubro=rubro,
            comuna=_texto(d.get('Comuna')),
            direccion=_texto(d.get('Dirección')),
            referencia=_texto(d.get('Referencia de acceso rural')),
            telefonos=telefonos(tel_txt),
            canales=canales(_texto(d.get('Web / redes'))),
            enlaces=enlaces(_texto(d.get('Web / redes'))),
            descripcion=_descripcion(_texto(d.get('Servicios / productos'))),
            estado_ubicacion=_texto(d.get('Estado de la ubicación')),
            origen_coordenada=_texto(d.get('Origen de la coordenada')),
            lat=_decimal(d.get('Latitud')),
            lng=_decimal(d.get('Longitud')),
            fuente=_texto(d.get('Fuente')),
            url=_texto(d.get('URL / evidencia')),
            fecha=fecha.date().isoformat() if isinstance(fecha, datetime) else fecha.isoformat()
            if isinstance(fecha, date) else _texto(fecha),
            observaciones=_texto(d.get('Observaciones')),
        )
        if not categoria:
            f.avisos.append(f'categoría «{cat_txt}» desconocida')
        if not f.telefonos:
            f.avisos.append(f'teléfono «{tel_txt}» no reconocido')
        out.append(f)
    return out


@dataclass
class Plan:
    """Lo que se hará con una fila (se calcula igual en el modo de prueba y al aplicar)."""

    fila: Fila
    estado: str
    origen: str
    lat: Decimal | None
    lng: Decimal | None
    detalle: str
    motivos: list[str]
    existente: bool = False


def planificar(f: Fila, geocodificar_faltantes: bool = True) -> Plan:
    motivos = []
    territorio_ok = f.comuna in COMUNAS_VALIDAS
    if not territorio_ok:
        motivos.append(f'comuna «{f.comuna}» por confirmar')
    estado_ub = _norm(f.estado_ubicacion)
    tiene_coord = (
        estado_ub in ESTADOS_CON_COORDENADA and f.lat is not None and f.lng is not None
        and dentro_del_bbox(float(f.lat), float(f.lng))
    )
    if tiene_coord:
        origen, lat, lng = OrigenUbicacion.CATALOGO, f.lat, f.lng
        detalle = f'{f.estado_ubicacion}: {f.origen_coordenada}'[:200]
        if estado_ub not in ESTADOS_PUBLICABLES:
            motivos.append(f'ubicación «{f.estado_ubicacion.lower()}»')
    else:
        lat = lng = None
        r = geocodificar.buscar(f.direccion, f.comuna if territorio_ok else '', f.referencia) \
            if geocodificar_faltantes else None
        if r:
            origen, lat, lng, detalle = OrigenUbicacion.GEOCODIFICADA, Decimal(str(r.lat)), Decimal(str(r.lng)), r.detalle
            motivos.append('ubicación aproximada (buscada por la dirección)')
        else:
            origen, detalle = OrigenUbicacion.SIN_UBICAR, 'No se encontró la dirección en MapTiler ni en OpenStreetMap.'
            motivos.append('sin ubicar')
    obs = _norm(f.observaciones)
    if any(a in obs for a in ADVERTENCIAS):
        motivos.append('el catálogo pide confirmar datos')
    if not f.categoria or not f.telefonos or not f.descripcion:
        motivos.append('faltan datos: ' + ', '.join(f.avisos or ['descripción']))
    estado = Estado.PENDIENTE if motivos else Estado.PUBLICADA
    return Plan(f, estado, origen, lat, lng, detalle, motivos)


def aplicar(plan: Plan) -> Pyme:
    f = plan.fila
    publicada = plan.estado == Estado.PUBLICADA
    with transaction.atomic():
        p = Pyme.objects.create(
            estado=plan.estado,
            nombre=f.nombre[:120],
            rubro=f.rubro or 'exp',
            categoria_id=f.categoria,
            rut='',
            email='',
            telefono=f.telefonos[0] if f.telefonos else '',
            canales_extra=f.canales,
            enlaces=f.enlaces,
            previa_reserva=True,  # sin horario en el catálogo → «Atención previa reserva» (DEC-30)
            direccion=f.direccion[:300],
            comuna=f.comuna,
            lat=plan.lat,
            lng=plan.lng,
            ubicacion_origen=plan.origen,
            ubicacion_detalle=plan.detalle,
            ref_catalogo=f.ref,
            descripcion_es=f.descripcion,
            rut_verificado=True,  # fuente oficial: no hay RUT que revisar (queda en el historial)
            ubicacion_verificada=publicada,
        )
        partes = [
            f'Ficha {f.ref} del catálogo oficial ({f.fuente}, extraída el {f.fecha}). Evidencia: {f.url}.',
            'Sin RUT ni correo en la fuente: el RUT se da por revisado (fuente oficial autorizada por Colbún) y la '
            'ficha no recibe correos.',
            f'Ubicación: {p.get_ubicacion_origen_display().lower()}. {plan.detalle}',
        ]
        if len(f.telefonos) > 1:
            partes.append('Otros teléfonos de la fuente: ' + ', '.join(f.telefonos[1:]) + '.')
        if f.referencia:
            partes.append(f'Referencia de acceso: {f.referencia}.')
        if f.observaciones:
            partes.append(f'Observaciones del catálogo: {f.observaciones}')
        if plan.motivos:
            partes.append('Queda pendiente por: ' + '; '.join(plan.motivos) + '.')
        registrar(p, None, 'Publicada desde el catálogo oficial' if publicada else 'Cargada desde el catálogo oficial',
                  ' '.join(partes))
        p.auditoria.filter(autor='Sistema').update(autor=AUTOR)
    return p


def actualizar_redes(filas: list[Fila], aplicar: bool) -> list[tuple[Pyme, dict[str, str]]]:
    """Trae las redes del catálogo a las fichas que ya están cargadas y todavía no las tienen.

    No pisa lo que ya exista (por ejemplo lo que el negocio escribió en el formulario). Con `aplicar=False`
    solo informa qué cambiaría."""
    cambios = []
    for f in filas:
        if not f.enlaces:
            continue
        p = Pyme.objects.filter(ref_catalogo=f.ref).first()
        if not p:
            continue
        nuevos = {k: v for k, v in f.enlaces.items() if not (p.enlaces or {}).get(k)}
        if not nuevos:
            continue
        cambios.append((p, nuevos))
        if aplicar:
            with transaction.atomic():
                p.enlaces = {**(p.enlaces or {}), **nuevos}
                p.canales_extra = [*(c for c in p.canales_extra or [] if c not in nuevos), *nuevos]
                p.save(update_fields=['enlaces', 'canales_extra', 'actualizada'])
                accion = 'Redes importadas del catálogo oficial'
                registrar(p, None, accion, ', '.join(f'{k}: {u}' for k, u in nuevos.items()))
                p.auditoria.filter(autor='Sistema', accion=accion).update(autor=AUTOR)
    return cambios
