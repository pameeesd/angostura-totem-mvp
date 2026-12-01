import { useRef, useState } from 'react'
import { useReg } from '../ctx'
import { Alert, Field, TextArea } from '../ui'
import { suggestDescription } from '../services'
import type { StepProps } from './common'

type Ai = { s: 'idle' } | { s: 'loading' } | { s: 'error' } | { s: 'ready'; text: string }

const Spark = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.9 4.5 11 8l3.5 1.1L11 10.2 9.9 13.7 8.8 10.2 5.3 9.1 8.8 8zM18 13l.7 2.3L21 16l-2.3.7L18 19l-.7-2.3L15 16l2.3-.7zM17 3l.5 1.5L19 5l-1.5.5L17 7l-.5-1.5L15 5l1.5-.5z" />
  </svg>
)

/**
 * Descripción opcional + idea de IA (módulo complementario, no bloqueante): la propuesta nunca reemplaza
 * el texto sola; la persona la edita y decide usarla o descartarla. Si la IA falla, el texto se conserva.
 */
export default function StepDescription({ form, set }: StepProps) {
  const { t, lang } = useReg()
  const [ai, setAi] = useState<Ai>({ s: 'idle' })
  const variant = useRef(0)
  const alive = useRef(0)

  const ask = async () => {
    const id = ++alive.current
    setAi({ s: 'loading' })
    try {
      const text = await suggestDescription(form, lang, variant.current++)
      if (id === alive.current) setAi({ s: 'ready', text })
    } catch {
      if (id === alive.current) setAi({ s: 'error' })
    }
  }

  return (
    <>
      <Field label={t('fDesc')} hint={t('descHint')}>
        {(p) => <TextArea {...p} rows={4} value={form.description} placeholder={t('descPh')} onChange={(e) => set({ description: e.target.value, descFromAi: false })} />}
      </Field>

      <section className="ai" aria-live="polite">
        <h2 className="ai-title"><Spark />{t('aiTitle')}</h2>
        <p className="small">{t('aiNote')}</p>

        {ai.s === 'idle' && (
          <div className="ai-actions">
            <button type="button" className="chip-btn round" onClick={ask}><Spark />{t('aiAsk')}</button>
          </div>
        )}

        {ai.s === 'loading' && (
          <>
            <div className="loading-row" role="status" style={{ alignSelf: 'flex-start' }}><span className="spin" />{t('aiLoading')}</div>
            <p style={{ color: 'var(--muted)' }}>{t('aiLoadingText')}</p>
          </>
        )}

        {ai.s === 'error' && (
          <>
            <Alert kind="error" title={t('aiErrorTitle')}>{t('aiErrorText')}</Alert>
            <div className="ai-actions">
              <button type="button" className="chip-btn round" onClick={ask}>↻ {t('aiRetry')}</button>
            </div>
          </>
        )}

        {ai.s === 'ready' && (
          <>
            <p className="ai-status">{t('aiStatus')}</p>
            <Field label={t('aiEditable')}>
              {(p) => <TextArea {...p} rows={3} value={ai.text} onChange={(e) => setAi({ s: 'ready', text: e.target.value })} />}
            </Field>
            <div className="ai-actions">
              <button type="button" className="btn-sun" onClick={() => { set({ description: ai.text, descFromAi: true }); setAi({ s: 'idle' }) }}>{t('aiUse')}</button>
              <button type="button" className="chip-btn round" onClick={() => setAi({ s: 'idle' })}>{t('aiDiscard')}</button>
            </div>
            <p className="small">{t('aiContinue')}</p>
            <div className="ai-actions">
              <button type="button" className="chip-btn round" onClick={ask}><Spark />{t('aiAnother')}</button>
            </div>
          </>
        )}
      </section>
    </>
  )
}
