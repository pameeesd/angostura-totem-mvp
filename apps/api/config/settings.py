"""
Configuración del backend del Tótem Angostura (Django 5 + DRF).

Todo lo que cambia entre entornos se lee de variables de entorno (ver `.env.example`).
Por defecto usa SQLite para poder partir sin instalar PostgreSQL; en Render se usa
la base PostgreSQL de Supabase mediante DATABASE_URL (ADR-01 / ADR-05).
"""
import os
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent

try:  # carga apps/api/.env si existe (en Render las variables vienen del panel)
    from dotenv import load_dotenv

    load_dotenv(BASE_DIR / '.env')
except ImportError:  # pragma: no cover
    pass


def env(key: str, default: str = '') -> str:
    """Valor de la variable; si no existe o quedó vacía en el .env, el valor por defecto."""
    return os.environ.get(key, '').strip() or default


def env_bool(key: str, default: bool = False) -> bool:
    v = env(key)
    return default if v == '' else v.lower() in ('1', 'true', 'yes', 'si', 'sí', 'on')


def env_list(key: str, default: str = '') -> list[str]:
    return [x.strip() for x in env(key, default).split(',') if x.strip()]


DEBUG = env_bool('DJANGO_DEBUG', False)

SECRET_KEY = env('DJANGO_SECRET_KEY')
if not SECRET_KEY:
    if not DEBUG:
        raise ImproperlyConfigured('Falta DJANGO_SECRET_KEY (obligatoria con DJANGO_DEBUG=false).')
    SECRET_KEY = 'solo-desarrollo-no-usar-en-produccion'

ALLOWED_HOSTS = env_list('DJANGO_ALLOWED_HOSTS', 'localhost,127.0.0.1')
if render_host := env('RENDER_EXTERNAL_HOSTNAME'):  # Render la define sola
    ALLOWED_HOSTS.append(render_host)

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'corsheaders',
    'pymes',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'
WSGI_APPLICATION = 'config.wsgi.application'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

# --- Base de datos ---
# DATABASE_URL vacía (o ausente) = SQLite local, sin instalar nada.
if env('DATABASE_URL'):
    _db = dj_database_url.parse(
        env('DATABASE_URL'), conn_max_age=int(env('DB_CONN_MAX_AGE', '60')), conn_health_checks=True,
    )
    # Una base remota (Supabase) exige conexión cifrada aunque la URL no lo indique: sin esto, psycopg usa
    # «prefer» y aceptaría una conexión sin cifrar. Solo se omite para una base local (localhost).
    if 'postgresql' in _db['ENGINE'] and _db.get('HOST') not in ('', 'localhost', '127.0.0.1', '::1'):
        _db.setdefault('OPTIONS', {}).setdefault('sslmode', env('DB_SSLMODE', 'require'))
    DATABASES = {'default': _db}
else:
    DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': BASE_DIR / 'db.sqlite3'}}
if env_bool('DB_DISABLE_SERVER_SIDE_CURSORS'):
    DATABASES['default']['DISABLE_SERVER_SIDE_CURSORS'] = True

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 10}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'es-cl'
TIME_ZONE = 'America/Santiago'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'

# --- Fotos de las ofertas (pymes/almacen.py) ---
SUPABASE_URL = env('SUPABASE_URL').rstrip('/')
SUPABASE_SERVICE_KEY = env('SUPABASE_SERVICE_KEY')  # secreta: solo en el servidor
SUPABASE_BUCKET = env('SUPABASE_BUCKET', 'ofertas') or 'ofertas'
FOTOS_LOCALES = DEBUG  # sin Supabase, en desarrollo se guardan en media/
# --- Geocodificación del catálogo (pymes/geocodificar.py) ---
# Clave de MapTiler de SERVIDOR (sin «Allowed HTTP origins»); distinta de VITE_MAPTILER_KEY del frontend.
# Sin ella, la carga del catálogo usa solo OpenStreetMap (Nominatim).
MAPTILER_KEY = env('MAPTILER_KEY')

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage'},
}

