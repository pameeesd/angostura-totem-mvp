import { useEffect, useState } from 'react'
import LangToggle from './LangToggle'
import RegistroQr, { REGISTRO_URL, useQrSvg } from './RegistroQr'
import { useI18n } from '../i18n'
import logo from '../assets/branding/logo-color-contorno-blanco.png'
import './TopBar.css'

/**
 * Barra superior fija: logo, selector ES/EN (DEC-25) y «¿Eres Pyme?» con el QR real del formulario de registro.
 * Tocar el acceso abre el QR en grande.
 */
export default function TopBar({ hidden, session, onSearch, searchHidden }: { hidden?: boolean; session: number; onSearch: () => void; searchHidden?: boolean }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const svg = useQrSvg(REGISTRO_URL)

  // Al reiniciar la sesión (inactividad) se cierra
  useEffect(() => setOpen(false), [session])

  return (
    <>
      <div className="topbar-left">
        <img className="logo" src={logo} alt="Angostura del Biobío" />
        <LangToggle />
        {/* H1: acceso visible al buscador, pegado al selector de idioma (mismo espacio que entre logo e idioma) */}
        <button type="button" className={`search-pill glass${searchHidden ? ' off' : ''}`} onClick={onSearch} tabIndex={searchHidden ? -1 : 0}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          {t('searchBtn')}
        </button>
      </div>
      <button type="button" className={`pyme glass${hidden ? ' off' : ''}`} onClick={() => setOpen(true)} aria-label={`${t('pymeTitle')} ${t('pymeSub')}`}>
        <span className="qr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
        <span className="pyme-text">
          <strong>{t('pymeTitle')}</strong>
          <span>{t('pymeSub')}</span>
        </span>
      </button>
      <RegistroQr open={open} onClose={() => setOpen(false)} />
    </>
  )
}
