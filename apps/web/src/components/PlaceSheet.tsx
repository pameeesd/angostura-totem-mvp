import { useEffect, useRef } from 'react'
import { catById, pinUrl } from '../data/categories'
import type { Place } from '../data/places'
import ChannelIcons from './ChannelIcons'
import { fichaUrl, useQrSvg } from './RegistroQr'
import { useI18n } from '../i18n'
import './PlaceSheet.css'

/** Panel lateral derecho con la ficha del lugar (guía táctil §6.4). */
export default function PlaceSheet({ place, onClose }: { place: Place | null; onClose: () => void }) {
  const { t, lang } = useI18n()
  const bodyRef = useRef<HTMLDivElement>(null)
  // Conserva el último lugar mostrado para que el contenido no desaparezca durante la animación de salida
  const last = useRef<Place | null>(null)
  if (place) last.current = place
  const p = place ?? last.current
  const cat = p ? catById(p.cat) : null
  // QR real: lleva a la ficha en el celular. Sin id (datos de demostración) no hay página a la que apuntar.
  const qr = useQrSvg(p?.id !== undefined ? fichaUrl(p.id) : '')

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
                <ChannelIcons redes={p.redes} links={p.links} />
              </div>
            </div>
            {p.id !== undefined && qr && (
            <div className="f-qr">
              <div className="code" aria-hidden="true" dangerouslySetInnerHTML={{ __html: qr }} />
              <p>
                {t('fQr1')}
                <span>{t('fQr2')}</span>
              </p>
            </div>
            )}
          </div>
        </>
      )}
    </aside>
  )
}
