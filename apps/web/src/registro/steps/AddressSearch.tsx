import { useEffect, useId, useRef, useState } from 'react'
import { useReg } from '../ctx'
import { suggestAddresses, type AddressSuggestion } from '../services'

interface Props {
  /** id y atributos aria que entrega <Field> (etiqueta y mensaje de ayuda) */
  id: string
  'aria-invalid': boolean
  'aria-describedby'?: string
  value: string
  placeholder: string
  /** Nombre de la comuna elegida: acota la búsqueda */
  commune: string
  /** Punto desde el que se ordenan las coincidencias (centro de la comuna o pin actual) */
  near: { lat: number; lng: number }
  /** false cuando no hay comuna válida: el campo queda bloqueado hasta elegirla (la búsqueda depende de ella) */
  enabled: boolean
  onChange: (text: string) => void
  onPick: (s: AddressSuggestion) => void
}

const MIN_CHARS = 3
const DEBOUNCE_MS = 350

/**
 * Campo de dirección con coincidencias (combobox accesible, patrón WAI-ARIA 1.2): al escribir muestra hasta
 * 5 lugares dentro de la comuna; al elegir uno, el pin del mapa se mueve ahí. La persona igual puede dejar
 * su referencia escrita y ubicar el pin a mano (RF-11).
 */
export default function AddressSearch({ id, value, placeholder, commune, near, enabled, onChange, onPick, ...aria }: Props) {
  const { t } = useReg()
  const listId = useId()
  const [items, setItems] = useState<AddressSuggestion[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [status, setStatus] = useState<'idle' | 'busy' | 'none' | 'picked'>('idle')
  const [picked, setPicked] = useState('')
  const typed = useRef(false) // solo se busca cuando la persona escribe (no al precargar una corrección)
  const nearRef = useRef(near)
  nearRef.current = near

  useEffect(() => {
    const q = value.trim()
    if (!enabled || !typed.current || q.length < MIN_CHARS) {
      setItems([])
      setOpen(false)
      if (status === 'busy' || status === 'none') setStatus('idle')
      return
    }
    const ctl = new AbortController()
    const timer = window.setTimeout(async () => {
      setStatus('busy')
      try {
        const found = await suggestAddresses(q, commune, nearRef.current, ctl.signal)
        setItems(found)
        setActive(-1)
        setOpen(true)
        setStatus(found.length ? 'idle' : 'none')
      } catch (e) {
        if ((e as Error).name !== 'AbortError') { setItems([]); setStatus('none') }
      }
    }, DEBOUNCE_MS)
    return () => { window.clearTimeout(timer); ctl.abort() }
    // `status` no va en las dependencias: solo se lee para limpiar el mensaje
  }, [value, commune, enabled])

  const choose = (s: AddressSuggestion) => {
    typed.current = false
    setOpen(false)
    setItems([])
    setActive(-1)
    setPicked(s.label)
    setStatus('picked')
    onPick(s)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || !items.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % items.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i <= 0 ? items.length - 1 : i - 1)) }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(items[active]) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false) }
  }

  const showList = open && items.length > 0
  return (
    <div className="addr">
      <input
        id={id}
        className="input"
        {...aria}
        value={value}
        placeholder={placeholder}
        disabled={!enabled}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => { typed.current = true; setStatus('idle'); onChange(e.target.value) }}
        onKeyDown={onKeyDown}
        onFocus={() => { if (items.length) setOpen(true) }}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
      />
      <ul id={listId} role="listbox" aria-label={t('addrSuggestions')} className="addr-list" hidden={!showList}>
        {items.map((s, i) => (
          <li
            key={s.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            className={i === active ? 'on' : ''}
            title={s.full}
            // mousedown (no click) para elegir antes de que el campo pierda el foco
            onMouseDown={(e) => { e.preventDefault(); choose(s) }}
            onMouseEnter={() => setActive(i)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
            <span>{s.label}</span>
          </li>
        ))}
      </ul>
      <p className="addr-status" role="status" aria-live="polite">
        {status === 'busy' && <><span className="spin" />{t('addrSearching')}</>}
        {status === 'none' && t('addrNoResults')}
        {status === 'picked' && <span className="ok">{t('addrPicked', { p: picked })}</span>}
      </p>
    </div>
  )
}
