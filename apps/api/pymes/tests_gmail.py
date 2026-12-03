"""Pruebas del envío por la API de Gmail. No usan la red: se simulan las respuestas de Google."""
import base64
import email
import io
import json
import tempfile
import urllib.error
from pathlib import Path
from unittest import mock

from django.core.mail import EmailMessage
from django.test import SimpleTestCase, override_settings

from pymes import gmail
from pymes.management.commands.obtener_token_gmail import desafio_pkce, fijar_variable_env

CONF = dict(GMAIL_CLIENT_ID='id-prueba', GMAIL_CLIENT_SECRET='secreto-prueba', GMAIL_REFRESH_TOKEN='clave-prueba',
            GMAIL_SENDER='envia@example.com')


class Resp:
    """Respuesta falsa de urlopen (sirve como context manager)."""

    def __init__(self, cuerpo=None):
        self._b = json.dumps(cuerpo or {}).encode()

    def read(self):
        return self._b

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def http_error(code, cuerpo):
    return urllib.error.HTTPError('https://x', code, 'err', {}, io.BytesIO(json.dumps(cuerpo).encode()))


def mensaje(**kw):
    return EmailMessage(subject='Recibimos tu solicitud · ANG-1', body='Hola ñandú', from_email='Tótem <envia@example.com>',
                        to=['pyme@example.com'], **kw)


@override_settings(**CONF)
class GmailBackendTests(SimpleTestCase):
    def setUp(self):
        gmail.olvidar_token()
        self.addCleanup(gmail.olvidar_token)

    def test_envia_mime_valido_con_token_de_acceso(self):
        llamadas = []

        def falso(req, timeout=None):
            llamadas.append(req)
            if req.full_url == gmail.TOKEN_URL:
                return Resp({'access_token': 'tok', 'expires_in': 3600})
            return Resp({'id': 'abc'})

        with mock.patch('pymes.gmail.urllib.request.urlopen', falso):
            n = gmail.GmailApiBackend().send_messages([mensaje()])

        self.assertEqual(n, 1)
        token_req, envio_req = llamadas
        self.assertIn(b'grant_type=refresh_token', token_req.data)
        self.assertIn(b'refresh_token=clave-prueba', token_req.data)
        self.assertEqual(envio_req.full_url, gmail.SEND_URL)
        self.assertEqual(envio_req.get_header('Authorization'), 'Bearer tok')
        raw = json.loads(envio_req.data)['raw']
        msg = email.message_from_bytes(base64.urlsafe_b64decode(raw))
        self.assertEqual(msg['To'], 'pyme@example.com')
        self.assertIn('ANG-1', str(email.header.make_header(email.header.decode_header(msg['Subject']))))
        self.assertIn('ñandú', msg.get_payload(decode=True).decode('utf-8'))

    def test_reutiliza_el_token_de_acceso(self):
        pedidos_de_token = []

        def falso(req, timeout=None):
            if req.full_url == gmail.TOKEN_URL:
                pedidos_de_token.append(1)
                return Resp({'access_token': 'tok', 'expires_in': 3600})
            return Resp({})

        with mock.patch('pymes.gmail.urllib.request.urlopen', falso):
            gmail.GmailApiBackend().send_messages([mensaje(), mensaje()])
        self.assertEqual(len(pedidos_de_token), 1)

    def test_clave_caducada_da_un_mensaje_claro(self):
        def falso(req, timeout=None):
            raise http_error(400, {'error': 'invalid_grant'})

        with mock.patch('pymes.gmail.urllib.request.urlopen', falso):
            with self.assertRaises(gmail.ClaveGmailInvalida) as cm:
                gmail.GmailApiBackend().send_messages([mensaje()])
        self.assertIn('obtener_token_gmail', str(cm.exception))

    def test_fail_silently_no_lanza_y_cuenta_cero(self):
        def falso(req, timeout=None):
            raise http_error(400, {'error': 'invalid_grant'})

        with mock.patch('pymes.gmail.urllib.request.urlopen', falso):
            self.assertEqual(gmail.GmailApiBackend(fail_silently=True).send_messages([mensaje()]), 0)

    def test_token_de_acceso_vencido_se_renueva_una_vez(self):
        estado = {'tokens': 0, 'envios': 0}

        def falso(req, timeout=None):
            if req.full_url == gmail.TOKEN_URL:
                estado['tokens'] += 1
                return Resp({'access_token': f'tok{estado["tokens"]}', 'expires_in': 3600})
            estado['envios'] += 1
            if estado['envios'] == 1:
                raise http_error(401, {'error': {'message': 'Invalid Credentials'}})
            return Resp({})

        with mock.patch('pymes.gmail.urllib.request.urlopen', falso):
            self.assertEqual(gmail.GmailApiBackend().send_messages([mensaje()]), 1)
        self.assertEqual((estado['tokens'], estado['envios']), (2, 2))

    def test_error_de_gmail_incluye_el_motivo(self):
        def falso(req, timeout=None):
            if req.full_url == gmail.TOKEN_URL:
                return Resp({'access_token': 'tok', 'expires_in': 3600})
            raise http_error(403, {'error': {'message': 'Gmail API has not been used in project'}})

        with mock.patch('pymes.gmail.urllib.request.urlopen', falso):
            with self.assertRaises(gmail.GmailError) as cm:
                gmail.GmailApiBackend().send_messages([mensaje()])
        self.assertIn('403', str(cm.exception))
        self.assertIn('Gmail API has not been used', str(cm.exception))


class AutorizacionTests(SimpleTestCase):
    def test_desafio_pkce_rfc7636(self):
        # Vector de prueba del propio RFC 7636, apéndice B
        self.assertEqual(desafio_pkce('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),
                         'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')

    def test_fijar_variable_env_reemplaza_agrega_y_no_duplica(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d) / '.env'
            ruta.write_text('A=1\nGMAIL_REFRESH_TOKEN=\nB=2\n', encoding='utf-8')
            fijar_variable_env(ruta, 'GMAIL_REFRESH_TOKEN', 'nueva')
            self.assertEqual(ruta.read_text(encoding='utf-8'), 'A=1\nGMAIL_REFRESH_TOKEN=nueva\nB=2\n')
            fijar_variable_env(ruta, 'GMAIL_REFRESH_TOKEN', 'otra')
            self.assertEqual(ruta.read_text(encoding='utf-8').count('GMAIL_REFRESH_TOKEN'), 1)
            fijar_variable_env(ruta, 'NUEVA', 'x')
            self.assertTrue(ruta.read_text(encoding='utf-8').endswith('NUEVA=x\n'))
            nuevo = Path(d) / 'otro.env'  # archivo que aún no existe
            fijar_variable_env(nuevo, 'K', 'v')
            self.assertEqual(nuevo.read_text(encoding='utf-8'), 'K=v\n')
