"""Pruebas de la carga del catálogo oficial y de la geocodificación (sin red: los servicios se simulan)."""
from decimal import Decimal
from unittest import mock

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase, override_settings
from rest_framework.test import APITestCase

from . import catalogo, geocodificar
from .constantes import Estado, OrigenUbicacion
from .models import Pyme
from .permissions import GRUPO_GUIAS


def fila(**cambios) -> catalogo.Fila:
    d = dict(
        ref='P900', nombre='Cabañas de Prueba', categoria='alojamientos', rubro='aloj', comuna='Santa Bárbara',
        direccion='Arturo Prat 100, Santa Bárbara', referencia='Urbano, Santa Bárbara',
        telefonos=['+56 9 1234 5678'], canales=['ig'], descripcion='Cabañas y quincho.',
        estado_ubicacion='Coordenada candidata', origen_coordenada='Pin del negocio',
        lat=Decimal('-37.670000'), lng=Decimal('-72.020000'),
        fuente='Sitio oficial', url='https://angosturadelbiobio.cl/?p=1', fecha='2026-11-25', observaciones='',
    )
    d.update(cambios)
    return catalogo.Fila(**d)


class InterpretarTests(TestCase):
    def test_telefonos_actuales_y_antiguos(self):
        self.assertEqual(catalogo.telefonos('+56 9 5268 0262 / +56 9 9822 7013'), ['+56 9 5268 0262', '+56 9 9822 7013'])
        self.assertEqual(catalogo.telefonos('76931164 / 54265518 (formato antiguo, sin +56 9)'),
                         ['+56 9 7693 1164', '+56 9 5426 5518'])
        self.assertEqual(catalogo.telefonos('43 197 4198 / cel. 9689 3187'), ['+56 43 197 4198', '+56 9 9689 3187'])
        self.assertEqual(catalogo.telefonos('sin teléfono'), [])

    def test_canales(self):
        self.assertEqual(catalogo.canales('instagram.com/x; facebook.com/y'), ['ig', 'fb'])
        self.assertEqual(catalogo.canales('@ninsushi.cl'), ['ig'])
        self.assertEqual(catalogo.canales('cabanasquilaco.cl'), ['web'])
        self.assertEqual(catalogo.canales('—'), [])


class PlanificarTests(TestCase):
    def test_candidata_sin_advertencias_se_publica(self):
        plan = catalogo.planificar(fila())
        self.assertEqual(plan.estado, Estado.PUBLICADA)
        self.assertEqual(plan.origen, OrigenUbicacion.CATALOGO)

    def test_advertencia_o_coordenada_dudosa_queda_pendiente(self):
        self.assertEqual(catalogo.planificar(fila(observaciones='Comuna no indicada: confirmar.')).estado, Estado.PENDIENTE)
        self.assertEqual(catalogo.planificar(fila(estado_ubicacion='Coordenada dudosa')).estado, Estado.PENDIENTE)
        self.assertEqual(catalogo.planificar(fila(observaciones='No está en el sitio oficial.')).estado, Estado.PENDIENTE)

    def test_comuna_por_confirmar_queda_pendiente(self):
        self.assertEqual(catalogo.planificar(fila(comuna='Por confirmar')).estado, Estado.PENDIENTE)

    def test_sin_coordenada_se_geocodifica_y_queda_pendiente(self):
        hallado = geocodificar.Resultado(-37.668309, -72.020616, 'Manuel Rodríguez, Santa Bárbara', 'OpenStreetMap', 'road')
        with mock.patch.object(geocodificar, 'buscar', return_value=hallado) as buscar:
            plan = catalogo.planificar(fila(lat=None, lng=None, estado_ubicacion='Sin coordenada'))
        buscar.assert_called_once()
        self.assertEqual(plan.estado, Estado.PENDIENTE)
        self.assertEqual(plan.origen, OrigenUbicacion.GEOCODIFICADA)
        self.assertEqual(plan.lat, Decimal('-37.668309'))

    def test_sin_coordenada_y_sin_resultado_queda_sin_ubicar(self):
        with mock.patch.object(geocodificar, 'buscar', return_value=None):
            plan = catalogo.planificar(fila(lat=None, lng=None, estado_ubicacion='Sin coordenada'))
        self.assertEqual(plan.origen, OrigenUbicacion.SIN_UBICAR)
        self.assertIsNone(plan.lat)

    def test_coordenada_fuera_del_territorio_se_ignora(self):
        with mock.patch.object(geocodificar, 'buscar', return_value=None):
            plan = catalogo.planificar(fila(lat=Decimal('-33.45'), lng=Decimal('-70.66')))
        self.assertEqual(plan.origen, OrigenUbicacion.SIN_UBICAR)


