/**
 * Cliente mínimo de la API de Django (DRF).
 *
 * - En desarrollo, `VITE_API_URL` queda vacía y Vite reenvía `/api` a http://localhost:8000 (vite.config.ts),
 *   así el navegador ve un solo origen y la cookie de sesión del guía funciona sin CORS.
 * - En producción, `VITE_API_URL` puede apuntar a otro dominio (p. ej. https://angostura-api.onrender.com).
 *
 * El token CSRF lo entrega la API en `/api/v1/auth/me/` y en el login; se guarda en memoria y se envía
 * en `X-CSRFToken` (no se lee de la cookie, porque si la API está en otro dominio no se podría).
 */
const BASE = ((import.meta.env.VITE_API_URL as string | undefined) || '').replace(/\/+$/, '')

/** `true` = el tótem y el formulario usan los datos simulados de siempre, sin backend. */
export const DEMO_MODE = import.meta.env.VITE_MODO_DEMO === 'true'

let csrfToken: string | null = null
export const setCsrfToken = (t: string | null | undefined) => { csrfToken = t ?? null }

export class ApiError extends Error {
  constructor(
    /** 0 = sin conexión o el servidor no respondió */
    public status: number,
    message: string,
    public data?: unknown,
  ) {
    super(message)
  }
}

/** Primer mensaje legible de una respuesta de error de DRF ({detail} o {campo: [mensajes]}). */
function messageOf(data: unknown, status: number): string {
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>
    if (typeof d.detail === 'string') return d.detail
    for (const v of Object.values(d)) {
      if (typeof v === 'string') return v
      if (Array.isArray(v) && typeof v[0] === 'string') return v[0]
      if (v && typeof v === 'object') {
        const inner = messageOf(v, status)
        if (inner) return inner
      }
    }
  }
  if (status === 403) return 'Tu sesión expiró. Vuelve a ingresar.'
  return `Error del servidor (${status}).`
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown; signal?: AbortSignal; cache?: RequestCache } = {}): Promise<T> {
  const method = (opts.method ?? 'GET').toUpperCase()
  const headers: Record<string, string> = { Accept: 'application/json' }
  const archivo = opts.body instanceof FormData // subida de archivos: el navegador pone el Content-Type
  if (opts.body !== undefined && !archivo) headers['Content-Type'] = 'application/json'
  if (method !== 'GET' && csrfToken) headers['X-CSRFToken'] = csrfToken

  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: opts.body === undefined ? undefined : archivo ? (opts.body as FormData) : JSON.stringify(opts.body),
      credentials: 'include',
      signal: opts.signal,
      cache: opts.cache,
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new ApiError(0, 'No hay conexión con el servidor.')
  }

  const data: unknown = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, messageOf(data, res.status), data)
  return data as T
}
