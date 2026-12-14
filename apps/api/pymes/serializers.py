"""Serializers. Las formas de salida calzan con los tipos que ya usa el frontend:

- `CatalogoSerializer`  → `Place`   (apps/web/src/data/places.ts), lo único público.
- `SolicitudAdminSerializer` → `Request` (apps/web/src/admin/data.ts), solo para el guía.
- `SolicitudEntradaSerializer` ← `FormData` (apps/web/src/registro/types.ts), tal como lo envía el formulario.
"""
from decimal import ROUND_HALF_UP, Decimal
from uuid import UUID

from django.db import transaction
from django.db.models import Q
from rest_framework import serializers

from . import almacen, correos
from .constantes import (
    COMUNAS, FOTOS_POR_OFERTA, DIAS_CORTO, Dias, REDES, Rubro, dentro_del_bbox, formatear_rut, normalizar_red, precio_clp, rut_valido,
    telefono_valido,
)
from .models import Categoria, Foto, Oferta, Pyme
from .servicios import categoria_sugerida, crear_ofertas, registrar

CANALES = ('tel', 'wsp', 'email', 'ig', 'fb', 'web')
SEIS_DECIMALES = Decimal('0.000001')


def _miles(n: int, sep: str) -> str:
    return f'{n:,}'.replace(',', sep)


def _hhmm(t) -> str:
    return t.strftime('%H:%M') if t else ''


def foto_json(f: Foto) -> dict:
    """Forma `Photo` del formulario y del panel."""
    return {'id': str(f.pk), 'url': almacen.url(f.almacen, f.ruta), 'name': f.nombre}


# --------------------------------------------------------------------------------------------
# Público: catálogo del tótem
# --------------------------------------------------------------------------------------------

class CategoriaSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source='slug')

    class Meta:
        model = Categoria
        fields = ['id', 'nombre_es', 'nombre_en']


class CatalogoSerializer(serializers.ModelSerializer):
    """Solo datos de atención comercial (RN-05): nunca RUT, correo privado ni datos de revisión."""

    cat = serializers.CharField(source='categoria_id')
    lat = serializers.FloatField()
    lng = serializers.FloatField()
    name = serializers.CharField(source='nombre')
    dir = serializers.CharField(source='direccion')
    horario = serializers.SerializerMethodField()
    tel = serializers.SerializerMethodField()
    precio = serializers.SerializerMethodField()
    desc = serializers.SerializerMethodField()
    wsp = serializers.SerializerMethodField()
    redes = serializers.SerializerMethodField()
    links = serializers.SerializerMethodField()
    fotos = serializers.SerializerMethodField()

    class Meta:
        model = Pyme
        fields = [
            'id', 'cat', 'lat', 'lng', 'comuna', 'name', 'horario', 'tel', 'wsp', 'precio', 'desc', 'dir', 'redes', 'links',
            'fotos',
        ]

    def get_horario(self, p: Pyme):
        """None = el tótem muestra «Atención previa reserva» (DEC-30)."""
        if not (p.dias and p.hora_desde and p.hora_hasta):
            return None
        es, en = DIAS_CORTO.get(Dias(p.dias), (p.get_dias_display(), p.get_dias_display()))
        rango = f'{_hhmm(p.hora_desde)}–{_hhmm(p.hora_hasta)}'
        return {
            'es': f'{es} · {rango}' + (' · previa reserva' if p.previa_reserva else ''),
            'en': f'{en} · {rango}' + (' · booking required' if p.previa_reserva else ''),
        }

    def get_tel(self, p: Pyme):
        return p.telefono or p.whatsapp or None

    def get_precio(self, p: Pyme):
        """Precio mínimo de la oferta, siempre en CLP (DEC-32)."""
        precios = [o.precio_clp for o in p.ofertas.all()]
        if not precios and p.ref_catalogo:  # el catálogo oficial no trae precios: no son gratuitas
            return {'es': 'Consultar precios', 'en': 'Contact for prices'}
        if not precios:
            return {'es': 'Gratuito', 'en': 'Free'}
        m = min(precios)
        return {'es': f'Desde ${_miles(m, ".")} CLP', 'en': f'From ${_miles(m, ",")} CLP'}

    def get_desc(self, p: Pyme):
        # Si el guía aún no revisa la traducción, se muestra el español antes que un texto vacío
        return {'es': p.descripcion_es, 'en': p.descripcion_en or p.descripcion_es}

    def get_fotos(self, p: Pyme):
        return [foto_json(f)['url'] for o in p.ofertas.all() for f in o.fotos.all()]

    def get_wsp(self, p: Pyme):
        return p.whatsapp or None

    def get_links(self, p: Pyme):
        """Enlaces de las redes y del sitio web (solo los que tienen dirección)."""
        return {k: v for k, v in (p.enlaces or {}).items() if k in REDES and v}

    def get_redes(self, p: Pyme):
        r = []
        if p.telefono:
            r.append('tel')
        if p.whatsapp:
            r.append('wsp')
        for c in [*(p.canales_extra or []), *self.get_links(p)]:
            if c in CANALES and c not in r:
                r.append(c)
        return r


