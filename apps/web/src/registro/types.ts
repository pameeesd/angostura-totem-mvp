export interface Photo {
  id: string
  name: string
  /** Dirección de la foto ya subida (en modo demostración, una URL local) */
  url: string
}

export interface Offer {
  id: string
  kind: 'producto' | 'servicio'
  name: string
  price: string
  duration: string
  photos: Photo[]
}

export type RubroId = 'aloj' | 'gastro' | 'exp' | 'aventura' | 'relajo' | 'artesania' | 'patrimonio'
export type ComunaId = 'sb' | 'q' | 'other'
export type DaysId = 'tue-sun' | 'all' | 'mon-fri' | 'sat-sun'

export interface FormData {
  name: string
  rubro: RubroId | ''
  rut: string
  email: string
  phone: string
  whatsapp: string
  /** Redes y sitio web: opcionales; se aceptan @usuario, dominio o enlace completo */
  instagram: string
  facebook: string
  website: string
  offers: Offer[]
  days: DaysId
  from: string
  to: string
  byReservation: boolean
  address: string
  comuna: ComunaId | ''
  lat: number
  lng: number
  pinConfirmed: boolean
  description: string
  /** La descripción actual proviene de una sugerencia de IA que la persona revisó */
  descFromAi: boolean
}

export const RUBROS: RubroId[] = ['aloj', 'gastro', 'exp', 'aventura', 'relajo', 'artesania', 'patrimonio']

/** Centros de referencia para ubicar el pin al elegir comuna (6 decimales, EPSG:4326). */
export const COMUNA_CENTER: Record<'sb' | 'q', { lat: number; lng: number }> = {
  sb: { lat: -37.664, lng: -72.015 },
  q: { lat: -37.684, lng: -71.955 },
}

const uid = () => Math.random().toString(36).slice(2, 9)

export const newOffer = (kind: Offer['kind'] = 'producto'): Offer => ({ id: uid(), kind, name: '', price: '', duration: '', photos: [] })

export const initialForm = (): FormData => ({
  name: '',
  rubro: '',
  rut: '',
  email: '',
  phone: '',
  whatsapp: '',
  instagram: '',
  facebook: '',
  website: '',
  offers: [newOffer(), newOffer(), newOffer('servicio')],
  days: 'tue-sun',
  from: '10:00',
  to: '18:00',
  byReservation: false,
  address: '',
  comuna: '',
  lat: COMUNA_CENTER.q.lat,
  lng: COMUNA_CENTER.q.lng,
  pinConfirmed: false,
  description: '',
  descFromAi: false,
})

export const uidFor = uid
