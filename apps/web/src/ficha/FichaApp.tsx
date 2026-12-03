import { useCallback, useEffect, useState } from 'react'
import '../styles/tokens.css'
import './ficha.css'
import FotoSlider from '../components/FotoSlider'
import { catById, pinUrl } from '../data/categories'
import type { Place } from '../data/places'
import { I18nProvider, useI18n, type Lang } from '../i18n'
import { api } from '../lib/api'

const TXT = {
  es: {
    loading: 'Cargando ficha…', missing: 'Esta ficha ya no está publicada.', error: 'No se pudo cargar la ficha.',
    retry: 'Reintentar', offers: 'Productos y servicios', product: 'Producto', service: 'Servicio',
    call: 'Llamar', wsp: 'WhatsApp', go: 'Cómo llegar',
  },
  en: {
    loading: 'Loading listing…', missing: 'This listing is no longer published.', error: 'The listing could not be loaded.',
    retry: 'Try again', offers: 'Products and services', product: 'Product', service: 'Service',
    call: 'Call', wsp: 'WhatsApp', go: 'Directions',
  },
}

type Estado = { s: 'loading' } | { s: 'error' } | { s: 'missing' } | { s: 'ok'; place: Place }

function Ficha() {
  const { t, lang, setLang } = useI18n()
  const x = TXT[lang]
  const [estado, setEstado] = useState<Estado>({ s: 'loading' })

  const cargar = useCallback(async () => {
    setEstado({ s: 'loading' })
    try {
      const id = Number(new URLSearchParams(location.search).get('id'))
      const lista = await api<Place[]>('/api/v1/catalogo/', { cache: 'no-store' })
      const place = lista.find((p) => p.id === id)
      setEstado(place ? { s: 'ok', place } : { s: 'missing' })
      if (place) document.title = place.name
    } catch {
      setEstado({ s: 'error' })
    }
  }, [])

  useEffect(() => { void cargar() }, [cargar])

  if (estado.s !== 'ok') {
    return (
      <main className="fp fp-msg" role="status">
        <p>{x[estado.s]}</p>
        {estado.s === 'error' && <button type="button" onClick={cargar}>{x.retry}</button>}
      </main>
    )
  }

  const p = estado.place
  const cat = catById(p.cat)
  const numero = p.tel?.replace(/[^+\d]/g, '')

  return (
    <main className="fp" style={{ '--c': cat.color } as React.CSSProperties}>
      <header className="fp-hero">
        {p.fotos?.length ? <FotoSlider fotos={p.fotos} /> : <img className="fp-pin" src={pinUrl(cat)} alt="" />}
        <button type="button" className="fp-lang" onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>
          {lang === 'es' ? 'EN' : 'ES'}
        </button>
      </header>

      <div className="fp-body">
        <span className="fp-tag" style={{ color: cat.txt }}>{t(cat.id)}</span>
        <h1>{p.name}</h1>
        <p className="fp-soft">{p.comuna}, Biobío</p>
        <p className="fp-desc">{p.desc[lang]}</p>

        <div className="fp-actions">
          {numero && p.redes.includes('tel') && <a href={`tel:${numero}`}>{x.call}</a>}
          {numero && p.redes.includes('wsp') && !p.redes.includes('tel') && <a href={`https://wa.me/${numero.replace('+', '')}`}>{x.wsp}</a>}
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noreferrer">{x.go}</a>
        </div>

        {!!p.ofertas?.length && (
          <section>
            <h2>{x.offers}</h2>
            {p.ofertas.map((o, i) => (
              <article className="fp-offer" key={i}>
                {!!o.fotos.length && (
                  <div className="fp-fotos">
                    {o.fotos.map((url) => <img key={url} src={url} alt={o.name} loading="lazy" />)}
                  </div>
                )}
                <div className="fp-offer-row">
                  <div>
                    <h3>{o.name}</h3>
                    <small>{o.kind === 'servicio' ? x.service : x.product}{o.duration && ` · ${o.duration}`}</small>
                  </div>
                  <b>${o.price.toLocaleString(lang === 'es' ? 'es-CL' : 'en-US')}</b>
                </div>
              </article>
            ))}
          </section>
        )}

        <dl>
          <dt>{t('fHorario')}</dt><dd>{p.horario ? p.horario[lang] : t('fReserva')}</dd>
          <dt>{t('fDir')}</dt><dd>{p.dir}</dd>
          <dt>{t('fContacto')}</dt><dd>{p.tel ?? t('fSinTel')}</dd>
        </dl>
      </div>
    </main>
  )
}

export default function FichaApp() {
  const [lang, setLang] = useState<Lang>('es')
  return (
    <I18nProvider lang={lang} setLang={setLang}>
      <Ficha />
    </I18nProvider>
  )
}
