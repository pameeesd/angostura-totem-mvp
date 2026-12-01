import LangToggle from './LangToggle'
import { useI18n } from '../i18n'
import logo from '../assets/branding/logo-color-contorno-blanco.png'
import './TopBar.css'

/** Barra superior fija: logo, selector ES/EN (DEC-25) y acceso «¿Eres Pyme?» con QR. */
export default function TopBar({ hidden }: { hidden?: boolean }) {
  const { t } = useI18n()
  return (
    <>
      <div className="topbar-left">
        <img className="logo" src={logo} alt="Angostura del Biobío" />
        <LangToggle />
      </div>
      <div className={`pyme glass${hidden ? ' off' : ''}`}>
        <div className="qr">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="3" height="3" fill="currentColor" />
            <rect x="18" y="14" width="3" height="3" fill="currentColor" />
            <rect x="14" y="18" width="7" height="3" fill="currentColor" />
          </svg>
        </div>
        <div>
          <strong>{t('pymeTitle')}</strong>
          <span>{t('pymeSub')}</span>
        </div>
      </div>
    </>
  )
}
