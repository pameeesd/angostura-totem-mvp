export type Status = 'PENDIENTE' | 'OBSERVADA' | 'PUBLICADA' | 'RECHAZADA' | 'INACTIVA'

export const STATUS_LABEL: Record<Status, string> = {
  PENDIENTE: 'Pendiente',
  OBSERVADA: 'Observada',
  PUBLICADA: 'Publicada',
  RECHAZADA: 'Rechazada',
  INACTIVA: 'Inactiva',
}

/** Orden de las pestañas de la bandeja. */
export const STATUS_ORDER: Status[] = ['PENDIENTE', 'OBSERVADA', 'PUBLICADA', 'INACTIVA', 'RECHAZADA']

/** Categorías con que una ficha aparece en el tótem (mismos ids que data/categories.ts). */
export const CATEGORIAS: { id: string; label: string }[] = [
  { id: 'alojamientos', label: 'Alojamientos' },
  { id: 'naturaleza', label: 'Naturaleza' },
  { id: 'artesania', label: 'Artesanía' },
  { id: 'relajo', label: 'Relajo y salud' },
  { id: 'restaurantes', label: 'Restaurantes' },
  { id: 'aventura', label: 'Aventura' },
  { id: 'patrimonio', label: 'Patrimonio' },
]

export const categoriaLabel = (id: string | null | undefined) => CATEGORIAS.find((c) => c.id === id)?.label ?? '—'

export interface AuditEntry {
  at: string
  by: string
  action: string
  detail?: string
}

export interface OfferRow {
  id: string
  kind: 'Producto' | 'Servicio'
  name: string
  price: number
  duration?: string
  photos?: { id: string; url: string; name: string }[]
}

/** Solicitud / ficha de una pyme tal como la entrega GET /api/v1/admin/solicitudes/ (Django REST Framework). */
export interface Request {
  id: string
  code: string
  status: Status
  createdAt: string
  name: string
  /** Rubro declarado en el formulario (texto) y su código */
  rubro: string
  rubroId: string
  /** Categoría del tótem asignada por el guía (null hasta aprobar) y la que se propone según el rubro */
  categoria: string | null
  categoriaSugerida: string | null
  rut: string
  email: string
  phone: string
  whatsapp: string
  /** Redes y sitio web que informó el negocio (opcionales) */
  links?: Partial<Record<'ig' | 'fb' | 'web', string>>
  offers: OfferRow[]
  hours: { days: string; from: string; to: string; byReservation: boolean } | null
  address: string
  comuna: string
  /** null: ficha del catálogo oficial que aún no se logra ubicar (no se puede publicar) */
  lat: number | null
  lng: number | null
  /** De dónde salió el punto: formulario, catalogo, geocodificada, guia o sin_ubicar */
  locationSource?: string
  locationSourceLabel?: string
  locationDetail?: string
  /** ID en el catálogo oficial (P001…); vacío si llegó por el formulario */
  catalogRef?: string
  description: string
  /** Descripción en inglés para el tótem; la revisa el guía (DEC-29) */
  descriptionEn: string
  descFromAi: boolean
  /** Verificaciones manuales del guía antes de aprobar */
  checks: { rut: boolean; location: boolean }
  observation: string | null
  /** El solicitante corrigió la ficha desde el enlace del correo; sigue marcada hasta el próximo dictamen */
  corregida?: boolean
  rejection: { reason: string; final: boolean } | null
  audit: AuditEntry[]
}

/** Pertinencia territorial (RN-03): solo Santa Bárbara y Quilaco. El backend aplica la misma regla. */
export const territorialOk = (r: Pick<Request, 'comuna'>) => r.comuna === 'Santa Bárbara' || r.comuna === 'Quilaco'
