import { useEffect, useState } from 'react'
import './FotoSlider.css'

const CADA_MS = 3500

/** Fotos a todo el ancho del contenedor. Con más de una, avanzan solas hacia la izquierda. */
export default function FotoSlider({ fotos }: { fotos: string[] }) {
  const [paso, setPaso] = useState(0)
  const n = fotos.length

  useEffect(() => {
    if (n < 2) return
    const id = window.setInterval(() => setPaso((x) => x + 1), CADA_MS)
    return () => window.clearInterval(id)
  }, [n])

  const actual = paso % n

  return (
    <div className="fslider">
      {/* La clave por paso conserva el nodo que sale y crea el que entra, así ambos se animan */}
      {n > 1 && paso > 0 && <img key={paso - 1} className="sale" src={fotos[(paso - 1) % n]} alt="" />}
      <img key={paso} className={paso > 0 ? 'entra' : undefined} src={fotos[actual]} alt="" />
      {n > 1 && (
        <div className="fdots" aria-hidden="true">
          {fotos.map((url, i) => <i key={url} className={i === actual ? 'on' : undefined} />)}
        </div>
      )}
    </div>
  )
}
