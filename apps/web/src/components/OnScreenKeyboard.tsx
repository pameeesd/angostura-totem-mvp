import { useI18n } from '../i18n'
import './OnScreenKeyboard.css'

const ROWS: string[][] = [
  '1234567890'.split(''),
  'qwertyuiop'.split(''),
  'asdfghjklñ'.split(''),
  [...'zxcvbnm'.split(''), 'del'],
  ['close', 'space', '-', 'done'],
]

const DEL_SVG = '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m17 9-6 6M11 9l6 6"/>'
const CLOSE_SVG = '<rect x="2" y="5" width="20" height="11" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M7 12.5h10M9 19l3 2 3-2"/>'

function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />
}

/**
 * Teclado propio del kiosco (evita el teclado del sistema). Teclas de 92 × 80 px.
 * Edita siempre al final del texto. Sin tildes: la búsqueda las ignora.
 */
export default function OnScreenKeyboard({ open, onKey, onClose }: { open: boolean; onKey: (k: 'del' | string) => void; onClose: () => void }) {
  const { t } = useI18n()

  // pointerdown + preventDefault: el campo no pierde el foco al tocar una tecla
  const press = (e: React.PointerEvent, k: string) => {
    e.preventDefault()
    const el = e.currentTarget as HTMLElement
    el.classList.add('down')
    setTimeout(() => el.classList.remove('down'), 110)
    if (k === 'done' || k === 'close') onClose()
    else onKey(k)
  }

  return (
    <div className={`kb${open ? ' open' : ''}`} role="group" aria-label={t('kbLabel')} aria-hidden={!open} onPointerDown={(e) => e.preventDefault()}>
      {ROWS.map((row, r) => (
        <div className="kb-row" key={r}>
          {row.map((k) => {
            if (k === 'del') return <button key={k} className="k wide fn" aria-label={t('kbDel')} onPointerDown={(e) => press(e, 'del')}><Icon d={DEL_SVG} /></button>
            if (k === 'close') return <button key={k} className="k fn" aria-label={t('kbClose')} onPointerDown={(e) => press(e, 'close')}><Icon d={CLOSE_SVG} /></button>
            if (k === 'space') return <button key={k} className="k space" onPointerDown={(e) => press(e, ' ')}>{t('kbSpace')}</button>
            if (k === 'done') return <button key={k} className="k done" onPointerDown={(e) => press(e, 'done')}>{t('kbDone')}</button>
            return <button key={k} className={`k${r === 0 ? ' num' : ''}`} onPointerDown={(e) => press(e, k)}>{k}</button>
          })}
        </div>
      ))}
    </div>
  )
}
