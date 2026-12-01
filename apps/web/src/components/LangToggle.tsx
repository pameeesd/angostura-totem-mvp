import { useI18n, type Lang } from '../i18n'
import './LangToggle.css'

const OPTIONS: { id: Lang; label: string }[] = [
  { id: 'es', label: 'Español' },
  { id: 'en', label: 'English' },
]

/** Selector de idioma, siempre visible arriba a la izquierda (DEC-25). Con ícono de globo y nombres completos (H2). */
export default function LangToggle() {
  const { lang, setLang, t } = useI18n()
  return (
    <div className="lang glass" role="group" aria-label={t('langGroup')}>
      <svg className="lang-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
      {OPTIONS.map((o) => (
        <button key={o.id} className={o.id === lang ? 'on' : ''} aria-pressed={o.id === lang} lang={o.id} onClick={() => setLang(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
