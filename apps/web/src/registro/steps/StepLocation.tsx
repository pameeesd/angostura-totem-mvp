import { useReg } from '../ctx'
import { Alert, Checkbox, Field, SelectInput, TextInput } from '../ui'
import { COMUNA_CENTER, type ComunaId } from '../types'
import LocationPicker from './LocationPicker'
import type { StepProps } from './common'

export default function StepLocation({ form, set, errors, show }: StepProps) {
  const { t } = useReg()
  const err = (k: string) => (show && errors[k] ? t(errors[k]) : null)
  const commune = form.comuna === 'sb' ? t('comunaSB') : t('comunaQ')

  const pickComuna = (c: ComunaId) => {
    // Al cambiar de comuna el pin se reubica en su centro y la confirmación se pide de nuevo
    if (c === 'sb' || c === 'q') set({ comuna: c, lat: COMUNA_CENTER[c].lat, lng: COMUNA_CENTER[c].lng, pinConfirmed: false })
    else set({ comuna: c, pinConfirmed: false })
  }

  return (
    <>
      <div className="fields">
        <Field label={`${t('fAddress')} *`} error={err('address')} hint={t('addressHint')}>
          {(p) => <TextInput {...p} value={form.address} placeholder={t('fAddressPh')} autoComplete="street-address" onChange={(e) => set({ address: e.target.value })} />}
        </Field>
        <Field label={`${t('fComuna')} *`} error={form.comuna === 'other' ? null : err('comuna')}>
          {(p) => (
            <SelectInput {...p} value={form.comuna} onChange={(e) => pickComuna(e.target.value as ComunaId)}>
              <option value="" disabled>{t('fComunaPh')}</option>
              <option value="sb">{t('comunaSB')}</option>
              <option value="q">{t('comunaQ')}</option>
              <option value="other">{t('comunaOther')}</option>
            </SelectInput>
          )}
        </Field>
      </div>

      {form.comuna === 'other' ? (
        <Alert kind="error" title={t('comunaOtherTitle')}>{t('comunaOtherText')}</Alert>
      ) : (
        <>
          <LocationPicker
            lat={form.lat}
            lng={form.lng}
            commune={commune}
            address={form.address}
            invalid={show && !!errors.pin}
            onMove={(lat, lng) => set({ lat, lng, pinConfirmed: false })}
          />
          <div>
            <Checkbox checked={form.pinConfirmed} error={show && !!errors.pin} onChange={(v) => set({ pinConfirmed: v })}>{t('confirmPin')}</Checkbox>
            {show && errors.pin && <p className="field-msg err" role="alert" style={{ marginTop: 8 }}>{t('pinMustConfirm')}</p>}
          </div>
        </>
      )}
      <Alert title={t('guideChecksTitle')}>{t('guideChecksText')}</Alert>
    </>
  )
}
