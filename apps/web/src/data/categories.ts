export type CatId =
  | 'all'
  | 'alojamientos'
  | 'naturaleza'
  | 'artesania'
  | 'relajo'
  | 'restaurantes'
  | 'aventura'
  | 'patrimonio'

export interface Category {
  id: CatId
  /** Archivo SVG en public/map/pins (sin extensión) */
  file: string
  /** Alto del SVG (los SVG no traen viewBox; el ancho siempre es 360) */
  h: number
  color: string
  /** Tono oscuro apto para texto (≥ 4,7:1) */
  txt: string
}

export const CATS: Category[] = [
  { id: 'all', file: 'parque_angostura', h: 353, color: '#1EA7F0', txt: '#0A6FAE' },
  { id: 'alojamientos', file: 'alojamientos', h: 327, color: '#8E3FB0', txt: '#8E3FB0' },
  { id: 'naturaleza', file: 'atractivos_naturales', h: 352, color: '#2E8B57', txt: '#24704A' },
  { id: 'artesania', file: 'productos_artesanales', h: 327, color: '#E08A00', txt: '#A35F00' },
  { id: 'relajo', file: 'relajo_y_salud', h: 345, color: '#A43C9B', txt: '#A43C9B' },
  { id: 'restaurantes', file: 'restaurantes', h: 325, color: '#E2581E', txt: '#B8441A' },
  { id: 'aventura', file: 'turismo_aventura', h: 346, color: '#1B87C9', txt: '#146CA3' },
  { id: 'patrimonio', file: 'atractivos_patrimoniales', h: 353, color: '#B5793A', txt: '#8C5A27' },
]

export const catById = (id: CatId) => CATS.find((c) => c.id === id)!

export const pinUrl = (c: Category) => `${import.meta.env.BASE_URL}map/pins/${c.file}.svg`
