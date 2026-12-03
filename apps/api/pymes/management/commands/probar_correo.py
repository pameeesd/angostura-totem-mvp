from django.conf import settings
from django.core.mail import EmailMessage, get_connection
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = 'Envía un correo de prueba con la configuración actual. No escribe nada en la base de datos.'

    def add_arguments(self, parser):
        parser.add_argument('destinatario')

    def handle(self, *args, destinatario, **opts):
        if '@' not in destinatario:
            raise CommandError('Ingresa un correo válido.')
        backend = settings.EMAIL_BACKEND.rsplit('.', 1)[-1]
        self.stdout.write(f'Método de envío: {backend}')
        if 'console' in settings.EMAIL_BACKEND.lower():
            self.stdout.write(self.style.WARNING(
                'Los correos solo se imprimen en la consola: faltan GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET o '
                'GMAIL_REFRESH_TOKEN en apps/api/.env.'))
        msg = EmailMessage(
            subject='Prueba de correo · Tótem Angostura',
            body='Si lees esto, el envío de correos del Tótem Angostura funciona.',
            from_email=settings.DEFAULT_FROM_EMAIL, to=[destinatario],
            reply_to=[settings.REPLY_TO_EMAIL] if settings.REPLY_TO_EMAIL else None,
            connection=get_connection(fail_silently=False),
        )
        try:
            msg.send()
        except Exception as e:  # noqa: BLE001
            raise CommandError(f'No se pudo enviar: {e}') from e
        if 'console' in settings.EMAIL_BACKEND.lower():
            self.stdout.write(self.style.WARNING('No se envió nada: el correo solo se imprimió arriba.'))
        else:
            self.stdout.write(self.style.SUCCESS(f'Enviado a {destinatario}. Revisa también la carpeta de spam.'))
