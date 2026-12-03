import { useEffect, useRef, useState } from 'react'
import './registro.css'
import { RegProvider, useReg } from './ctx'
import type { Lang, TextKey } from './texts'
import Shell, { type StepNo } from './Shell'
import { Alert, Button, StepHead, icons } from './ui'
import { initialForm, type FormData } from './types'
import { completeOffers, validateStep, type Errors } from './validate'
import { abrirCorreccion, enviarCorreccion, submitRegistro, useSubiendoFotos } from './services'
import type { StepProps } from './steps/common'
import { ApiError } from '../lib/api'
import { formatRut } from './validation'
import StepBusiness from './steps/StepBusiness'
import StepContact from './steps/StepContact'
import StepOffers from './steps/StepOffers'
import StepHours from './steps/StepHours'
import StepLocation from './steps/StepLocation'
import StepDescription from './steps/StepDescription'
import StepReview from './steps/StepReview'
import StepDone from './steps/StepDone'

const HEAD: Record<number, [TextKey, TextKey]> = {
  1: ['t1', 'd1'], 2: ['t2', 'd2'], 3: ['t3', 'd3'], 4: ['t4', 'd4'], 5: ['t5', 'd5'], 6: ['t6', 'd6'],
}

/** Título y texto de la alerta de validación según el paso y los errores encontrados. */
function useAlert(step: number, errors: Errors, form: FormData) {
  const { t } = useReg()
  const n = Object.keys(errors).filter((k) => k !== 'offers').length
  if (!Object.keys(errors).length) return null
  if (step === 2) return { title: t('errContactTitle'), text: t('errContactText') }
  if (step === 3) {
    const missing = 3 - completeOffers(form)
    return { title: missing === 1 ? t('errOffersTitle1') : t('errOffersTitleN', { n: missing }), text: t('errOffersText', { have: completeOffers(form) }) }
  }
  if (step === 5) {
    if (form.comuna === 'other') return null // ya hay una alerta territorial en el paso
    if (Object.keys(errors).length === 1 && errors.pin) return { title: t('errPinTitle'), text: t('errPinText') }
  }
  const title = n === 1 ? t('fieldsTitle', { n }) : t('fieldsTitlePl', { n })
  return { title, text: step === 1 && errors.rut === 'errRutDv' ? `${t('errRutShort')} ${t('fieldsKeep')}` : t('fieldsKeep') }
}

const TOKEN_KEY = 'ang-token'

/**
 * Token del enlace del correo (?token=…). Se guarda en sessionStorage y se saca de la barra de direcciones
 * para que no quede en el historial ni se filtre al copiar la URL.
 */
function leerToken(): string {
  const url = new URL(location.href)
  const delEnlace = url.searchParams.get('token')
  if (delEnlace) {
    sessionStorage.setItem(TOKEN_KEY, delEnlace)
    url.searchParams.delete('token')
    history.replaceState(null, '', url.pathname + url.search + url.hash)
  }
  return sessionStorage.getItem(TOKEN_KEY) ?? ''
}

type Fix = { state: 'loading' } | { state: 'bad' } | { state: 'ready'; code: string; observation: string }

