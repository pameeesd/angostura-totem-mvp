"""Redes sociales y sitio web de la ficha: importación del catálogo, registro opcional y ficha pública por QR."""
from django.test import SimpleTestCase
from rest_framework.test import APITestCase

from . import catalogo
from .constantes import Estado, normalizar_red
from .models import Pyme
from .tests import formulario


class NormalizarRedTests(SimpleTestCase):
    def test_acepta_usuario_dominio_o_url(self):
        self.assertEqual(normalizar_red('ig', '@tienda'), 'https://www.instagram.com/tienda')
        self.assertEqual(normalizar_red('ig', 'instagram.com/tienda/'), 'https://instagram.com/tienda')
        self.assertEqual(normalizar_red('ig', 'https://www.instagram.com/tienda?igshid=1'), 'https://instagram.com/tienda')
        self.assertEqual(normalizar_red('fb', 'facebook.com/cabanas'), 'https://facebook.com/cabanas')
        self.assertEqual(normalizar_red('fb', 'cabanas'), 'https://www.facebook.com/cabanas')
        self.assertEqual(normalizar_red('web', 'cabanasquilaco.cl'), 'https://cabanasquilaco.cl')
        self.assertEqual(normalizar_red('web', ''), '')

    def test_rechaza_lo_que_no_corresponde(self):
        for tipo, v in [('ig', 'facebook.com/x'), ('fb', 'instagram.com/x'), ('web', 'javascript:alert(1)'),
                        ('web', 'sin espacios no'), ('web', 'localhost'), ('ig', 'https://user:pw@instagram.com/x')]:
            with self.assertRaises(ValueError, msg=v):
                normalizar_red(tipo, v)


class ImportarEnlacesTests(SimpleTestCase):
    def test_enlaces_del_catalogo(self):
        self.assertEqual(catalogo.enlaces('instagram.com/x; facebook.com/y; sitio.cl'),
                         {'ig': 'https://instagram.com/x', 'fb': 'https://facebook.com/y', 'web': 'https://sitio.cl'})
        self.assertEqual(catalogo.enlaces('@ninsushi.cl'), {'ig': 'https://www.instagram.com/ninsushi.cl'})
        self.assertEqual(catalogo.enlaces('—'), {})


class RegistroConRedesTests(APITestCase):
    def test_las_redes_son_opcionales(self):
        r = self.client.post('/api/v1/solicitudes/', formulario(), format='json')
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(Pyme.objects.get().enlaces, {})

    def test_se_guardan_normalizadas(self):
        r = self.client.post('/api/v1/solicitudes/', formulario(
            instagram='@mieldelvalle', facebook='', website='mieldelvalle.cl'), format='json')
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(Pyme.objects.get().enlaces,
                         {'ig': 'https://www.instagram.com/mieldelvalle', 'web': 'https://mieldelvalle.cl'})

    def test_red_invalida_se_rechaza(self):
        r = self.client.post('/api/v1/solicitudes/', formulario(instagram='facebook.com/otra'), format='json')
        self.assertEqual(r.status_code, 400)
        self.assertIn('instagram', r.data)


class FichaPublicaTests(APITestCase):
    def _pyme(self, **kw):
        return Pyme.objects.create(
            nombre='Cabañas', rubro='aloj', rut='1-9', email='a@b.cl', telefono='+56 9 1234 5678', direccion='x',
            comuna='Quilaco', lat='-37.68', lng='-71.95', categoria_id=None, **kw)

    def test_catalogo_incluye_enlaces_y_redes(self):
        from .models import Categoria
        Categoria.objects.get_or_create(slug='alojamientos', defaults={'nombre_es': 'Alojamientos', 'nombre_en': 'Stays'})
        p = self._pyme(estado=Estado.PUBLICADA, enlaces={'ig': 'https://instagram.com/x', 'web': 'https://x.cl'})
        d = self.client.get(f'/api/v1/catalogo/{p.pk}/').data
        self.assertEqual(d['links'], {'ig': 'https://instagram.com/x', 'web': 'https://x.cl'})
        self.assertEqual(d['redes'], ['tel', 'ig', 'web'])
        self.assertNotIn('email', d)
        self.assertEqual(self.client.get('/api/v1/catalogo/').data[0]['links'], d['links'])

    def test_una_ficha_no_publicada_no_se_ve(self):
        p = self._pyme(estado=Estado.PENDIENTE)
        self.assertEqual(self.client.get(f'/api/v1/catalogo/{p.pk}/').status_code, 404)
