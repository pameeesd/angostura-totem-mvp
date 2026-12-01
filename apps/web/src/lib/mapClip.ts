import maplibregl from 'maplibre-gl'
import contornoUrl from '../data/contorno-angostura.geojson?url'

type Pt = [number, number]

export interface Contorno {
  rings: Pt[][]
  ringsMerc: Pt[][]
  bounds: [Pt, Pt]
  maxBounds: [Pt, Pt]
}

let cache: Promise<Contorno> | null = null

/** Contorno unido de Quilaco + Santa Bárbara (sin el límite interno); se descarga una sola vez. */
export function loadContorno(): Promise<Contorno> {
  if (!cache) {
    cache = fetch(contornoUrl)
      .then((r) => {
        if (!r.ok) throw new Error('contorno ' + r.status)
        return r.json()
      })
      .then((fc) => {
        const rings: Pt[][] = []
        for (const f of fc.features) {
          const g = f.geometry
          for (const p of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) rings.push(p[0])
        }
        let minX = 180, minY = 90, maxX = -180, maxY = -90
        for (const [x, y] of rings.flat()) {
          minX = Math.min(minX, x); maxX = Math.max(maxX, x)
          minY = Math.min(minY, y); maxY = Math.max(maxY, y)
        }
        const padX = (maxX - minX) * 0.3
        const padY = (maxY - minY) * 0.3
        const ringsMerc = rings.map((r) =>
          r.map(([lng, lat]) => {
            const m = maplibregl.MercatorCoordinate.fromLngLat({ lng, lat })
            return [m.x, m.y] as Pt
          }),
        )
        return {
          rings,
          ringsMerc,
          bounds: [[minX, minY], [maxX, maxY]] as [Pt, Pt],
          maxBounds: [[minX - padX, minY - padY], [maxX + padX, maxY + padY]] as [Pt, Pt],
        }
      })
      .catch((err) => {
        cache = null
        throw err
      })
  }
  return cache
}

/** Sutherland–Hodgman: recorta un polígono contra un polígono convexo (el suelo visible). */
function clipToConvex(poly: Pt[], clip: Pt[]): Pt[] {
  const area = clip.reduce((a, p, i) => {
    const q = clip[(i + 1) % clip.length]
    return a + (p[0] * q[1] - q[0] * p[1])
  }, 0)
  const sg = area >= 0 ? 1 : -1
  const inside = (p: Pt, a: Pt, b: Pt) => sg * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) >= 0
  const cut = (p: Pt, q: Pt, a: Pt, b: Pt): Pt => {
    const d = (p[0] - q[0]) * (a[1] - b[1]) - (p[1] - q[1]) * (a[0] - b[0])
    const t = ((p[0] - a[0]) * (a[1] - b[1]) - (p[1] - a[1]) * (a[0] - b[0])) / d
    return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]
  }
  let out = poly
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i]
    const b = clip[(i + 1) % clip.length]
    const inp = out
    out = []
    for (let j = 0; j < inp.length; j++) {
      const cur = inp[j]
      const prev = inp[(j + inp.length - 1) % inp.length]
      const ci = inside(cur, a, b)
      const pi = inside(prev, a, b)
      if (ci) {
        if (!pi) out.push(cut(prev, cur, a, b))
        out.push(cur)
      } else if (pi) out.push(cut(prev, cur, a, b))
    }
  }
  return out
}

/** Suelo visible (más un margen del 15 %): sus esquinas en Mercator. */
function visibleGround(map: maplibregl.Map): Pt[] {
  const c = map.getCanvas()
  const w = c.clientWidth, h = c.clientHeight, mx = w * 0.15, my = h * 0.15
  return ([[-mx, -my], [w + mx, -my], [w + mx, h + my], [-mx, h + my]] as Pt[]).map((pt) => {
    const m = maplibregl.MercatorCoordinate.fromLngLat(map.unproject(pt))
    return [m.x, m.y] as Pt
  })
}

/**
 * Proyecta la silueta a píxeles (considera inclinación y relieve), recorta el lienzo con clip-path y
 * dibuja el borde. Inclinado, se recorta antes contra el suelo visible para evitar proyecciones al revés.
 */
export function updateClip(map: maplibregl.Map, c: Contorno, path: SVGPathElement | null) {
  let polys: Pt[][] = c.rings
  if (map.getPitch() > 1) {
    const ground = visibleGround(map)
    polys = c.ringsMerc
      .map((r) => clipToConvex(r, ground))
      .filter((r) => r.length > 2)
      .map((r) =>
        r.map(([x, y]) => {
          const ll = new maplibregl.MercatorCoordinate(x, y, 0).toLngLat()
          return [ll.lng, ll.lat] as Pt
        }),
      )
  }
  const d = polys
    .map((r) => 'M' + r.map((p) => { const q = map.project(p); return q.x.toFixed(1) + ' ' + q.y.toFixed(1) }).join('L') + 'Z')
    .join(' ')
  map.getCanvas().style.clipPath = d ? `path('${d}')` : 'inset(100%)'
  path?.setAttribute('d', d)
}
