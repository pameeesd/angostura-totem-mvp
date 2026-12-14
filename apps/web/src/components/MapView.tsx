import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useI18n, type TextKey } from '../i18n'
import { CATS, catById, pinUrl, type CatId } from '../data/categories'
import { COMUNA_STYLE, TOTEM } from '../data/places'
import { useCatalog } from '../data/catalog'
import { loadContorno, updateClip, type Contorno } from '../lib/mapClip'
import avatar from '../assets/assistant/quibar-avatar.webp'
import './MapView.css'

const KEY = (import.meta.env.VITE_MAPTILER_KEY as string | undefined)?.trim() // trim: un salto de línea pegado en Render invalida la clave
const STYLE = (import.meta.env.VITE_MAPTILER_STYLE as string | undefined) || 'outdoor-v2'
const FIT = { padding: { top: 60, left: 40, right: 130, bottom: 40 } }

type Base = 'loading' | 'error' | 'empty' | null

interface Props {
  activeCat: CatId
  onSetCat: (c: CatId) => void
  /** Índice en PLACES del pin tocado */
  onPinClick?: (i: number) => void
  /** Pin seleccionado (se agranda) */
  selected?: number | null
  /** Botón «inicio»: vuelve a la vista completa y limpia filtro y ficha */
  onHome?: () => void
  onGoList?: () => void
}

export interface MapHandle {
  /** Centra el mapa en un lugar (sin alejar el zoom actual) */
  flyTo: (lng: number, lat: number) => void
}

/** Ancho del pin (px): chico en la vista general, crece 14 px por nivel de zoom hasta el tamaño completo. */
const PIN_PX_GENERAL = 40
const PIN_PX_POR_ZOOM = 14
const PIN_PX_MAX = 78