# --------------------------------------------------------------------------------------------
# Público: formulario de registro (POST /api/v1/solicitudes/)
# --------------------------------------------------------------------------------------------

class OfertaEntradaSerializer(serializers.Serializer):
    kind = serializers.ChoiceField(choices=Oferta.Tipo.choices)
    name = serializers.CharField(max_length=120)
    price = serializers.CharField(max_length=20)
    duration = serializers.CharField(max_length=60, required=False, allow_blank=True, default='')
    photos = serializers.ListField(child=serializers.DictField(), required=False, default=list)

    def validate_photos(self, v):
        if len(v) > FOTOS_POR_OFERTA:
            raise serializers.ValidationError(f'Máximo {FOTOS_POR_OFERTA} fotografías por oferta.')
        try:
            return [UUID(str(f.get('id'))) for f in v]  # del formulario solo importa el id
        except ValueError:
            raise serializers.ValidationError('Una fotografía no es válida. Vuelve a subirla.')

    def validate_price(self, v):
        n = precio_clp(v)
        if n is None:
            raise serializers.ValidationError('Ingresa un precio en CLP mayor que 0.')
        return n

    def validate(self, attrs):
        if attrs['kind'] == Oferta.Tipo.SERVICIO and not attrs.get('duration', '').strip():
            raise serializers.ValidationError({'duration': 'Indica la duración del servicio.'})
        return attrs


