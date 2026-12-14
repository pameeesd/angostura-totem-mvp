from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.db import connection, transaction
from django.http import Http404
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from . import almacen, servicios
from .constantes import FOTO_MAX_BYTES
from .models import Categoria, Foto, Pyme
from .permissions import es_guia
from .serializers import (
    AprobarSerializer, CatalogoSerializer, CategoriaSerializer, EdicionSerializer, MensajeSerializer,
    RechazoSerializer, SolicitudAdminSerializer, SolicitudEntradaSerializer, VerificacionesSerializer,
    foto_json, formulario_de,
)


# --------------------------------------------------------------------------------------------
# Público (tótem y formulario): sin sesión
# --------------------------------------------------------------------------------------------

class Publica(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]


class SaludView(Publica):
    """GET /api/v1/salud/ — para el keep-alive de Render y el monitoreo (ADR-05)."""

    def get(self, request):
        connection.ensure_connection()
        return Response({'ok': True})


class CatalogoView(Publica):
    """GET /api/v1/catalogo/ — fichas PUBLICADAS para el mapa, el catálogo y el asistente (RF-10)."""

    def get(self, request):
        qs = (Pyme.objects.publicadas()
              .select_related('categoria').prefetch_related('ofertas__fotos')
              .order_by('categoria__orden', 'nombre'))
        r = Response(CatalogoSerializer(qs, many=True).data)
        r['Cache-Control'] = 'no-cache'  # una ficha aprobada o inactivada debe verse en la siguiente consulta
        return r


class CatalogoFichaView(Publica):
    """GET /api/v1/catalogo/<id>/ — una ficha PUBLICADA (la página que abre el QR del tótem en el celular)."""

    def get(self, request, pk):
        p = get_object_or_404(
            Pyme.objects.publicadas().select_related('categoria').prefetch_related('ofertas__fotos'), pk=pk,
        )
        r = Response(CatalogoSerializer(p).data)
        r['Cache-Control'] = 'no-cache'
        return r


class CategoriasView(Publica):
    def get(self, request):
        return Response(CategoriaSerializer(Categoria.objects.all(), many=True).data)


