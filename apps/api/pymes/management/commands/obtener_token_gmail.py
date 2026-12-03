import base64
import hashlib
import http.server
import json
import re
import secrets
import tempfile
import threading
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from pymes.gmail import SCOPE, TOKEN_URL

AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
VARIABLE = 'GMAIL_REFRESH_TOKEN'


def fijar_variable_env(ruta: Path, clave: str, valor: str) -> None:
    """Pone `clave=valor` en el archivo .env (reemplaza la línea si existe; si no, la agrega). Sin imprimir el valor."""
    lineas = ruta.read_text(encoding='utf-8').splitlines() if ruta.exists() else []
    patron = re.compile(rf'^\s*{re.escape(clave)}\s*=')
    nuevas, puesta = [], False
    for ln in lineas:
        if patron.match(ln):
            if not puesta:
                nuevas.append(f'{clave}={valor}')
                puesta = True
        else:
            nuevas.append(ln)
    if not puesta:
        nuevas.append(f'{clave}={valor}')
    # se escribe en un archivo temporal y se reemplaza: un corte no deja el .env a medias
    with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=ruta.parent, delete=False, newline='\n') as t:
        t.write('\n'.join(nuevas) + '\n')
    Path(t.name).replace(ruta)


def desafio_pkce(verificador: str) -> str:
    return base64.urlsafe_b64encode(hashlib.sha256(verificador.encode()).digest()).rstrip(b'=').decode()


class Command(BaseCommand):
    help = ('Autoriza el envío de correos con la cuenta de Gmail (se hace una vez, y de nuevo si la clave caduca) y '
            'guarda GMAIL_REFRESH_TOKEN en apps/api/.env. Se abre el navegador para elegir la cuenta.')

    def add_arguments(self, parser):
        parser.add_argument('--no-abrir', action='store_true', help='Solo imprime el enlace; no abre el navegador.')

    def handle(self, *args, no_abrir=False, **opts):
        if not (settings.GMAIL_CLIENT_ID and settings.GMAIL_CLIENT_SECRET):
            raise CommandError('Faltan GMAIL_CLIENT_ID y GMAIL_CLIENT_SECRET en apps/api/.env (ver apps/api/README.md).')

        verificador = secrets.token_urlsafe(64)
        estado = secrets.token_urlsafe(16)
        recibido: dict = {}
        hecho = threading.Event()

        class Receptor(http.server.BaseHTTPRequestHandler):
            def do_GET(self):  # noqa: N802
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                if 'code' in q or 'error' in q:
                    recibido.update({k: v[0] for k, v in q.items()})
                    ok = 'code' in q and q.get('state', [''])[0] == estado
                    self.send_response(200 if ok else 400)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    self.end_headers()
                    self.wfile.write(
                        ('<h2>Listo. Ya puedes cerrar esta ventana y volver a la terminal.</h2>' if ok
                         else '<h2>No se pudo autorizar. Vuelve a la terminal.</h2>').encode())
                    hecho.set()
                else:
                    self.send_response(404)
                    self.end_headers()

            def log_message(self, *a):  # silencio: la URL lleva el código de autorización
                pass

        servidor = http.server.HTTPServer(('127.0.0.1', 0), Receptor)
        redirect = f'http://127.0.0.1:{servidor.server_port}'
        params = {
            'client_id': settings.GMAIL_CLIENT_ID, 'redirect_uri': redirect, 'response_type': 'code',
            'scope': SCOPE, 'access_type': 'offline', 'prompt': 'consent', 'state': estado,
            'code_challenge': desafio_pkce(verificador), 'code_challenge_method': 'S256',
        }
        if settings.GMAIL_SENDER:
            params['login_hint'] = settings.GMAIL_SENDER
        url = AUTH_URL + '?' + urllib.parse.urlencode(params)

        self.stdout.write('Se abrirá el navegador. Elige la cuenta de Gmail que enviará los correos y acepta el permiso.')
        self.stdout.write('Si Google muestra «no verificó esta app»: Avanzado → Continuar (es tu propia app).')
        if no_abrir or not webbrowser.open(url):
            self.stdout.write('\nAbre este enlace en el navegador:\n' + url)
        servidor.timeout = 300
        threading.Thread(target=servidor.handle_request, daemon=True).start()
        if not hecho.wait(timeout=300):
            servidor.server_close()
            raise CommandError('Pasaron 5 minutos sin respuesta. Vuelve a ejecutar el comando.')
        servidor.server_close()

        if 'code' not in recibido or recibido.get('state') != estado:
            raise CommandError(f'Google no entregó el código ({recibido.get("error", "estado inválido")}).')

        datos = urllib.parse.urlencode({
            'code': recibido['code'], 'client_id': settings.GMAIL_CLIENT_ID,
            'client_secret': settings.GMAIL_CLIENT_SECRET, 'redirect_uri': redirect,
            'grant_type': 'authorization_code', 'code_verifier': verificador,
        }).encode()
        req = urllib.request.Request(TOKEN_URL, data=datos, method='POST',
                                     headers={'Content-Type': 'application/x-www-form-urlencoded'})
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                resp = json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            raise CommandError(f'Google rechazó el canje del código ({e.code}). Revisa el ID y el secreto del cliente.') from e

        token = resp.get('refresh_token')
        if not token:
            raise CommandError(
                'Google no entregó una clave nueva. Quita el acceso previo en https://myaccount.google.com/permissions '
                'y vuelve a ejecutar el comando.')

        ruta = Path(settings.BASE_DIR) / '.env'
        fijar_variable_env(ruta, VARIABLE, token)
        self.stdout.write(self.style.SUCCESS(f'Listo: {VARIABLE} quedó guardada en {ruta} (no se muestra por seguridad).'))
        self.stdout.write('Comprueba el envío con: python manage.py probar_correo tucorreo@ejemplo.cl')
