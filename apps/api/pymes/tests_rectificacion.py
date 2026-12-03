"""Pruebas del enlace de rectificación (docs/rectificacion-por-enlace.md). Se ejecutan en una base local."""
import re
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core import mail
from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from .constantes import Estado
from .models import Pyme, TokenActualizacion
from .permissions import GRUPO_GUIAS
from .tests import formulario

ABRIR = '/api/v1/solicitudes/corregir/abrir/'
CORREGIR = '/api/v1/solicitudes/corregir/'
INVALIDO = 'Este enlace no es válido o ya fue usado.'


class RectificacionTests(APITestCase):
    def setUp(self):
        cache.clear()  # los límites por IP (20/hora) se guardan en caché y se acumularían entre pruebas
        User = get_user_model()
        self.guia = User.objects.create_user('guia@demo.cl', 'guia@demo.cl', 'clave-segura-123', first_name='Guía')
        self.guia.groups.add(Group.objects.get(name=GRUPO_GUIAS))

    # --- utilidades ---
    def crear(self, **cambios):
        with self.captureOnCommitCallbacks(execute=True):
            r = self.client.post('/api/v1/solicitudes/', formulario(**cambios), format='json')
        self.assertEqual(r.status_code, 201, r.data)
        return Pyme.objects.get(codigo=r.data['id'])

    def observar(self, pyme, mensaje='El pin está sobre el río; confirma el punto en tierra.'):
        self.client.force_login(self.guia)
        with self.captureOnCommitCallbacks(execute=True):
            r = self.client.post(f'/api/v1/admin/solicitudes/{pyme.pk}/observar/', {'mensaje': mensaje}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.client.logout()
        return r

    def token_del_correo(self):
        """Saca el token del enlace del último correo enviado."""
        cuerpo = mail.outbox[-1].body
        m = re.search(r'/registro\?token=([A-Za-z0-9_\-]+)', cuerpo)
        self.assertIsNotNone(m, f'el correo no trae el enlace de corrección:\n{cuerpo}')
        return m.group(1)

    def observada_con_token(self, **cambios):
        p = self.crear(**cambios)
        self.observar(p)
        return p, self.token_del_correo()

    # --- 1. la observación genera el token y el enlace ---
    def test_observar_envia_enlace_y_guarda_solo_el_hash(self):
        p, token = self.observada_con_token()
        t = TokenActualizacion.objects.get(pyme=p)
        self.assertNotEqual(t.token_hash, token)  # nunca se guarda el token original
        self.assertEqual(len(t.token_hash), 64)
        self.assertIsNone(t.usado)
        self.assertGreater(t.expira, timezone.now() + timedelta(days=13))
        self.assertIn('El pin está sobre el río', mail.outbox[-1].body)
        self.assertEqual(mail.outbox[-1].to, [p.email])

    # --- 2. abrir ---
    def test_abrir_con_token_valido_devuelve_el_formulario_precargado(self):
        p, token = self.observada_con_token()
        r = self.client.post(ABRIR, {'token': token}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data['code'], p.codigo)
        self.assertIn('El pin está sobre el río', r.data['observation'])
        f = r.data['form']
        self.assertEqual((f['name'], f['rubro'], f['rut'], f['comuna']), ('Miel del Valle', 'exp', '76.543.210-3', 'q'))
        self.assertEqual((f['from'], f['to'], f['days']), ('10:00', '18:00', 'tue-sun'))
        self.assertEqual(len(f['offers']), 3)
        self.assertEqual(f['offers'][0]['price'], '$ 6.500')
        self.assertFalse(f['pinConfirmed'])  # la pyme debe volver a confirmar el pin
        self.assertNotIn('rut_verificado', f)

    def test_abrir_no_gasta_el_token(self):
        _, token = self.observada_con_token()
        for _ in range(2):
            self.assertEqual(self.client.post(ABRIR, {'token': token}, format='json').status_code, 200)

    def test_token_invalido_vencido_o_usado_da_el_mismo_404(self):
        p, token = self.observada_con_token()
        r1 = self.client.post(ABRIR, {'token': 'no-existe'}, format='json')
        r0 = self.client.post(ABRIR, {}, format='json')
        TokenActualizacion.objects.filter(pyme=p).update(expira=timezone.now() - timedelta(seconds=1))
        r2 = self.client.post(ABRIR, {'token': token}, format='json')
        for r in (r0, r1, r2):
            self.assertEqual(r.status_code, 404)
            self.assertEqual(r.data['detail'], INVALIDO)

    # --- 3. corregir ---
    def test_corregir_deja_la_ficha_pendiente_y_registra_lo_anterior(self):
        p, token = self.observada_con_token()
        Pyme.objects.filter(pk=p.pk).update(rut_verificado=True, ubicacion_verificada=True)
        nuevo = formulario(name='Miel del Valle Alto', lat=-37.7001, lng=-71.9001, comuna='sb')
        with self.captureOnCommitCallbacks(execute=True):
            r = self.client.put(CORREGIR, {**nuevo, 'token': token}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data['id'], p.codigo)

        p.refresh_from_db()
        self.assertEqual(p.estado, Estado.PENDIENTE)
        self.assertTrue(p.corregida)
        self.assertFalse(p.rut_verificado)          # el guía debe revisar de nuevo
        self.assertFalse(p.ubicacion_verificada)
        self.assertEqual(p.observacion, '')
        self.assertEqual(p.nombre, 'Miel del Valle Alto')
        self.assertEqual((p.lat, p.lng), (Decimal('-37.700100'), Decimal('-71.900100')))
        self.assertEqual(p.ofertas.count(), 3)
        self.assertEqual(TokenActualizacion.objects.get(pyme=p).usado is not None, True)

        ultima = p.auditoria.last()
        self.assertEqual(ultima.accion, 'Corrección recibida del solicitante')
        self.assertEqual(ultima.anterior['nombre'], 'Miel del Valle')
        self.assertEqual(Decimal(str(ultima.anterior['lat'])), Decimal('-37.684123'))  # coordenada anterior conservada
        self.assertEqual(Decimal(str(ultima.anterior['lng'])), Decimal('-71.955123'))
        self.assertEqual(mail.outbox[-1].to, [p.email])
        self.assertIn('correcciones', mail.outbox[-1].subject.lower())

    def test_corregir_cambia_las_ofertas(self):
        p, token = self.observada_con_token()
        ofertas = formulario()['offers']
        ofertas[0]['name'] = 'Miel multifloral 1 kg'
        r = self.client.put(CORREGIR, {**formulario(offers=ofertas), 'token': token}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.assertIn('Miel multifloral 1 kg', list(p.ofertas.values_list('nombre', flat=True)))

    def test_corregir_con_datos_invalidos_no_cambia_nada_ni_gasta_el_token(self):
        p, token = self.observada_con_token()
        malos = [
            dict(comuna='other'),                              # RN-03
            dict(rut='76.543.210-4'),                          # dígito verificador
            dict(pinConfirmed=False),                          # hay que reconfirmar el pin
            dict(offers=formulario()['offers'][:2]),           # al menos 3 ofertas
            dict(lat=-36.0),                                   # fuera del territorio
        ]
        for cambios in malos:
            r = self.client.put(CORREGIR, {**formulario(name='CAMBIADO', **cambios), 'token': token}, format='json')
            self.assertEqual(r.status_code, 400, (cambios, r.data))
        p.refresh_from_db()
        self.assertEqual((p.nombre, p.estado, p.corregida), ('Miel del Valle', Estado.OBSERVADA, False))
        self.assertIsNone(TokenActualizacion.objects.get(pyme=p).usado)

    # --- 4. el token no sirve dos veces ni fuera de OBSERVADA ---
    def test_el_token_se_usa_una_sola_vez(self):
        _, token = self.observada_con_token()
        self.assertEqual(self.client.put(CORREGIR, {**formulario(), 'token': token}, format='json').status_code, 200)
        r = self.client.put(CORREGIR, {**formulario(name='Otra vez'), 'token': token}, format='json')
        self.assertEqual(r.status_code, 404)
        self.assertEqual(self.client.post(ABRIR, {'token': token}, format='json').status_code, 404)

    def test_no_sirve_si_la_ficha_ya_no_esta_observada(self):
        p, token = self.observada_con_token()
        Pyme.objects.filter(pk=p.pk).update(estado=Estado.RECHAZADA)
        self.assertEqual(self.client.post(ABRIR, {'token': token}, format='json').status_code, 404)
        r = self.client.put(CORREGIR, {**formulario(), 'token': token}, format='json')
        self.assertEqual(r.status_code, 404)

    # --- 5. una nueva observación invalida el enlace anterior ---
    def test_nueva_observacion_invalida_el_enlace_anterior(self):
        p, token1 = self.observada_con_token()
        Pyme.objects.filter(pk=p.pk).update(estado=Estado.PENDIENTE)  # como si hubiera vuelto a revisión
        self.observar(p, 'Falta la referencia del camino, por favor.')
        token2 = self.token_del_correo()
        self.assertNotEqual(token1, token2)
        self.assertEqual(self.client.post(ABRIR, {'token': token1}, format='json').status_code, 404)
        self.assertEqual(self.client.post(ABRIR, {'token': token2}, format='json').status_code, 200)

    # --- 6. visibilidad y privacidad ---
    def test_la_ficha_corregida_no_es_publica_hasta_que_el_guia_apruebe(self):
        p, token = self.observada_con_token()
        self.client.put(CORREGIR, {**formulario(), 'token': token}, format='json')
        self.assertEqual(self.client.get('/api/v1/catalogo/').data, [])
        self.client.force_login(self.guia)
        d = self.client.get(f'/api/v1/admin/solicitudes/{p.pk}/').data
        self.assertTrue(d['corregida'])
        self.assertEqual(d['status'], 'PENDIENTE')

    # --- 7. idioma de los correos ---
    def test_los_correos_siguen_el_idioma_del_formulario(self):
        p = self.crear(lang='en')
        self.assertEqual(p.idioma, 'en')
        self.assertIn('We received', mail.outbox[-1].subject)
        self.observar(p)
        self.assertIn('Fix my request', mail.outbox[-1].body)  # el botón/enlace en inglés
        self.assertIn('/registro?token=', mail.outbox[-1].body)

    def test_el_idioma_por_defecto_es_espanol(self):
        p = self.crear()
        self.assertEqual(p.idioma, 'es')
        self.assertIn('Recibimos tu solicitud', mail.outbox[-1].subject)

    def test_abrir_una_ficha_sin_horario_trae_valores_validos_para_el_formulario(self):
        p, token = self.observada_con_token()
        Pyme.objects.filter(pk=p.pk).update(dias='', hora_desde=None, hora_hasta=None)
        f = self.client.post(ABRIR, {'token': token}, format='json').data['form']
        self.assertEqual((f['days'], f['from'], f['to']), ('tue-sun', '10:00', '18:00'))
