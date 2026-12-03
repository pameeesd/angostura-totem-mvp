import { useReg } from '../ctx'
import { Button, Field, TextInput } from '../ui'
import { newOffer, type Offer } from '../types'
import { completeOffers } from '../validate'
import { parsePrice } from '../validation'
import PhotoPicker from './PhotoPicker'
import packageIcon from '../../assets/registro/icons/package.svg'
import footprints from '../../assets/registro/icons/footprints.svg'
import trash from '../../assets/registro/icons/trash.svg'
import plus from '../../assets/registro/icons/plus.svg'
import type { StepProps } from './common'

export default function StepOffers({ form, set, errors, show }: StepProps) {
  const { t } = useReg()
  const have = completeOffers(form)
  const patch = (id: string, p: Partial<Offer>) => set({ offers: form.offers.map((o) => (o.id === id ? { ...o, ...p } : o)) })
  const err = (k: string) => (show && errors[k] ? t(errors[k]) : null)

  return (
    <>
      <div className="offers-top">
        <p className="count">{t('offersCount', { n: Math.min(have, 3) })}</p>
        <span className="cur">CLP</span>
      </div>

      <div className="offers">
        {form.offers.map((o) => (
          <div className="offer" key={o.id}>
            <div className="offer-top">
              <div className="kind" role="group" aria-label={t('fOfferName')}>
                <button type="button" className={o.kind === 'producto' ? 'on' : ''} aria-pressed={o.kind === 'producto'} onClick={() => patch(o.id, { kind: 'producto' })}>
                  <img src={packageIcon} alt="" />{t('kindProduct')}
                </button>
                <button type="button" className={o.kind === 'servicio' ? 'on' : ''} aria-pressed={o.kind === 'servicio'} onClick={() => patch(o.id, { kind: 'servicio' })}>
                  <img src={footprints} alt="" />{t('kindService')}
                </button>
              </div>
              <button type="button" className="offer-del" onClick={() => set({ offers: form.offers.filter((x) => x.id !== o.id) })}>
                <img src={trash} alt="" />{t('remove')}
              </button>
            </div>

            <Field label={`${t('fOfferName')} *`} error={err(`offer:${o.id}:name`)}>
              {(p) => <TextInput {...p} value={o.name} placeholder={t('fOfferNamePh')} onChange={(e) => patch(o.id, { name: e.target.value })} />}
            </Field>
            <div className="offer-row">
              <Field label={t('fPrice')} error={err(`offer:${o.id}:price`)}>
                {(p) => (
                  <TextInput
                    {...p}
                    inputMode="numeric"
                    value={o.price}
                    placeholder={t('fPricePh')}
                    onChange={(e) => patch(o.id, { price: e.target.value })}
                    onBlur={() => { const n = parsePrice(o.price); if (n) patch(o.id, { price: '$ ' + n.toLocaleString('es-CL') }) }}
                  />
                )}
              </Field>
              {o.kind === 'servicio' && (
                <Field label={`${t('fDuration')} *`} error={err(`offer:${o.id}:duration`)}>
                  {(p) => <TextInput {...p} value={o.duration} placeholder={t('fDurationPh')} onChange={(e) => patch(o.id, { duration: e.target.value })} />}
                </Field>
              )}
            </div>
            <PhotoPicker
              photos={o.photos}
              onChange={(cambio) => set((f) => ({ offers: f.offers.map((x) => (x.id === o.id ? { ...x, photos: cambio(x.photos) } : x)) }))}
            />
          </div>
        ))}
      </div>

      <Button kind="secondary" icon={plus} onClick={() => set({ offers: [...form.offers, newOffer()] })}>{t('addOffer')}</Button>
      <p className="small">{t('offersHint')}</p>
    </>
  )
}
