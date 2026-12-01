import { useReg } from '../ctx'
import { Alert, Field, SelectInput, TextInput } from '../ui'
import { RUBROS, type FormData } from '../types'
import { checkRut, formatRut } from '../validation'
import type { Errors } from '../validate'
import type { StepProps } from './common'

export default function StepBusiness({ form, set, errors, show }: StepProps) {
  const { t } = useReg()
  const err = (k: string) => (show && errors[k] ? t(errors[k]) : null)
  const rutOk = checkRut(form.rut) === 'ok'
  return (
    <>
      <div className="fields">
        <Field label={`${t('fName')} *`} error={err('name')}>
          {(p) => <TextInput {...p} value={form.name} placeholder={t('fNamePh')} autoComplete="organization" onChange={(e) => set({ name: e.target.value })} />}
        </Field>
        <Field label={`${t('fRubro')} *`} error={err('rubro')}>
          {(p) => (
            <SelectInput {...p} value={form.rubro} onChange={(e) => set({ rubro: e.target.value as FormData['rubro'] })}>
              <option value="" disabled>{t('fRubroPh')}</option>
              {RUBROS.map((r) => <option key={r} value={r}>{t(`rubro_${r}` as const)}</option>)}
            </SelectInput>
          )}
        </Field>
        <Field label={`${t('fRut')} *`} error={err('rut')} hint={rutOk ? t('rutOk') : t('rutHint')}>
          {(p) => (
            <TextInput
              {...p}
              inputMode="text"
              value={form.rut}
              placeholder={t('fRutPh')}
              onChange={(e) => set({ rut: e.target.value })}
              onBlur={() => form.rut && set({ rut: formatRut(form.rut) })}
            />
          )}
        </Field>
      </div>
      <Alert title={t('formalTitle')}>{t('formalText')}</Alert>
      <p className="small">{t('reviewedBefore')}</p>
    </>
  )
}

export type { Errors }
