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

/** Una coincidencia del buscador de direcciones. */
export interface AddressSuggestion {
  id: string
  /** Texto corto para mostrar y para dejar en el campo («Arturo Prat, El Bajo, Santa Bárbara») */
  label: string
  /** Texto completo del geocodificador (para lectores de pantalla) */
  full: string
  lat: number
  lng: number
  /** Comuna del territorio donde cae la coincidencia */
  comuna: 'sb' | 'q'
}

/**
 * Tipos demasiado amplios: dejarían el pin en el centro de la comuna o la región (el error que el
 * catálogo oficial marcó como «Sin coordenada válida»). Para eso ya está el centro de la comuna.
 */
const BROAD = new Set(['country', 'region', 'subregion', 'county', 'municipality', 'joint_municipality', 'joint_submunicipality', 'municipal_district', 'postal_code'])

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

/** Comunas del territorio (RN-03): las coincidencias de comunas vecinas (Quilleco, Los Ángeles…) se descartan. */
const TERRITORY = { 'santa barbara': 'sb', quilaco: 'q' } as const

/** «Arturo Prat, 451-0000 Santa Bárbara, Provincia de Bío-Bío, Biobío, Chile» → «Arturo Prat, Santa Bárbara» */
function shortLabel(full: string): string {
  const parts = full.split(',').map((p) => p.replace(/\b\d{3}-?\d{4}\b/g, '').trim()).filter(Boolean)
  const stop = parts.findIndex((p) => /^(provincia|regi[oó]n|biob[ií]o|chile)/i.test(p))
  return (stop > 0 ? parts.slice(0, stop) : parts.slice(0, 3)).join(', ')
}

/**
 * Coincidencias para lo que la persona escribe (autocompletado de MapTiler, misma clave del mapa), limitadas a
 * Chile y a las dos comunas, ordenadas por cercanía a la comuna elegida. La persona elige una y el pin va ahí;
 * las direcciones rurales («km 3, sector rural») suelen no aparecer y se ubican arrastrando el pin.
 */
export async function suggestAddresses(
  query: string,
  communeName: string,
  near: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<AddressSuggestion[]> {
  const key = (import.meta.env.VITE_MAPTILER_KEY as string | undefined)?.trim()
  if (!key) return []
  // Sin agregar la comuna al texto: el autocompletado se engancharía con «Santa» y propondría «Agua Santa»,
  // «Santa Luisa»… La comuna elegida se prioriza con `proximity` y al ordenar.
  const q = encodeURIComponent(query)
  const url =
    `https://api.maptiler.com/geocoding/${q}.json?key=${encodeURIComponent(key)}` +
    `&country=cl&limit=8&language=es&autocomplete=true&fuzzyMatch=true` +
    `&proximity=${near.lng},${near.lat}&bbox=${BBOX.join(',')}`
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error('geocode ' + r.status)
  const data = await r.json()
  const own: AddressSuggestion[] = [] // de la comuna elegida: van primero
  const other: AddressSuggestion[] = [] // de la otra comuna del territorio
  for (const f of (data?.features ?? []) as { id?: string; text?: string; place_name?: string; place_type?: string[]; center?: [number, number] }[]) {
    const c = f.center
    if (!c) continue
    const [lng, lat] = c
    if (lng < BBOX[0] || lng > BBOX[2] || lat < BBOX[1] || lat > BBOX[3]) continue
    if ((f.place_type ?? []).some((t) => BROAD.has(t))) continue
    if (norm(f.text ?? '') === norm(communeName)) continue // solo el pueblo: el pin ya parte en su centro
    const full = f.place_name ?? f.text ?? ''
    const where = norm(full)
    const hit = (Object.keys(TERRITORY) as (keyof typeof TERRITORY)[]).find((c) => where.includes(c))
    if (!hit) continue
    const label = shortLabel(full)
    if (!label || [...own, ...other].some((o) => o.label === label)) continue
    const s = { id: f.id ?? `${lat},${lng}`, label, full, lat, lng, comuna: TERRITORY[hit] }
    ;(hit === norm(communeName) ? own : other).push(s)
  }
  return [...own, ...other].slice(0, 5)
}
