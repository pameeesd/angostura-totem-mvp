import type { ReactNode } from 'react'
import { useReg } from './ctx'
import type { Lang, TextKey } from './texts'
import marca from '../assets/registro/marca.png'
import paisaje from '../assets/registro/paisaje.png'

const STEP_KEYS: TextKey[] = ['s1', 's2', 's3', 's4', 's5', 's6']

/** `step`: 1–6 = pasos; 7 = revisión; 8 = confirmación. */
export type StepNo = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

function LangSwitch() {
  const { lang, setLang, t } = useReg()
  const opts: { id: Lang; label: string }[] = [
    { id: 'es', label: 'Español' },
    { id: 'en', label: 'English' },
  ]
  return (
    <div className="lang-switch" role="group" aria-label={t('langGroup')}>
      {opts.map((o) => (
        <button key={o.id} type="button" className={o.id === lang ? 'on' : ''} aria-pressed={o.id === lang} lang={o.id} onClick={() => setLang(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function QrIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <path d="M14 14h3v3h-3zM19 14h2M14 19h2M19 19h2v2h-2z" />
    </svg>
  )
}

/** Lista de etapas de la guía lateral (escritorio). */
function Steps({ step }: { step: StepNo }) {
  const { t } = useReg()
  return (
    <ol className="steps" aria-label={t('stepsNav')}>
      {STEP_KEYS.map((k, i) => {
        const n = i + 1
        const state = step > n ? 'done' : step === n ? 'current' : 'todo'
        return (
          <li key={k} className={`step-item ${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="step-num">{state === 'done' ? '✓' : n}</span>
            <span className="step-name">{t(k)}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** Franja de progreso (móvil): «Paso n de 6 · Nombre», ícono QR y 6 segmentos. */
function MobileProgress({ step }: { step: StepNo }) {
  const { t } = useReg()
  const label = step <= 6 ? t('stepOfMobile', { n: step, name: t(STEP_KEYS[step - 1]) }) : step === 7 ? t('reviewLabel') : t('doneLabel')
  return (
    <div className="progress" aria-label={t('stepsNav')}>
      <div className="progress-top">
        <span>{label}</span>
        <QrIcon />
      </div>
      <div className="progress-bar" aria-hidden="true">
        {STEP_KEYS.map((_, i) => (
          <span key={i} className={step > i + 1 ? 'done' : step === i + 1 ? 'cur' : ''} />
        ))}
      </div>
    </div>
  )
}

export default function Shell({ step, children }: { step: StepNo; children: ReactNode }) {
  const { t } = useReg()
  return (
    <div className="reg">
      <header className="reg-header">
        <img className="brand" src={marca} alt={t('brandAlt')} />
        <p className="reg-title">{t('headerTitle')}</p>
        <LangSwitch />
      </header>

      <div className="postal" aria-hidden="true">
        <img src={paisaje} alt="" />
      </div>
      <MobileProgress step={step} />

      <div className="reg-body">
        <aside className="guide">
          <figure className="guide-photo">
            <img src={paisaje} alt="" />
            <figcaption>{t('photoCaption')}</figcaption>
          </figure>
          <div className="guide-intro">
            <p className="guide-eyebrow">{t('eyebrow')}</p>
            <p className="guide-title">{t('heroTitle')}</p>
            <p className="guide-text">{t('heroText')}</p>
          </div>
          <Steps step={step} />
        </aside>

        <main className="reg-card">{children}</main>
      </div>

      <footer className="reg-footer">
        <p>{t('footerLeft')}</p>
        <p className="small">{t('footerRight')}</p>
      </footer>
    </div>
  )
}
