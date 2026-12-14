/** Quita puntos, guion y espacios; deja cuerpo + dígito verificador en mayúscula. */
const clean = (v: string) => v.replace(/[^0-9kK]/g, '').toUpperCase()

/** Dígito verificador (módulo 11) de un cuerpo numérico de RUT. */
export function rutDv(body: string) {
  let sum = 0
  let mul = 2
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * mul
    mul = mul === 7 ? 2 : mul + 1
  }
  const r = 11 - (sum % 11)
  return r === 11 ? '0' : r === 10 ? 'K' : String(r)
}

export type RutResult = 'ok' | 'empty' | 'format' | 'dv'

/** Valida solo formato y dígito verificador (no consulta al SII). */
export function checkRut(v: string): RutResult {
  const c = clean(v)
  if (!c) return 'empty'
  if (c.length < 8 || c.length > 9 || !/^\d+[0-9K]$/.test(c)) return 'format'
  const body = c.slice(0, -1)
  return rutDv(body) === c.slice(-1) ? 'ok' : 'dv'
}

/** 76543210-3 → 76.543.210-3 */
export function formatRut(v: string) {
  const c = clean(v)
  if (c.length < 2) return c
  const body = c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${body}-${c.slice(-1)}`
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

/** Teléfono con código de país: + y 10–13 dígitos. */
export function isPhone(v: string) {
  const d = v.replace(/[\s()-]/g, '')
  return /^\+\d{10,13}$/.test(d)
}

/** Precio en CLP: solo dígitos (se aceptan puntos y $), mayor que 0. */
export function parsePrice(v: string): number | null {
  const d = v.replace(/[$\s.]/g, '')
  if (!/^\d+$/.test(d)) return null
  const n = Number(d)
  return n > 0 ? n : null
}

export const formatPrice = (n: number) => '$ ' + n.toLocaleString('es-CL')

export type RedId = 'instagram' | 'facebook' | 'website'

/**
 * Red social o sitio web (opcional). Acepta «@usuario», «instagram.com/usuario» o un enlace completo; el servidor
 * lo vuelve a validar y lo guarda como enlace https. Vacío es válido.
 */
export function isRed(red: RedId, v: string) {
  const t = v.trim()
  if (!t) return true
  if (red === 'instagram' && /^@?[A-Za-z0-9._]{1,30}$/.test(t)) return true
  if (red === 'facebook' && /^@?[A-Za-z0-9.-]{2,60}$/.test(t) && !t.includes('.')) return true
  let u: URL
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : 'https://' + t)
  } catch {
    return false
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, '')
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(host)) return false
  if (red === 'instagram') return host === 'instagram.com' || host.endsWith('.instagram.com')
  if (red === 'facebook') return ['facebook.com', 'fb.com', 'fb.me'].some((h) => host === h || host.endsWith('.' + h))
  return true
}
