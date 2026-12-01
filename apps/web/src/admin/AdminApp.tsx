import { useState } from 'react'
import './admin.css'
import marca from '../assets/registro/marca.png'
import Login from './Login'
import Inbox from './Inbox'
import Detail from './Detail'
import { getSession, resetDemo, setSession, useRequests } from './store'

/** Panel de administración del guía turístico (RF-07 a RF-09): bandeja de solicitudes + detalle y dictamen. */
export default function AdminApp() {
  const [user, setUser] = useState<string | null>(getSession)
  const requests = useRequests()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  if (!user) return <Login onLogin={(e) => { setSession(e); setUser(e) }} />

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
          <span className="adm-user" title={user}>{user}</span>
          <button className="adm-btn ghost" onClick={() => { if (confirm('Se restablecerán los datos de demostración. ¿Continuar?')) { resetDemo(); setSelectedId(null) } }}>Restablecer demo</button>
          <button className="adm-btn ghost" onClick={() => { setSession(null); setUser(null); setSelectedId(null) }}>Salir</button>
        </div>
      </header>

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