class SolicitudEntradaSerializer(serializers.Serializer):
    """Recibe el `FormData` del formulario tal cual. Repite en el servidor todas las validaciones del front."""

    name = serializers.CharField(max_length=120)
    rubro = serializers.ChoiceField(choices=Rubro.choices)
    rut = serializers.CharField(max_length=15)
    email = serializers.EmailField(max_length=254)
    phone = serializers.CharField(max_length=25, required=False, allow_blank=True, default='')
    whatsapp = serializers.CharField(max_length=25, required=False, allow_blank=True, default='')
    instagram = serializers.CharField(max_length=200, required=False, allow_blank=True, default='')
    facebook = serializers.CharField(max_length=200, required=False, allow_blank=True, default='')
    website = serializers.CharField(max_length=200, required=False, allow_blank=True, default='')
    offers = OfertaEntradaSerializer(many=True)
    days = serializers.ChoiceField(choices=Dias.choices)
    desde = serializers.TimeField()  # llega como «from» (palabra reservada en Python)
    hasta = serializers.TimeField()  # llega como «to»
    byReservation = serializers.BooleanField(required=False, default=False)
    address = serializers.CharField(max_length=300)
    comuna = serializers.CharField(max_length=10)
    lat = serializers.FloatField(min_value=-90, max_value=90)
    lng = serializers.FloatField(min_value=-180, max_value=180)
    pinConfirmed = serializers.BooleanField()
    description = serializers.CharField(max_length=1500, required=False, allow_blank=True, default='')
    descFromAi = serializers.BooleanField(required=False, default=False)
    lang = serializers.ChoiceField(choices=['es', 'en'], required=False, default='es')  # idioma de los correos

    def to_internal_value(self, data):
        if hasattr(data, 'copy'):
            data = data.copy()
            if 'from' in data:
                data['desde'] = data.pop('from')
            if 'to' in data:
                data['hasta'] = data.pop('to')
        return super().to_internal_value(data)

    def validate_name(self, v):
        v = v.strip()
        if not v:
            raise serializers.ValidationError('El nombre es obligatorio.')
        return v

    def validate_rut(self, v):
        if not rut_valido(v):
            raise serializers.ValidationError('El RUT no es válido.')
        return formatear_rut(v)

    def validate_phone(self, v):
        if v.strip() and not telefono_valido(v):
            raise serializers.ValidationError('Usa el formato +56 9 1234 5678.')
        return v.strip()

    validate_whatsapp = validate_phone

    def _red(self, tipo, v):
        try:
            return normalizar_red(tipo, v)
        except ValueError:
            raise serializers.ValidationError('La dirección no es válida.')

    def validate_instagram(self, v):
        return self._red('ig', v)

    def validate_facebook(self, v):
        return self._red('fb', v)

    def validate_website(self, v):
        return self._red('web', v)

    def validate_offers(self, v):
        if len(v) < 3:
            raise serializers.ValidationError('Ingresa al menos 3 productos o servicios.')
        if len(v) > 30:
            raise serializers.ValidationError('Máximo 30 productos o servicios.')
        ids = [i for o in v for i in o['photos']]
        if ids:
            # Libres, o de la misma ficha cuando se está corrigiendo: nunca las de otra pyme
            libres = Q(oferta__isnull=True)
            if self.context.get('pyme'):
                libres |= Q(oferta__pyme=self.context['pyme'])
            if len(set(ids)) != len(ids) or Foto.objects.filter(libres, pk__in=ids).count() != len(ids):
                raise serializers.ValidationError('Una fotografía no está disponible. Quítala y vuelve a subirla.')
        return v

    def validate_comuna(self, v):
        if v not in COMUNAS:  # RN-03 / DEC-23
            raise serializers.ValidationError('Solo se aceptan negocios de Santa Bárbara o Quilaco.')
        return COMUNAS[v]

    def validate_pinConfirmed(self, v):
        if not v:  # RF-11
            raise serializers.ValidationError('Confirma la ubicación en el mapa antes de enviar.')
        return v

    def validate(self, attrs):
        if not (attrs['phone'] or attrs['whatsapp']):
            raise serializers.ValidationError({'phone': 'Ingresa un teléfono o un WhatsApp.'})
        if attrs['hasta'] <= attrs['desde']:
            raise serializers.ValidationError({'to': 'La hora de cierre debe ser posterior a la de apertura.'})
        if not dentro_del_bbox(attrs['lat'], attrs['lng']):
            raise serializers.ValidationError({'lat': 'La ubicación está fuera de Santa Bárbara y Quilaco.'})
        return attrs

    @staticmethod
    def campos(d) -> dict:
        """Datos validados → campos de `Pyme` (sin el correo, que no cambia al corregir)."""
        q = lambda v: Decimal(str(v)).quantize(SEIS_DECIMALES, rounding=ROUND_HALF_UP)  # noqa: E731
        return dict(
            nombre=d['name'], rubro=d['rubro'], rut=d['rut'],
            telefono=d['phone'], whatsapp=d['whatsapp'],
            enlaces={k: u for k, u in (('ig', d['instagram']), ('fb', d['facebook']), ('web', d['website'])) if u},
            dias=d['days'], hora_desde=d['desde'], hora_hasta=d['hasta'], previa_reserva=d['byReservation'],
            direccion=d['address'].strip(), comuna=d['comuna'], lat=q(d['lat']), lng=q(d['lng']),
            descripcion_es=d['description'].strip(), descripcion_desde_ia=d['descFromAi'],
        )

    @staticmethod
    def ofertas(d) -> list[dict]:
        return [
            dict(tipo=o['kind'], nombre=o['name'].strip(), precio_clp=o['price'],
                 duracion=o.get('duration', '').strip() if o['kind'] == Oferta.Tipo.SERVICIO else '')
            for o in d['offers']
        ]

    @staticmethod
    def fotos(d) -> list[list[UUID]]:
        return [o['photos'] for o in d['offers']]

    @transaction.atomic
    def create(self, d):
        p = Pyme.objects.create(email=d['email'], idioma=d['lang'], **self.campos(d))
        crear_ofertas(p, self.ofertas(d), self.fotos(d))
        registrar(p, None, 'Solicitud recibida', 'Estado inicial: Pendiente')
        correos.acuse_recibo(p)
        return p


