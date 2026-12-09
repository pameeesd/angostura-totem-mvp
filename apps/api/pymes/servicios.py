"""Reglas de negocio de la revisión (RN-01 a RN-06, RF-07, RF-08, RF-13).

Viven aquí, y no en el frontend, para que ninguna llamada a la API pueda saltárselas.
Cada función recibe la ficha ya bloqueada (`select_for_update`) dentro de una transacción
y deja una línea en la auditoría.
"""
import hashlib
import json
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import AbstractBaseUser
from django.core.serializers.json import DjangoJSONEncoder
from django.utils import timezone

from . import correos
from .constantes import EN_REVISION, RUBRO_A_CATEGORIA, Estado
from .models import Auditoria, Categoria, Foto, Oferta, Pyme, TokenActualizacion


class ReglaNegocio(Exception):
    """La acción no está permitida en el estado actual de la ficha (→ HTTP 409)."""


def nombre_autor(user: AbstractBaseUser | None) -> str:
    if user is None or not user.is_authenticated:
        return 'Sistema'
    return user.get_full_name() or user.email or user.get_username()


def registrar(pyme: Pyme, user, accion: str, detalle: str = '', anterior: dict | None = None) -> Auditoria:
    return Auditoria.objects.create(
        pyme=pyme,
        usuario=user if user is not None and user.is_authenticated else None,
        autor=nombre_autor(user),
        accion=accion,
        detalle=detalle,
        anterior=anterior,
    )


def _exigir_estado(pyme: Pyme, permitidos, accion: str) -> None:
    if pyme.estado not in permitidos:
        raise ReglaNegocio(f'No se puede {accion} una ficha en estado «{pyme.get_estado_display()}».')


def crear_ofertas(pyme: Pyme, ofertas: list[dict], fotos: list[list]) -> None:
    """Crea las ofertas de la ficha y les vincula las fotos ya subidas, respetando el orden."""
    for i, (datos, ids) in enumerate(zip(ofertas, fotos)):
        oferta = Oferta.objects.create(pyme=pyme, orden=i, **datos)
        for j, pk in enumerate(ids):
            Foto.objects.filter(pk=pk).update(oferta=oferta, orden=j)


def categoria_sugerida(pyme: Pyme) -> str | None:
    return pyme.categoria_id or RUBRO_A_CATEGORIA.get(pyme.rubro)


def aprobar(pyme: Pyme, user, categoria: str | None = None) -> Pyme:
    _exigir_estado(pyme, EN_REVISION, 'aprobar')
    slug = categoria or categoria_sugerida(pyme)
    if slug:
        if not Categoria.objects.filter(slug=slug).exists():
            raise ReglaNegocio(f'La categoría «{slug}» no existe.')
        pyme.categoria_id = slug
    faltan = pyme.faltantes_para_publicar()
    if faltan:
        raise ReglaNegocio('No se puede publicar. Falta: ' + '; '.join(faltan) + '.')
    pyme.estado = Estado.PUBLICADA
    pyme.observacion = ''
    pyme.corregida = False
    pyme.save()
    registrar(pyme, user, 'Aprobada y publicada', 'RUT revisado en el SII y ubicación validada.')
    correos.publicada(pyme)
    return pyme


def observar(pyme: Pyme, user, mensaje: str) -> Pyme:
    _exigir_estado(pyme, EN_REVISION, 'observar')
    if not pyme.territorio_ok:
        raise ReglaNegocio('Una solicitud fuera del territorio no se observa: se rechaza (DEC-24).')
    if not pyme.email:
        raise ReglaNegocio('La ficha no tiene correo (viene del catálogo oficial): no se le puede enviar el enlace de '
                           'corrección. Corrige los datos con «Editar datos» o recházala.')
    mensaje = (mensaje or '').strip()
    if len(mensaje) < 10:
        raise ReglaNegocio('Escribe qué debe corregir el solicitante (al menos 10 caracteres).')
    pyme.estado = Estado.OBSERVADA
    pyme.observacion = mensaje
    pyme.corregida = False
    pyme.save()
    registrar(pyme, user, 'Observada', f'{mensaje} Correo enviado al solicitante.')
    correos.observada(pyme, emitir_token(pyme))
    return pyme


