import { useState } from 'react'
import { useReg } from '../ctx'
import { Alert, Checkbox, Field, SelectInput } from '../ui'
import { COMUNA_CENTER, type ComunaId } from '../types'
import type { AddressSuggestion } from '../services'
import AddressSearch from './AddressSearch'
import LocationPicker, { fix6 } from './LocationPicker'
import type { StepProps } from './common'

/**
 * Texto que queda en el campo al elegir una coincidencia. Los geocodificadores suelen devolver la calle sin
 * número: si la persona escribió uno («Arturo Prat 1150») y no viene en la coincidencia, se conserva.
 */
export function addressAfterPick(typed: string, label: string): string {
  const num = typed.match(/\b\d+[a-zA-Z]?\b/)?.[0]
  if (!num || label.split(/[\s,]+/).includes(num)) return label
  const [first, ...rest] = label.split(', ')
  return [`${first} ${num}`, ...rest].join(', ')
}

export default function StepLocation({ form, set, errors, show }: StepProps) {
  const { t } = useReg()
  const err = (k: string) => (show && errors[k] ? t(errors[k]) : null)
  const commune = form.comuna === 'sb' ? t('comunaSB') : t('comunaQ')
  const communeOk = form.comuna === 'sb' || form.comuna === 'q'
  // Cambia cada vez que se elige una coincidencia: el mapa se acerca a nivel de calle
  const [focusKey, setFocusKey] = useState(0)

  const pickAddress = (s: AddressSuggestion) => {
    // Si la coincidencia es de la otra comuna del territorio, la comuna se actualiza para que calce con el pin
    set({ address: addressAfterPick(form.address, s.label), comuna: s.comuna, lat: fix6(s.lat), lng: fix6(s.lng), pinConfirmed: false })
    setFocusKey((k) => k + 1)
  }

  const pickComuna = (c: ComunaId) => {
    // Al cambiar de comuna el pin se reubica en su centro y la confirmación se pide de nuevo
    if (c === 'sb' || c === 'q') set({ comuna: c, lat: COMUNA_CENTER[c].lat, lng: COMUNA_CENTER[c].lng, pinConfirmed: false })
    else set({ comuna: c, pinConfirmed: false })
  }

  return (
    <>
      <div className="fields">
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
        <Field label={`${t('fAddress')} *`} error={err('address')} hint={t('addressHint')}>
          {(p) => (
            <AddressSearch
              {...p}
              value={form.address}
              placeholder={communeOk ? t('fAddressPh') : t('addrComunaFirst')}
              commune={commune}
              near={{ lat: form.lat, lng: form.lng }}
              enabled={communeOk}
              onChange={(address) => set({ address })}
              onPick={pickAddress}
            />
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
            focusKey={focusKey}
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