class SolicitudCrearView(Publica):
    """POST /api/v1/solicitudes/ — formulario de registro de pymes (RF-06). Queda en estado «Pendiente»."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'solicitudes'

    def post(self, request):
        s = SolicitudEntradaSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        pyme = s.save()
        return Response({'id': pyme.codigo}, status=status.HTTP_201_CREATED)


class FotoSubirView(Publica):
    """POST /api/v1/fotos/ (multipart, campo `archivo`) — sube una foto; se vincula al enviar la solicitud."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'fotos'
    parser_classes = [MultiPartParser]

    def post(self, request):
        archivo = request.FILES.get('archivo')
        if archivo is None:
            return _foto_invalida('Falta el archivo.')
        if archivo.size > FOTO_MAX_BYTES:
            return _foto_invalida('Cada foto debe pesar hasta 5 MB.')
        datos = archivo.read()
        tipo = almacen.tipo_de_imagen(datos)
        if tipo is None:
            return _foto_invalida('Solo se aceptan imágenes JPG, PNG o WebP.')
        foto = Foto(nombre=archivo.name[:120])
        foto.ruta = f'{foto.pk.hex}.{tipo[0]}'  # la ruta nunca sale del nombre que mandó el navegador
        try:
            foto.almacen = almacen.guardar(foto.ruta, datos, tipo[1])
        except almacen.AlmacenError as e:
            return Response({'detail': str(e)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        foto.save()
        return Response(foto_json(foto), status=status.HTTP_201_CREATED)


def _foto_invalida(mensaje):
    return Response({'detail': mensaje}, status=status.HTTP_400_BAD_REQUEST)


TOKEN_INVALIDO = 'Este enlace no es válido o ya fue usado.'


def _sin_enlace():
    # Mismo mensaje para inexistente, vencido o usado: no se revela cuál es el caso
    return Response({'detail': TOKEN_INVALIDO}, status=status.HTTP_404_NOT_FOUND)


class CorreccionAbrirView(Publica):
    """POST /api/v1/solicitudes/corregir/abrir/ {token} — devuelve la ficha para precargar el formulario.

    No gasta el token (la persona puede recargar la página). El token va en el cuerpo, no en la URL del API.
    """

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'correcciones'

    def post(self, request):
        t = servicios.token_valido(request.data.get('token'))
        if t is None:
            return _sin_enlace()
        p = Pyme.objects.prefetch_related('ofertas__fotos').get(pk=t.pyme_id)
        r = Response({
            'code': p.codigo, 'name': p.nombre, 'observation': p.observacion,
            'expiresAt': t.expira.isoformat(), 'form': formulario_de(p),
        })
        r['Cache-Control'] = 'no-store'
        return r


class CorreccionEnviarView(Publica):
    """PUT /api/v1/solicitudes/corregir/ {token, …FormData} — aplica la corrección y gasta el token."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'correcciones'

    def put(self, request):
        token = request.data.get('token')
        t = servicios.token_valido(token)
        if t is None:
            return _sin_enlace()
        s = SolicitudEntradaSerializer(data=request.data, context={'pyme': t.pyme})
        s.is_valid(raise_exception=True)  # datos inválidos: 400 y el token sigue vivo
        d = s.validated_data
        with transaction.atomic():
            t = servicios.token_valido(token, bloquear=True)  # revalida con la fila bloqueada (doble envío)
            if t is None:
                return _sin_enlace()
            pyme = servicios.corregir(t, s.campos(d), s.ofertas(d), s.fotos(d), d['lang'])
        return Response({'id': pyme.codigo})


# --------------------------------------------------------------------------------------------
# Sesión del guía (RNF-04: sesión de Django con cookie HttpOnly + CSRF)
# --------------------------------------------------------------------------------------------

def _usuario(u):
    if not es_guia(u):
        return None
    return {'email': u.email or u.get_username(), 'name': u.get_full_name() or u.email or u.get_username()}


@method_decorator(ensure_csrf_cookie, name='dispatch')
class MeView(APIView):
    """GET /api/v1/auth/me/ — sesión actual y token CSRF (el front lo envía en X-CSRFToken)."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response({'user': _usuario(request.user), 'csrfToken': get_token(request)})


@method_decorator(csrf_protect, name='dispatch')
class LoginView(APIView):
    """POST /api/v1/auth/login/ {email, password}"""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    def post(self, request):
        email = str(request.data.get('email', '')).strip()
        password = str(request.data.get('password', ''))
        u = get_user_model().objects.filter(email__iexact=email).order_by('id').first() if email else None
        user = authenticate(request, username=u.get_username(), password=password) if u else None
        if user is None or not es_guia(user):
            return Response({'detail': 'Correo o contraseña incorrectos.'}, status=status.HTTP_400_BAD_REQUEST)
        login(request, user)
        return Response({'user': _usuario(user), 'csrfToken': get_token(request)})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response({'user': None, 'csrfToken': get_token(request)})


# --------------------------------------------------------------------------------------------
# Panel del guía (permiso por defecto: EsGuia)
# --------------------------------------------------------------------------------------------

class SolicitudAdminViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Bandeja, detalle, edición directa y dictamen. Todas las respuestas devuelven la ficha actualizada."""

    serializer_class = SolicitudAdminSerializer
    queryset = Pyme.objects.select_related('categoria').prefetch_related('ofertas__fotos', 'auditoria')
    lookup_value_regex = r'\d+'

    def _ejecutar(self, pk, fn):
        try:
            with transaction.atomic():
                pyme = get_object_or_404(Pyme.objects.select_for_update(), pk=pk)
                fn(pyme)
        except servicios.ReglaNegocio as e:
            return Response({'detail': str(e)}, status=status.HTTP_409_CONFLICT)
        return Response(self.get_serializer(self.get_queryset().get(pk=pk)).data)

    @staticmethod
    def _datos(serializer_class, request, **kw):
        s = serializer_class(data=request.data, **kw)
        s.is_valid(raise_exception=True)
        return s.validated_data

    def partial_update(self, request, pk=None):
        d = self._datos(EdicionSerializer, request, partial=True)
        return self._ejecutar(pk, lambda p: servicios.editar(p, request.user, dict(d)))

    @action(detail=True, methods=['patch'])
    def verificaciones(self, request, pk=None):
        d = self._datos(VerificacionesSerializer, request)
        return self._ejecutar(pk, lambda p: servicios.marcar_verificaciones(p, d.get('rut'), d.get('location')))

    @action(detail=True, methods=['post'])
    def aprobar(self, request, pk=None):
        d = self._datos(AprobarSerializer, request)
        return self._ejecutar(pk, lambda p: servicios.aprobar(p, request.user, d.get('categoria') or None))

    @action(detail=True, methods=['post'])
    def observar(self, request, pk=None):
        d = self._datos(MensajeSerializer, request)
        return self._ejecutar(pk, lambda p: servicios.observar(p, request.user, d['mensaje']))

    @action(detail=True, methods=['post'])
    def rechazar(self, request, pk=None):
        d = self._datos(RechazoSerializer, request)
        return self._ejecutar(pk, lambda p: servicios.rechazar(p, request.user, d['motivo'], d['definitivo']))

    @action(detail=True, methods=['post'])
    def inactivar(self, request, pk=None):
        d = self._datos(MensajeSerializer, request)
        return self._ejecutar(pk, lambda p: servicios.inactivar(p, request.user, d['mensaje']))

    @action(detail=True, methods=['post'])
    def reactivar(self, request, pk=None):
        return self._ejecutar(pk, lambda p: servicios.reactivar(p, request.user))


class DemoRestablecerView(APIView):
    """POST /api/v1/admin/demo/restablecer/ — borra todo y carga los datos ficticios. Solo con DEMO_RESET_ENABLED."""

    def post(self, request):
        if not settings.DEMO_RESET_ENABLED:
            raise Http404
        from .demo import cargar_demo

        cargar_demo(reset=True)
        qs = SolicitudAdminViewSet.queryset.all()
        return Response(SolicitudAdminSerializer(qs, many=True).data)