# --------------------------------------------------------------------------------------------
# Enlace de corrección (docs/rectificacion-por-enlace.md)
# --------------------------------------------------------------------------------------------

def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def emitir_token(pyme: Pyme) -> str:
    """Crea el enlace de un solo uso y anula los anteriores. Devuelve el token original (solo va en el correo)."""
    ahora = timezone.now()
    pyme.tokens.filter(usado__isnull=True, expira__gt=ahora).update(expira=ahora)
    token = secrets.token_urlsafe(32)
    TokenActualizacion.objects.create(
        pyme=pyme, token_hash=_hash(token), creado=ahora,
        expira=ahora + timedelta(days=settings.TOKEN_CORRECCION_DIAS),
    )
    return token


def token_valido(token: str, bloquear: bool = False) -> TokenActualizacion | None:
    """El token vale si existe, no se usó, no venció y su ficha sigue «Observada». Si no, None (siempre el mismo error)."""
    if not token or not isinstance(token, str) or len(token) > 200:
        return None
    qs = TokenActualizacion.objects.select_related('pyme')
    if bloquear:
        qs = qs.select_for_update(of=('self',))
    t = qs.filter(token_hash=_hash(token), usado__isnull=True, expira__gt=timezone.now()).first()
    if t is None or t.pyme.estado != Estado.OBSERVADA:
        return None
    return t


CAMPOS_CORREGIBLES = ('nombre', 'rubro', 'rut', 'telefono', 'whatsapp', 'dias', 'hora_desde', 'hora_hasta',
                      'previa_reserva', 'direccion', 'comuna', 'lat', 'lng', 'descripcion_es', 'descripcion_desde_ia')


def corregir(t: TokenActualizacion, campos: dict, ofertas: list[dict], fotos: list[list], idioma: str) -> Pyme:
    """Aplica las correcciones del solicitante: deja la ficha «Pendiente» y registra los valores anteriores."""
    pyme = t.pyme
    anterior = {k: getattr(pyme, k) for k in CAMPOS_CORREGIBLES}
    anterior['ofertas'] = [
        {'tipo': o.tipo, 'nombre': o.nombre, 'precio_clp': o.precio_clp, 'duracion': o.duracion,
         'fotos': [str(f.pk) for f in o.fotos.all()]}
        for o in pyme.ofertas.all()
    ]
    anterior['observacion'] = pyme.observacion
    anterior = json.loads(json.dumps(anterior, cls=DjangoJSONEncoder))

    for k, v in campos.items():
        setattr(pyme, k, v)
    pyme.estado = Estado.PENDIENTE
    pyme.corregida = True
    pyme.observacion = ''
    pyme.rut_verificado = False        # el guía debe revisar de nuevo
    pyme.ubicacion_verificada = False
    pyme.idioma = idioma
    pyme.save()
    pyme.ofertas.all().delete()
    crear_ofertas(pyme, ofertas, fotos)  # las fotos quitadas quedan sin oferta (no se publican)
    t.usado = timezone.now()
    t.save(update_fields=['usado'])
    registrar(pyme, None, 'Corrección recibida del solicitante',
              'El solicitante corrigió su solicitud desde el enlace del correo. Vuelve a estar pendiente de revisión; '
              'RUT y ubicación deben verificarse otra vez.', anterior=anterior)
    correos.correccion_recibida(pyme)
    return pyme


