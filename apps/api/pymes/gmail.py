"""Envío de correo por la API de Gmail (HTTPS, OAuth 2.0). Reemplaza al SMTP, que Render gratis bloquea.

Funciona como un backend de correo de Django: `EMAIL_BACKEND = 'pymes.gmail.GmailApiBackend'`. Usa solo la
librería estándar. Los correos salen de la cuenta de Gmail que autorizó la clave (`GMAIL_REFRESH_TOKEN`).
Cómo configurarla y renovarla: `apps/api/README.md`, sección «Correo (API de Gmail)».
"""
import base64
import json
import logging
import time
import urllib.error
import urllib.parse
import urllib.request

from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

log = logging.getLogger(__name__)

TOKEN_URL = 'https://oauth2.googleapis.com/token'
SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'
SCOPE = 'https://www.googleapis.com/auth/gmail.send'
TIMEOUT = 10

_cache = {'token': None, 'expira': 0.0}


class GmailError(Exception):
    """No se pudo hablar con la API de Gmail."""


class ClaveGmailInvalida(GmailError):
    """La clave (refresh token) caducó o fue revocada: hay que generar una nueva."""


def _json(resp) -> dict:
    return json.loads(resp.read().decode('utf-8'))


def _cuerpo_error(e: urllib.error.HTTPError) -> dict:
    try:
        return json.loads(e.read().decode('utf-8', 'replace'))
    except ValueError:
        return {}


def olvidar_token() -> None:
    _cache.update(token=None, expira=0.0)


def access_token() -> str:
    """Token de acceso de corta duración; se pide con la clave de larga duración y se reutiliza hasta que vence."""
    if _cache['token'] and time.time() < _cache['expira'] - 60:
        return _cache['token']
    datos = urllib.parse.urlencode({
        'client_id': settings.GMAIL_CLIENT_ID,
        'client_secret': settings.GMAIL_CLIENT_SECRET,
        'refresh_token': settings.GMAIL_REFRESH_TOKEN,
        'grant_type': 'refresh_token',
    }).encode()
    req = urllib.request.Request(TOKEN_URL, data=datos, method='POST',
                                 headers={'Content-Type': 'application/x-www-form-urlencoded'})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            d = _json(r)
    except urllib.error.HTTPError as e:
        err = _cuerpo_error(e).get('error', '')
        if err == 'invalid_grant':
            raise ClaveGmailInvalida(
                'La clave de Gmail caducó o fue revocada (invalid_grant). Genera una nueva con '
                '`python manage.py obtener_token_gmail` (ver apps/api/README.md).'
            ) from e
        raise GmailError(f'Google rechazó la solicitud de token ({e.code} {err}).') from e
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise GmailError(f'No hay conexión con Google: {e}') from e
    _cache.update(token=d['access_token'], expira=time.time() + int(d.get('expires_in', 3600)))
    return _cache['token']


def _enviar_raw(raw: str, token: str) -> None:
    req = urllib.request.Request(
        SEND_URL, data=json.dumps({'raw': raw}).encode(), method='POST',
        headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'},
    )
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        r.read()


class GmailApiBackend(BaseEmailBackend):
    def send_messages(self, email_messages) -> int:
        enviados = 0
        for m in email_messages or []:
            try:
                self._enviar(m)
                enviados += 1
            except Exception:  # noqa: BLE001 — con fail_silently=True el llamador decide qué hacer
                if not self.fail_silently:
                    raise
        return enviados

    def _enviar(self, m) -> None:
        # Gmail envía «como» la cuenta autorizada: el From debe ser esa cuenta o Gmail lo reescribe.
        raw = base64.urlsafe_b64encode(m.message().as_bytes(linesep='\r\n')).decode()
        for intento in (1, 2):
            try:
                _enviar_raw(raw, access_token())
                return
            except urllib.error.HTTPError as e:
                if e.code == 401 and intento == 1:  # el token de acceso pudo vencer antes de lo previsto
                    olvidar_token()
                    continue
                err = _cuerpo_error(e).get('error', {})
                detalle = err.get('message') if isinstance(err, dict) else err
                raise GmailError(f'Gmail rechazó el envío ({e.code}): {detalle}') from e
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                raise GmailError(f'No hay conexión con Gmail: {e}') from e
