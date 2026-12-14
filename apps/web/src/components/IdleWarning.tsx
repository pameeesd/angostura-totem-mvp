import { WARN_S } from '../hooks/useIdle'
import { useI18n } from '../i18n'
import avatar from '../assets/assistant/quibar-avatar.webp'
import './IdleWarning.css'

const RING = 2 * Math.PI * 86

/** Aviso «¿Sigues ahí?» con cuenta regresiva (DEC-36). Tocar en cualquier parte continúa la sesión. */
export default function IdleWarning({ show, left, onContinue }: { show: boolean; left: number; onContinue: () => void }) {
  const { t } = useI18n()
  const n = Math.max(left, 0)
  return (
    <div className={`idle${show ? ' on' : ''}`} onPointerDown={onContinue} aria-hidden={!show}>
      <div className="idle-card">
        <div className="idle-ring">
          <svg viewBox="0 0 190 190">
            <circle className="track" cx="95" cy="95" r="86" />
            <circle className="prog" cx="95" cy="95" r="86" style={{ strokeDasharray: RING, strokeDashoffset: RING * (1 - n / WARN_S) }} />
          </svg>
          <img src={avatar} alt="" />
          <div className="idle-num">{n}</div>
        </div>
        <h2>{t('idleTitle')}</h2>
        <p>{t('idleText')}</p>
        <button className="btn" onClick={onContinue}>{t('idleBtn')}</button>
      </div>
    </div>
  )
}
