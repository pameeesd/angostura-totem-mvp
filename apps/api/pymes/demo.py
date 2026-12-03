"""Datos FICTICIOS de demostración (no son comercios verificados).

Reúne los lugares de ejemplo del tótem (`apps/web/src/data/places.ts`) como fichas publicadas y las
solicitudes de ejemplo del panel (`apps/web/src/admin/data.ts`) en sus distintos estados.
Uso: `python manage.py cargar_demo --reset` o el botón «Restablecer demo» del panel.
"""
from datetime import time, timedelta
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from .constantes import Estado, formatear_rut, rut_dv
from .models import Auditoria, Oferta, Pyme

GUIA = 'Guía (demostración)'


def _rut(cuerpo: str) -> str:
    return formatear_rut(cuerpo + rut_dv(cuerpo))


def _hace(dias: int, hora: int = 10):
    return (timezone.now() - timedelta(days=dias)).replace(hour=hora, minute=15, second=0, microsecond=0)


def _h(s: str | None):
    if not s:
        return None
    hh, mm = s.split(':')
    return time(int(hh), int(mm))


# (nombre, categoría, rubro, comuna, lat, lng, teléfono, whatsapp, canales extra, días, desde, hasta, previa reserva,
#  dirección, descripción es, descripción en, ofertas [(tipo, nombre, precio, duración)])
PUBLICADAS = [
    ('Restaurante Los Robles', 'restaurantes', 'gastro', 'Santa Bárbara', '-37.664000', '-72.030000',
     '+56 9 0000 0001', '', ['ig', 'fb'], 'tue-sun', '12:00', '22:00', False,
     'Calle Los Robles 123, Santa Bárbara',
     'Cocina campesina, cazuelas y asados al palo con productos de la zona.',
     'Country cooking, stews and spit-roasted barbecue with local produce.',
     [('producto', 'Cazuela de vacuno', 9000, ''), ('producto', 'Asado al palo (porción)', 14000, '')]),
    ('Cabañas del Embalse', 'alojamientos', 'aloj', 'Santa Bárbara', '-37.600000', '-71.700000',
     '+56 9 0000 0002', '+56 9 0000 0002', ['email', 'web'], '', None, None, True,
     'Camino al embalse km 4, Santa Bárbara',
     'Cabañas para 4–6 personas con quincho y vista al río Biobío.',
     'Cabins for 4–6 people with barbecue area overlooking the Biobío river.',
     [('servicio', 'Cabaña para 4 personas', 45000, '1 noche'), ('servicio', 'Cabaña para 6 personas', 60000, '1 noche')]),
    ('Kayak Biobío', 'aventura', 'aventura', 'Santa Bárbara', '-37.700000', '-71.850000',
     '', '+56 9 0000 0003', ['ig', 'email'], 'all', '10:00', '17:00', True,
     'Ribera del Biobío s/n, Santa Bárbara',
     'Salidas guiadas en kayak y rafting de baja dificultad. Incluye equipo de seguridad.',
     'Guided kayak and easy rafting trips. Safety gear included.',
     [('servicio', 'Kayak guiado', 25000, '90 minutos'), ('servicio', 'Rafting de baja dificultad', 35000, '150 minutos')]),
    ('Artesanía Mapuche', 'artesania', 'artesania', 'Quilaco', '-37.850000', '-71.790000',
     '+56 9 0000 0004', '', ['ig'], 'mon-fri', '10:00', '19:00', False,
     'Feria artesanal, local 5, Quilaco',
     'Tejidos en telar, cestería y platería hechos por artesanas de la zona.',
     'Loom weaving, basketry and silverwork by local artisans.',
     [('producto', 'Canasto de cestería', 12000, ''), ('producto', 'Aros de platería', 5000, '')]),
    ('Mirador Angostura', 'naturaleza', 'patrimonio', 'Quilaco', '-38.100000', '-71.550000',
     '', '', [], 'all', '08:00', '20:00', False,
     'Sendero del mirador, Quilaco',
     'Punto panorámico sobre el cañón del río, con sendero señalizado. Ideal para fotografía.',
     'Panoramic viewpoint over the river canyon with a marked trail. Great for photos.',
     []),
    ('Café del Valle', 'restaurantes', 'gastro', 'Quilaco', '-37.750000', '-71.880000',
     '+56 9 0000 0006', '', ['ig', 'fb'], 'all', '09:00', '19:00', False,
     'Plaza de Quilaco, local 2',
     'Café de grano, kuchenes caseros y productos locales.',
     'Specialty coffee, homemade kuchen and local products.',
     [('producto', 'Café de grano', 3500, ''), ('producto', 'Kuchen casero', 4000, '')]),
    ('Termas del Bosque', 'relajo', 'relajo', 'Santa Bárbara', '-37.620000', '-71.775000',
     '', '+56 9 0000 0007', ['email', 'web'], '', None, None, True,
     'Camino interior km 9, Santa Bárbara',
     'Tinajas calientes y masajes entre robles nativos.',
     'Hot tubs and massages among native oak trees.',
     [('servicio', 'Tinaja caliente', 18000, '90 minutos'), ('servicio', 'Masaje de relajación', 25000, '60 minutos')]),
    ('Capilla Histórica', 'patrimonio', 'patrimonio', 'Santa Bárbara', '-37.750000', '-71.689000',
     '', '', ['fb'], 'sat-sun', '10:00', '17:00', False,
     'Calle Principal s/n, Santa Bárbara',
     'Capilla de madera de principios del siglo XX, monumento de la comunidad.',
     'Early 20th-century wooden chapel, a community landmark.',
     []),
]


