import { useMemo, useState } from 'react'
import { STATUS_LABEL, STATUS_ORDER, type Request, type Status } from './data'
import { norm } from '../lib/search'

export const fmtDate = (iso: string) => new Date(iso).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' })

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`adm-badge ${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>
}

/** Bandeja: pestañas por estado (con contador), buscador y lista. Pendientes: la más antigua primero. */
export default function Inbox({ requests, selectedId, onSelect }: { requests: Request[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const [tab, setTab] = useState<Status>('PENDIENTE')
  const [q, setQ] = useState('')

  const counts = useMemo(() => {
    const c = {} as Record<Status, number>
    for (const s of STATUS_ORDER) c[s] = requests.filter((r) => r.status === s).length
    return c
  }, [requests])

  const nq = norm(q)
  const rows = useMemo(() => {
    const list = requests.filter((r) => (nq ? [r.name, r.code, r.rut, r.rubro, r.comuna].some((v) => norm(v).includes(nq)) : r.status === tab))
    const asc = tab === 'PENDIENTE' && !nq
    return [...list].sort((a, b) => (asc ? 1 : -1) * (a.createdAt.localeCompare(b.createdAt)))
  }, [requests, tab, nq])

  return (
    <section className="adm-inbox" aria-label="Solicitudes">
      <div className="adm-search">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, código, RUT o comuna" aria-label="Buscar solicitudes" />
        {q && <button type="button" className="adm-x" aria-label="Borrar búsqueda" onClick={() => setQ('')}>✕</button>}
      </div>

      <div className="adm-tabs" role="tablist" aria-label="Estado">
        {STATUS_ORDER.map((s) => (
          <button key={s} role="tab" aria-selected={!nq && tab === s} className={!nq && tab === s ? 'on' : ''} onClick={() => { setQ(''); setTab(s) }}>
            {STATUS_LABEL[s]}<span className={`adm-count${s === 'PENDIENTE' && counts[s] ? ' hot' : ''}`}>{counts[s]}</span>
          </button>
        ))}
      </div>

      {nq && <p className="adm-muted adm-small" style={{ padding: '0 4px' }}>{rows.length} resultado(s) en todos los estados</p>}

      <ul className="adm-list">
        {rows.map((r) => (
          <li key={r.id}>
            <button className={`adm-row${r.id === selectedId ? ' sel' : ''}`} onClick={() => onSelect(r.id)}>
              <span className="adm-row-top">
                <b>{r.name}</b>
                {nq && <StatusBadge status={r.status} />}
              </span>
              <span className="adm-row-sub">{r.rubro} · {r.comuna}</span>
              <span className="adm-row-sub">{r.code} · {fmtDate(r.createdAt)}</span>
            </button>
          </li>
        ))}
        {!rows.length && <li className="adm-empty">{nq ? 'No hay resultados.' : `No hay solicitudes ${STATUS_LABEL[tab].toLowerCase()}s.`}</li>}
      </ul>
    </section>
  )
}
