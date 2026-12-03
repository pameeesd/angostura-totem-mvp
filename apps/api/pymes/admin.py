"""Admin nativo de Django (/django-admin/): solo soporte técnico. El guía trabaja en el panel del frontend,
que aplica las reglas de negocio y registra la auditoría."""
from django.contrib import admin

from .models import Auditoria, Categoria, Oferta, Pyme


@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ['slug', 'nombre_es', 'nombre_en', 'orden']


class OfertaInline(admin.TabularInline):
    model = Oferta
    extra = 0


class AuditoriaInline(admin.TabularInline):
    model = Auditoria
    extra = 0
    can_delete = False
    readonly_fields = ['fecha', 'autor', 'accion', 'detalle', 'anterior']
    fields = readonly_fields

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Pyme)
class PymeAdmin(admin.ModelAdmin):
    list_display = ['codigo', 'nombre', 'estado', 'categoria', 'comuna', 'creada']
    list_filter = ['estado', 'categoria', 'comuna']
    search_fields = ['codigo', 'nombre', 'rut', 'email']
    readonly_fields = ['codigo', 'creada', 'actualizada']
    inlines = [OfertaInline, AuditoriaInline]


@admin.register(Auditoria)
class AuditoriaAdmin(admin.ModelAdmin):
    list_display = ['fecha', 'pyme', 'autor', 'accion']
    list_filter = ['accion']
    readonly_fields = ['pyme', 'fecha', 'usuario', 'autor', 'accion', 'detalle', 'anterior']

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