def _crear(estado, creada, nombre, rubro, comuna, lat, lng, telefono, whatsapp, dias, desde, hasta, reserva,
           direccion, desc_es, ofertas, rut_cuerpo, email, categoria=None, desc_en='', canales=(),
           rut_ok=False, ubic_ok=False, observacion='', rechazo='', definitivo=False):
    p = Pyme.objects.create(
        estado=estado, creada=creada, nombre=nombre, rubro=rubro, categoria_id=categoria, rut=_rut(rut_cuerpo),
        email=email, telefono=telefono, whatsapp=whatsapp, canales_extra=list(canales),
        dias=dias, hora_desde=_h(desde), hora_hasta=_h(hasta), previa_reserva=reserva,
        direccion=direccion, comuna=comuna, lat=Decimal(lat), lng=Decimal(lng),
        descripcion_es=desc_es, descripcion_en=desc_en, rut_verificado=rut_ok, ubicacion_verificada=ubic_ok,
        observacion=observacion, motivo_rechazo=rechazo, rechazo_definitivo=definitivo,
    )
    Oferta.objects.bulk_create([
        Oferta(pyme=p, orden=i, tipo=t, nombre=n, precio_clp=pr, duracion=d) for i, (t, n, pr, d) in enumerate(ofertas)
    ])
    return p


def _log(p, dias, accion, detalle='', autor='Sistema'):
    Auditoria.objects.create(pyme=p, fecha=_hace(dias), autor=autor, accion=accion, detalle=detalle)


