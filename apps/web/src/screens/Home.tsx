import { useCallback, useEffect, useRef, useState } from 'react'
import Scenery from '../components/Scenery'
import TopBar from '../components/TopBar'
import CategoryChips from '../components/CategoryChips'
import MapView, { type MapHandle } from '../components/MapView'
import ChatBot from '../components/ChatBot'
import OfflineNotice from '../components/OfflineNotice'
import PlaceSheet from '../components/PlaceSheet'
import ParkSection from '../components/ParkSection'
import PymesSection from '../components/PymesSection'
import OnScreenKeyboard from '../components/OnScreenKeyboard'
import { useI18n } from '../i18n'
import { useCatalog } from '../data/catalog'
import { placeKey } from '../data/places'
import type { CatId } from '../data/categories'
import sun from '../assets/illustrations/sun-glasses.png'
import birds from '../assets/illustrations/birds-flock.webp'
import grass from '../assets/illustrations/pasto-colina.webp'
import quibar from '../assets/illustrations/quibar-full.webp'
import './Home.css'

interface Props {
  activeCat: CatId
  onSetCat: (c: CatId) => void
  /** Clave (placeKey) del lugar con la ficha abierta; null = cerrada */
  selectedKey: string | null
  onSelectKey: (k: string | null) => void
  query: string
  onQuery: React.Dispatch<React.SetStateAction<string>>
  /** Cambia cada vez que se reinicia la sesión (página arriba y teclado cerrado) */
  session: number
}

/** Pantalla principal: mapa con filtros, parque y listado de pymes, sobre el paisaje. */
export default function Home({ activeCat, onSetCat, selectedKey, onSelectKey, query, onQuery, session }: Props) {
  const { t } = useI18n()
  const { places: PLACES } = useCatalog()
  // La posición se calcula en cada render a partir de la clave: sobrevive a los refrescos del catálogo
  const found = selectedKey === null ? -1 : PLACES.findIndex((p) => placeKey(p) === selectedKey)
  const selected = found >= 0 ? found : null
  const onSelect = (i: number | null) => onSelectKey(i === null ? null : placeKey(PLACES[i]))
  const scrollerRef = useRef<HTMLDivElement>(null)
  const pymesRef = useRef<HTMLElement>(null)
  const searchRef = useRef<HTMLLabelElement>(null)
  const mapRef = useRef<MapHandle>(null)
  const [scrolled, setScrolled] = useState(false)
  const [kbOpen, setKbOpen] = useState(false)

  // Si el filtro oculta el lugar elegido, se limpia (si no, la ficha se abriría sobre un pin oculto)
  const open = (i: number) => {
    if (activeCat !== 'all' && PLACES[i].cat !== activeCat) onSetCat('all')
    onSelect(i)
  }
  // Cambiar de filtro cierra una ficha que quedaría fuera del filtro
  const setCat = (c: CatId) => {
    onSetCat(c)
    if (selected !== null && c !== 'all' && PLACES[selected].cat !== c) onSelect(null)
  }

  const openKb = useCallback(() => {
    setKbOpen(true)
    // deja el buscador bajo la barra superior y los resultados visibles sobre el teclado
    const sc = scrollerRef.current, py = pymesRef.current, sb = searchRef.current
    if (sc && py && sb) sc.scrollTo({ top: py.offsetTop + sb.offsetTop - 175, behavior: 'smooth' })
  }, [])
  const closeKb = useCallback(() => {
    setKbOpen(false)
    ;(document.activeElement as HTMLElement | null)?.blur()
  }, [])

  // forma funcional: varias teclas seguidas no pisan el texto anterior
  const onKey = (k: string) => onQuery((q) => (k === 'del' ? q.slice(0, -1) : q + k))

  // Tocar fuera del teclado y del buscador lo cierra (en `click`, al terminar el toque)
  useEffect(() => {
    if (!kbOpen) return
    const h = (e: MouseEvent) => {
      const t = e.target as Node
      if (!t.isConnected) return
      if (!(t as Element).closest?.('.kb, .search')) closeKb()
    }
    document.addEventListener('click', h, true)
    return () => document.removeEventListener('click', h, true)
  }, [kbOpen, closeKb])

  // Reinicio de sesión: página arriba y teclado cerrado
  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0, behavior: 'instant' })
    setScrolled(false)
    setKbOpen(false)
  }, [session])

  // Si el lugar de la ficha abierta dejó de estar publicado, se cierra
  useEffect(() => {
    if (selectedKey !== null && found < 0) onSelectKey(null)
  }, [selectedKey, found, onSelectKey])

  // Desde el chat: vuelve al mapa, abre la ficha y centra el lugar (el chat se minimiza a la burbuja)
  const showPlace = (i: number) => {
    scrollerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    open(i)
    mapRef.current?.flyTo(PLACES[i].lng, PLACES[i].lat)
  }

  // Señal «baja para ver más»: lleva a la sección del parque (un pantallazo hacia abajo)
  const scrollDown = () => scrollerRef.current?.scrollTo({ top: 1000, behavior: 'smooth' })

  const goList = () => {
    const sc = scrollerRef.current, py = pymesRef.current
    if (sc && py) sc.scrollTo({ top: py.offsetTop - 40, behavior: 'smooth' })
  }

  return (
    <>
      <Scenery />
      <div className="scroller" ref={scrollerRef} onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 40)}>
        <div className="content">
          <section className="s-main">
            <img className="sun" src={sun} alt="" />
            <img className="birds" src={birds} alt="" />
            <img className="grass" src={grass} alt="" />
            <div className="grass-haze" />
            <MapView
              ref={mapRef}
              activeCat={activeCat}
              onSetCat={setCat}
              selected={selected}
              onPinClick={open}
              onHome={() => { onSetCat('all'); onSelect(null) }}
              onGoList={goList}
            />
            <CategoryChips active={activeCat} onSelect={setCat} />
            <div className="quibar-shadow" />
            <img className="quibar" src={quibar} alt="Quibar, guía de Angostura" />
            <div className="grass-front" style={{ backgroundImage: `url(${grass})` }} />
          </section>
          <ParkSection />
          <PymesSection
            ref={pymesRef}
            searchRef={searchRef}
            query={query}
            onQuery={onQuery}
            selected={selected}
            onSelect={open}
            kbOpen={kbOpen}
            onOpenKb={openKb}
          />
        </div>
      </div>
      {/* H1: señal de que la página sigue hacia abajo (desaparece al hacer scroll) */}
      <button className={`scroll-cue${!scrolled && selected === null ? ' on' : ''}`} onClick={scrollDown} tabIndex={scrolled ? -1 : 0} aria-hidden={scrolled}>
        <span>{t('scrollCue')}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {/* Franja que da legibilidad a la barra superior cuando hay scroll */}
      <div className={`top-fade${scrolled ? ' on' : ''}`} />
      <TopBar hidden={selected !== null} session={session} onSearch={openKb} searchHidden={scrolled} />
      <PlaceSheet place={selected !== null ? PLACES[selected] ?? null : null} onClose={() => onSelect(null)} />
      <ChatBot session={session} fichaOpen={selected !== null} kbOpen={kbOpen} onPickCat={setCat} onShowPlace={showPlace} />
      <OfflineNotice />
      <OnScreenKeyboard open={kbOpen} onKey={onKey} onClose={closeKb} />
    </>
  )
}
