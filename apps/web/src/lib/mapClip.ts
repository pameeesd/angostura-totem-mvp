import maplibregl from 'maplibre-gl'
import contornoUrl from '../data/contorno-angostura.geojson?url'
import comunasUrl from '../data/comunas-angostura.geojson?url'
import { COMUNA_STYLE } from '../data/places'

type Pt = [number, number]

/** Tramo del contorno exterior que pertenece a una comuna (sin el límite compartido con la otra). */
export interface Border {
  color: string
  runs: Pt[][]
  runsMerc: Pt[][]
}

export interface Contorno {
  rings: Pt[][]
  ringsMerc: Pt[][]
  bounds: [Pt, Pt]
  maxBounds: [Pt, Pt]
  /** Un elemento por cada entrada de COMUNA_STYLE, en el mismo orden */
  borders: Border[]
}

let cache: Promise<Contorno> | null = null

const toMerc = (r: Pt[]) =>
  r.map(([lng, lat]) => {
    const m = maplibregl.MercatorCoordinate.fromLngLat({ lng, lat })
    return [m.x, m.y] as Pt
  })

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Distancia² de un punto a un segmento (en grados; basta para detectar nodos compartidos). */
function distSeg2(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const l2 = dx * dx + dy * dy
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0
  t = Math.max(0, Math.min(1, t))
  const x = a[0] + t * dx - p[0], y = a[1] + t * dy - p[1]
  return x * x + y * y
}

const EPS2 = (3e-5) ** 2

/** Tramos del anillo `ring` que NO están sobre el anillo `other` (es decir, el borde exterior de esa comuna). */
function outerRuns(ring: Pt[], other: Pt[]): Pt[][] {
  const pts = ring.slice(0, -1) // el último punto repite al primero
  const shared = pts.map((p) => {
    for (let i = 0; i < other.length - 1; i++) if (distSeg2(p, other[i], other[i + 1]) < EPS2) return true
    return false
  })
  const start = shared.findIndex(Boolean)
  const n = pts.length
  const runs: Pt[][] = []
  let cur: Pt[] = []
  // se parte desde un punto compartido para no cortar un tramo exterior en dos
  for (let k = 0; k < n; k++) {
    const i = ((start < 0 ? 0 : start) + k) % n
    if (shared[i]) {
      if (cur.length > 1) runs.push(cur)
      cur = [pts[i]]
    } else cur.push(pts[i])
  }
  if (cur.length > 1) runs.push(start < 0 ? [...cur, cur[0]] : [...cur, pts[start]])
  return runs
}

/** Contorno unido de Quilaco + Santa Bárbara (sin el límite interno) y borde exterior de cada comuna; se descarga una sola vez. */
export function loadContorno(): Promise<Contorno> {
  if (!cache) {
    cache = Promise.all([
      fetch(contornoUrl).then((r) => {
        if (!r.ok) throw new Error('contorno ' + r.status)
        return r.json()
      }),
      // los bordes por comuna son opcionales: si fallan, el mapa funciona sin ellos
      fetch(comunasUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([fc, comunas]) => {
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

        // anillo exterior de cada comuna, según COMUNA_STYLE
        const outer = COMUNA_STYLE.map((s) => {
          const f = comunas?.features?.find((x: { properties: { comuna: string } }) => norm(x.properties.comuna).startsWith(s.match))
          if (!f) return null
          const g = f.geometry
          return (g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0]) as Pt[]
        })
        const borders: Border[] = COMUNA_STYLE.map((s, i) => {
          const mine = outer[i]
          const other = outer.find((_, j) => j !== i && outer[j]) ?? null
          if (!mine) return { color: s.color, runs: [], runsMerc: [] }
          const runs = other ? outerRuns(mine, other) : [mine]
          return { color: s.color, runs, runsMerc: runs.map(toMerc) }
        })

        return {
          rings,
          ringsMerc: rings.map(toMerc),
          bounds: [[minX, minY], [maxX, maxY]] as [Pt, Pt],
          maxBounds: [[minX - padX, minY - padY], [maxX + padX, maxY + padY]] as [Pt, Pt],
          borders,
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

/** ¿El punto está dentro del polígono convexo `clip`? */
function insideConvex(p: Pt, clip: Pt[]) {
  const area = clip.reduce((a, c, i) => {
    const q = clip[(i + 1) % clip.length]
    return a + (c[0] * q[1] - q[0] * c[1])
  }, 0)
  const sg = area >= 0 ? 1 : -1
  for (let i = 0; i < clip.length; i++) {
    const a = clip[i]
    const b = clip[(i + 1) % clip.length]
    if (sg * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) < 0) return false
  }
  return true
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

const fromMerc = ([x, y]: Pt): Pt => {
  const ll = new maplibregl.MercatorCoordinate(x, y, 0).toLngLat()
  return [ll.lng, ll.lat]
}

export interface ClipTargets {
  /** Trazo blanco del contorno */
  path: SVGPathElement | null
  /** Recorte «solo por fuera» de la silueta (rectángulo grande + silueta, relleno par-impar) */
  outsideClip: SVGPathElement | null
  /** Un trazo por comuna (mismo orden que COMUNA_STYLE) */
  borders: (SVGPathElement | null)[]
}

/**
 * Proyecta la silueta a píxeles (considera inclinación y relieve), recorta el lienzo con clip-path y dibuja
 * el contorno y el borde exterior de cada comuna. Inclinado, se recorta antes contra el suelo visible para
 * evitar proyecciones al revés.
 */
export function updateClip(map: maplibregl.Map, c: Contorno, t: ClipTargets) {
  const tilted = map.getPitch() > 1
  const ground = tilted ? visibleGround(map) : null

  let polys: Pt[][] = c.rings
  if (ground) {
    polys = c.ringsMerc.map((r) => clipToConvex(r, ground)).filter((r) => r.length > 2).map((r) => r.map(fromMerc))
  }
  const proj = (r: Pt[]) => r.map((p) => { const q = map.project(p); return q.x.toFixed(1) + ' ' + q.y.toFixed(1) }).join('L')
  const d = polys.map((r) => 'M' + proj(r) + 'Z').join(' ')
  map.getCanvas().style.clipPath = d ? `path('${d}')` : 'inset(100%)'
  t.path?.setAttribute('d', d)
  t.outsideClip?.setAttribute('d', d ? `M-20000 -20000H20000V20000H-20000Z ${d}` : '')

  c.borders.forEach((b, i) => {
    const el = t.borders[i]
    if (!el) return
    let runs: Pt[][]
    if (ground) {
      // inclinado: se descartan los puntos fuera del suelo visible y se parten los tramos
      runs = []
      for (const r of b.runsMerc) {
        let cur: Pt[] = []
        for (const p of r) {
          if (insideConvex(p, ground)) cur.push(fromMerc(p))
          else { if (cur.length > 1) runs.push(cur); cur = [] }
        }
        if (cur.length > 1) runs.push(cur)
      }
    } else runs = b.runs
    el.setAttribute('d', runs.map((r) => 'M' + proj(r)).join(' '))
  })
}
