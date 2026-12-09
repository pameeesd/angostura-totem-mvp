import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

const KEY = (import.meta.env.VITE_MAPTILER_KEY as string | undefined)?.trim() // trim: un salto de línea pegado en Render invalida la clave
const styleUrl = (id: string) => `https://api.maptiler.com/maps/${id}/style.json?key=${encodeURIComponent(KEY ?? '')}`

/** Punto propuesto por la pyme, sobre mapa vectorial o satelital (RF-09). Solo lectura: el guía no mueve el pin. */
export default function MapPin({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [sat, setSat] = useState(false)
  const [failed, setFailed] = useState(!KEY)

  useEffect(() => {
    if (!KEY || !box.current) return
    const map = new maplibregl.Map({
      container: box.current,
      style: styleUrl('streets-v2'),
      center: [lng, lat],
      zoom: 16,
      maxZoom: 19,
      scrollZoom: false,
      attributionControl: { compact: true },
    })
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    const el = document.createElement('div')
    el.className = 'adm-pin'
    el.title = label
    el.innerHTML = '<svg width="38" height="46" viewBox="0 0 24 29" fill="none"><path d="M12 28s9-8.3 9-16a9 9 0 1 0-18 0c0 7.7 9 16 9 16Z" fill="#00677e" stroke="#fff" stroke-width="1.6"/><circle cx="12" cy="12" r="3.4" fill="#fff"/></svg>'
    new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([lng, lat]).addTo(map)
    map.on('error', () => setFailed(true))
    return () => { map.remove(); mapRef.current = null }
  }, [lat, lng, label])

  const toggle = (s: boolean) => {
    setSat(s)
    mapRef.current?.setStyle(styleUrl(s ? 'hybrid' : 'streets-v2'))
  }

  return (
    <div className="adm-map">
      <div ref={box} className="adm-map-gl" />
      {!failed && (
        <div className="adm-map-toggle" role="group" aria-label="Tipo de mapa">
          <button className={!sat ? 'on' : ''} aria-pressed={!sat} onClick={() => toggle(false)}>Mapa</button>
          <button className={sat ? 'on' : ''} aria-pressed={sat} onClick={() => toggle(true)}>Satélite</button>
        </div>
      )}
      {failed && <div className="adm-map-fail">{KEY ? 'No se pudo cargar el mapa.' : 'Falta configurar VITE_MAPTILER_KEY.'}</div>}
    </div>
  )
}
