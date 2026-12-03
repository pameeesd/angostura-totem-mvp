import type { CatId } from './categories'

type Bi = { es: string; en: string }
export type Channel = 'tel' | 'wsp' | 'email' | 'ig' | 'fb' | 'web'

export interface PlaceOferta {
  kind: 'producto' | 'servicio'
  name: string
  /** Precio en CLP */
  price: number
  duration: string
  fotos: string[]
}

export interface Place {
  /** Id de la ficha en la API (no viene en los datos de demostración) */
  id?: number
  cat: Exclude<CatId, 'all'>
  lat: number
  lng: number
  comuna: string
  name: string
  /** null = no informado → «Atención previa reserva» (DEC-30) */
  horario: Bi | null
  tel: string | null
  /** Precios siempre en CLP (DEC-32) */
  precio: Bi
  desc: Bi
  dir: string
  redes: Channel[]
  /** Direcciones de las fotos de sus ofertas */
  fotos?: string[]
  /** Productos y servicios (solo desde la API) */
  ofertas?: PlaceOferta[]
}

/**
 * Identidad estable de un lugar. El catálogo se refresca desde la API y las posiciones cambian, así que
 * lo que deba recordarse entre refrescos (ficha abierta, conversación) guarda esta clave, nunca el índice.
 */
export const placeKey = (p: Place) => (p.id !== undefined ? `id:${p.id}` : `nombre:${p.name}`)

/**
 * Datos ficticios de ejemplo (no son comercios verificados). Coordenadas verificadas dentro de cada comuna.
 * Solo se usan con VITE_MODO_DEMO=true; si no, el tótem lee la API (data/catalog.ts).
 */
export const PLACES: Place[] = [
  {
    cat: 'restaurantes', lat: -37.664, lng: -72.03, comuna: 'Santa Bárbara', name: 'Restaurante Los Robles',
    horario: { es: 'Mar a dom · 12:00–22:00', en: 'Tue–Sun · 12:00–22:00' }, tel: '+56 9 0000 0001',
    precio: { es: 'Desde $9.000 CLP', en: 'From $9,000 CLP' },
    desc: { es: 'Cocina campesina, cazuelas y asados al palo con productos de la zona.', en: 'Country cooking, stews and spit-roasted barbecue with local produce.' },
    dir: 'Calle Los Robles 123, Santa Bárbara', redes: ['tel', 'wsp', 'ig', 'fb'],
  },
  {
    cat: 'alojamientos', lat: -37.6, lng: -71.7, comuna: 'Santa Bárbara', name: 'Cabañas del Embalse',
    horario: null, tel: '+56 9 0000 0002',
    precio: { es: 'Desde $45.000 CLP / noche', en: 'From $45,000 CLP / night' },
    desc: { es: 'Cabañas para 4–6 personas con quincho y vista al río Biobío.', en: 'Cabins for 4–6 people with barbecue area overlooking the Biobío river.' },
    dir: 'Camino al embalse km 4, Santa Bárbara', redes: ['tel', 'wsp', 'email', 'web'],
  },
  {
    cat: 'aventura', lat: -37.7, lng: -71.85, comuna: 'Santa Bárbara', name: 'Kayak Biobío',
    horario: { es: 'Oct a abr · salidas 10:00 y 15:00', en: 'Oct–Apr · trips at 10:00 and 15:00' }, tel: '+56 9 0000 0003',
    precio: { es: '$25.000 CLP por persona', en: '$25,000 CLP per person' },
    desc: { es: 'Salidas guiadas en kayak y rafting de baja dificultad. Incluye equipo de seguridad.', en: 'Guided kayak and easy rafting trips. Safety gear included.' },
    dir: 'Ribera del Biobío s/n, Santa Bárbara', redes: ['wsp', 'ig', 'email'],
  },
  {
    cat: 'artesania', lat: -37.85, lng: -71.79, comuna: 'Quilaco', name: 'Artesanía Mapuche',
    horario: { es: 'Lun a sáb · 10:00–19:00', en: 'Mon–Sat · 10:00–19:00' }, tel: '+56 9 0000 0004',
    precio: { es: 'Desde $5.000 CLP', en: 'From $5,000 CLP' },
    desc: { es: 'Tejidos en telar, cestería y platería hechos por artesanas de la zona.', en: 'Loom weaving, basketry and silverwork by local artisans.' },
    dir: 'Feria artesanal, local 5, Quilaco', redes: ['tel', 'ig'],
  },
  {
    cat: 'naturaleza', lat: -38.1, lng: -71.55, comuna: 'Quilaco', name: 'Mirador Angostura',
    horario: { es: 'Acceso libre (horario diurno)', en: 'Open access (daylight hours)' }, tel: null,
    precio: { es: 'Gratuito', en: 'Free' },
    desc: { es: 'Punto panorámico sobre el cañón del río, con sendero señalizado. Ideal para fotografía.', en: 'Panoramic viewpoint over the river canyon with a marked trail. Great for photos.' },
    dir: 'Sendero del mirador, Quilaco', redes: [],
  },
  {
    cat: 'restaurantes', lat: -37.75, lng: -71.88, comuna: 'Quilaco', name: 'Café del Valle',
    horario: { es: 'Todos los días · 09:00–19:00', en: 'Daily · 09:00–19:00' }, tel: '+56 9 0000 0006',
    precio: { es: 'Desde $3.500 CLP', en: 'From $3,500 CLP' },
    desc: { es: 'Café de grano, kuchenes caseros y productos locales.', en: 'Specialty coffee, homemade kuchen and local products.' },
    dir: 'Plaza de Quilaco, local 2', redes: ['tel', 'ig', 'fb'],
  },
  {
    cat: 'relajo', lat: -37.62, lng: -71.775, comuna: 'Santa Bárbara', name: 'Termas del Bosque',
    horario: null, tel: '+56 9 0000 0007',
    precio: { es: '$18.000 CLP por persona', en: '$18,000 CLP per person' },
    desc: { es: 'Tinajas calientes y masajes entre robles nativos.', en: 'Hot tubs and massages among native oak trees.' },
    dir: 'Camino interior km 9, Santa Bárbara', redes: ['wsp', 'email', 'web'],
  },
  {
    cat: 'patrimonio', lat: -37.75, lng: -71.689, comuna: 'Santa Bárbara', name: 'Capilla Histórica',
    horario: { es: 'Sáb y dom · 10:00–17:00', en: 'Sat–Sun · 10:00–17:00' }, tel: null,
    precio: { es: 'Gratuito', en: 'Free' },
    desc: { es: 'Capilla de madera de principios del siglo XX, monumento de la comunidad.', en: 'Early 20th-century wooden chapel, a community landmark.' },
    dir: 'Calle Principal s/n, Santa Bárbara', redes: ['fb'],
  },
]

/** Ubicación fija del tótem: PROVISIONAL hasta confirmar su lugar físico (SCRUM-18). */
export const TOTEM = { lat: -37.672, lng: -72.005 }

/** Color del borde de cada comuna en el mapa y en su leyenda. `match`: inicio del nombre normalizado en el GeoJSON. */
export const COMUNA_STYLE = [
  { name: 'Santa Bárbara', match: 'santa', color: '#F59E0B' },
  { name: 'Quilaco', match: 'quilaco', color: '#D81B60' },
]
