import { useI18n, type TextKey } from '../i18n'
import './Sections.css'

const PARAGRAPHS: TextKey[] = ['parkP1', 'parkP2', 'parkP3', 'parkP4', 'parkP5']

/** Sección 2: el Parque Angostura. */
export default function ParkSection() {
  const { t } = useI18n()
  return (
    <section className="s-park">
      <header className="sec-head">
        <h2 className="sec-title">{t('parkTitle')}</h2>
        <p className="sec-sub">{t('parkLead')}</p>
      </header>
      <article className="park-card glass">
        {PARAGRAPHS.map((k) => (
          <p key={k} className="t">{t(k)}</p>
        ))}
      </article>
    </section>
  )
}
