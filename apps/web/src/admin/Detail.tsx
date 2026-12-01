import { useState, type ReactNode } from 'react'
import { territorialOk, type Request } from './data'
import { patchRequest, updateRequest } from './store'
import { StatusBadge, fmtDate } from './Inbox'
import MapPin from './MapPin'

const GUIDE = 'Guía (demostración)'
const SII_URL = 'https://zeus.sii.cl/cvc/stc/stc.html'
const clp = (n: number) => '$ ' + n.toLocaleString('es-CL')

type Panel = null | 'approve' | 'observe' | 'reject' | 'inactivate'

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="adm-card">
      <div className="adm-card-head"><h3>{title}</h3>{action}</div>
      {children}
    </section>
  )
}

const Row = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="adm-kv"><dt>{k}</dt><dd>{children}</dd></div>
)

/** Detalle de una solicitud: datos, ubicación, verificaciones y dictamen (aprobar / observar / rechazar). */
export default function Detail({ r, onBack }: { r: Request; onBack: () => void }) {
  const [panel, setPanel] = useState<Panel>(null)
  const [msg, setMsg] = useState('')
  const [final, setFinal] = useState(!territorialOk(r))
  const [edit, setEdit] = useState(false)
  const [draft, setDraft] = useState({ name: r.name, phone: r.phone, whatsapp: r.whatsapp, address: r.address, description: r.description })
  const [copied, setCopied] = useState(false)
  const [editErr, setEditErr] = useState('')

  const reviewable = r.status === 'PENDIENTE' || r.status === 'OBSERVADA'
  const terr = territorialOk(r)
  const canApprove = r.checks.rut && r.checks.location && terr
  const missing = [!r.checks.rut && 'revisar el RUT en el SII', !r.checks.location && 'validar la ubicación', !terr && 'la comuna está fuera del territorio'].filter(Boolean) as string[]

  const close = () => { setPanel(null); setMsg('') }
  const open = (p: Panel) => { setPanel(panel === p ? null : p); setMsg('') }

  const approve = () => { updateRequest(r.id, GUIDE, 'Aprobada y publicada', 'RUT revisado en el SII y ubicación validada.', (x) => ({ ...x, status: 'PUBLICADA', observation: undefined })); close() }
  const observe = () => {
    const m = msg.trim()
    updateRequest(r.id, GUIDE, 'Observada', `${m} Correo enviado al solicitante (simulado).`, (x) => ({ ...x, status: 'OBSERVADA', observation: m }))
    close()
  }
  const reject = () => {
    const m = msg.trim()
    updateRequest(r.id, GUIDE, final ? 'Rechazada (definitivo)' : 'Rechazada', `${m}${final ? ' Sin derecho a reenvío.' : ''}`, (x) => ({ ...x, status: 'RECHAZADA', rejection: { reason: m, final } }))
    close()
  }
  const inactivate = () => {
    updateRequest(r.id, GUIDE, 'Inactivada', `${msg.trim() || 'Sin motivo indicado.'} La ficha y su historial se conservan.`, (x) => ({ ...x, status: 'INACTIVA' }))
    close()
  }
  const reactivate = () => updateRequest(r.id, GUIDE, 'Reactivada', 'La ficha vuelve a estar publicada.', (x) => ({ ...x, status: 'PUBLICADA' }))

  const saveEdit = () => {
    if (!draft.name.trim()) { setEditErr('El nombre del negocio no puede quedar vacío.'); return }
    const labels: Record<string, string> = { name: 'nombre', phone: 'teléfono', whatsapp: 'WhatsApp', address: 'dirección o referencia', description: 'descripción' }
    const changed = (Object.keys(draft) as (keyof typeof draft)[]).filter((k) => draft[k] !== r[k]).map((k) => labels[k])
    if (changed.length) updateRequest(r.id, GUIDE, 'Edición directa', `Campos modificados: ${changed.join(', ')}. Las coordenadas no se modificaron.`, (x) => ({ ...x, ...draft, name: draft.name.trim() }))
    setEditErr('')
    setEdit(false)
  }

  const copyRut = async () => {
    try { await navigator.clipboard.writeText(r.rut); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* sin permiso: se puede seleccionar a mano */ }
  }

  const canEdit = r.status !== 'RECHAZADA'
  const field = (key: keyof typeof draft, label: string, area = false) => (
    <label className="adm-field">
      <span>{label}</span>
      {area
        ? <textarea rows={4} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
        : <input value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />}
    </label>
  )

  return (
    <article className="adm-detail">
      <button className="adm-back" onClick={onBack}>← Volver a la bandeja</button>

      <header className="adm-detail-head">
        <div>
          <h2>{r.name}</h2>
          <p className="adm-muted">{r.code} · recibida el {fmtDate(r.createdAt)}</p>
        </div>
        <div className="adm-head-actions">
          <StatusBadge status={r.status} />
          {canEdit && !edit && <button className="adm-btn ghost" onClick={() => { setDraft({ name: r.name, phone: r.phone, whatsapp: r.whatsapp, address: r.address, description: r.description }); setEdit(true) }}>Editar datos</button>}
        </div>
      </header>

      {r.status === 'OBSERVADA' && r.observation && <p className="adm-alert warn"><b>Observación enviada:</b> {r.observation}</p>}
      {r.status === 'RECHAZADA' && r.rejection && <p className="adm-alert err"><b>Rechazada{r.rejection.final ? ' (definitivo, sin reenvío)' : ''}:</b> {r.rejection.reason}</p>}
      {!terr && r.status !== 'RECHAZADA' && <p className="adm-alert err"><b>Fuera del territorio:</b> la comuna «{r.comuna}» no es Santa Bárbara ni Quilaco. Solo se puede rechazar (RN-03).</p>}

      {edit && (
        <Card title="Edición directa">
          <div className="adm-form">
            {field('name', 'Nombre del negocio')}
            {field('phone', 'Teléfono público')}
            {field('whatsapp', 'WhatsApp público')}
            {field('address', 'Dirección o referencia rural')}
            {field('description', 'Descripción', true)}
            <p className="adm-note">Las coordenadas no se editan aquí. Si el pin está mal, usa «Observar» para pedir el ajuste.</p>
            {editErr && <p className="adm-alert err" role="alert">{editErr}</p>}
            <div className="adm-actions">
              <button className="adm-btn primary" onClick={saveEdit}>Guardar cambios</button>
              <button className="adm-btn ghost" onClick={() => { setEdit(false); setEditErr('') }}>Cancelar</button>
            </div>
          </div>
        </Card>
      )}

      <div className="adm-grid">
        <Card title="Negocio">
          <dl>
            <Row k="Rubro">{r.rubro}</Row>
            <Row k="RUT">
              <span className="adm-rut">{r.rut}</span>
              <span className="adm-inline">
                <button className="adm-link" onClick={copyRut}>{copied ? '¡Copiado!' : 'Copiar'}</button>
                <a className="adm-link" href={SII_URL} target="_blank" rel="noopener noreferrer">Verificar en el SII ↗</a>
              </span>
            </Row>
          </dl>
        </Card>

        <Card title="Contacto">
          <dl>
            <Row k="Correo (privado)">{r.email}</Row>
            <Row k="Teléfono">{r.phone || '—'}</Row>
            <Row k="WhatsApp">{r.whatsapp || '—'}</Row>
          </dl>
        </Card>
      </div>

      <Card title={`Oferta · ${r.offers.length} elementos`}>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Nombre</th><th>Tipo</th><th>Precio (CLP)</th><th>Duración</th></tr></thead>
            <tbody>
              {r.offers.map((o) => <tr key={o.id}><td>{o.name}</td><td>{o.kind}</td><td>{clp(o.price)}</td><td>{o.duration ?? '—'}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="adm-grid">
        <Card title="Horarios">
          {r.hours ? <p>{r.hours.days}, {r.hours.from}–{r.hours.to}.{r.hours.byReservation ? ' Atención previa reserva.' : ''}</p> : <p className="adm-muted">No indicó horarios (se mostrará «Atención previa reserva»).</p>}
        </Card>
        <Card title="Descripción">
          <p className={r.description ? '' : 'adm-muted'}>{r.description || 'Sin descripción.'}</p>
        </Card>
      </div>

      <Card title="Ubicación">
        <dl>
          <Row k="Referencia escrita">{r.address}</Row>
          <Row k="Comuna">{r.comuna}</Row>
          <Row k="Coordenadas">{r.lat.toFixed(6)}, {r.lng.toFixed(6)} <span className="adm-muted">(confirmadas por quien registra)</span></Row>
        </dl>
        <MapPin key={r.id} lat={r.lat} lng={r.lng} label={r.name} />
        <p className="adm-note">Compara el pin con la referencia escrita y con las calles y lugares cercanos.</p>
      </Card>

      {reviewable && (
        <Card title="Dictamen">
          <div className="adm-checks">
            <label className="adm-check"><input type="checkbox" checked={r.checks.rut} onChange={(e) => patchRequest(r.id, (x) => ({ ...x, checks: { ...x.checks, rut: e.target.checked } }))} /><span>Revisé el RUT en el portal del SII y corresponde a un negocio formalizado.</span></label>
            <label className="adm-check"><input type="checkbox" checked={r.checks.location} onChange={(e) => patchRequest(r.id, (x) => ({ ...x, checks: { ...x.checks, location: e.target.checked } }))} /><span>La ubicación es coherente con la referencia y está dentro de la comuna.</span></label>
          </div>

          <div className="adm-decide">
            <button className="adm-btn primary" disabled={!canApprove} onClick={() => open('approve')} aria-expanded={panel === 'approve'}>Aprobar y publicar</button>
            <button className="adm-btn warn" disabled={!terr} onClick={() => open('observe')} aria-expanded={panel === 'observe'}>Observar</button>
            <button className="adm-btn danger" onClick={() => open('reject')} aria-expanded={panel === 'reject'}>Rechazar</button>
          </div>
          {!canApprove && <p className="adm-note">Para aprobar falta: {missing.join(', ')}.</p>}

          {panel === 'approve' && (
            <div className="adm-confirm">
              <p><b>¿Publicar «{r.name}»?</b> Aparecerá en el mapa, el catálogo y el asistente del tótem.</p>
              <div className="adm-actions"><button className="adm-btn primary" onClick={approve}>Sí, publicar</button><button className="adm-btn ghost" onClick={close}>Cancelar</button></div>
            </div>
          )}
          {panel === 'observe' && (
            <div className="adm-confirm">
              <label className="adm-field"><span>¿Qué debe corregir el solicitante? Se le enviará por correo.</span>
                <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ej.: El pin está sobre el río; confirma el punto en tierra." />
              </label>
              <div className="adm-actions"><button className="adm-btn warn" disabled={msg.trim().length < 10} onClick={observe}>Enviar observación</button><button className="adm-btn ghost" onClick={close}>Cancelar</button></div>
            </div>
          )}
          {panel === 'reject' && (
            <div className="adm-confirm">
              <label className="adm-field"><span>Motivo del rechazo (obligatorio)</span>
                <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Explica por qué se rechaza." />
              </label>
              <label className="adm-check"><input type="checkbox" checked={final} onChange={(e) => setFinal(e.target.checked)} /><span>Rechazo definitivo por causa territorial: sin derecho a reenvío.</span></label>
              <div className="adm-actions"><button className="adm-btn danger" disabled={msg.trim().length < 5} onClick={reject}>Confirmar rechazo</button><button className="adm-btn ghost" onClick={close}>Cancelar</button></div>
            </div>
          )}
        </Card>
      )}

      {r.status === 'PUBLICADA' && (
        <Card title="Ficha publicada">
          <p className="adm-muted">Visible en el tótem. Inactivarla la retira de inmediato del mapa y del catálogo, y conserva la ficha y su historial.</p>
          <div className="adm-decide"><button className="adm-btn warn" onClick={() => open('inactivate')} aria-expanded={panel === 'inactivate'}>Inactivar ficha</button></div>
          {panel === 'inactivate' && (
            <div className="adm-confirm">
              <label className="adm-field"><span>Motivo (opcional)</span><textarea rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} /></label>
              <div className="adm-actions"><button className="adm-btn warn" onClick={inactivate}>Confirmar inactivación</button><button className="adm-btn ghost" onClick={close}>Cancelar</button></div>
            </div>
          )}
        </Card>
      )}

      {r.status === 'INACTIVA' && (
        <Card title="Ficha inactiva">
          <p className="adm-muted">No se ve en el tótem. Se puede reactivar cuando corresponda.</p>
          <div className="adm-decide"><button className="adm-btn primary" onClick={reactivate}>Reactivar y publicar</button></div>
        </Card>
      )}

      <Card title="Historial">
        <ol className="adm-audit">
          {[...r.audit].reverse().map((a, i) => (
            <li key={i}><b>{a.action}</b><span className="adm-muted"> · {fmtDate(a.at)} · {a.by}</span>{a.detail && <p>{a.detail}</p>}</li>
          ))}
        </ol>
      </Card>
    </article>
  )
}
