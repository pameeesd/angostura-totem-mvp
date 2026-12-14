import type { Place } from '../data/places'

/** «https://www.instagram.com/tienda/» → «@tienda»; facebook → «facebook.com/pagina»; sitio → «sitio.cl/ruta». */
export function etiquetaRed(tipo: 'ig' | 'fb' | 'web', url: string): string {
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^www\./, '')
    const ruta = u.pathname.replace(/\/+$/, '')
    if (tipo === 'ig') return ruta ? '@' + ruta.split('/').filter(Boolean)[0] : host
    return host + ruta
  } catch {
    return url
  }
}

/** Dirección de contacto de un canal (para enlazarlo en la página del celular). */
export function enlaceDe(p: Pick<Place, 'tel' | 'wsp' | 'links'>, canal: string): string | null {
  const soloDigitos = (v: string) => v.replace(/\D/g, '')
  if (canal === 'tel' && p.tel) return `tel:+${soloDigitos(p.tel)}`
  if (canal === 'wsp' && p.wsp) return `https://wa.me/${soloDigitos(p.wsp)}`
  if (canal === 'ig' || canal === 'fb' || canal === 'web') return p.links?.[canal] ?? null
  return null
}
