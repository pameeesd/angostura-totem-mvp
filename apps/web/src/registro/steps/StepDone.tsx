import { useReg } from '../ctx'
import { Alert, StepHead } from '../ui'
import type { FormData } from '../types'

/** Confirmación: comprobante de solicitud (estado «Pendiente»), no una publicación. */
export default function StepDone({ form, id, fix = false }: { form: FormData; id: string; fix?: boolean }) {
  const { t } = useReg()
  if (fix) {
    return (
      <>
        <StepHead eyebrow={t('reviewEyebrow')} title={t('fxDnTitle')} text={t('fxDnText', { name: form.name })} />
        <section className="done-card" aria-live="polite">
          <span className="done-check" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
          </span>
          <p className="small">{t('dnId')}</p>
          <p className="done-id">{id}</p>
          <span className="badge">{t('dnPending')}</span>
        </section>
        <section className="step-section"><p>{t('fxDnNext')}</p></section>
        <Alert title={t('dnEmailTitle')}>{t('dnEmailText', { email: form.email })}</Alert>
        <a className="link-btn" href="/">{t('dnBack')}</a>
      </>
    )
  }
  return (
    <>
      <StepHead eyebrow={t('reviewEyebrow')} title={t('dnTitle')} text={t('dnText', { name: form.name })} />
      <section className="done-card" aria-live="polite">
        <span className="done-check" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </span>
        <p className="small">{t('dnId')}</p>
        <p className="done-id">{id}</p>
        <span className="badge">{t('dnPending')}</span>
        <p className="done-strong">{t('dnNotPublished')}</p>
      </section>
      <section className="step-section">
        <h2>{t('dnNextTitle')}</h2>
        <p>{t('dnNext1')}</p>
        <p>{t('dnNext2')}</p>
      </section>
      <Alert title={t('dnEmailTitle')}>{t('dnEmailText', { email: form.email })}</Alert>
      <a className="link-btn" href="/">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
        {t('dnBack')}
      </a>
    </>
  )
}
