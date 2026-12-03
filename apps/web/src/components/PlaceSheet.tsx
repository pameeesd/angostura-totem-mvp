import { useEffect, useRef } from 'react'
import { catById, pinUrl } from '../data/categories'
import type { Place } from '../data/places'
import ChannelIcons from './ChannelIcons'
import { useI18n } from '../i18n'
import './PlaceSheet.css'

// QR ilustrativo: en producción se genera con el enlace real de la ficha
const QR_PATH =
  'M0 0h7v7H0zM2 2v3h3V2zM22 0h7v7h-7zM24 2v3h3V2zM0 22h7v7H0zM2 24v3h3v-3zM9 1h2v2H9zM13 0h2v4h-2zM17 2h3v2h-3zM9 5h3v2H9zM14 6h2v3h-2zM18 6h2v2h-2zM1 9h3v2H1zM6 9h4v2H6zM12 10h3v2h-3zM17 9h2v4h-2zM21 9h3v2h-3zM26 9h3v3h-3zM0 13h2v3H0zM4 12h3v2H4zM9 13h2v4H9zM13 14h3v2h-3zM20 13h4v2h-4zM25 14h2v3h-2zM3 16h4v2H3zM12 18h2v3h-2zM16 17h3v2h-3zM21 17h2v4h-2zM24 19h5v2h-5zM9 20h2v2H9zM15 21h4v2h-4zM9 24h3v2H9zM14 25h2v4h-2zM18 24h3v2h-3zM23 23h3v3h-3zM9 27h3v2H9zM18 27h4v2h-4zM26 27h3v2h-3z'

/** Panel lateral derecho con la ficha del lugar (guía táctil §6.4). */
export default function PlaceSheet({ place, onClose }: { place: Place | null; onClose: () => void }) {
  const { t, lang } = useI18n()
  const bodyRef = useRef<HTMLDivElement>(null)
  // Conserva el último lugar mostrado para que el contenido no desaparezca durante la animación de salida
  const last = useRef<Place | null>(null)
  if (place) last.current = place
  const p = place ?? last.current
  const cat = p ? catById(p.cat) : null

  useEffect(() => {
    if (place) bodyRef.current?.scrollTo({ top: 0 })
  }, [place])

  return (
    <aside
      className={`ficha${place ? ' open' : ''}`}
      aria-hidden={!place}
      style={cat ? ({ '--c': cat.color } as React.CSSProperties) : undefined}
    >
      {p && cat && (
        <>
          <div className="f-hero">
            <svg className="badge" viewBox={`0 0 360 ${cat.h}`} aria-hidden="true">
              <image href={pinUrl(cat)} width="360" height={cat.h} />
            </svg>
            <span className="tag" style={{ color: cat.txt }}>{t(cat.id)}</span>
            <span className="sample">{t('sample')}</span>
            <button className="f-close" aria-label={t('close')} onClick={onClose}>✕</button>
          </div>
          <div className="f-body" ref={bodyRef}>
            <h2>{p.name}</h2>
            <div className="f-loc">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
              </svg>
              <span>{p.comuna}, Biobío</span>
            </div>
            <p className="f-desc">{p.desc[lang]}</p>
            {!!p.fotos?.length && (
              <div className="f-fotos">
                {p.fotos.map((url) => <img key={url} src={url} alt="" loading="lazy" />)}
              </div>
            )}
            <div className="f-grid">
              <div className="f-cell"><small>{t('fHorario')}</small><b>{p.horario ? p.horario[lang] : t('fReserva')}</b></div>
              <div className="f-cell"><small>{t('fPrecio')}</small><b>{p.precio[lang]}</b></div>
              <div className="f-cell wide"><small>{t('fDir')}</small><b>{p.dir}</b></div>
              <div className="f-cell wide">
                <small>{t('fContacto')}</small>
                <b>{p.tel ?? t('fSinTel')}</b>
                <ChannelIcons redes={p.redes} />
              </div>
            </div>
            <div className="f-qr">
              <div className="code" aria-hidden="true">
                <svg viewBox="0 0 29 29" shapeRendering="crispEdges"><path fill="#0f2a3d" d={QR_PATH} /></svg>
              </div>
              <p>
                {t('fQr1')}
                <span>{t('fQr2')}</span>
              </p>
            </div>
          </div>
        </>
      )}
    </aside>
  )
}
