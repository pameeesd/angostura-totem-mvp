import { api, DEMO_MODE } from '../lib/api'
import { translate, type Lang } from './texts'
import type { FormData } from './types'

/**
 * Servicios del formulario de registro.
 *  - submitRegistro → POST /api/v1/solicitudes/ (estado inicial «Pendiente», RF-06). El backend repite todas las
 *    validaciones y responde { id: 'ANG-2026-0001' }. Las fotos todavía no se suben (falta el almacenamiento).
 *  - suggestDescription → SIMULADO: módulo de IA complementario y no bloqueante (RF-05 / requisitos §2).
 * Para probar los estados de error: ?envio=error  y  ?ia=error en la URL.
 */
const flag = (k: string) => new URLSearchParams(location.search).get(k)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Datos para retomar una solicitud observada: lo que devuelve «abrir» el enlace del correo. */
export interface Correccion {
  code: string
  name: string
  observation: string
  expiresAt: string
  form: FormData
}

/** POST /api/v1/solicitudes/corregir/abrir/ — no gasta el token. Lanza ApiError 404 si el enlace no sirve. */
export const abrirCorreccion = (token: string) =>
  api<Correccion>('/api/v1/solicitudes/corregir/abrir/', { method: 'POST', body: { token } })

/** PUT /api/v1/solicitudes/corregir/ — aplica las correcciones y gasta el token. */
export const enviarCorreccion = (token: string, data: FormData, lang: Lang) =>
  api<{ id: string }>('/api/v1/solicitudes/corregir/', { method: 'PUT', body: { ...data, lang, token } })

export async function submitRegistro(data: FormData, lang: Lang): Promise<{ id: string }> {
  if (flag('envio') === 'error') {
    await wait(800)
    throw new Error('network')
  }
  if (DEMO_MODE) {
    await wait(1400)
    if (!navigator.onLine) throw new Error('network')
    const n = Math.floor(100 + Math.random() * 900)
    return { id: `ANG-${new Date().getFullYear()}-0${n}` }
  }
  try {
    return await api<{ id: string }>('/api/v1/solicitudes/', { method: 'POST', body: { ...data, lang } })
  } catch (e) {
    console.error('Envío de la solicitud rechazado por la API:', e) // el detalle por campo queda en la consola
    throw e
  }
}

/** Texto de apoyo armado con los datos del formulario; la persona lo revisa y edita antes de usarlo. */
export async function suggestDescription(data: FormData, lang: Lang, variant: number): Promise<string> {
  await wait(1200)
  if (flag('ia') === 'error') throw new Error('ia')
  const names = data.offers.map((o) => o.name.trim()).filter(Boolean)
  const shown = (variant % 2 === 0 ? names : [...names].reverse()).slice(0, 3)
  const offers = shown.length > 1
    ? shown.slice(0, -1).join(', ') + translate(lang, 'aiAnd') + shown[shown.length - 1]
    : shown[0] ?? ''
  const comunaKey = data.comuna === 'sb' ? 'comunaSB' : data.comuna === 'q' ? 'comunaQ' : null
  const name = data.name.trim() || '—'
  return comunaKey
    ? translate(lang, 'aiTemplate', { name, comuna: translate(lang, comunaKey), offers })
    : translate(lang, 'aiTemplateNoComuna', { name, offers })
}

/** Límites de Santa Bárbara y Quilaco (con margen): lng mín, lat mín, lng máx, lat máx. */
const BBOX = [-72.3, -38.2, -71.4, -37.4] as const

/**
 * Busca la dirección escrita con el geocodificador de MapTiler (misma clave del mapa), restringida a Chile
 * y a las dos comunas. Devuelve null si no hay resultado dentro de la zona; las direcciones rurales
 * («km 3, sector rural») suelen no resolverse y la persona ubica el pin a mano.
 */
export async function geocodeAddress(
  address: string,
  communeName: string,
  near: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<{ lat: number; lng: number } | null> {
  const key = import.meta.env.VITE_MAPTILER_KEY as string | undefined
  if (!key) return null
  const q = encodeURIComponent(`${address}, ${communeName}, Biobío, Chile`)
  const url =
    `https://api.maptiler.com/geocoding/${q}.json?key=${encodeURIComponent(key)}` +
    `&country=cl&limit=1&language=es&proximity=${near.lng},${near.lat}&bbox=${BBOX.join(',')}`
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error('geocode ' + r.status)
  const data = await r.json()
  const c = data?.features?.[0]?.center as [number, number] | undefined
  if (!c) return null
  const [lng, lat] = c
  if (lng < BBOX[0] || lng > BBOX[2] || lat < BBOX[1] || lat > BBOX[3]) return null
  return { lat, lng }
}
