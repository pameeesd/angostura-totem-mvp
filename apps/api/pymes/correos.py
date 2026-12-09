"""Correos al solicitante (RF-06 / RF-07). Se envían después de confirmar la transacción.

Cada correo sale en el idioma en que la persona llenó el formulario (`Pyme.idioma`: es / en).
Un fallo del correo no revierte el dictamen: se registra en el log y el guía puede reenviarlo a mano.
"""
import logging

from django.conf import settings
from django.core.mail import EmailMessage
from django.db import transaction

from .models import Pyme

log = logging.getLogger(__name__)

PIE = {
    'es': '\n\n—\nCentro de Visitantes Angostura del Biobío\nEste correo es automático; si respondes, lo recibe el equipo del centro.',
    'en': '\n\n—\nAngostura del Biobío Visitor Center\nThis is an automated email; if you reply, the center\'s team will receive it.',
}


def _idioma(p: Pyme) -> str:
    return 'en' if p.idioma == 'en' else 'es'


def _enviar(pyme: Pyme, asunto: str, cuerpo: str) -> None:
    if not pyme.email:  # fichas del catálogo oficial: no tienen correo registrado
        log.info('Correo «%s» omitido: la ficha %s no tiene correo.', asunto, pyme.codigo)
        return
    msg = EmailMessage(
        subject=f'{asunto} · {pyme.codigo}',
        body=cuerpo + PIE[_idioma(pyme)],
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[pyme.email],
        reply_to=[settings.REPLY_TO_EMAIL] if settings.REPLY_TO_EMAIL else None,
    )

    def enviar():
        try:
            msg.send(fail_silently=False)
        except Exception:  # noqa: BLE001 — el correo nunca debe botar la petición
            log.exception('No se pudo enviar el correo «%s» a la solicitud %s', asunto, pyme.codigo)

    transaction.on_commit(enviar)


def enlace_correccion(token: str) -> str:
    return f'{settings.FRONTEND_URL}/registro?token={token}'


def acuse_recibo(p: Pyme) -> None:
    if _idioma(p) == 'en':
        _enviar(p, 'We received your request', (
            f'Hello,\n\nWe received the request for "{p.nombre}" to appear on the Angostura Visitor Center kiosk. '
            f'Its number is {p.codigo}.\n\n'
            'The center\'s guide will check the tax ID and the location, and we will write to this address once '
            'there is an answer. Until then, the listing is not shown to visitors.'
        ))
        return
    _enviar(p, 'Recibimos tu solicitud', (
        f'Hola:\n\nRecibimos la solicitud de «{p.nombre}» para aparecer en el tótem del Centro de Visitantes '
        f'Angostura. Su número es {p.codigo}.\n\n'
        'El guía del centro revisará el RUT y la ubicación. Te escribiremos a este correo cuando haya una '
        'respuesta. Mientras tanto, la ficha no se muestra a los visitantes.'
    ))


def observada(p: Pyme, token: str) -> None:
    enlace = enlace_correccion(token)
    dias = settings.TOKEN_CORRECCION_DIAS
    if _idioma(p) == 'en':
        _enviar(p, 'Your request needs a correction', (
            f'Hello,\n\nWe reviewed the request for "{p.nombre}" and need you to fix the following:\n\n'
            f'{p.observacion}\n\nFix my request (your data will already be filled in):\n{enlace}\n\n'
            f'The link works once and expires in {dias} days. Do not share it: anyone with it can edit your request.'
        ))
        return
    _enviar(p, 'Tu solicitud necesita una corrección', (
        f'Hola:\n\nRevisamos la solicitud de «{p.nombre}» y necesitamos que corrijas lo siguiente:\n\n'
        f'{p.observacion}\n\nCorregir mi solicitud (tus datos ya vienen cargados):\n{enlace}\n\n'
        f'El enlace sirve una sola vez y vence en {dias} días. No lo compartas: quien lo tenga puede editar tu solicitud.'
    ))


def correccion_recibida(p: Pyme) -> None:
    if _idioma(p) == 'en':
        _enviar(p, 'We received your corrections', (
            f'Hello,\n\nWe received the corrections to the request for "{p.nombre}" (number {p.codigo}). '
            'The center\'s guide will review it again and we will write to this address with the answer.'
        ))
        return
    _enviar(p, 'Recibimos tus correcciones', (
        f'Hola:\n\nRecibimos las correcciones de la solicitud de «{p.nombre}» (número {p.codigo}). '
        'El guía del centro la revisará nuevamente y te escribiremos a este correo con la respuesta.'
    ))


def rechazada(p: Pyme) -> None:
    if _idioma(p) == 'en':
        extra = ('\n\nThis decision is final: the kiosk only includes businesses from Santa Bárbara and Quilaco.'
                 if p.rechazo_definitivo else '')
        _enviar(p, 'Result of your request', (
            f'Hello,\n\nWe are sorry to tell you that the request for "{p.nombre}" was not approved.\n\n'
            f'Reason: {p.motivo_rechazo}{extra}'
        ))
        return
    extra = ('\n\nEste rechazo es definitivo: el tótem solo incluye negocios de Santa Bárbara y Quilaco.'
             if p.rechazo_definitivo else '')
    _enviar(p, 'Resultado de tu solicitud', (
        f'Hola:\n\nLamentamos informarte que la solicitud de «{p.nombre}» no fue aprobada.\n\n'
        f'Motivo: {p.motivo_rechazo}{extra}'
    ))


def publicada(p: Pyme) -> None:
    if _idioma(p) == 'en':
        _enviar(p, 'Your business is now on the kiosk', (
            f'Hello,\n\nGood news! "{p.nombre}" was approved and now appears on the map and catalog of the '
            'Angostura Visitor Center kiosk.'
        ))
        return
    _enviar(p, 'Tu negocio ya aparece en el tótem', (
        f'Hola:\n\n¡Buenas noticias! «{p.nombre}» fue aprobado y ya aparece en el mapa y el catálogo del '
        'tótem del Centro de Visitantes Angostura.'
    ))
