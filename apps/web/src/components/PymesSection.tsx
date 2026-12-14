import { forwardRef } from 'react'
import { CATS, pinUrl } from '../data/categories'
import { useCatalog } from '../data/catalog'
import { useI18n } from '../i18n'
import { matches, norm } from '../lib/search'
import ChannelIcons from './ChannelIcons'
import './Sections.css'

interface Props {
  query: string
  onQuery: React.Dispatch<React.SetStateAction<string>>
  selected: number | null
  onSelect: (i: number) => void
  /** Teclado en pantalla abierto: se agrega espacio al final para ver los resultados sobre él */
  kbOpen: boolean
  onOpenKb: () => void
  searchRef: React.Ref<HTMLLabelElement>
}

/** Sección 3: listado «Detalles Pymes», agrupado por categoría, con buscador. */
const PymesSection = forwardRef<HTMLElement, Props>(function PymesSection(
  { query, onQuery, selected, onSelect, kbOpen, onOpenKb, searchRef },
  ref,
) {
  const { t, lang } = useI18n()
  const { places: PLACES } = useCatalog()
  const q = norm(query)

  let total = 0
  const groups = CATS.filter((c) => c.id !== 'all')
    .map((c) => {
      const rows = PLACES.map((p, i) => ({ p, i })).filter((o) => o.p.cat === c.id && matches(o.p, q, t(c.id)))
      total += rows.length
      return { c, rows }
    })
    .filter((g) => g.rows.length)

  return (
    <section className={`s-pymes${kbOpen ? ' kb-open' : ''}`} ref={ref}>
      <header className="sec-head">
        <h2 className="sec-title">{t('pymesTitle')}</h2>
        <p className="sec-sub">{t('pymesSub')}</p>
      </header>

      <label className={`search glass${q ? ' has-q' : ''}${kbOpen ? ' kb-focus' : ''}`} ref={searchRef} onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('.search-clear')) onOpenKb() }}>
        {/* inputMode="none": no aparece el teclado del sistema; se usa el teclado propio */}
        <input
          type="search"
          inputMode="none"
          placeholder={t('searchPh')}
          aria-label={t('searchPh')}
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onFocus={onOpenKb}
        />
        <button className="search-clear" type="button" aria-label={t('searchClear')} onClick={(e) => { e.preventDefault(); onQuery('') }}>✕</button>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </label>

      <div className="plist" role="list">
        <div className="phead">
          <span>{t('colName')}</span><span>{t('colCat')}</span><span>{t('colDir')}</span><span>{t('colCont')}</span><span />
        </div>
        {groups.map(({ c, rows }) => (
          <div key={c.id} role="presentation">
            <div className="pcat" style={{ '--c': c.txt } as React.CSSProperties}>
              <svg viewBox={`0 0 360 ${c.h}`} aria-hidden="true"><image href={pinUrl(c)} width="360" height={c.h} /></svg>
              <b>{t(c.id)}</b>
              <small>{rows.length === 1 ? t('plCount1') : t('plCount', { n: String(rows.length) })}</small>
            </div>
            {rows.map(({ p, i }) => (
              <div
                key={i}
                className={`prow${i === selected ? ' sel' : ''}`}
                role="listitem"
                tabIndex={0}
                style={{ '--c': c.txt } as React.CSSProperties}
                onClick={() => onSelect(i)}
                onKeyDown={(e) => { if (e.key === 'Enter') onSelect(i) }}
              >
                <span className="pn">{p.name}</span>
                <span className="pc">{t(c.id)}</span>
                <span className="pd">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>
                  {p.dir}
                </span>
                <ChannelIcons redes={p.redes} links={p.links} />
                <span className="go">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                </span>
              </div>
            ))}
          </div>
        ))}
        {/* catálogo vacío ≠ búsqueda sin resultados */}
        {!PLACES.length && <div className="pempty">{t('plNoData')}</div>}
        {PLACES.length > 0 && !total && <div className="pempty" lang={lang}>{t('plEmpty', { q: query.trim() })}</div>}
      </div>
      <p className="plist-note">{t('plistNote')}</p>
    </section>
  )
})

export default PymesSection