# --- API ---
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': ['rest_framework.authentication.SessionAuthentication'],
    'DEFAULT_PERMISSION_CLASSES': ['pymes.permissions.EsGuia'],
    'DEFAULT_RENDERER_CLASSES': ['rest_framework.renderers.JSONRenderer']
    + (['rest_framework.renderers.BrowsableAPIRenderer'] if DEBUG else []),
    'DEFAULT_PARSER_CLASSES': ['rest_framework.parsers.JSONParser'],
    'DEFAULT_THROTTLE_RATES': {
        'solicitudes': env('SOLICITUDES_RATE', '20/hour'),
        'login': '10/min',
        'correcciones': env('CORRECCIONES_RATE', '20/hour'),
        'fotos': env('FOTOS_RATE', '100/hour'),
    },
}

# --- Sesión, CSRF y CORS (RNF-04) ---
COOKIE_SAMESITE = env('COOKIE_SAMESITE', 'Lax')
SESSION_COOKIE_SAMESITE = COOKIE_SAMESITE
CSRF_COOKIE_SAMESITE = COOKIE_SAMESITE
SESSION_COOKIE_SECURE = not DEBUG or COOKIE_SAMESITE == 'None'
CSRF_COOKIE_SECURE = SESSION_COOKIE_SECURE
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_AGE = 8 * 60 * 60  # una jornada del guía
CSRF_TRUSTED_ORIGINS = env_list('CSRF_TRUSTED_ORIGINS', 'http://localhost:5173')
CORS_ALLOWED_ORIGINS = env_list('CORS_ALLOWED_ORIGINS')
CORS_ALLOW_CREDENTIALS = True
CORS_URLS_REGEX = r'^/api/.*$'

if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')  # Render termina TLS en su proxy
    SECURE_SSL_REDIRECT = env_bool('SECURE_SSL_REDIRECT', True)
    SECURE_REDIRECT_EXEMPT = [r'^api/v1/salud/$']
    SECURE_CONTENT_TYPE_NOSNIFF = True

# --- Correo: API de Gmail por HTTPS (ADR-05; el SMTP está bloqueado en Render gratis) ---
# Cómo configurarlo y renovar la clave: apps/api/README.md, sección «Correo (API de Gmail)».
GMAIL_CLIENT_ID = env('GMAIL_CLIENT_ID')
GMAIL_CLIENT_SECRET = env('GMAIL_CLIENT_SECRET')
GMAIL_REFRESH_TOKEN = env('GMAIL_REFRESH_TOKEN')
GMAIL_SENDER = env('GMAIL_SENDER')  # la cuenta de Gmail que autorizó la clave; es el remitente de todos los correos
if GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET and GMAIL_REFRESH_TOKEN:
    EMAIL_BACKEND = 'pymes.gmail.GmailApiBackend'
else:
    EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'  # sin clave: los correos se imprimen en la consola
EMAIL_TIMEOUT = 10
DEFAULT_FROM_EMAIL = env('DEFAULT_FROM_EMAIL') or (
    f'Tótem Angostura <{GMAIL_SENDER}>' if GMAIL_SENDER else 'Tótem Angostura <no-responder@localhost>'
)
REPLY_TO_EMAIL = env('REPLY_TO_EMAIL')
# Dirección pública del formulario: los correos de observación enlazan a {FRONTEND_URL}/registro?token=…
FRONTEND_URL = env('FRONTEND_URL', 'http://localhost:5173').rstrip('/')
# Días que dura el enlace de corrección
TOKEN_CORRECCION_DIAS = 14

# --- Propias del proyecto ---
DEMO_RESET_ENABLED = env_bool('DEMO_RESET_ENABLED', DEBUG)

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {'console': {'class': 'logging.StreamHandler'}},
    'root': {'handlers': ['console'], 'level': 'INFO'},
}
