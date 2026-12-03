"""Correos al solicitante (RF-06 / RF-07). Se envían después de confirmar la transacción.

Un fallo del correo no revierte el dictamen: se registra en el log y el guía puede reenviarlo a mano.
"""
import logging

from django.conf import settings
from django.core.mail import EmailMessage
from django.db import transaction

from .models import Pyme

log = logging.getLogger(__name__)

PIE = '\n\n—\nCentro de Visitantes Angostura del Biobío\nEste correo es automático; si respondes, lo recibe el equipo del centro.'


def _enviar(pyme: Pyme, asunto: str, cuerpo: str) -> None:
    msg = EmailMessage(
        subject=f'{asunto} · {pyme.codigo}',
        body=cuerpo + PIE,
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


def acuse_recibo(p: Pyme) -> None:
    _enviar(p, 'Recibimos tu solicitud', (
        f'Hola:\n\nRecibimos la solicitud de «{p.nombre}» para aparecer en el tótem del Centro de Visitantes '
        f'Angostura. Su número es {p.codigo}.\n\n'
        'El guía del centro revisará el RUT y la ubicación. Te escribiremos a este correo cuando haya una '
        'respuesta. Mientras tanto, la ficha no se muestra a los visitantes.'
    ))


def observada(p: Pyme) -> None:
    _enviar(p, 'Tu solicitud necesita una corrección', (
        f'Hola:\n\nRevisamos la solicitud de «{p.nombre}» y necesitamos que corrijas lo siguiente:\n\n'
        f'{p.observacion}\n\nResponde este correo con la información y la revisaremos nuevamente.'
    ))


def rechazada(p: Pyme) -> None:
    extra = ('\n\nEste rechazo es definitivo: el tótem solo incluye negocios de Santa Bárbara y Quilaco.'
             if p.rechazo_definitivo else '')
    _enviar(p, 'Resultado de tu solicitud', (
        f'Hola:\n\nLamentamos informarte que la solicitud de «{p.nombre}» no fue aprobada.\n\n'
        f'Motivo: {p.motivo_rechazo}{extra}'
    ))


def publicada(p: Pyme) -> None:
    _enviar(p, 'Tu negocio ya aparece en el tótem', (
        f'Hola:\n\n¡Buenas noticias! «{p.nombre}» fue aprobado y ya aparece en el mapa y el catálogo del '
        'tótem del Centro de Visitantes Angostura.'
    ))
