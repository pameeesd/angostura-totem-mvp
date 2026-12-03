import os

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.views.generic import RedirectView

admin.site.site_header = 'Tótem Angostura · administración técnica'

# La API no tiene página propia: quien abre la raíz (o /admin) en el navegador va a la web del tótem.
FRONTEND_URL = os.environ.get('FRONTEND_URL', '').strip() or 'http://localhost:5173'

urlpatterns = [
    path('', RedirectView.as_view(url=f'{FRONTEND_URL}/')),
    path('admin/', RedirectView.as_view(url=f'{FRONTEND_URL}/admin')),
    # Admin nativo de Django: solo para soporte técnico. El guía usa /admin del frontend.
    path('django-admin/', admin.site.urls),
    path('api/v1/', include('pymes.urls')),
]

# Fotos guardadas en disco, solo en desarrollo (`static` no agrega nada con DEBUG=False)
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