def formulario_de(p: Pyme) -> dict:
    """Ficha → `FormData` del formulario, para precargar la corrección. El pin debe reconfirmarse."""
    comuna = next((k for k, v in COMUNAS.items() if v == p.comuna), '')
    return {
        'name': p.nombre, 'rubro': p.rubro, 'rut': p.rut, 'email': p.email,
        'phone': p.telefono, 'whatsapp': p.whatsapp,
        'instagram': (p.enlaces or {}).get('ig', ''), 'facebook': (p.enlaces or {}).get('fb', ''),
        'website': (p.enlaces or {}).get('web', ''),
        'offers': [
            {'id': str(o.id), 'kind': o.tipo, 'name': o.nombre, 'price': f'$ {_miles(o.precio_clp, ".")}',
             'duration': o.duracion, 'photos': [foto_json(f) for f in o.fotos.all()]}
            for o in p.ofertas.all()
        ],
        # Una ficha sin horario (solo «previa reserva», cargada por el guía) no calza con el formulario, que exige uno
        'days': p.dias or Dias.MAR_DOM.value, 'from': _hhmm(p.hora_desde) or '10:00', 'to': _hhmm(p.hora_hasta) or '18:00',
        'byReservation': p.previa_reserva,
        'address': p.direccion, 'comuna': comuna,
        'lat': float(p.lat) if p.lat is not None else None, 'lng': float(p.lng) if p.lng is not None else None,
        'pinConfirmed': False,
        'description': p.descripcion_es, 'descFromAi': p.descripcion_desde_ia,
    }


# --------------------------------------------------------------------------------------------
# Panel del guía
# --------------------------------------------------------------------------------------------

