import { useSyncExternalStore } from 'react'
import { api, DEMO_MODE } from '../lib/api'
import { translate, type Lang } from './texts'
import { uidFor, type FormData, type Photo } from './types'

/**
 * Servicios del formulario de registro.
 *  - submitRegistro → POST /api/v1/solicitudes/ (estado inicial «Pendiente», RF-06). El backend repite todas las
 *    validaciones y responde { id: 'ANG-2026-0001' }.
 *  - subirFoto      → POST /api/v1/fotos/ al elegir cada foto; la solicitud solo lleva sus ids.
 *  - suggestDescription → SIMULADO: módulo de IA complementario y no bloqueante (RF-05 / requisitos §2).
 * Para probar los estados de error: ?envio=error  y  ?ia=error en la URL.
 */
const flag = (k: string) => new URLSearchParams(location.search).get(k)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Lado mayor de la foto que se sube. Redibujarla además descarta los metadatos (p. ej. la ubicación GPS). */
const LADO_MAX = 1600

export class FotoIlegible extends Error {}

async function reducir(archivo: File): Promise<Blob> {
  const img = await createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => { throw new FotoIlegible() })
  const k = Math.min(1, LADO_MAX / Math.max(img.width, img.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(img.width * k)
  lienzo.height = Math.round(img.height * k)
  const ctx = lienzo.getContext('2d')!
  ctx.fillStyle = '#fff' // las zonas transparentes de un PNG quedarían negras en JPG
  ctx.fillRect(0, 0, lienzo.width, lienzo.height)
  ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height)
  img.close()
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new FotoIlegible())), 'image/jpeg', 0.85))
}

/** Cuántas fotos se están subiendo: mientras haya alguna no se puede enviar la solicitud. */
let enCurso = 0
const oyentes = new Set<() => void>()
const contar = (n: number) => { enCurso += n; oyentes.forEach((f) => f()) }
export const useSubiendoFotos = () =>
  useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f) }, () => enCurso > 0)

export async function subirFoto(archivo: File): Promise<Photo> {
  contar(1)
  try {
    const imagen = await reducir(archivo)
    if (DEMO_MODE) return { id: uidFor(), name: archivo.name, url: URL.createObjectURL(imagen) }
    const cuerpo = new globalThis.FormData() // «FormData» a secas es el tipo del formulario
    cuerpo.append('archivo', imagen, archivo.name)
    return await api<Photo>('/api/v1/fotos/', { method: 'POST', body: cuerpo })
  } finally {
    contar(-1)
  }
}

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
