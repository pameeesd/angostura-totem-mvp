import { useSyncExternalStore } from 'react'
import { seed, type AuditEntry, type Request } from './data'

/**
 * Almacén SIMULADO del panel: guarda las solicitudes en el navegador (localStorage) para poder probar el flujo.
 * Se reemplaza por la API de Django (DRF) con autenticación por sesión (RNF-04) y tabla de auditoría (RNF-08).
 */
const KEY = 'angostura-admin-v1'
let cache: Request[] | null = null
const subs = new Set<() => void>()

function load(): Request[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return (cache = JSON.parse(raw) as Request[])
  } catch { /* sin almacenamiento: se usan los datos de demostración en memoria */ }
  return (cache = seed())
}

function save(list: Request[]) {
  cache = list
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* ignorar */ }
  subs.forEach((f) => f())
}

const getAll = () => cache ?? load()
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export const useRequests = () => useSyncExternalStore(subscribe, getAll)

/** Aplica un cambio a una solicitud y agrega una línea al historial de auditoría (quién, cuándo, qué). */
export function updateRequest(id: string, by: string, action: string, detail: string | undefined, fn: (r: Request) => Request) {
  const entry: AuditEntry = { at: new Date().toISOString(), by, action, detail }
  save(getAll().map((r) => (r.id === id ? { ...fn(r), audit: [...r.audit, entry] } : r)))
}

/** Cambios que no son un dictamen (casillas de verificación): no agregan historial. */
export function patchRequest(id: string, fn: (r: Request) => Request) {
  save(getAll().map((r) => (r.id === id ? fn(r) : r)))
}

export function resetDemo() {
  save(seed())
}

// --- Sesión simulada (sessionStorage). Reemplazar por autenticación real del backend. ---
const SKEY = 'angostura-admin-session'
export const getSession = (): string | null => { try { return sessionStorage.getItem(SKEY) } catch { return null } }
export const setSession = (email: string | null) => {
  try { email ? sessionStorage.setItem(SKEY, email) : sessionStorage.removeItem(SKEY) } catch { /* ignorar */ }
}
