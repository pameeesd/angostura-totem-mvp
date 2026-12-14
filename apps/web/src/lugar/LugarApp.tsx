import { useEffect, useState } from 'react'
import '../styles/tokens.css'
import '../styles/global.css'
import './lugar.css'
import { api, ApiError } from '../lib/api'
import { catById, pinUrl } from '../data/categories'
import type { Channel, Place } from '../data/places'
import { Icon } from '../components/ChannelIcons'
import { I18nProvider, useI18n, type Lang } from '../i18n'
import { enlaceDe, etiquetaRed } from '../lib/redes'

/** Textos propios de esta página (el resto, como los nombres de categoría y los títulos de la ficha, vienen del tótem). */
const TXT = {
  es: {
    loading: 'Cargando la ficha…',
    notFound: 'No encontramos esta ficha',
    notFoundP: 'Puede que el negocio ya no esté publicado. Vuelve a escanear el código en el tótem.',
    error: 'No pudimos cargar la ficha',
    errorP: 'Revisa tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar',
    save: 'Guardar contacto',
    saveP: 'Se descarga a tu agenda con el teléfono, la dirección y las redes.',
    directions: 'Cómo llegar',
    contact: 'Contacto y redes',
    from: 'Desde',
  },
  en: {
    loading: 'Loading the listing…',
    notFound: "We couldn't find this listing",
    notFoundP: 'The business may no longer be published. Scan the code at the totem again.',
    error: "We couldn't load the listing",
    errorP: 'Check your connection and try again.',
    retry: 'Try again',
    save: 'Save contact',
    saveP: 'Downloads to your contacts with the phone, address and links.',
    directions: 'Get directions',
    contact: 'Contact and social media',
    from: 'From',
  },
} as const

const idDeLaUrl = () => Number(location.pathname.replace(/\/+$/, '').split('/').pop())

/** Contacto en formato vCard: lo abre la agenda del celular. */
function descargarContacto(p: Place, lang: Lang) {
  const v = (s: string) => s.replace(/[\;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n')
  const lineas = [
    'BEGIN:VCARD', 'VERSION:3.0', `FN:${v(p.name)}`, `ORG:${v(p.name)}`,
    ...(p.tel ? [`TEL;TYPE=WORK,VOICE:${p.tel.replace(/\s/g, '')}`] : []),
    ...(p.wsp && p.wsp !== p.tel ? [`TEL;TYPE=CELL:${p.wsp.replace(/\s/g, '')}`] : []),
    ...Object.values(p.links ?? {}).map((u) => `URL:${u}`),
    `ADR;TYPE=WORK:;;${v(p.dir)};;;;Chile`,
    `GEO:${p.lat};${p.lng}`,
    `NOTE:${v(p.desc[lang])}`,
    'END:VCARD',
  ]
  const url = URL.createObjectURL(new Blob([lineas.join('\r\n')], { type: 'text/vcard;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${p.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.vcf`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Ficha({ p }: { p: Place }) {
  const { t, lang } = useI18n()
  const x = TXT[lang]
  const cat = catById(p.cat)
  const canales = p.redes.filter((r) => r !== 'email') as Channel[]
  return (
    <main className="lg" style={{ '--c': cat.color } as React.CSSProperties}>
      <header className="lg-hero">
        <svg className="lg-badge" viewBox={`0 0 360 ${cat.h}`} aria-hidden="true"><image href={pinUrl(cat)} width="360" height={cat.h} /></svg>
        <span className="lg-tag" style={{ color: cat.txt }}>{t(cat.id)}</span>
      </header>
      <h1>{p.name}</h1>
      <p className="lg-loc">{p.comuna}, Biobío</p>
      <p className="lg-desc">{p.desc[lang]}</p>
      {!!p.fotos?.length && <div className="lg-fotos">{p.fotos.map((u) => <img key={u} src={u} alt="" loading="lazy" />)}</div>}
      <dl className="lg-grid">
        <div><dt>{t('fHorario')}</dt><dd>{p.horario ? p.horario[lang] : t('fReserva')}</dd></div>
        <div><dt>{t('fPrecio')}</dt><dd>{p.precio[lang]}</dd></div>
        <div className="wide"><dt>{t('fDir')}</dt><dd>{p.dir}</dd></div>
      </dl>
      <a className="lg-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noopener noreferrer">{x.directions}</a>
      <h2>{x.contact}</h2>
      {canales.length ? (
        <ul className="lg-links">
          {canales.map((c) => {
            const href = enlaceDe(p, c)
            const url = c === 'ig' || c === 'fb' || c === 'web' ? p.links?.[c] : undefined
            const texto = url ? etiquetaRed(c as 'ig' | 'fb' | 'web', url) : c === 'tel' ? p.tel : c === 'wsp' ? p.wsp : t(c)
            const cuerpo = (<><i><Icon canal={c} /></i><span><small>{t(c)}</small><b>{texto}</b></span></>)
            return (
              <li key={c}>
                {href ? <a href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{cuerpo}</a> : <div>{cuerpo}</div>}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="lg-sin">{t('noRedes')}</p>
      )}
      <button className="lg-btn alt" onClick={() => descargarContacto(p, lang)}>{x.save}</button>
      <p className="lg-nota">{x.saveP}</p>
    </main>
  )
}

/** Ficha de un lugar para el celular: la que abre el QR del tótem (/lugar/<id>). */
export default function LugarApp() {
  const [lang, setLang] = useState<Lang>(navigator.language.toLowerCase().startsWith('en') ? 'en' : 'es')
  const [place, setPlace] = useState<Place | null>(null)
  const [estado, setEstado] = useState<'cargando' | 'noexiste' | 'error' | 'ok'>('cargando')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const id = idDeLaUrl()
    if (!Number.isInteger(id) || id <= 0) { setEstado('noexiste'); return }
    setEstado('cargando')
    api<Place>(`/api/v1/catalogo/${id}/`, { cache: 'no-store' })
      .then((p) => { setPlace(p); setEstado('ok'); document.title = `${p.name} · Angostura` })
      .catch((e) => setEstado(e instanceof ApiError && e.status === 404 ? 'noexiste' : 'error'))
  }, [intento])

  const x = TXT[lang]
  return (
    <I18nProvider lang={lang} setLang={setLang}>
      <div className="lg-root">
        <div className="lg-lang" role="group" aria-label="Idioma / Language">
          {(['es', 'en'] as const).map((l) => (
            <button key={l} className={l === lang ? 'on' : ''} aria-pressed={l === lang} lang={l} onClick={() => setLang(l)}>{l === 'es' ? 'Español' : 'English'}</button>
          ))}
        </div>
        {estado === 'ok' && place ? <Ficha p={place} /> : (
          <main className="lg lg-msg">
            <h1>{estado === 'cargando' ? x.loading : estado === 'noexiste' ? x.notFound : x.error}</h1>
            {estado === 'noexiste' && <p>{x.notFoundP}</p>}
            {estado === 'error' && <><p>{x.errorP}</p><button className="lg-btn" onClick={() => setIntento((n) => n + 1)}>{x.retry}</button></>}
          </main>
        )}
      </div>
    </I18nProvider>
  )
}