const MapView = forwardRef<MapHandle, Props>(function MapView({ activeCat, onSetCat, onPinClick, selected = null, onHome, onGoList }, ref) {
  const { t, lang } = useI18n()
  const { places: PLACES, loaded } = useCatalog()
  const glRef = useRef<HTMLDivElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const outsideRef = useRef<SVGPathElement>(null)
  const borderRefs = useRef<(SVGPathElement | null)[]>([])
  const targets = () => ({ path: pathRef.current, outsideClip: outsideRef.current, borders: borderRefs.current })
  const mapRef = useRef<maplibregl.Map | null>(null)
  const dataRef = useRef<Contorno | null>(null)
  const markers = useRef<maplibregl.Marker[]>([])
  const hereLabel = useRef<HTMLDivElement | null>(null)
  const is3dRef = useRef(false)
  const pinClickRef = useRef(onPinClick)
  pinClickRef.current = onPinClick

  const [base, setBase] = useState<Base>('loading')
  const [errKey, setErrKey] = useState<TextKey | null>(null)
  const [ready, setReady] = useState(false)
  const [is3d, setIs3d] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useImperativeHandle(ref, () => ({
    flyTo: (lng, lat) => {
      const m = mapRef.current
      if (m) m.flyTo({ center: [lng, lat], zoom: Math.max(m.getZoom(), 11), duration: 1200 })
    },
  }))

  // Si el mapa había fallado, al volver la red se reintenta solo
  const baseRef = useRef<Base>(base)
  baseRef.current = base
  useEffect(() => {
    const h = () => { if (baseRef.current === 'error') setAttempt((n) => n + 1) }
    window.addEventListener('online', h)
    return () => window.removeEventListener('online', h)
  }, [])

  // --- Creación del mapa (y reintento) ---
  useEffect(() => {
    let cancelled = false
    let done = false
    setBase('loading')
    setErrKey(null)
    setReady(false)
    if (!KEY) {
      setErrKey('stErrKey')
      setBase('error')
      return
    }
    const fail = () => {
      if (!cancelled && !done) setBase('error')
    }
    // si en 15 s no termina de cargar (red lenta o caída), se muestra el error con opción de reintentar
    const timer = window.setTimeout(() => {
      const m = mapRef.current
      if (!done && !(m && m.isStyleLoaded())) fail()
    }, 15000)

    loadContorno()
      .then((c) => {
        if (cancelled || !glRef.current) return
        dataRef.current = c
        const map = new maplibregl.Map({
          container: glRef.current,
          style: `https://api.maptiler.com/maps/${STYLE}/style.json?key=${encodeURIComponent(KEY)}`,
          bounds: c.bounds,
          fitBoundsOptions: FIT,
          maxBounds: c.maxBounds,
          maxPitch: 60, // ≤ 60°: el horizonte no entra en pantalla
          attributionControl: { compact: true },
          scrollZoom: false, // la rueda desplaza la página; el zoom va con + / − o pellizco
          dragRotate: true,
          touchPitch: true,
        })
        mapRef.current = map
        map.on('render', () => updateClip(map, c, targets()))
        map.on('error', () => fail())
        map.on('load', () => {
          done = true
          window.clearTimeout(timer)
          // Oculta los límites administrativos: el borde exterior ya lo dibuja la silueta
          map.getStyle().layers
            .filter((l) => (l as { 'source-layer'?: string })['source-layer'] === 'boundary')
            .forEach((l) => map.setLayoutProperty(l.id, 'visibility', 'none'))
          map.addSource('terreno', {
            type: 'raster-dem',
            url: `https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json?key=${encodeURIComponent(KEY)}`,
            tileSize: 256,
          })
          const zoomGeneral = map.getZoom()
          map.setMinZoom(zoomGeneral - 0.25)
          // Pines pequeños en la vista general (para que no se tapen al crecer el catálogo) que crecen al acercar
          const tamanoPin = () => {
            const px = PIN_PX_GENERAL + (map.getZoom() - zoomGeneral) * PIN_PX_POR_ZOOM
            map.getContainer().style.setProperty('--pin-w', `${Math.round(Math.min(PIN_PX_MAX, Math.max(PIN_PX_GENERAL, px)))}px`)
          }
          map.on('zoom', tamanoPin)
          tamanoPin()
          addHere(map)
          updateClip(map, c, targets())
          setReady(true) // los pines de las pymes los dibuja el efecto de más abajo
        })
      })
      .catch(fail)

    function addHere(map: maplibregl.Map) {
      // «Usted está aquí»
      const hereEl = document.createElement('div')
      // z-index 20: «Usted está aquí» queda por encima de los pines (3; el seleccionado 10)
      hereEl.style.cssText = 'width:0;height:0;z-index:20'
      hereEl.innerHTML =
        '<div class="here"><div class="ring"></div><div class="ring r2"></div><div class="core"></div><div class="label"></div></div>'
      hereLabel.current = hereEl.querySelector('.label')
      new maplibregl.Marker({ element: hereEl, anchor: 'center' }).setLngLat([TOTEM.lng, TOTEM.lat]).addTo(map)
    }

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      markers.current = []
      hereLabel.current = null
      mapRef.current?.remove()
      mapRef.current = null
      is3dRef.current = false
      setIs3d(false)
    }
  }, [attempt])

  // Pines de las pymes: se dibujan cuando el mapa está listo y se rehacen si el catálogo de la API cambia
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const list = PLACES.map((p, i) => {
      const c = catById(p.cat)
      const el = document.createElement('div')
      const pin = document.createElement('div')
      pin.className = 'pin'
      pin.title = p.name // como texto: el nombre viene de la API y no se interpreta como HTML
      pin.innerHTML = `<svg viewBox="0 0 360 ${c.h}" aria-hidden="true"><image href="${pinUrl(c)}" width="360" height="${c.h}"/></svg>`
      el.appendChild(pin)
      el.addEventListener('click', (e) => {
        e.stopPropagation()
        pinClickRef.current?.(i)
      })
      return new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(map)
    })
    markers.current = list
    setBase(!loaded ? 'loading' : PLACES.length ? null : 'empty')
    return () => {
      list.forEach((m) => m.remove())
      markers.current = []
    }
  }, [PLACES, loaded, ready])

  // Texto de «Usted está aquí» según idioma
  useEffect(() => {
    if (hereLabel.current) hereLabel.current.textContent = t('here')
  }, [lang, ready, t])

  // Pines visibles según filtro
  useEffect(() => {
    markers.current.forEach((m, i) => {
      const el = m.getElement()
      el.querySelector('.pin')?.classList.toggle('hidden', activeCat !== 'all' && PLACES[i].cat !== activeCat)
      el.querySelector('.pin')?.classList.toggle('selected', i === selected)
      el.style.zIndex = i === selected ? '10' : '3'
    })
  }, [activeCat, selected, ready, PLACES])

  const set3d = (on: boolean) => {
    const map = mapRef.current
    if (!map || !ready) return
    is3dRef.current = on
    setIs3d(on)
    if (on) {
      map.setTerrain({ source: 'terreno', exaggeration: 1.6 })
      map.easeTo({ pitch: 60, bearing: -20, duration: 1200 })
    } else {
      map.easeTo({ pitch: 0, bearing: 0, duration: 900 })
      map.once('moveend', () => {
        if (!is3dRef.current) map.setTerrain(null)
      })
    }
  }

  const goHome = () => {
    const map = mapRef.current
    const c = dataRef.current
    if (!map || !c) return
    map.fitBounds(c.bounds, { ...FIT, pitch: is3d ? 60 : 0, bearing: is3d ? -20 : 0, duration: 900 })
    onHome?.()
  }

  const catEmpty = !base && activeCat !== 'all' && PLACES.length > 0 && !PLACES.some((p) => p.cat === activeCat)
  const kind = base ?? (catEmpty ? 'cat' : null)

  return (
    <div className="map-card glass">
      <div className="map">
        <div className="gl" ref={glRef} />
        <svg className="silueta">
          <defs>
            <clipPath id="silueta-fuera"><path ref={outsideRef} clipRule="evenodd" /></clipPath>
          </defs>
          {/* Borde de cada comuna: solo por fuera de la silueta (se recorta con la silueta invertida) */}
          <g clipPath="url(#silueta-fuera)">
            {COMUNA_STYLE.map((c, i) => (
              <path key={c.name} className="borde" stroke={c.color} ref={(el) => { borderRefs.current[i] = el }} />
            ))}
          </g>
          <path className="contorno" ref={pathRef} />
        </svg>

        <div className={`map-state${kind ? ' on' : ''}${kind === 'loading' || kind === 'error' ? ' dim' : ''}`} aria-live="polite">
          {kind === 'loading' && (
            <StateCard title={t('stLoadT')} text={t('stLoadP')} icon={<><span className="spin" /><img src={avatar} alt="" /></>} />
          )}
          {kind === 'error' && (
            <StateCard
              title={t('stErrT')}
              text={errKey ? t(errKey) : t('stErrP')}
              icon={<><img src={avatar} alt="" /><Badge alert /></>}
            >
              <button className="btn" onClick={() => setAttempt((n) => n + 1)}>{t('stRetry')}</button>
              {onGoList && <button className="btn ghost" onClick={onGoList}>{t('stGoList')}</button>}
            </StateCard>
          )}
          {kind === 'empty' && (
            <StateCard title={t('stEmptyT')} text={t('stEmptyP')} icon={<><img src={avatar} alt="" /><Badge /></>} />
          )}
          {kind === 'cat' && (
            <StateCard
              small
              title={t('stCatT', { cat: t(activeCat as TextKey) })}
              text={t('stCatP')}
              icon={<img className="cat" src={pinUrl(CATS.find((c) => c.id === activeCat)!)} alt="" />}
            >
              <button className="btn" onClick={() => onSetCat('all')}>{t('stSeeAll')}</button>
            </StateCard>
          )}
        </div>

        <ul className="comuna-legend" aria-label={t('comunaLegend')}>
          {COMUNA_STYLE.map((c) => (
            <li key={c.name}><span className="swatch" style={{ background: c.color }} />{c.name}</li>
          ))}
        </ul>

        <div className="map-ctrl">
          <button className={`ctrl${is3d ? ' on' : ''}`} aria-label={t('view3d')} aria-pressed={is3d} onClick={() => set3d(!is3d)}>
            <span className="t3d">3D</span>
          </button>
          <button className="ctrl" aria-label={t('zoomIn')} onClick={() => mapRef.current?.zoomIn()}>+</button>
          <button className="ctrl" aria-label={t('zoomOut')} onClick={() => mapRef.current?.zoomOut()}>−</button>
          {/* H4: el ícono solo no se entendía; ahora lleva texto */}
          <button className="ctrl wide" aria-label={t('homeView')} onClick={goHome}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            </svg>
            <span>{t('homeLabel')}</span>
          </button>
        </div>
      </div>
    </div>
  )
})

export default MapView

function Badge({ alert }: { alert?: boolean }) {
  return (
    <span className={`badge${alert ? '' : ' info'}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d={alert ? 'M12 7v6M12 17h.01' : 'M12 11v6M12 7h.01'} />
      </svg>
    </span>
  )
}

function StateCard({ title, text, icon, small, children }: { title: string; text: string; icon: React.ReactNode; small?: boolean; children?: React.ReactNode }) {
  return (
    <div className={`ms-card${small ? ' small' : ''}`}>
      <div className="ms-ico">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      {children && <div className="row">{children}</div>}
    </div>
  )
}