class GeocodificarTests(TestCase):
    @override_settings(MAPTILER_KEY='clave')
    def test_descarta_resultados_que_solo_marcan_la_comuna(self):
        respuesta = {'features': [
            {'place_type': ['municipality'], 'text': 'Santa Bárbara', 'center': [-72.02, -37.67]},
            {'place_type': ['place'], 'text': 'Santa Bárbara', 'center': [-72.02, -37.67]},
            {'place_type': ['road'], 'text': 'Arturo Prat', 'place_name': 'Arturo Prat, Santa Bárbara',
             'center': [-72.0226, -37.6700]},
        ]}
        with mock.patch.object(geocodificar, '_get_json', return_value=respuesta):
            r = geocodificar.maptiler('Arturo Prat 1150', 'Santa Bárbara')
        self.assertEqual((r.lat, r.lng, r.fuente), (-37.67, -72.0226, 'MapTiler'))

    @override_settings(MAPTILER_KEY='clave')
    def test_descarta_coincidencias_sin_relacion_o_de_otra_comuna(self):
        # Casos reales del ensayo sobre el catálogo (9-12-2026)
        respuesta = {'features': [
            {'place_type': ['place'], 'text': 'Santa Luisa', 'place_name': 'Santa Luisa, Santa Bárbara, Chile',
             'center': [-71.705532, -37.749433]},
            {'place_type': ['place'], 'text': 'Ralco', 'place_name': 'Ralco, Alto Biobío, Chile',
             'center': [-71.637378, -37.882027]},
        ]}
        with mock.patch.object(geocodificar, '_get_json', return_value=respuesta):
            self.assertIsNone(geocodificar.maptiler('Manuel Rodríguez 335, Santa Bárbara', 'Santa Bárbara'))
            self.assertIsNone(geocodificar.maptiler('Km 67,7 camino a Ralco', 'Santa Bárbara'))

    @override_settings(MAPTILER_KEY='clave')
    def test_acepta_el_sector_buscado(self):
        respuesta = {'features': [{'place_type': ['place'], 'text': 'Los Boldos',
                                   'place_name': 'Los Boldos, Santa Bárbara, Chile', 'center': [-72.157093, -37.644691]}]}
        with mock.patch.object(geocodificar, '_get_json', return_value=respuesta):
            r = geocodificar.maptiler('Parcela 1, sector Los Boldos, Santa Bárbara', 'Santa Bárbara')
        self.assertEqual(r.etiqueta, 'Los Boldos, Santa Bárbara, Chile')

    @override_settings(MAPTILER_KEY='clave')
    def test_descarta_resultados_fuera_del_territorio(self):
        respuesta = {'features': [{'place_type': ['road'], 'text': 'Alameda', 'center': [-70.65, -33.44]}]}
        with mock.patch.object(geocodificar, '_get_json', return_value=respuesta):
            self.assertIsNone(geocodificar.maptiler('Alameda 100', 'Santa Bárbara'))

    @override_settings(MAPTILER_KEY='')
    def test_sin_clave_usa_openstreetmap(self):
        osm = [{'lat': '-37.68', 'lon': '-71.99', 'addresstype': 'road', 'name': 'Arturo Prat',
                'display_name': 'Arturo Prat, Quilaco', 'category': 'highway'}]
        with mock.patch.object(geocodificar, '_get_json', return_value=osm), mock.patch.object(geocodificar.time, 'sleep'):
            r = geocodificar.buscar('Arturo Prat 178', 'Quilaco')
        self.assertEqual(r.fuente, 'OpenStreetMap')


class CargaTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.guia = User.objects.create_user('guia@demo.cl', 'guia@demo.cl', 'clave-segura-123')
        self.guia.groups.add(Group.objects.get(name=GRUPO_GUIAS))

    def test_publicada_aparece_en_el_totem_con_precio_a_consultar(self):
        catalogo.aplicar(catalogo.planificar(fila()))
        datos = self.client.get('/api/v1/catalogo/').data
        self.assertEqual(len(datos), 1)
        self.assertEqual(datos[0]['precio'], {'es': 'Consultar precios', 'en': 'Contact for prices'})
        self.assertIsNone(datos[0]['horario'])  # «Atención previa reserva»
        self.assertNotIn('rut', datos[0])

    def test_sin_ubicar_no_se_puede_aprobar_y_el_panel_lo_muestra(self):
        with mock.patch.object(geocodificar, 'buscar', return_value=None):
            p = catalogo.aplicar(catalogo.planificar(fila(lat=None, lng=None, estado_ubicacion='Sin coordenada')))
        self.client.force_login(self.guia)
        r = self.client.get(f'/api/v1/admin/solicitudes/{p.pk}/')
        self.assertEqual(r.status_code, 200)
        self.assertIsNone(r.data['lat'])
        self.assertEqual(r.data['locationSource'], 'sin_ubicar')
        self.assertEqual(r.data['catalogRef'], 'P900')
        self.client.patch(f'/api/v1/admin/solicitudes/{p.pk}/verificaciones/', {'location': True}, format='json')
        r = self.client.post(f'/api/v1/admin/solicitudes/{p.pk}/aprobar/', {}, format='json')
        self.assertEqual(r.status_code, 409)
        self.assertIn('coordenadas', r.data['detail'])

    def test_ficha_sin_correo_no_se_observa(self):
        p = catalogo.aplicar(catalogo.planificar(fila(observaciones='confirmar teléfono')))
        self.client.force_login(self.guia)
        r = self.client.post(f'/api/v1/admin/solicitudes/{p.pk}/observar/',
                             {'mensaje': 'Confirmar el teléfono, por favor.'}, format='json')
        self.assertEqual(r.status_code, 409)
        self.assertIn('no tiene correo', r.data['detail'])

    def test_historial_registra_la_fuente(self):
        p = catalogo.aplicar(catalogo.planificar(fila()))
        a = p.auditoria.get()
        self.assertEqual(a.autor, catalogo.AUTOR)
        self.assertIn('angosturadelbiobio.cl', a.detalle)
        self.assertEqual(Pyme.objects.get(pk=p.pk).ref_catalogo, 'P900')
