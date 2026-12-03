import getpass

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError

from pymes.permissions import GRUPO_GUIAS


class Command(BaseCommand):
    help = 'Crea (o actualiza) la cuenta de un guía del Centro de Visitantes para entrar al panel /admin.'

    def add_arguments(self, parser):
        parser.add_argument('email')
        parser.add_argument('--nombre', default='', help='Nombre visible en el historial, p. ej. "Guía Pamela".')

    def handle(self, *args, email, nombre, **opts):
        email = email.strip().lower()
        if '@' not in email:
            raise CommandError('Ingresa un correo válido.')
        User = get_user_model()
        user, creado = User.objects.get_or_create(username=email, defaults={'email': email})

        password = getpass.getpass('Contraseña: ')
        if password != getpass.getpass('Repite la contraseña: '):
            raise CommandError('Las contraseñas no coinciden.')
        try:
            validate_password(password, user)
        except ValidationError as e:
            raise CommandError(' '.join(e.messages)) from e

        nombres = nombre.strip().split(' ', 1)
        user.email = email
        user.first_name = nombres[0] if nombre.strip() else user.first_name
        user.last_name = nombres[1] if len(nombres) > 1 else user.last_name
        user.is_active = True
        user.set_password(password)
        user.save()
        user.groups.add(Group.objects.get_or_create(name=GRUPO_GUIAS)[0])
        self.stdout.write(self.style.SUCCESS(f'Guía {"creado" if creado else "actualizado"}: {email}'))
