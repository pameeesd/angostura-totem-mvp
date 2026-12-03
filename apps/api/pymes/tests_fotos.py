"""Pruebas de las fotos de las ofertas. Se ejecutan en una base local y sin tocar Supabase."""
import shutil
import tempfile
import uuid
from pathlib import Path
from unittest import mock
from urllib.error import URLError

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core import mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from .models import Foto, Pyme
from .permissions import GRUPO_GUIAS
from .tests import formulario

SUBIR = '/api/v1/fotos/'
JPG = b'\xff\xd8\xff\xe0' + b'0' * 100
PNG = b'\x89PNG\r\n\x1a\n' + b'0' * 100
WEBP = b'RIFF\x00\x00\x00\x00WEBPVP8 ' + b'0' * 100


class Base(APITestCase):
    def setUp(self):
        cache.clear()
        self.media = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.media, True)
        ajustes = override_settings(MEDIA_ROOT=self.media, FOTOS_LOCALES=True, SUPABASE_URL='', SUPABASE_SERVICE_KEY='')
        ajustes.enable()
        self.addCleanup(ajustes.disable)
        User = get_user_model()
        self.guia = User.objects.create_user('guia@demo.cl', 'guia@demo.cl', 'clave-segura-123', first_name='Guía')
        self.guia.groups.add(Group.objects.get(name=GRUPO_GUIAS))

    def subir(self, datos=JPG, nombre='miel.jpg', tipo='image/jpeg'):
        return self.client.post(SUBIR, {'archivo': SimpleUploadedFile(nombre, datos, tipo)}, format='multipart')

    def foto(self, **kw):
        r = self.subir(**kw)
        self.assertEqual(r.status_code, 201, r.data)
        return r.data

    def con_fotos(self, *por_oferta, **cambios):
        """Formulario cuyas ofertas llevan las fotos indicadas: con_fotos([f1, f2], [f3])."""
        d = formulario(**cambios)
        for oferta, fotos in zip(d['offers'], por_oferta):
            oferta['photos'] = [{'id': f['id'], 'name': 'x', 'url': 'x'} for f in fotos]
        return d

    def crear(self, datos):
        r = self.client.post('/api/v1/solicitudes/', datos, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        return Pyme.objects.get(codigo=r.data['id'])


class SubidaTests(Base):
    def test_subir_jpg_png_y_webp(self):
        for datos, ext in ((JPG, '.jpg'), (PNG, '.png'), (WEBP, '.webp')):
            f = self.foto(datos=datos, nombre='foto' + ext)
            self.assertTrue(f['url'].startswith('/media/'), f)
            self.assertTrue(f['url'].endswith(ext))
            self.assertEqual((Path(self.media) / f['url'].removeprefix('/media/')).read_bytes(), datos)
            self.assertIsNone(Foto.objects.get(pk=f['id']).oferta)

    def test_el_nombre_del_archivo_no_decide_la_ruta(self):
        f = self.foto(nombre='../../etc/passwd.jpg')
        self.assertNotIn('passwd', f['url'])
        self.assertNotIn('..', f['url'])

    def test_rechaza_lo_que_no_es_imagen_aunque_diga_serlo(self):
        r = self.subir(datos=b'<script>alert(1)</script>', nombre='x.jpg', tipo='image/jpeg')
        self.assertEqual(r.status_code, 400)
        self.assertEqual(Foto.objects.count(), 0)

    def test_rechaza_mas_de_5_mb(self):
        self.assertEqual(self.subir(datos=JPG + b'0' * (5 * 1024 * 1024)).status_code, 400)

    def test_rechaza_sin_archivo(self):
        self.assertEqual(self.client.post(SUBIR, {}, format='multipart').status_code, 400)

    def test_sin_almacenamiento_configurado_avisa_y_no_guarda(self):
        with override_settings(FOTOS_LOCALES=False):
            self.assertEqual(self.subir().status_code, 503)
        self.assertEqual(Foto.objects.count(), 0)


class SupabaseTests(Base):
    CLAVE = 'eyJclave.de.prueba'

    def test_sube_al_bucket_y_devuelve_la_url_publica(self):
        with override_settings(SUPABASE_URL='https://abc.supabase.co', SUPABASE_SERVICE_KEY=self.CLAVE,
                               SUPABASE_BUCKET='ofertas'), mock.patch('pymes.almacen.urlopen') as abrir:
            f = self.foto()
        pedido = abrir.call_args.args[0]
        foto = Foto.objects.get(pk=f['id'])
        self.assertEqual(pedido.full_url, f'https://abc.supabase.co/storage/v1/object/ofertas/{foto.ruta}')
        self.assertEqual(pedido.get_method(), 'POST')
        self.assertEqual(pedido.data, JPG)
        self.assertEqual(pedido.get_header('Apikey'), self.CLAVE)
        self.assertEqual(pedido.get_header('Authorization'), f'Bearer {self.CLAVE}')
        self.assertEqual(pedido.get_header('Content-type'), 'image/jpeg')
        self.assertEqual(foto.almacen, 'supabase')
        self.assertTrue(f['url'].endswith(f'/storage/v1/object/public/ofertas/{foto.ruta}'))

    def test_si_supabase_falla_no_queda_registro(self):
        with override_settings(SUPABASE_URL='https://abc.supabase.co', SUPABASE_SERVICE_KEY=self.CLAVE), \
                mock.patch('pymes.almacen.urlopen', side_effect=URLError('sin red')):
            r = self.subir()
        self.assertEqual(r.status_code, 503)
        self.assertNotIn(self.CLAVE, str(r.data))
        self.assertEqual(Foto.objects.count(), 0)


class VinculoTests(Base):
    def test_las_fotos_quedan_en_su_oferta_y_en_orden(self):
        a, b, c = self.foto(), self.foto(), self.foto()
        p = self.crear(self.con_fotos([b, a], [c]))
        o1, o2, o3 = p.ofertas.all()
        self.assertEqual([str(f.pk) for f in o1.fotos.all()], [b['id'], a['id']])
        self.assertEqual([str(f.pk) for f in o2.fotos.all()], [c['id']])
        self.assertEqual(o3.fotos.count(), 0)

    def test_panel_y_catalogo_muestran_las_fotos(self):
        a = self.foto()
        p = self.crear(self.con_fotos([a]))
        self.assertEqual(self.client.get('/api/v1/catalogo/').data, [])  # sin aprobar no se publica
        self.client.force_login(self.guia)
        d = self.client.get(f'/api/v1/admin/solicitudes/{p.pk}/').data
        self.assertEqual(d['offers'][0]['photos'], [{'id': a['id'], 'url': a['url'], 'name': 'miel.jpg'}])
        self.client.patch(f'/api/v1/admin/solicitudes/{p.pk}/verificaciones/', {'rut': True, 'location': True}, format='json')
        r = self.client.post(f'/api/v1/admin/solicitudes/{p.pk}/aprobar/', {'categoria': 'naturaleza'}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(self.client.get('/api/v1/catalogo/').data[0]['fotos'], [a['url']])

    def test_rechaza_ids_inexistentes_repetidos_ajenos_o_demasiados(self):
        a = self.foto()
        ajena = self.foto()
        self.crear(self.con_fotos([ajena]))
        total = Pyme.objects.count()
        casos = [
            self.con_fotos([{'id': str(uuid.uuid4())}]),
            self.con_fotos([{'id': 'no-es-uuid'}]),
            self.con_fotos([a], [a]),
            self.con_fotos([ajena]),
            self.con_fotos([self.foto() for _ in range(6)]),
        ]
        for datos in casos:
            r = self.client.post('/api/v1/solicitudes/', datos, format='json')
            self.assertEqual(r.status_code, 400, r.data)
        self.assertEqual(Pyme.objects.count(), total)
        self.assertIsNone(Foto.objects.get(pk=a['id']).oferta)

    def test_al_corregir_se_conservan_quitan_y_agregan_fotos(self):
        a, b = self.foto(), self.foto()
        ajena = self.foto()
        self.crear(self.con_fotos([ajena], email='otra@demo.example'))
        p = self.crear(self.con_fotos([a, b]))
        self.client.force_login(self.guia)
        with self.captureOnCommitCallbacks(execute=True):
            self.client.post(f'/api/v1/admin/solicitudes/{p.pk}/observar/', {'mensaje': 'Cambia la segunda foto, por favor.'}, format='json')
        self.client.logout()
        token = mail.outbox[-1].body.split('?token=')[1].split()[0]
        form = self.client.post('/api/v1/solicitudes/corregir/abrir/', {'token': token}, format='json').data['form']
        self.assertEqual([f['id'] for f in form['offers'][0]['photos']], [a['id'], b['id']])
        self.assertTrue(form['offers'][0]['photos'][0]['url'])

        robo = self.con_fotos([a, ajena])
        r = self.client.put('/api/v1/solicitudes/corregir/', {**robo, 'token': token}, format='json')
        self.assertEqual(r.status_code, 400, r.data)

        c = self.foto()
        r = self.client.put('/api/v1/solicitudes/corregir/', {**self.con_fotos([a], [c]), 'token': token}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        o1, o2, _ = p.ofertas.all()
        self.assertEqual([str(f.pk) for f in o1.fotos.all()], [a['id']])
        self.assertEqual([str(f.pk) for f in o2.fotos.all()], [c['id']])
        self.assertIsNone(Foto.objects.get(pk=b['id']).oferta)
