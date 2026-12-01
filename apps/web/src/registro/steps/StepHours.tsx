import { useReg } from '../ctx'
import { Alert, Checkbox, Field, SelectInput } from '../ui'
import type { DaysId } from '../types'
import type { TextKey } from '../texts'
import type { StepProps } from './common'

export const DAYS: { id: DaysId; label: TextKey; note: TextKey }[] = [
  { id: 'tue-sun', label: 'daysTueSun', note: 'closedMon' },
  { id: 'all', label: 'daysAll', note: 'openAll' },
  { id: 'mon-fri', label: 'daysMonFri', note: 'closedWeekend' },
  { id: 'sat-sun', label: 'daysSatSun', note: 'closedWeekdays' },
]

/** 06:00, 06:30 … 23:30 */
export const TIMES = Array.from({ length: 36 }, (_, i) => {
  const m = 6 * 60 + i * 30
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
})

export default function StepHours({ form, set, errors, show }: StepProps) {
  const { t } = useReg()
  const day = DAYS.find((d) => d.id === form.days)!
  return (
    <>
      <div className="week">
        <Field label={t('fDays')}>
          {(p) => (
            <SelectInput {...p} value={form.days} onChange={(e) => set({ days: e.target.value as DaysId })}>
              {DAYS.map((d) => <option key={d.id} value={d.id}>{t(d.label)}</option>)}
            </SelectInput>
          )}
        </Field>
        <div className="time-row">
          <Field label={t('fFrom')}>
            {(p) => (
              <SelectInput {...p} value={form.from} onChange={(e) => set({ from: e.target.value })}>
                {TIMES.map((x) => <option key={x}>{x}</option>)}
              </SelectInput>
            )}
          </Field>
          <Field label={t('fTo')} error={show && errors.to ? t(errors.to) : null}>
            {(p) => (
              <SelectInput {...p} value={form.to} onChange={(e) => set({ to: e.target.value })}>
                {TIMES.map((x) => <option key={x}>{x}</option>)}
              </SelectInput>
            )}
          </Field>
        </div>
        <p className="small" style={{ fontSize: 14 }}>{t(day.note)}</p>
      </div>

      <Checkbox checked={form.byReservation} onChange={(v) => set({ byReservation: v })}>{t('byReservation')}</Checkbox>
      <p style={{ color: 'var(--muted)' }}>{t('hoursNote')}</p>
      <Alert title={t('noOnlineTitle')}>{t('noOnlineText')}</Alert>
    </>
  )
}
