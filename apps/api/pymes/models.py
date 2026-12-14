import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from .constantes import COMUNAS_VALIDAS, Dias, Estado, OrigenUbicacion, Rubro


class Categoria(models.Model):
    """Categoría del mapa y del catálogo del tótem (los pines de `public/map/pins`)."""

    slug = models.SlugField(primary_key=True, max_length=30)
    nombre_es = models.CharField(max_length=60)
    nombre_en = models.CharField(max_length=60)
    orden = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['orden', 'slug']
        verbose_name = 'categoría'

    def __str__(self):
        return self.nombre_es


class PymeQuerySet(models.QuerySet):
    def publicadas(self):
        """Lo único que puede ver el visitante (RF-10 / RNF-06): filtro a nivel de consulta SQL."""
        return self.filter(estado=Estado.PUBLICADA)


class Pyme(models.Model):
    """Ficha de una pyme, desde que llega la solicitud hasta que se publica, inactiva o rechaza.

    Los datos privados de gestión (RUT, correo, verificaciones, observaciones) viven en la misma fila,
    pero nunca salen por los endpoints públicos: el serializer del catálogo solo expone los campos
    de atención comercial (RN-05).
    """

    codigo = models.CharField('código', max_length=20, unique=True, blank=True, editable=False)
    estado = models.CharField(max_length=12, choices=Estado.choices, default=Estado.PENDIENTE, db_index=True)
    creada = models.DateTimeField(default=timezone.now)
    actualizada = models.DateTimeField(auto_now=True)

    # Negocio
    nombre = models.CharField(max_length=120)
    rubro = models.CharField(max_length=12, choices=Rubro.choices)
    categoria = models.ForeignKey(
        Categoria, on_delete=models.PROTECT, null=True, blank=True, related_name='pymes',
        help_text='Categoría con que aparece en el tótem. La asigna el guía al aprobar.',
    )
    rut = models.CharField('RUT', max_length=12, help_text='Formateado: 76.543.210-3')

    # Contacto
    email = models.EmailField('correo (privado)', help_text='Solo para gestión; nunca se muestra en el tótem (RN-05).')
    telefono = models.CharField('teléfono público', max_length=20, blank=True)
    whatsapp = models.CharField('WhatsApp público', max_length=20, blank=True)
    canales_extra = models.JSONField(
        default=list, blank=True,
        help_text='Otros canales públicos a mostrar como ícono: "email", "ig", "fb", "web".',
    )
    enlaces = models.JSONField(
        default=dict, blank=True,
        help_text='Direcciones públicas de sus redes y sitio web: {"ig": "https://…", "fb": "https://…", "web": "https://…"}.',
    )

    # Horario (DEC-30): sin días = «Atención previa reserva»
    dias = models.CharField(max_length=10, choices=Dias.choices, blank=True)
    hora_desde = models.TimeField(null=True, blank=True)
    hora_hasta = models.TimeField(null=True, blank=True)
    previa_reserva = models.BooleanField(default=False)

    # Ubicación (RF-11, RF-12, RNF-07): WGS 84 con 6 decimales.
    # Puede faltar solo en fichas cargadas del catálogo oficial que no se lograron ubicar: no se publican
    # hasta que el guía fije el punto (RF-13). El formulario siempre exige coordenadas.
    direccion = models.CharField('dirección o referencia', max_length=300)
    comuna = models.CharField(max_length=60)
    lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    ubicacion_origen = models.CharField(
        'origen de la ubicación', max_length=13, choices=OrigenUbicacion.choices, default=OrigenUbicacion.FORMULARIO,
    )
    ubicacion_detalle = models.CharField(
        'detalle del origen', max_length=200, blank=True,
        help_text='Ej.: «MapTiler: Los Boldos, Santa Bárbara» o el origen anotado en el catálogo.',
    )
    # ID del registro en el catálogo oficial (P001…). Permite volver a cargarlo sin duplicar.
    ref_catalogo = models.CharField('ID en el catálogo', max_length=10, blank=True, db_index=True)

    # Descripción (DEC-29: el inglés lo revisa el guía)
    descripcion_es = models.TextField('descripción (español)', blank=True)
    descripcion_en = models.TextField('descripción (inglés)', blank=True)
    descripcion_desde_ia = models.BooleanField(default=False)

    # Idioma en que la persona llenó el formulario: los correos le llegan en ese idioma
    idioma = models.CharField(max_length=2, choices=[('es', 'Español'), ('en', 'English')], default='es')
    # True si el solicitante corrigió la ficha tras una observación; el guía la ve marcada hasta dictaminar
    corregida = models.BooleanField(default=False)

    # Revisión del guía (RN-04)
    rut_verificado = models.BooleanField('RUT revisado en el SII', default=False)
    ubicacion_verificada = models.BooleanField('ubicación validada', default=False)
    observacion = models.TextField(blank=True)
    motivo_rechazo = models.TextField(blank=True)
    rechazo_definitivo = models.BooleanField(default=False)

    objects = PymeQuerySet.as_manager()

    class Meta:
        ordering = ['-creada']

    def __str__(self):
        return f'{self.codigo} · {self.nombre}'

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.codigo:
            self.codigo = f'ANG-{self.creada.year}-{self.pk:04d}'
            type(self).objects.filter(pk=self.pk).update(codigo=self.codigo)

    @property
    def territorio_ok(self) -> bool:
        return self.comuna in COMUNAS_VALIDAS

    def faltantes_para_publicar(self) -> list[str]:
        """Condiciones de RN-02 / RF-13. Lista vacía = se puede publicar."""
        f = []
        if not self.territorio_ok:
            f.append('la comuna está fuera de Santa Bárbara y Quilaco')
        if not self.rut_verificado:
            f.append('revisar el RUT en el SII')
        if not self.ubicacion_verificada:
            f.append('validar la ubicación')
        if self.lat is None or self.lng is None:
            f.append('faltan las coordenadas')
        if not self.nombre.strip():
            f.append('falta el nombre')
        if not self.categoria_id:
            f.append('asignar la categoría del tótem')
        if not self.descripcion_es.strip():
            f.append('falta la descripción')
        if not (self.telefono.strip() or self.whatsapp.strip()):
            f.append('falta un teléfono o WhatsApp de contacto')
        return f


