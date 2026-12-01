import { useI18n, type Lang } from '../i18n'
import './LangToggle.css'

/** Selector ES/EN, siempre visible arriba a la izquierda (DEC-25). */
export default function LangToggle() {
  const { lang, setLang } = useI18n()
  return (
    <div className="lang glass" role="group" aria-label="Idioma / Language">
      {(['es', 'en'] as Lang[]).map((l) => (
        <button key={l} className={l === lang ? 'on' : ''} aria-pressed={l === lang} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