function Wizard() {
  const { t, lang } = useReg()
  const [form, setForm] = useState<FormData>(initialForm)
  const [token] = useState(leerToken)
  /** Modo corrección: la persona llegó desde el enlace del correo de observación */
  const [fix, setFix] = useState<Fix | null>(token ? { state: 'loading' } : null)
  const [step, setStep] = useState<StepNo>(1)
  const [show, setShow] = useState(false)
  const [sending, setSending] = useState(false)
  const [netError, setNetError] = useState(false)
  const [regId, setRegId] = useState('')
  /** Si se llegó a un paso desde «Editar» en la revisión, «Continuar» vuelve directo a ella */
  const fromReview = useRef(false)
  const top = useRef<HTMLDivElement>(null)

  const set: StepProps['set'] = (patch) => setForm((f) => ({ ...f, ...(typeof patch === 'function' ? patch(f) : patch) }))
  const subiendo = useSubiendoFotos()
  const errors = step <= 6 ? validateStep(step, form) : {}
  const alert = useAlert(step, errors, form)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    if (!token) return
    let vivo = true
    abrirCorreccion(token)
      .then((c) => {
        if (!vivo) return
        setForm(c.form)
        setFix({ state: 'ready', code: c.code, observation: c.observation })
      })
      .catch((e) => {
        if (!vivo) return
        if (e instanceof ApiError && e.status === 404) sessionStorage.removeItem(TOKEN_KEY)
        setFix({ state: 'bad' })
      })
    return () => { vivo = false }
  }, [token])

  const go = (s: StepNo) => {
    setStep(s)
    setShow(false)
    setNetError(false)
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' }))
  }

  const next = () => {
    if (step <= 6 && Object.keys(errors).length) {
      setShow(true)
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"], .alert.error')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
      return
    }
    if (step === 1) set({ rut: formatRut(form.rut) })
    if (fromReview.current && step <= 6) {
      fromReview.current = false
      go(7)
      return
    }
    go((step + 1) as StepNo)
  }

  const edit = (s: number) => {
    fromReview.current = true
    go(s as StepNo)
  }

  const send = async () => {
    setSending(true)
    setNetError(false)
    try {
      const r = fix?.state === 'ready' ? await enviarCorreccion(token, form, lang) : await submitRegistro(form, lang)
      if (fix) sessionStorage.removeItem(TOKEN_KEY)
      setRegId(r.id)
      go(8)
    } catch (e) {
      if (fix && e instanceof ApiError && e.status === 404) { // el enlace se usó o venció mientras llenaba el formulario
        sessionStorage.removeItem(TOKEN_KEY)
        setFix({ state: 'bad' })
      } else setNetError(true)
    } finally {
      setSending(false)
    }
  }

  // Aviso al cerrar con datos sin enviar
  useEffect(() => {
    if (step === 8) return
    const h = (e: BeforeUnloadEvent) => { if (form.name || form.email) e.preventDefault() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [step, form.name, form.email])

  const props = { form, set, errors, show }

  if (fix?.state === 'loading') {
    return <Shell step={1}><Alert title={t('fxLoading')} /></Shell>
  }
  if (fix?.state === 'bad') {
    return (
      <Shell step={8}>
        <StepHead eyebrow={t('reviewEyebrow')} title={t('fxBadTitle')} text={t('fxBadText')} />
        <a className="link-btn" href="/">{t('dnBack')}</a>
      </Shell>
    )
  }

  const banner = fix?.state === 'ready' && step <= 7 && (
    <Alert title={t('fxBannerTitle', { code: fix.code })}>
      <span style={{ display: 'block', margin: '0 0 8px', whiteSpace: 'pre-wrap' }}>{fix.observation}</span>
      <span style={{ display: 'block' }}>{t('fxPinNote')}</span>
    </Alert>
  )

  return (
    <Shell step={step}>
      <div ref={top} style={{ scrollMarginTop: 16 }} />
      {banner}
      {step <= 6 && (
        <>
          <StepHead eyebrow={t('stepOf', { n: step })} title={t(HEAD[step][0])} text={t(HEAD[step][1])} />
          {show && alert && <Alert kind="error" title={alert.title}>{alert.text}</Alert>}
          {step === 1 && <StepBusiness {...props} />}
          {step === 2 && <StepContact {...props} />}
          {step === 3 && <StepOffers {...props} />}
          {step === 4 && <StepHours {...props} />}
          {step === 5 && <StepLocation {...props} />}
          {step === 6 && <StepDescription {...props} />}
          <div className="nav">
            <div className="nav-actions">
              {step === 1 ? <p className="small">{t('required')}</p> : <Button kind="secondary" icon={icons.arrowLeft} onClick={() => { fromReview.current = false; go((step - 1) as StepNo) }}>{t('back')}</Button>}
              <Button iconAfter={undefined} icon={icons.arrowRight} onClick={next}>{step === 6 ? t('reviewBtn') : t('next')}</Button>
            </div>
            <p className="small">{t('langKeeps')}</p>
          </div>
        </>
      )}

      {step === 7 && (
        <>
          <StepHead eyebrow={t('reviewEyebrow')} title={t('rvTitle')} text={t('rvText', { name: form.name })} />
          {netError && <Alert kind="error" title={t('netErrTitle')}>{t('netErrText')}</Alert>}
          {sending && <Alert title={t('sendingTitle')}>{t('sendingText')}</Alert>}
          <StepReview form={form} onEdit={edit} />
          <Alert title={t('rvNotPublishTitle')}>{t('rvNotPublishText')}</Alert>
          <div className="nav">
            <div className="nav-actions">
              <Button kind="secondary" icon={icons.arrowLeft} disabled={sending} onClick={() => go(6)}>{t('back')}</Button>
              <Button disabled={sending || subiendo} onClick={send}>{subiendo ? t('photoLoading') : sending ? t('sendingBtn') : netError ? t('retrySendBtn') : fix ? t('fxSendBtn') : t('sendBtn')}</Button>
            </div>
            <p className="small">{t('langKeeps')}</p>
          </div>
        </>
      )}

      {step === 8 && <StepDone form={form} id={regId} fix={!!fix} />}
    </Shell>
  )
}

export default function RegistroApp() {
  const [lang, setLang] = useState<Lang>(() => (navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'es'))
  return (
    <RegProvider lang={lang} setLang={setLang}>
      <Wizard />
    </RegProvider>
  )
}
