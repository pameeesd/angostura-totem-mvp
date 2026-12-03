import { useSyncExternalStore } from 'react'
import { api, DEMO_MODE } from '../lib/api'
import { PLACES as DEMO_PLACES, type Place } from './places'

/**
 * Catálogo del tótem: fichas PUBLICADAS que entrega GET /api/v1/catalogo/ (RF-10).
 *
 * Se carga una vez y queda en memoria. Si la red falla, se conserva lo ya cargado y se reintenta con espera
 * creciente (ADR-04); el aviso de conexión lo muestra OfflineNotice. Cada minuto se vuelve a consultar
 * para que aparezcan pronto las fichas que el guía aprueba o inactiva.
 */
export interface CatalogState {
  places: Place[]
  /** false mientras no llega la primera respuesta */
  loaded: boolean
}

const REFRESH_MS = 60_000
const MAX_RETRY_MS = 60_000

let state: CatalogState = DEMO_MODE ? { places: DEMO_PLACES, loaded: true } : { places: [], loaded: false }
let started = false
const subs = new Set<() => void>()

function set(next: CatalogState) {
  state = next
  subs.forEach((f) => f())
}

async function load(attempt = 0) {
  try {
    const list = await api<Place[]>('/api/v1/catalogo/', { cache: 'no-store' })
    // Solo se reemplaza si cambió: los índices de la ficha abierta no se mueven sin motivo
    if (!state.loaded || JSON.stringify(list) !== JSON.stringify(state.places)) set({ places: list, loaded: true })
    window.setTimeout(() => void load(0), REFRESH_MS)
  } catch {
    window.setTimeout(() => void load(attempt + 1), Math.min(MAX_RETRY_MS, 2000 * 2 ** attempt))
  }
}

function subscribe(f: () => void) {
  subs.add(f)
  if (!started && !DEMO_MODE) {
    started = true
    void load()
  }
  return () => { subs.delete(f) }
}

export const useCatalog = () => useSyncExternalStore(subscribe, () => state)
