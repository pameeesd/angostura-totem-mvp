from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register('admin/solicitudes', views.SolicitudAdminViewSet, basename='solicitud-admin')

urlpatterns = [
    path('salud/', views.SaludView.as_view(), name='salud'),
    # Público
    path('catalogo/', views.CatalogoView.as_view(), name='catalogo'),
    path('catalogo/<int:pk>/', views.CatalogoFichaView.as_view(), name='catalogo-ficha'),
    path('categorias/', views.CategoriasView.as_view(), name='categorias'),
    path('fotos/', views.FotoSubirView.as_view(), name='foto-subir'),
    path('solicitudes/', views.SolicitudCrearView.as_view(), name='solicitud-crear'),
    path('solicitudes/corregir/abrir/', views.CorreccionAbrirView.as_view(), name='correccion-abrir'),
    path('solicitudes/corregir/', views.CorreccionEnviarView.as_view(), name='correccion-enviar'),
    # Sesión del guía
    path('auth/me/', views.MeView.as_view(), name='auth-me'),
    path('auth/login/', views.LoginView.as_view(), name='auth-login'),
    path('auth/logout/', views.LogoutView.as_view(), name='auth-logout'),
    # Panel del guía
    path('admin/demo/restablecer/', views.DemoRestablecerView.as_view(), name='demo-restablecer'),
    *router.urls,
]
