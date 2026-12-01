import { useEffect, useState } from 'react'
import { useI18n } from '../i18n'
import './OfflineNotice.css'

/** Aviso bajo la barra superior cuando no hay red (guía táctil §6.8). */
export default function OfflineNotice() {
  const { t } = useI18n()
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  return (
    <div className={`offline${online ? '' : ' on'}`} role="status" aria-hidden={online}>
      <i>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 4.6-2.4M15.5 10.6A10 10 0 0 1 19 12.5M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />
        </svg>
      </i>
      <span><b>{t('offTitle')}</b> {t('offText')}</span>
    </div>
  )
}
