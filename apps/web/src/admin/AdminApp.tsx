import { useEffect, useState } from 'react'
import './admin.css'
import marca from '../assets/registro/marca.png'
import Login from './Login'
import Inbox from './Inbox'
import Detail from './Detail'
import { getSession, logout, refresh, resetDemo, setOnSessionLost, useRequests, type User } from './store'

/** Panel de administración del guía turístico (RF-07 a RF-09): bandeja de solicitudes + detalle y dictamen. */
export default function AdminApp() {
  /** undefined = comprobando la sesión con la API */
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [notice, setNotice] = useState<string | null>(null)
  const requests = useRequests()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    setOnSessionLost(() => { setUser(null); setNotice('Tu sesión expiró. Vuelve a ingresar.') })
    getSession()
      .then(setUser)
      .catch((e: Error) => { setUser(null); setNotice(e.message) })
  }, [])

  useEffect(() => {
    if (user) refresh().catch((e: Error) => setNotice(e.message))
  }, [user])

  if (user === undefined) return <main className="adm-login"><p className="adm-muted">Cargando…</p></main>
  if (!user) return <Login notice={notice} onLogin={(u) => { setNotice(null); setUser(u) }} />

  const doReset = async () => {
    if (!confirm('Se borrarán TODAS las fichas y se cargarán los datos de demostración. ¿Continuar?')) return
    try {
      await resetDemo()
      setSelectedId(null)
    } catch (e) {
      alert(`No se pudo restablecer: ${(e as Error).message}`)
    }
  }
  const doLogout = async () => {
    await logout().catch(() => {})
    setUser(null)
    setSelectedId(null)
  }

  const selected = requests.find((r) => r.id === selectedId) ?? null
  const pending = requests.filter((r) => r.status === 'PENDIENTE').length

  return (
    <div className={`adm${selected ? ' has-sel' : ''}`}>
      <header className="adm-top">
        <img src={marca} alt="Angostura del Biobío" className="adm-logo" />
        <div className="adm-top-title">
          <b>Panel del guía</b>
          <span className="adm-muted">{pending} solicitud{pending === 1 ? '' : 'es'} pendiente{pending === 1 ? '' : 's'}</span>
        </div>
        <div className="adm-top-right">
          <span className="adm-user" title={user.email}>{user.name}</span>
          <button className="adm-btn ghost" onClick={doReset}>Restablecer demo</button>
          <button className="adm-btn ghost" onClick={doLogout}>Salir</button>
        </div>
      </header>

      {notice && <p className="adm-alert err" role="alert">{notice}</p>}
      <div className="adm-body">
        <aside className="adm-left"><Inbox requests={requests} selectedId={selectedId} onSelect={setSelectedId} /></aside>
        <main className="adm-right">
          {selected
            ? <Detail key={selected.id} r={selected} onBack={() => setSelectedId(null)} />
            : <div className="adm-placeholder"><p>Elige una solicitud de la lista para revisarla.</p></div>}
        </main>
      </div>
    </div>
  )
}
