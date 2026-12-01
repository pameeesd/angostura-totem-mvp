import type { FormData } from '../types'
import type { Errors } from '../validate'

export interface StepProps {
  form: FormData
  set: (patch: Partial<FormData>) => void
  errors: Errors
  /** Mostrar errores (después de intentar continuar) */
  show: boolean
}
