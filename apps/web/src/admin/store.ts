import { useSyncExternalStore } from 'react'
import { api, ApiError, setCsrfToken } from '../lib/api'
import type { Request } from './data'

/**
 * Estado del panel del guía, conectado a la API de Django (DRF) con sesión de Django (RNF-04).
 * Las reglas (qué se puede aprobar, auditoría, correos) las aplica el backend; aquí solo se guarda
 * la última respuesta para pintar la bandeja.
 */
const BASE = '/api/v1/admin/solicitudes/'

let list: Request[] = []
const subs = new Set<() => void>()
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
const emit = () => subs.forEach((f) => f())

export const useRequests = () => useSyncExternalStore(subscribe, () => list)

function replace(r: Request) {
  list = list.map((x) => (x.id === r.id ? r : x))
  emit()
}

/** Se llama cuando la API responde 401/403: la sesión expiró. La fija AdminApp. */
let onSessionLost: () => void = () => {}
export const setOnSessionLost = (f: () => void) => { onSessionLost = f }

async function call<T>(path: string, opts?: Parameters<typeof api>[1]): Promise<T> {
  try {
    return await api<T>(path, opts)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) onSessionLost()
    throw e
  }
}

export async function refresh() {
  list = await call<Request[]>(BASE)
  emit()
}

const act = (id: string, action: string, body: unknown = {}) =>
  call<Request>(`${BASE}${id}/${action}/`, { method: 'POST', body }).then(replace)

export const approve = (id: string, categoria: string | null) => act(id, 'aprobar', { categoria })
export const observe = (id: string, mensaje: string) => act(id, 'observar', { mensaje })
export const reject = (id: string, motivo: string, definitivo: boolean) => act(id, 'rechazar', { motivo, definitivo })
export const inactivate = (id: string, mensaje: string) => act(id, 'inactivar', { mensaje })
export const reactivate = (id: string) => act(id, 'reactivar')

/** Edición directa (RF-08). Las coordenadas no se envían: el backend tampoco las acepta (RF-12). */
export interface EditDraft {
  name: string
  phone: string
  whatsapp: string
  address: string
  description: string
  descriptionEn: string
  categoria: string | null
}
export const edit = (id: string, changes: Partial<EditDraft>) =>
  call<Request>(`${BASE}${id}/`, { method: 'PATCH', body: changes }).then(replace)

/** Casillas de verificación (no son un dictamen: no agregan historial). */
export const setChecks = (id: string, checks: { rut?: boolean; location?: boolean }) =>
  call<Request>(`${BASE}${id}/verificaciones/`, { method: 'PATCH', body: checks }).then(replace)

/** Borra todo y carga los datos ficticios. El backend solo lo permite con DEMO_RESET_ENABLED. */
export async function resetDemo() {
  list = await call<Request[]>('/api/v1/admin/demo/restablecer/', { method: 'POST', body: {} })
  emit()
}

// --- Sesión del guía ---
export interface User { email: string; name: string }
interface SessionResp { user: User | null; csrfToken: string }

export async function getSession(): Promise<User | null> {
  const r = await api<SessionResp>('/api/v1/auth/me/')
  setCsrfToken(r.csrfToken)
  return r.user
}

export async function login(email: string, password: string): Promise<User> {
  await getSession() // asegura la cookie y el token CSRF antes del POST
  const r = await api<SessionResp>('/api/v1/auth/login/', { method: 'POST', body: { email, password } })
  setCsrfToken(r.csrfToken) // Django cambia el token al iniciar sesión
  return r.user!
}

export async function logout() {
  try {
    const r = await api<SessionResp>('/api/v1/auth/logout/', { method: 'POST', body: {} })
    setCsrfToken(r.csrfToken)
  } finally {
    list = []
    emit()
  }
}
