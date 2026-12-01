import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useReg } from '../ctx'
import { geocodeAddress } from '../services'

const KEY = import.meta.env.VITE_MAPTILER_KEY as string | undefined
// Estilo con calles y lugares con nombre (para reconocer los alrededores); se puede cambiar con VITE_REGISTRO_MAP_STYLE
const STYLE = (import.meta.env.VITE_REGISTRO_MAP_STYLE as string | undefined) || 'streets-v2'
/** Zoom a nivel de calle al ubicar una dirección (ver cuadras y comercios) y zoom de respaldo por comuna. */
const ZOOM_STREET = 17
const ZOOM_AREA = 15

/** 6 decimales: precisión de coordenadas exigida (RNF-07). */
export const fix6 = (n: number) => Number(n.toFixed(6))

interface Props {
  lat: number
  lng: number
  /** Nombre de la comuna (para el pie del mapa) */
  commune: string
  /** Dirección escrita en el formulario: se busca en el mapa y se acerca a ella */
  address: string
  onMove: (lat: number, lng: number) => void
  invalid?: boolean
}

/** Selector cartográfico con pin arrastrable (RF-11): arrastra el pin o toca el mapa para ajustar. */
export default function LocationPicker({ lat, lng, commune, address, onMove, invalid }: Props) {
  const { t } = useReg()
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markerRef = useRef<maplibregl.Marker | null>(null)
  const moveRef = useRef(onMove)
  moveRef.current = onMove
  const first = useRef({ lat, lng })
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(KEY ? 'loading' : 'error')
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState<'idle' | 'busy' | 'found' | 'none'>('idle')
  const lastQuery = useRef('')
  const center = useRef({ lat, lng })
  center.current = { lat, lng }

  useEffect(() => {
    if (!KEY || !box.current) return
    setState('loading')
    let done = false
    const map = new maplibregl.Map({
      container: box.current,
      style: `https://api.maptiler.com/maps/${STYLE}/style.json?key=${encodeURIComponent(KEY)}`,
      center: [first.current.lng, first.current.lat],
      zoom: ZOOM_AREA,
      maxZoom: 19,
      attributionControl: { compact: true },
      scrollZoom: false, // la rueda desplaza la página
      cooperativeGestures: false,
    })
    mapRef.current = map

    const el = document.createElement('div')
    el.className = 'pin'
    el.innerHTML =
      '<span class="tag"></span><span class="dot"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></span>'
    const marker = new maplibregl.Marker({ element: el, draggable: true, anchor: 'bottom' }).setLngLat([first.current.lng, first.current.lat]).addTo(map)
    markerRef.current = marker
    marker.on('dragend', () => {
      const p = marker.getLngLat()
      moveRef.current(fix6(p.lat), fix6(p.lng))
    })
    map.on('click', (e) => {
      marker.setLngLat(e.lngLat)
      moveRef.current(fix6(e.lngLat.lat), fix6(e.lngLat.lng))
    })
    map.on('load', () => { done = true; setState('ready') })
    map.on('error', () => { if (!done) setState('error') })
    const timer = window.setTimeout(() => { if (!done) setState('error') }, 15000)

    return () => {
      window.clearTimeout(timer)
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [attempt])

  // Etiqueta del pin según idioma
  useEffect(() => {
    const tag = markerRef.current?.getElement().querySelector('.tag')
    if (tag) tag.textContent = t('pinLabel')
  })

  // Si el pin cambia desde fuera (al elegir comuna), se mueve y se centra
  useEffect(() => {
    const m = markerRef.current
    const map = mapRef.current
    if (!m || !map) return
    const cur = m.getLngLat()
    if (fix6(cur.lat) !== lat || fix6(cur.lng) !== lng) {
      m.setLngLat([lng, lat])
      map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), ZOOM_AREA), duration: 700 })
    }
  }, [lat, lng])

  // Al escribir la dirección (o cambiar de comuna) se busca en el mapa y se acerca a nivel de calle
  useEffect(() => {
    const q = address.trim()
    if (state !== 'ready' || q.length < 5) { setSearch('idle'); return }
    const key = `${q}|${commune}`
    if (key === lastQuery.current) return
    const ctl = new AbortController()
    const timer = window.setTimeout(async () => {
      lastQuery.current = key
      setSearch('busy')
      try {
        const hit = await geocodeAddress(q, commune, center.current, ctl.signal)
        const map = mapRef.current
        if (!map) return
        if (hit) {
          markerRef.current?.setLngLat([hit.lng, hit.lat])
          moveRef.current(fix6(hit.lat), fix6(hit.lng))
          map.flyTo({ center: [hit.lng, hit.lat], zoom: ZOOM_STREET, duration: 900 })
          setSearch('found')
        } else {
          setSearch('none')
        }
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setSearch('none')
      }
    }, 900)
    return () => { window.clearTimeout(timer); ctl.abort() }
  }, [address, commune, state])

  return (
    <div className={`map-box${invalid ? ' err' : ''}`}>
      <div className="map-view">
        <div className="map-gl" ref={box} />
        {state === 'ready' && (
          <div className="map-zoom">
            <button type="button" aria-label={t('zoomIn')} onClick={() => mapRef.current?.zoomIn()}>+</button>
            <button type="button" aria-label={t('zoomOut')} onClick={() => mapRef.current?.zoomOut()}>−</button>
          </div>
        )}
        {state === 'loading' && (
          <div className="map-over" role="status">
            <div><span className="spin" /><span>{t('mapLoading')}</span></div>
          </div>
        )}
        {state === 'error' && (
          <div className="map-over" role="alert">
            <div>
              <b>{t('mapError')}</b>
              <span className="small">{KEY ? t('mapErrorText') : t('mapNoKey')}</span>
              {KEY && <button type="button" className="chip-btn" onClick={() => setAttempt((n) => n + 1)}>{t('mapRetry')}</button>}
            </div>
          </div>
        )}
      </div>
      <div className="map-info">
        <strong>{t('mapDrag')}</strong>
        <span>{t('mapRef', { c: commune })}</span>
        <span>{lat.toFixed(6)}, {lng.toFixed(6)}</span>
        {search === 'busy' && <span className="map-status" role="status"><span className="spin" />{t('mapLocating')}</span>}
        {search === 'found' && <span className="map-status ok" role="status">{t('mapFound')}</span>}
        {search === 'none' && <span className="map-status" role="status">{t('mapNotFound')}</span>}
      </div>
    </div>
  )
}
