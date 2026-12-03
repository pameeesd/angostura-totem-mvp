from rest_framework.permissions import BasePermission

GRUPO_GUIAS = 'Guías'


def es_guia(user) -> bool:
    return bool(
        user and user.is_authenticated and user.is_active
        and (user.is_staff or user.groups.filter(name=GRUPO_GUIAS).exists())
    )


class EsGuia(BasePermission):
    """Guía del Centro de Visitantes (RN-01 / DEC-12): usuario del grupo «Guías» o personal técnico."""

    message = 'Debes iniciar sesión como guía.'

    def has_permission(self, request, view):
        return es_guia(request.user)
