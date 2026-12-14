import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useI18n } from '../i18n'
import './RegistroQr.css'

// «localhost» no le sirve al celular que escanea: en `npm run dev:red` se usa la IP de este equipo en la red
const esLocal = ['localhost', '127.0.0.1'].includes(location.hostname)
const origen = (esLocal && (import.meta.env.VITE_LAN_ORIGIN as string | undefined)) || location.origin

/** URL pública del formulario de registro (la que codifica el QR). */
export const REGISTRO_URL =
  (import.meta.env.VITE_REGISTRO_URL as string | undefined)?.trim() || `${origen}${import.meta.env.BASE_URL.replace(/\/$/, '')}/registro`

/** Página de una ficha para el celular (la que abre el QR de la ficha del tótem). */
export const fichaUrl = (id: number) => `${origen}${import.meta.env.BASE_URL.replace(/\/$/, '')}/lugar/${id}`

/** Código QR real (SVG) del formulario de registro. */
export function useQrSvg(url: string) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let alive = true
    if (!url) { setSvg(''); return }
    QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0f2a3d', light: '#ffffff' } })
      .then((s) => { if (alive) setSvg(s) })
      .catch(() => { if (alive) setSvg('') })
    return () => { alive = false }
  }, [url])
  return svg
}

/** Ventana con el QR grande para escanear con el teléfono («¿Eres Pyme?»). */
export default function RegistroQr({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  const svg = useQrSvg(REGISTRO_URL)
  return (
    <div className={`rqr${open ? ' on' : ''}`} role="dialog" aria-modal="true" aria-label={t('qrTitle')} aria-hidden={!open} onPointerDown={onClose}>
      <div className="rqr-card" onPointerDown={(e) => e.stopPropagation()}>
        <button className="rqr-close" aria-label={t('close')} onClick={onClose}>✕</button>
        <h2>{t('qrTitle')}</h2>
        <p className="rqr-text">{t('qrText')}</p>
        <div className="rqr-code" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="rqr-url">{t('qrOr')} <b>{REGISTRO_URL.replace(/^https?:\/\//, '')}</b></p>
      </div>
    </div>
  )
}
