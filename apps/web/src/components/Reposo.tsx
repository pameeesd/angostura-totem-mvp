import { useEffect, useState } from 'react'
import { useI18n } from '../i18n'
import logo from '../assets/branding/logo-color-contorno-blanco.png'
import './Reposo.css'

const BG_ORDER = ['kayak', 'angostura', 'bosque', 'cordillera', 'lago-angostura']
const BG_MS = 8000 // cada fondo ~8 s
const QUIBAR_FRAME_MS = 170

const bgModules = import.meta.glob('../backgrounds/reposo/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const frameModules = import.meta.glob('../assets/illustrations/quibar-sit-loop/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

const bgs = BG_ORDER.map((n) => bgModules[`../backgrounds/reposo/${n}.webp`])
const frames = Object.keys(frameModules).sort().map((k) => frameModules[k])

export default function Reposo({ onEnter }: { onEnter: () => void }) {
  const { t } = useI18n()
  const [bg, setBg] = useState(0)
  const [frame, setFrame] = useState(0)

  useEffect(() => {
    const a = window.setInterval(() => setBg((i) => (i + 1) % bgs.length), BG_MS)
    const b = window.setInterval(() => setFrame((i) => (i + 1) % frames.length), QUIBAR_FRAME_MS)
    return () => {
      window.clearInterval(a)
      window.clearInterval(b)
    }
  }, [])

  return (
    <div className="reposo" role="button" aria-label="Descubrir Angostura" onClick={onEnter}>
      {bgs.map((src, i) => (
        <img key={i} className={`r-bg${i === bg ? ' on' : ''}`} src={src} alt="" />
      ))}
      <div className="r-mask" />
      <img className="r-logo" src={logo} alt="Angostura del Biobío" />
      <div className="r-btn">
        <span>
          {t('discover')}
          <br />
          {t('discover2')}
        </span>
      </div>
      <div className="r-quibar">
        {frames.map((src, i) => (
          <img key={src} src={src} alt={i === 0 ? 'Quibar sentado en una banca' : ''} className={i === frame ? 'on' : ''} />
        ))}
      </div>
    </div>
  )
}
