from django.apps import AppConfig
from django.db.models.signals import post_migrate


def _datos_base(sender, **kwargs):
    """Después de cada `migrate`: categorías del tótem y grupo «Guías» (idempotente)."""
    from django.contrib.auth.models import Group

    from .constantes import CATEGORIAS
    from .models import Categoria
    from .permissions import GRUPO_GUIAS

    for orden, (slug, es, en) in enumerate(CATEGORIAS):
        Categoria.objects.update_or_create(slug=slug, defaults={'nombre_es': es, 'nombre_en': en, 'orden': orden})
    Group.objects.get_or_create(name=GRUPO_GUIAS)


class PymesConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'pymes'
    verbose_name = 'Pymes y catálogo'

    def ready(self):
        post_migrate.connect(_datos_base, sender=self)