class Oferta(models.Model):
    class Tipo(models.TextChoices):
        PRODUCTO = 'producto', 'Producto'
        SERVICIO = 'servicio', 'Servicio'

    pyme = models.ForeignKey(Pyme, on_delete=models.CASCADE, related_name='ofertas')
    tipo = models.CharField(max_length=10, choices=Tipo.choices)
    nombre = models.CharField(max_length=120)
    precio_clp = models.PositiveIntegerField('precio (CLP)')
    duracion = models.CharField('duración', max_length=60, blank=True)
    orden = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['orden', 'id']
        verbose_name = 'oferta'

    def __str__(self):
        return self.nombre


class Foto(models.Model):
    """Foto de una oferta. Se sube antes de enviar el formulario y se vincula al recibir la solicitud.

    El id (UUID) es imposible de adivinar: solo quien subió la foto puede adjuntarla.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    oferta = models.ForeignKey(Oferta, on_delete=models.SET_NULL, null=True, blank=True, related_name='fotos')
    ruta = models.CharField(max_length=100)
    almacen = models.CharField('almacén', max_length=10)  # 'supabase' o 'local'
    nombre = models.CharField('nombre original', max_length=120, blank=True)
    orden = models.PositiveSmallIntegerField(default=0)
    creada = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['orden', 'creada']

    def __str__(self):
        return self.nombre or self.ruta


class TokenActualizacion(models.Model):
    """Enlace de un solo uso para que la pyme corrija su solicitud tras una observación (docs/rectificacion-por-enlace.md).

    Solo se guarda el hash del token: el valor original existe únicamente en el correo enviado al solicitante.
    """

    pyme = models.ForeignKey(Pyme, on_delete=models.CASCADE, related_name='tokens')
    token_hash = models.CharField(max_length=64, unique=True)
    creado = models.DateTimeField(default=timezone.now)
    expira = models.DateTimeField()
    usado = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = 'token de actualización'
        verbose_name_plural = 'tokens de actualización'

    def __str__(self):
        return f'{self.pyme.codigo} · {"usado" if self.usado else "vigente hasta " + self.expira:%Y-%m-%d}'


class Auditoria(models.Model):
    """Historial de cambios (DEC-05 / RNF-08): quién, cuándo, qué y los valores anteriores."""

    pyme = models.ForeignKey(Pyme, on_delete=models.CASCADE, related_name='auditoria')
    fecha = models.DateTimeField(default=timezone.now)
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    autor = models.CharField(max_length=150, help_text='Nombre visible (se conserva aunque se borre el usuario).')
    accion = models.CharField('acción', max_length=60)
    detalle = models.TextField(blank=True)
    anterior = models.JSONField('valores anteriores', null=True, blank=True)

    class Meta:
        ordering = ['fecha', 'id']
        verbose_name = 'registro de auditoría'
        verbose_name_plural = 'auditoría'

    def __str__(self):
        return f'{self.fecha:%Y-%m-%d %H:%M} · {self.accion}'