@transaction.atomic
def cargar_demo(reset: bool = False) -> int:
    if reset:
        Pyme.objects.all().delete()

    # Fichas publicadas (las que hoy muestra el tótem)
    for i, (nombre, cat, rubro, comuna, lat, lng, tel, wsp, canales, dias, desde, hasta, reserva,
            direccion, es, en, ofertas) in enumerate(PUBLICADAS):
        p = _crear(Estado.PUBLICADA, _hace(40 - i), nombre, rubro, comuna, lat, lng, tel, wsp, dias, desde, hasta,
                   reserva, direccion, es, ofertas, str(76100100 + i * 1111), f'contacto{i + 1}@demo.example',
                   categoria=cat, desc_en=en, canales=canales, rut_ok=True, ubic_ok=True)
        _log(p, 40 - i, 'Solicitud recibida', 'Estado inicial: Pendiente')
        _log(p, 38 - i, 'Aprobada y publicada', 'RUT revisado en el SII y ubicación validada.', GUIA)

    # Solicitudes en revisión y cerradas (las del panel)
    p = _crear(Estado.PENDIENTE, _hace(1, 9), 'Ribera Nativa', 'exp', 'Quilaco', '-37.684000', '-71.955000',
               '+56 9 6123 4567', '+56 9 6123 4567', 'tue-sun', '10:00', '18:00', True,
               'Camino a Rucalhue, km 3, sector rural. Acceso junto al letrero de Ribera Nativa.',
               'En Ribera Nativa compartimos sabores del bosque y caminatas interpretativas en Quilaco, junto al '
               'Biobío. Te esperamos con miel, mermeladas y experiencias de naturaleza con reserva previa.',
               [('producto', 'Miel de bosque nativo · 500 g', 6500, ''),
                ('producto', 'Mermelada de murta · 250 g', 4500, ''),
                ('servicio', 'Caminata interpretativa', 18000, '120 minutos')],
               '76543210', 'contacto@riberanativa.example')
    _log(p, 1, 'Solicitud recibida', 'Estado inicial: Pendiente')

    p = _crear(Estado.PENDIENTE, _hace(0, 8), 'Cabañas Los Coihues', 'aloj', 'Santa Bárbara', '-37.628000',
               '-71.742000', '+56 9 7000 1122', '', '', None, None, True,
               'Ruta Q-61, km 9, sector Los Coihues, frente al puente.',
               'Cabañas con quincho y vista al río, a pasos del embalse.',
               [('servicio', 'Cabaña para 4 personas (por noche)', 55000, '1 noche'),
                ('servicio', 'Cabaña para 6 personas (por noche)', 75000, '1 noche'),
                ('producto', 'Desayuno campesino', 6000, '')],
               '77123456', 'reservas@loscoihues.example')
    _log(p, 0, 'Solicitud recibida', 'Estado inicial: Pendiente')

    p = _crear(Estado.PENDIENTE, _hace(4, 16), 'Almacén Doña Rosa', 'gastro', 'Mulchén', '-37.719000', '-72.241000',
               '', '+56 9 8111 2233', 'all', '09:00', '19:00', False, 'Calle Principal 45, Mulchén.', '',
               [('producto', 'Pan amasado (docena)', 3500, ''), ('producto', 'Empanadas de horno', 2200, ''),
                ('producto', 'Queso de campo', 5000, '')],
               '76999888', 'rosa@almacen.example')
    _log(p, 4, 'Solicitud recibida', 'Estado inicial: Pendiente')

    p = _crear(Estado.OBSERVADA, _hace(8, 11), 'Paseos a Caballo El Arriero', 'aventura', 'Quilaco', '-37.790000',
               '-71.820000', '+56 9 5555 0101', '+56 9 5555 0101', 'all', '10:00', '17:00', True,
               'Camino a Las Juntas, km 6, portón verde.',
               'Cabalgatas guiadas por senderos del valle. Equipo de seguridad incluido.',
               [('servicio', 'Cabalgata corta', 15000, '60 minutos'),
                ('servicio', 'Cabalgata al mirador', 28000, '180 minutos'),
                ('producto', 'Fotografía del paseo', 3000, '')],
               '76222333', 'arriero@demo.example', rut_ok=True,
               observacion='El pin parece estar en medio del cerro. Por favor confirma la entrada al predio '
                           'y responde este correo.')
    _log(p, 8, 'Solicitud recibida', 'Estado inicial: Pendiente')
    _log(p, 6, 'Observada', 'Se pidió ajustar el marcador. Correo enviado al solicitante.', GUIA)

    p = _crear(Estado.RECHAZADA, _hace(14, 12), 'Tienda Ruta 5', 'gastro', 'Los Ángeles', '-37.470000',
               '-72.350000', '+56 9 3333 2211', '', '', None, None, False, 'Ruta 5 Sur, km 510.', '',
               [('producto', 'Bebidas', 1500, ''), ('producto', 'Snacks', 1200, ''), ('producto', 'Café', 1800, '')],
               '76777666', 'ruta5@demo.example', rut_ok=True,
               rechazo='El negocio está en la comuna de Los Ángeles, fuera de Santa Bárbara y Quilaco.',
               definitivo=True)
    _log(p, 14, 'Solicitud recibida', 'Estado inicial: Pendiente')
    _log(p, 13, 'Rechazada (definitivo)', 'Fuera del territorio. Sin derecho a reenvío.', GUIA)

    p = _crear(Estado.INACTIVA, _hace(22, 9), 'Camping Ribera Sur', 'aloj', 'Quilaco', '-37.700000', '-71.900000',
               '+56 9 0000 0009', '', 'sat-sun', '09:00', '20:00', False, 'Ribera sur del Biobío, km 2.',
               'Sitios de camping con baños y fogones junto al río.',
               [('servicio', 'Sitio de camping', 15000, '1 noche')],
               '76888999', 'camping@demo.example', categoria='alojamientos',
               desc_en='Campsites with restrooms and fire pits by the river.', rut_ok=True, ubic_ok=True)
    _log(p, 22, 'Solicitud recibida', 'Estado inicial: Pendiente')
    _log(p, 20, 'Aprobada y publicada', '', GUIA)
    _log(p, 5, 'Inactivada', 'Cierre por temporada. La ficha y su historial se conservan.', GUIA)

    return Pyme.objects.count()
