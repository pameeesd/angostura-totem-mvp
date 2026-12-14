import { useReg } from '../ctx'
import { Alert, Field, TextInput } from '../ui'
import { isEmail, isPhone } from '../validation'
import type { StepProps } from './common'

export default function StepContact({ form, set, errors, show }: StepProps) {
  const { t } = useReg()
  const err = (k: string) => (show && errors[k] ? t(errors[k]) : null)
  return (
    <>
      <div className="fields">
        <Field label={`${t('fEmail')} * · ${t('private')}`} error={err('email')} hint={isEmail(form.email) ? t('emailOk') : t('emailHint')}>
          {(p) => <TextInput {...p} type="email" inputMode="email" autoComplete="email" value={form.email} placeholder={t('fEmailPh')} onChange={(e) => set({ email: e.target.value })} />}
        </Field>
        <Alert title={t('emailPendTitle')}>{t('emailPendText')}</Alert>
      </div>

      <section className="step-section">
        <h2>{t('visitorsTitle')}</h2>
        <p>{t('visitorsText')}</p>
        <Field label={t('fPhone')} error={err('phone')} hint={t('phoneHint')}>
          {(p) => <TextInput {...p} type="tel" inputMode="tel" autoComplete="tel" value={form.phone} placeholder={t('phonePh')} onChange={(e) => set({ phone: e.target.value })} />}
        </Field>
        <Field label={t('fWsp')} error={err('whatsapp')} hint={form.whatsapp && isPhone(form.whatsapp) ? undefined : t('wspHint')}>
          {(p) => <TextInput {...p} type="tel" inputMode="tel" value={form.whatsapp} placeholder={t('phonePh')} onChange={(e) => set({ whatsapp: e.target.value })} />}
        </Field>
      </section>

      <section className="step-section">
        <h2>{t('socialTitle')}</h2>
        <p>{t('socialText')}</p>
        <Field label={t('fInstagram')} error={err('instagram')} hint={t('redHint')}>
          {(p) => <TextInput {...p} type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.instagram} placeholder={t('instagramPh')} onChange={(e) => set({ instagram: e.target.value })} />}
        </Field>
        <Field label={t('fFacebook')} error={err('facebook')}>
          {(p) => <TextInput {...p} type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.facebook} placeholder={t('facebookPh')} onChange={(e) => set({ facebook: e.target.value })} />}
        </Field>
        <Field label={t('fWebsite')} error={err('website')}>
          {(p) => <TextInput {...p} type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.website} placeholder={t('websitePh')} onChange={(e) => set({ website: e.target.value })} />}
        </Field>
      </section>
    </>
  )
}
