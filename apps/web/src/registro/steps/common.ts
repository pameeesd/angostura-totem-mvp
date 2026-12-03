import type { FormData } from '../types'
import type { Errors } from '../validate'

export interface StepProps {
  form: FormData
  /** Acepta una función cuando el cambio llega tarde (p. ej. al terminar de subir una foto) */
  set: (patch: Partial<FormData> | ((f: FormData) => Partial<FormData>)) => void
  errors: Errors
  /** Mostrar errores (después de intentar continuar) */
  show: boolean
}
