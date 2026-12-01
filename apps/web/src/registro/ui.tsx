import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import arrowRight from '../assets/registro/icons/arrow-right.svg'
import arrowLeft from '../assets/registro/icons/arrow-left.svg'
import info from '../assets/registro/icons/info.svg'
import check from '../assets/registro/icons/check.svg'

export const icons = { arrowRight, arrowLeft, info, check }

/** Contenedor de un campo: etiqueta, control, ayuda y error (el error reemplaza a la ayuda). */
export function Field({ label, hint, error, children, id }: { label: ReactNode; hint?: ReactNode; error?: string | null; children: (p: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode; id?: string }) {
  const auto = useId()
  const fid = id ?? auto
  const mid = `${fid}-msg`
  const msg = error ?? hint
  return (
    <div className="field">
      <label className="field-label" htmlFor={fid}>{label}</label>
      {children({ id: fid, 'aria-invalid': !!error, 'aria-describedby': msg ? mid : undefined })}
      {msg && <p id={mid} className={`field-msg${error ? ' err' : ''}`}>{msg}</p>}
    </div>
  )
}

export const TextInput = (p: InputHTMLAttributes<HTMLInputElement>) => <input className="input" {...p} />
export const TextArea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea className="input area" {...p} />
export const SelectInput = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select className="input select" {...p} />

export function Button({ kind = 'primary', icon, iconAfter, children, ...rest }: { kind?: 'primary' | 'secondary'; icon?: string; iconAfter?: string; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`btn ${kind}`} {...rest}>
      {icon && <img src={icon} alt="" width={18} height={18} />}
      <span>{children}</span>
      {iconAfter && <img src={iconAfter} alt="" width={18} height={18} />}
    </button>
  )
}

export function Alert({ kind = 'info', title, children }: { kind?: 'info' | 'error'; title: ReactNode; children?: ReactNode }) {
  return (
    <div className={`alert ${kind}`} role={kind === 'error' ? 'alert' : 'note'}>
      {kind === 'error' ? (
        <svg className="alert-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5.5M12 16.5h.01" />
        </svg>
      ) : (
        <img className="alert-ico" src={info} alt="" width={20} height={20} />
      )}
      <div className="alert-body">
        <p className="alert-title">{title}</p>
        {children && <p className="alert-text">{children}</p>}
      </div>
    </div>
  )
}

export function Checkbox({ checked, onChange, children, error }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; error?: boolean }) {
  return (
    <label className={`check${error ? ' err' : ''}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="box">
        <img src={check} alt="" width={16} height={16} />
      </span>
      <span className="check-text">{children}</span>
    </label>
  )
}

/** Encabezado de cada paso: acento amarillo + «PASO n DE 6», título y bajada. */
export function StepHead({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="step-head">
      <div className="step-eyebrow">
        <span className="accent" />
        <span>{eyebrow}</span>
      </div>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  )
}