class SolicitudAdminSerializer(serializers.ModelSerializer):
    """Forma `Request` del panel (apps/web/src/admin/data.ts)."""

    id = serializers.CharField(read_only=True)
    code = serializers.CharField(source='codigo')
    status = serializers.CharField(source='estado')
    createdAt = serializers.DateTimeField(source='creada')
    name = serializers.CharField(source='nombre')
    rubro = serializers.CharField(source='get_rubro_display')
    rubroId = serializers.CharField(source='rubro')
    categoria = serializers.CharField(source='categoria_id', allow_null=True)
    categoriaSugerida = serializers.SerializerMethodField()
    phone = serializers.CharField(source='telefono')
    links = serializers.SerializerMethodField()
    offers = serializers.SerializerMethodField()
    hours = serializers.SerializerMethodField()
    address = serializers.CharField(source='direccion')
    lat = serializers.FloatField(allow_null=True)  # null: ficha del catálogo que aún no se ubica
    lng = serializers.FloatField(allow_null=True)
    locationSource = serializers.CharField(source='ubicacion_origen')
    locationSourceLabel = serializers.CharField(source='get_ubicacion_origen_display')
    locationDetail = serializers.CharField(source='ubicacion_detalle')
    catalogRef = serializers.CharField(source='ref_catalogo')
    description = serializers.CharField(source='descripcion_es')
    descriptionEn = serializers.CharField(source='descripcion_en')
    descFromAi = serializers.BooleanField(source='descripcion_desde_ia')
    checks = serializers.SerializerMethodField()
    observation = serializers.SerializerMethodField()
    rejection = serializers.SerializerMethodField()
    audit = serializers.SerializerMethodField()
    corregida = serializers.BooleanField(read_only=True)

    class Meta:
        model = Pyme
        fields = [
            'id', 'code', 'status', 'createdAt', 'name', 'rubro', 'rubroId', 'categoria', 'categoriaSugerida',
            'rut', 'email', 'phone', 'whatsapp', 'links', 'offers', 'hours', 'address', 'comuna', 'lat', 'lng',
            'locationSource', 'locationSourceLabel', 'locationDetail', 'catalogRef', 'description', 'descriptionEn', 'descFromAi', 'checks', 'observation', 'rejection', 'audit',
            'corregida',
        ]

    def get_categoriaSugerida(self, p):
        return categoria_sugerida(p)

    def get_links(self, p):
        return {k: v for k, v in (p.enlaces or {}).items() if k in REDES and v}

    def get_offers(self, p):
        return [
            {'id': str(o.id), 'kind': o.get_tipo_display(), 'name': o.nombre, 'price': o.precio_clp,
             'photos': [foto_json(f) for f in o.fotos.all()],
             **({'duration': o.duracion} if o.duracion else {})}
            for o in p.ofertas.all()
        ]

    def get_hours(self, p):
        if not p.dias:
            return None
        return {'days': p.get_dias_display(), 'from': _hhmm(p.hora_desde), 'to': _hhmm(p.hora_hasta),
                'byReservation': p.previa_reserva}

    def get_checks(self, p):
        return {'rut': p.rut_verificado, 'location': p.ubicacion_verificada}

    def get_observation(self, p):
        return p.observacion or None

    def get_rejection(self, p):
        return {'reason': p.motivo_rechazo, 'final': p.rechazo_definitivo} if p.motivo_rechazo else None

    def get_audit(self, p):
        return [
            {'at': a.fecha.isoformat(), 'by': a.autor, 'action': a.accion, **({'detail': a.detalle} if a.detalle else {})}
            for a in p.auditoria.all()
        ]


class EdicionSerializer(serializers.Serializer):
    """Edición directa del guía (RF-08). No acepta coordenadas (RF-12)."""

    name = serializers.CharField(source='nombre', max_length=120, required=False)
    phone = serializers.CharField(source='telefono', max_length=25, required=False, allow_blank=True)
    whatsapp = serializers.CharField(max_length=25, required=False, allow_blank=True)
    address = serializers.CharField(source='direccion', max_length=300, required=False)
    description = serializers.CharField(source='descripcion_es', max_length=1500, required=False, allow_blank=True)
    descriptionEn = serializers.CharField(source='descripcion_en', max_length=1500, required=False, allow_blank=True)
    categoria = serializers.CharField(source='categoria_id', max_length=30, required=False, allow_null=True, allow_blank=True)

    def validate_name(self, v):
        v = v.strip()
        if not v:
            raise serializers.ValidationError('El nombre del negocio no puede quedar vacío.')
        return v

    def validate_phone(self, v):
        if v.strip() and not telefono_valido(v):
            raise serializers.ValidationError('Usa el formato +56 9 1234 5678.')
        return v.strip()

    validate_whatsapp = validate_phone

    def validate_address(self, v):
        v = v.strip()
        if not v:
            raise serializers.ValidationError('La dirección o referencia no puede quedar vacía.')
        return v

    def validate_description(self, v):
        return v.strip()

    validate_descriptionEn = validate_description

    def validate_categoria(self, v):
        return v or None


class VerificacionesSerializer(serializers.Serializer):
    rut = serializers.BooleanField(required=False)
    location = serializers.BooleanField(required=False)


class AprobarSerializer(serializers.Serializer):
    categoria = serializers.CharField(max_length=30, required=False, allow_blank=True, allow_null=True)


class MensajeSerializer(serializers.Serializer):
    mensaje = serializers.CharField(required=False, allow_blank=True, default='')


class RechazoSerializer(serializers.Serializer):
    motivo = serializers.CharField()
    definitivo = serializers.BooleanField(required=False, default=False)
