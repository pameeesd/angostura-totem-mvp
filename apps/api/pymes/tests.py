"""Pruebas de las reglas críticas. Ejecutar con: python manage.py test"""
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from rest_framework.test import APITestCase

from .constantes import Estado, formatear_rut, rut_dv, rut_valido
from .demo import cargar_demo
from .models import Pyme
from .permissions import GRUPO_GUIAS


def formulario(**cambios):
    """Lo mismo que envía apps/web/src/registro (FormData)."""
    d = {
        'name': 'Miel del Valle', 'rubro': 'exp', 'rut': '76.543.210-3', 'email': 'miel@demo.example',
        'phone': '+56 9 6123 4567', 'whatsapp': '',
        'offers': [
            {'id': 'a', 'kind': 'producto', 'name': 'Miel 500 g', 'price': '6.500', 'duration': '', 'photos': []},
            {'id': 'b', 'kind': 'producto', 'name': 'Mermelada', 'price': '4500', 'duration': '', 'photos': []},
            {'id': 'c', 'kind': 'servicio', 'name': 'Caminata', 'price': '$ 18.000', 'duration': '120 minutos', 'photos': []},
        ],
        'days': 'tue-sun', 'from': '10:00', 'to': '18:00', 'byReservation': True,
        'address': 'Camino a Rucalhue km 3', 'comuna': 'q', 'lat': -37.68412345678, 'lng': -71.95512345678,
        'pinConfirmed': True, 'description': 'Miel y caminatas.', 'descFromAi': False,
    }
    d.update(cambios)
    return d


class RutTests(APITestCase):
    def test_rut(self):
        self.assertEqual(rut_dv('76543210'), '3')
        self.assertTrue(rut_valido('76.543.210-3'))
        self.assertFalse(rut_valido('76.543.210-4'))
        self.assertEqual(formatear_rut('765432103'), '76.543.210-3')


class FlujoTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.guia = User.objects.create_user('guia@demo.cl', 'guia@demo.cl', 'clave-segura-123', first_name='Guía')
        self.guia.groups.add(Group.objects.get(name=GRUPO_GUIAS))

    def enviar(self, **cambios):
        return self.client.post('/api/v1/solicitudes/', formulario(**cambios), format='json')

    # --- formulario público ---
    def test_solicitud_queda_pendiente_y_no_es_publica(self):
        r = self.enviar()
        self.assertEqual(r.status_code, 201, r.data)
        p = Pyme.objects.get(codigo=r.data['id'])
        self.assertEqual(p.estado, Estado.PENDIENTE)
        self.assertEqual(p.lat, Decimal('-37.684123'))  # 6 decimales (RNF-07)
        self.assertEqual(p.ofertas.count(), 3)
        self.assertEqual(p.auditoria.count(), 1)
        self.assertEqual(self.client.get('/api/v1/catalogo/').data, [])

    def test_solicitud_rechaza_datos_invalidos(self):
        self.assertEqual(self.enviar(comuna='other').status_code, 400)        # RN-03
        self.assertEqual(self.enviar(rut='76.543.210-4').status_code, 400)    # dígito verificador
        self.assertEqual(self.enviar(pinConfirmed=False).status_code, 400)    # RF-11
        self.assertEqual(self.enviar(phone='', whatsapp='').status_code, 400)
        self.assertEqual(self.enviar(offers=formulario()['offers'][:2]).status_code, 400)
        self.assertEqual(self.enviar(lat=-36.0).status_code, 400)            # fuera del territorio

    # --- panel ---
    def test_panel_exige_sesion(self):
        self.assertIn(self.client.get('/api/v1/admin/solicitudes/').status_code, (401, 403))

    def test_login(self):
        r = self.client.post('/api/v1/auth/login/', {'email': 'GUIA@demo.cl', 'password': 'clave-segura-123'}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data['user']['email'], 'guia@demo.cl')
        self.assertEqual(self.client.get('/api/v1/admin/solicitudes/').status_code, 200)
        r = self.client.post('/api/v1/auth/login/', {'email': 'guia@demo.cl', 'password': 'mala'}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_aprobar_exige_verificaciones_y_publica(self):
        p = Pyme.objects.get(codigo=self.enviar().data['id'])
        self.client.force_login(self.guia)
        url = f'/api/v1/admin/solicitudes/{p.pk}/'

        self.assertEqual(self.client.post(url + 'aprobar/', {}, format='json').status_code, 409)  # RF-13
        self.client.patch(url + 'verificaciones/', {'rut': True, 'location': True}, format='json')
        # rubro «exp» no tiene categoría sugerida: hay que elegirla
        self.assertEqual(self.client.post(url + 'aprobar/', {}, format='json').status_code, 409)
        r = self.client.post(url + 'aprobar/', {'categoria': 'naturaleza'}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data['status'], 'PUBLICADA')

        cat = self.client.get('/api/v1/catalogo/').data
        self.assertEqual(len(cat), 1)
        self.assertEqual(cat[0]['cat'], 'naturaleza')
        self.assertEqual(cat[0]['precio'], {'es': 'Desde $4.500 CLP', 'en': 'From $4,500 CLP'})
        for privado in ('rut', 'email', 'checks', 'audit'):
            self.assertNotIn(privado, cat[0])  # RN-05

    def test_edicion_no_toca_coordenadas(self):
        p = Pyme.objects.get(codigo=self.enviar().data['id'])
        self.client.force_login(self.guia)
        r = self.client.patch(f'/api/v1/admin/solicitudes/{p.pk}/',
                              {'name': 'Miel del Valle Alto', 'lat': -37.0, 'lng': -71.0}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        p.refresh_from_db()
        self.assertEqual(p.nombre, 'Miel del Valle Alto')
        self.assertEqual((p.lat, p.lng), (Decimal('-37.684123'), Decimal('-71.955123')))  # RNF-05
        self.assertEqual(p.auditoria.last().anterior, {'nombre': 'Miel del Valle'})

    def test_rechazo_fuera_de_territorio_es_definitivo(self):
        cargar_demo()
        p = Pyme.objects.get(nombre='Almacén Doña Rosa')
        self.client.force_login(self.guia)
        url = f'/api/v1/admin/solicitudes/{p.pk}/'
        self.assertEqual(self.client.post(url + 'observar/', {'mensaje': 'Corrige la comuna, por favor.'},
                                          format='json').status_code, 409)
        r = self.client.post(url + 'rechazar/', {'motivo': 'Está en Mulchén.'}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.assertTrue(r.data['rejection']['final'])

    def test_inactivar_retira_del_catalogo(self):
        cargar_demo()
        self.client.force_login(self.guia)
        antes = len(self.client.get('/api/v1/catalogo/').data)
        p = Pyme.objects.get(nombre='Café del Valle')
        r = self.client.post(f'/api/v1/admin/solicitudes/{p.pk}/inactivar/', {'mensaje': 'Vacaciones'}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(len(self.client.get('/api/v1/catalogo/').data), antes - 1)