def rechazar(pyme: Pyme, user, motivo: str, definitivo: bool = False) -> Pyme:
    _exigir_estado(pyme, EN_REVISION, 'rechazar')
    motivo = (motivo or '').strip()
    if len(motivo) < 5:
        raise ReglaNegocio('El motivo del rechazo es obligatorio.')
    definitivo = definitivo or not pyme.territorio_ok  # fuera del territorio: sin reenvío (DEC-24)
    pyme.estado = Estado.RECHAZADA
    pyme.motivo_rechazo = motivo
    pyme.rechazo_definitivo = definitivo
    pyme.corregida = False
    pyme.save()
    registrar(
        pyme, user,
        'Rechazada (definitivo)' if definitivo else 'Rechazada',
        f'{motivo}{" Sin derecho a reenvío." if definitivo else ""}',
    )
    correos.rechazada(pyme)
    return pyme


def inactivar(pyme: Pyme, user, motivo: str = '') -> Pyme:
    _exigir_estado(pyme, (Estado.PUBLICADA,), 'inactivar')
    pyme.estado = Estado.INACTIVA
    pyme.save()
    registrar(pyme, user, 'Inactivada',
              f'{(motivo or "").strip() or "Sin motivo indicado."} La ficha y su historial se conservan.')
    return pyme


def reactivar(pyme: Pyme, user) -> Pyme:
    _exigir_estado(pyme, (Estado.INACTIVA,), 'reactivar')
    faltan = pyme.faltantes_para_publicar()
    if faltan:
        raise ReglaNegocio('No se puede volver a publicar. Falta: ' + '; '.join(faltan) + '.')
    pyme.estado = Estado.PUBLICADA
    pyme.save()
    registrar(pyme, user, 'Reactivada', 'La ficha vuelve a estar publicada.')
    return pyme


# Campos que el guía puede editar directamente (RF-08). Las coordenadas NO están (RF-12 / RNF-05).
EDITABLES = {
    'nombre': 'nombre',
    'telefono': 'teléfono',
    'whatsapp': 'WhatsApp',
    'direccion': 'dirección o referencia',
    'descripcion_es': 'descripción',
    'descripcion_en': 'descripción en inglés',
    'categoria_id': 'categoría',
}


def editar(pyme: Pyme, user, cambios: dict) -> Pyme:
    if pyme.estado == Estado.RECHAZADA:
        raise ReglaNegocio('Una solicitud rechazada no se edita.')
    cambios = {k: v for k, v in cambios.items() if k in EDITABLES and getattr(pyme, k) != v}
    if not cambios:
        return pyme
    if 'categoria_id' in cambios and cambios['categoria_id'] and not Categoria.objects.filter(slug=cambios['categoria_id']).exists():
        raise ReglaNegocio(f'La categoría «{cambios["categoria_id"]}» no existe.')

    anterior = {k: getattr(pyme, k) for k in cambios}
    for k, v in cambios.items():
        setattr(pyme, k, v)
    if pyme.estado == Estado.PUBLICADA:
        faltan = pyme.faltantes_para_publicar()
        if faltan:  # una ficha publicada no puede quedar incompleta (RF-13)
            raise ReglaNegocio('La ficha está publicada y quedaría incompleta: ' + '; '.join(faltan) + '.')
    pyme.save(update_fields=[*cambios.keys(), 'actualizada'])
    etiquetas = ', '.join(EDITABLES[k] for k in cambios)
    registrar(pyme, user, 'Edición directa',
              f'Campos modificados: {etiquetas}. Las coordenadas no se modificaron.', anterior=anterior)
    return pyme


def marcar_verificaciones(pyme: Pyme, rut: bool | None = None, ubicacion: bool | None = None) -> Pyme:
    """Casillas de verificación del guía. No son un dictamen, así que no agregan historial."""
    _exigir_estado(pyme, EN_REVISION, 'verificar')
    campos = []
    if rut is not None:
        pyme.rut_verificado = rut
        campos.append('rut_verificado')
    if ubicacion is not None:
        pyme.ubicacion_verificada = ubicacion
        campos.append('ubicacion_verificada')
    if campos:
        pyme.save(update_fields=[*campos, 'actualizada'])
    return pyme
