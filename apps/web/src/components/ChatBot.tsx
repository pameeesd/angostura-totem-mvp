import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CATS, catById, pinUrl, type Category, type CatId } from '../data/categories'
import { useCatalog } from '../data/catalog'
import { useI18n } from '../i18n'
import avatar from '../assets/assistant/kivar-avatar.webp'
import './ChatBot.css'

type Step = { t: 'hello' } | { t: 'cat'; cat: Exclude<CatId, 'all'> } | { t: 'place'; idx: number }

interface Item {
  cat?: Category
  label: string
  sub?: string
  secondary?: boolean
  go: () => void
}

interface Props {
  /** Cambia al reiniciar la sesión: se borra la conversación y se cierra el chat */
  session: number
  /** Hay una ficha abierta: la burbuja se reduce a la foto de Kivar */
  fichaOpen: boolean
  /** Teclado en pantalla abierto: la burbuja se oculta (quedaría sobre las teclas) */
  kbOpen: boolean
  onPickCat: (c: CatId) => void
  onShowPlace: (i: number) => void
}

/**
 * Asistente Kivar: solo opciones táctiles, sin texto libre (DEC-21). Las opciones salen del catálogo
 * publicado (DEC-31): categoría → lugares → ver en el mapa.
 */
export default function ChatBot({ session, fichaOpen, kbOpen, onPickCat, onShowPlace }: Props) {
  const { t, lang } = useI18n()
  const { places: PLACES } = useCatalog()
  const [open, setOpen] = useState(false)
  // pasos de la conversación: se dibuja desde ellos, así al cambiar de idioma se conserva
  const [log, setLog] = useState<Step[]>([])
  const bodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOpen(false)
    setLog([])
  }, [session])

  const push = (s: Step) => setLog((l) => [...l, s])
  const openChat = () => {
    setOpen(true)
    setLog((l) => (l.length ? l : [{ t: 'hello' }]))
  }
  const restart = () => setLog([{ t: 'hello' }])
  const seeOther = () => {
    push({ t: 'hello' })
    onPickCat('all')
  }

  // Se muestra desde el INICIO del último mensaje de Kivar, para leer la pregunta antes de las opciones
  useLayoutEffect(() => {
    const body = bodyRef.current
    if (!body || !open) return
    const bots = body.querySelectorAll<HTMLElement>('.msg.bot')
    const last = bots[bots.length - 1]
    body.scrollTop = last ? Math.max(0, last.offsetTop - 14) : 0
  }, [log, lang, open])

  const catsWithPlaces = CATS.filter((c) => c.id !== 'all' && PLACES.some((p) => p.cat === c.id))

  return (
    <>
      <button
        className={`chat${open ? ' hidden' : ''}${fichaOpen && !open ? ' mini' : ''}${kbOpen ? ' kb-hide' : ''}`}
        onClick={openChat}
        aria-label={t('chat')}
        tabIndex={open ? -1 : 0}
      >
        <span>{t('chat')}</span>
        <div className="avatar"><img src={avatar} alt="" /></div>
      </button>

      <div className={`chatbot${open ? ' open' : ''}`} role="dialog" aria-label={t('cbTitle')} aria-hidden={!open}>
        <div className="cb-head">
          <div className="avatar"><img src={avatar} alt="" /></div>
          <b>{t('cbTitle')}</b>
          <button className="cb-close" aria-label={t('close')} onClick={() => setOpen(false)}>✕</button>
        </div>
        <div className="cb-body" ref={bodyRef}>
          {log.map((step, i) => {
            const last = i === log.length - 1
            if (step.t === 'hello') {
              if (!PLACES.length) return <Bot key={i} text={t('cbNoData')} /> // sin catálogo: no se inventan sugerencias
              return (
                <div key={i} className="step">
                  <Bot text={t('cbHello')} />
                  <Options
                    active={last}
                    items={catsWithPlaces.map((c) => ({
                      cat: c,
                      label: t(c.id),
                      sub: t('cbOptions', { n: String(PLACES.filter((p) => p.cat === c.id).length) }),
                      go: () => { push({ t: 'cat', cat: c.id as Exclude<CatId, 'all'> }); onPickCat(c.id) },
                    }))}
                  />
                </div>
              )
            }
            if (step.t === 'cat') {
              const c = catById(step.cat)
              return (
                <div key={i} className="step">
                  <User text={t(c.id)} />
                  <Bot text={t('cbPick', { cat: t(c.id).toLowerCase() })} />
                  <Options
                    active={last}
                    items={[
                      ...PLACES.map((p, idx) => ({ p, idx }))
                        .filter((o) => o.p.cat === c.id)
                        .map((o) => ({
                          cat: c,
                          label: o.p.name,
                          sub: o.p.desc[lang],
                          go: () => { push({ t: 'place', idx: o.idx }); setOpen(false); onShowPlace(o.idx) },
                        })),
                      { label: t('cbOther'), secondary: true, go: seeOther },
                    ]}
                  />
                </div>
              )
            }
            return (
              <div key={i} className="step">
                <User text={PLACES[step.idx].name} />
                <Bot text={t('cbShown')} />
                <Options active={last} items={[{ label: t('cbOther'), secondary: true, go: seeOther }]} />
              </div>
            )
          })}
        </div>
        <div className="cb-foot">
          <span>{t('cbHint')}</span>
          <button className="cb-restart" onClick={restart}>{t('cbRestart')}</button>
        </div>
      </div>
    </>
  )
}

const Bot = ({ text }: { text: string }) => <div className="msg bot">{text}</div>
const User = ({ text }: { text: string }) => <div className="msg user">{text}</div>

function Options({ items, active }: { items: Item[]; active: boolean }) {
  return (
    <div className="opts">
      {items.map((it, k) => (
        <button key={k} className={`opt${it.secondary ? ' secondary' : ''}`} disabled={!active} onClick={it.go}>
          {it.cat && (
            <svg viewBox={`0 0 360 ${it.cat.h}`} aria-hidden="true"><image href={pinUrl(it.cat)} width="360" height={it.cat.h} /></svg>
          )}
          <span>
            {it.label}
            {it.sub && <small>{it.sub}</small>}
          </span>
        </button>
      ))}
    </div>
  )
}
