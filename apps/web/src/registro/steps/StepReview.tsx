import type { ReactNode } from 'react'
import { useReg } from '../ctx'
import { DAYS } from './StepHours'
import { checkRut, formatRut, parsePrice } from '../validation'
import type { FormData } from '../types'

function Pencil() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function Card({ title, step, onEdit, children }: { title: string; step: number; onEdit: (s: number) => void; children: ReactNode }) {
  const { t } = useReg()
  return (
    <section className="rv">
      <div className="rv-head">
        <h2>{title}</h2>
        <button type="button" className="rv-edit" onClick={() => onEdit(step)} aria-label={`${t('edit')}: ${title}`}><Pencil />{t('edit')}</button>
      </div>
      <div className="rv-body">{children}</div>
    </section>
  )
}

/** Resumen de solo lectura de todo el registro, con acceso a editar cada sección. */
export default function StepReview({ form, onEdit }: { form: FormData; onEdit: (step: number) => void }) {
  const { t, lang } = useReg()
  const day = DAYS.find((d) => d.id === form.days)!
  const hasHours = true // los horarios tienen valores por defecto; el paso es opcional pero siempre se resume
  const commune = form.comuna === 'sb' ? t('comunaSB') : t('comunaQ')
  const price = (p: string) => '$ ' + (parsePrice(p) ?? 0).toLocaleString('es-CL')

  return (
    <div className="rv-cards">
      <Card title={t('rvBusiness')} step={1} onEdit={onEdit}>
        <span>{t('rvName')}: {form.name}</span>
        <span>{t('rvRubro')}: {form.rubro && t(`rubro_${form.rubro}` as const)}</span>
        <span>{t('rvRut')}: {formatRut(form.rut)}{checkRut(form.rut) === 'ok' ? ` · ${t('rvFormatOk')}` : ''}</span>
        <span>{t('rvFormal')}</span>
      </Card>

      <Card title={t('rvContact')} step={2} onEdit={onEdit}>
        <b>{t('rvEmailPrivate')}</b>
        <span>{form.email}</span>
        <span className="small">{t('rvEmailNote')}</span>
        {form.phone && <span style={{ marginTop: 8 }}>{t('rvPhone')}: {form.phone}</span>}
        {form.whatsapp && <span>{t('rvWsp')}: {form.whatsapp}</span>}
        {(form.instagram || form.facebook || form.website) && (
          <>
            <b style={{ marginTop: 8 }}>{t('rvSocial')}</b>
            {form.instagram && <span>Instagram: {form.instagram}</span>}
            {form.facebook && <span>Facebook: {form.facebook}</span>}
            {form.website && <span>{t('fWebsite')}: {form.website}</span>}
          </>
        )}
      </Card>

      <Card title={t('rvOffers', { n: form.offers.length })} step={3} onEdit={onEdit}>
        {form.offers.map((o) => (
          <div className="rv-item" key={o.id}>
            <b>{o.name}</b>
            <span>
              {o.kind === 'producto' ? t('kindProduct') : t('kindService')} · {price(o.price)} CLP
              {o.kind === 'servicio' && o.duration ? ` · ${t('rvDuration', { d: o.duration })}` : ''}
            </span>
            {o.photos.length > 0 && (
              <div className="rv-pics">
                {o.photos.slice(0, 3).map((p) => <img key={p.id} src={p.url} alt="" />)}
                <span className="small">{o.photos.length === 1 ? t('rvOnePhoto') : t('rvPhotos', { n: o.photos.length })}</span>
              </div>
            )}
          </div>
        ))}
      </Card>

      <Card title={t('rvHours')} step={4} onEdit={onEdit}>
        {hasHours ? (
          <>
            <span>{t(day.label)}: {form.from}–{form.to}</span>
            <span>{t(day.note)}</span>
            {form.byReservation && <span>{t('rvReservationYes')}</span>}
            <span>{t('rvHoursNote')}</span>
          </>
        ) : (
          <span>{t('rvHoursNone')}</span>
        )}
      </Card>

      <Card title={t('rvLocation')} step={5} onEdit={onEdit}>
        <span>{t('rvAddress')}</span>
        <span>{form.address}</span>
        <span>{t('rvComuna', { c: commune })}</span>
        <span>{t('rvPin', { lat: form.lat.toFixed(4), lng: form.lng.toFixed(4) })}</span>
        <span className="ok-text" style={{ marginTop: 6 }}>{t('rvPinOk')}</span>
        <span className="small">{t('rvPinNote')}</span>
      </Card>

      <Card title={t('rvDescription')} step={6} onEdit={onEdit}>
        <span lang={lang}>{form.description.trim() || t('rvDescNone')}</span>
        {form.description.trim() && <span className="small">{form.descFromAi ? t('rvDescSentAi') : t('rvDescSent')}</span>}
      </Card>
    </div>
  )
}
