from collections import Counter
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from pymes import catalogo
from pymes.models import Pyme


class Command(BaseCommand):
    help = (
        'Carga el catálogo oficial de pymes desde el Excel (hoja «Catálogo»). Por defecto es un ENSAYO: muestra '
        'qué haría sin escribir nada. Agrega --aplicar para guardar.'
    )

    def add_arguments(self, parser):
        parser.add_argument('archivo', help='Ruta del Excel, p. ej. "C:\\Users\\…\\Catálogo pymes.xlsx"')
        parser.add_argument('--aplicar', action='store_true', help='Guarda en la base (sin esto solo es un ensayo).')
        parser.add_argument('--sin-geocodificar', action='store_true',
                            help='No busca coordenadas por la dirección (las sin coordenada quedan «sin ubicar»).')
        parser.add_argument('--actualizar-redes', action='store_true',
                            help='Solo trae las redes sociales y el sitio web del Excel a las fichas que ya están en la '
                                 'base (no crea ni borra nada y no pisa redes que ya tengan).')
        parser.add_argument('--borrar-no-catalogo', action='store_true',
                            help='Antes de cargar, BORRA todas las pymes que no vienen del catálogo (datos de '
                                 'demostración y solicitudes del formulario). Úsalo solo si sabes que no hay reales.')

    def handle(self, *args, archivo, aplicar, sin_geocodificar, borrar_no_catalogo, actualizar_redes, **opts):
        ruta = Path(archivo)
        if not ruta.exists():
            raise CommandError(f'No existe el archivo: {ruta}')
        try:
            filas = catalogo.leer(ruta)
        except ValueError as e:
            raise CommandError(str(e))

        if actualizar_redes:
            cambios = catalogo.actualizar_redes(filas, aplicar)
            for p, nuevos in cambios:
                self.stdout.write(f'  {p.ref_catalogo} · {p.nombre}: ' + ', '.join(f'{k} → {u}' for k, u in nuevos.items()))
            self.stdout.write(self.style.SUCCESS(
                f'{"Actualizadas" if aplicar else "Se actualizarían"} {len(cambios)} fichas con sus redes.'
                + ('' if aplicar else ' Repite con --aplicar para guardar.')))
            return

        modo = 'CARGA' if aplicar else 'ENSAYO (no se guarda nada)'
        self.stdout.write(self.style.MIGRATE_HEADING(f'{modo}: {len(filas)} pymes en el catálogo'))

        otras = Pyme.objects.filter(ref_catalogo='')
        if borrar_no_catalogo:
            self.stdout.write(self.style.WARNING(f'Se borrarán {otras.count()} pymes que no vienen del catálogo.'))
        elif otras.exists():
            self.stdout.write(f'Hay {otras.count()} pymes que no vienen del catálogo; se conservan.')

        ya = set(Pyme.objects.exclude(ref_catalogo='').values_list('ref_catalogo', flat=True))
        planes = []
        for f in filas:
            if f.ref in ya:
                self.stdout.write(f'  {f.ref} · {f.nombre}: ya está en la base, se omite.')
                continue
            if not sin_geocodificar and f.lat is None:
                self.stdout.write(f'  {f.ref} · buscando «{f.direccion}»…', ending='\r')
            plan = catalogo.planificar(f, geocodificar_faltantes=not sin_geocodificar)
            planes.append(plan)
            estilo = self.style.SUCCESS if plan.estado == 'PUBLICADA' else self.style.WARNING
            coord = f'{plan.lat}, {plan.lng}' if plan.lat is not None else 'sin coordenada'
            self.stdout.write(estilo(f'  {f.ref} · {f.nombre} → {plan.estado} · {plan.origen} · {coord}'))
            if plan.origen == 'geocodificada':
                self.stdout.write(f'      {plan.detalle}')
            if plan.motivos:
                self.stdout.write(f'      pendiente por: {"; ".join(plan.motivos)}')

        if aplicar:
            with transaction.atomic():
                if borrar_no_catalogo:
                    otras.delete()
                for plan in planes:
                    catalogo.aplicar(plan)

        resumen = Counter(p.estado for p in planes)
        origenes = Counter(p.origen for p in planes)
        self.stdout.write('')
        self.stdout.write(self.style.MIGRATE_HEADING('Resumen'))
        self.stdout.write(f'  Publicadas: {resumen.get("PUBLICADA", 0)} · Pendientes: {resumen.get("PENDIENTE", 0)}')
        self.stdout.write('  Ubicación: ' + ', '.join(f'{k}: {v}' for k, v in sorted(origenes.items())))
        if not aplicar:
            self.stdout.write(self.style.NOTICE('Ensayo terminado. Para guardar, repite el comando con --aplicar.'))
        else:
            self.stdout.write(self.style.SUCCESS(f'Listo: {len(planes)} pymes cargadas.'))
