import { useState, type ReactNode } from 'react'
import { etiquetaRed } from '../lib/redes'
import { CATEGORIAS, categoriaLabel, territorialOk, type Request } from './data'
import {
  approve as apiApprove, edit as apiEdit, inactivate as apiInactivate, observe as apiObserve,
  reactivate as apiReactivate, reject as apiReject, setChecks, type EditDraft,
} from './store'
import { StatusBadge, fmtDate } from './Inbox'
import MapPin from './MapPin'

const SII_URL = 'https://zeus.sii.cl/cvc/stc/stc.html'
const clp = (n: number) => '$ ' + n.toLocaleString('es-CL')

type Panel = null | 'approve' | 'observe' | 'reject' | 'inactivate'

type Draft = Omit<EditDraft, 'categoria'> & { categoria: string }
const draftOf = (r: Request): Draft => ({
  name: r.name, phone: r.phone, whatsapp: r.whatsapp, address: r.address,
  description: r.description, descriptionEn: r.descriptionEn, categoria: r.categoria ?? '',
})
const LABELS: Record<keyof Draft, string> = {
  name: 'nombre', phone: 'teléfono', whatsapp: 'WhatsApp', address: 'dirección o referencia',
  description: 'descripción', descriptionEn: 'descripción en inglés', categoria: 'categoría',
}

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
  const [draft, setDraft] = useState<Draft>(() => draftOf(r))
  const [copied, setCopied] = useState(false)
  const [editErr, setEditErr] = useState('')
  const [cat, setCat] = useState(r.categoria ?? r.categoriaSugerida ?? '')
  const [busy, setBusy] = useState(false)
  const [actionErr, setActionErr] = useState('')

  const reviewable = r.status === 'PENDIENTE' || r.status === 'OBSERVADA'
  const terr = territorialOk(r)
  const canApprove = r.checks.rut && r.checks.location && terr
  const missing = [!r.checks.rut && 'revisar el RUT en el SII', !r.checks.location && 'validar la ubicación', !terr && 'la comuna está fuera del territorio'].filter(Boolean) as string[]

  const close = () => { setPanel(null); setMsg(''); setActionErr('') }
  const open = (p: Panel) => { setPanel(panel === p ? null : p); setMsg(''); setActionErr('') }

  /** Ejecuta una acción en la API; el backend vuelve a validar las reglas y registra la auditoría. */
  const run = async (fn: () => Promise<unknown>, after?: () => void) => {
    setBusy(true)
    setActionErr('')
    try {
      await fn()
      after?.()
    } catch (e) {
      setActionErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const approve = () => run(() => apiApprove(r.id, cat || null), close)
  const observe = () => run(() => apiObserve(r.id, msg.trim()), close)
  const reject = () => run(() => apiReject(r.id, msg.trim(), final), close)
  const inactivate = () => run(() => apiInactivate(r.id, msg.trim()), close)
  const reactivate = () => run(() => apiReactivate(r.id))
  const check = (k: 'rut' | 'location', v: boolean) => run(() => setChecks(r.id, k === 'rut' ? { rut: v } : { location: v }))

  const saveEdit = async () => {
    if (!draft.name.trim()) { setEditErr('El nombre del negocio no puede quedar vacío.'); return }
    const base = draftOf(r)
    const changed = (Object.keys(draft) as (keyof Draft)[]).filter((k) => draft[k] !== base[k])
    if (!changed.length) { setEditErr(''); setEdit(false); return }
    const changes: Partial<EditDraft> = {}
    for (const k of changed) {
      if (k === 'categoria') changes.categoria = draft.categoria || null
      else changes[k] = k === 'name' ? draft.name.trim() : draft[k]
    }
    setBusy(true)
    try {
      await apiEdit(r.id, changes)
      setEditErr('')
      setEdit(false)
    } catch (e) {
      setEditErr(`No se guardaron los cambios (${changed.map((k) => LABELS[k]).join(', ')}): ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  const copyRut = async () => {
    try { await navigator.clipboard.writeText(r.rut); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* sin permiso: se puede seleccionar a mano */ }
  }

  const canEdit = r.status !== 'RECHAZADA'
  const field = (key: Exclude<keyof Draft, 'categoria'>, label: string, area = false) => (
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
          {canEdit && !edit && <button className="adm-btn ghost" onClick={() => { setDraft(draftOf(r)); setEdit(true) }}>Editar datos</button>}
        </div>
      </header>

      {actionErr && <p className="adm-alert err" role="alert"><b>No se pudo completar la acción:</b> {actionErr}</p>}
      {r.corregida && r.status === 'PENDIENTE' && <p className="adm-alert warn"><b>Corregida por el solicitante:</b> revisa de nuevo el RUT y la ubicación; las verificaciones se reiniciaron. El detalle de lo que cambió está en el historial.</p>}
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
            {field('descriptionEn', 'Descripción en inglés (la que verán los visitantes en inglés)', true)}
            <label className="adm-field">
              <span>Categoría en el tótem</span>
              <select value={draft.categoria} onChange={(e) => setDraft({ ...draft, categoria: e.target.value })}>
                <option value="">Sin asignar</option>
                {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </label>
            <p className="adm-note">Las coordenadas no se editan aquí. Si el pin está mal, usa «Observar» para pedir el ajuste.</p>
            {editErr && <p className="adm-alert err" role="alert">{editErr}</p>}
            <div className="adm-actions">
              <button className="adm-btn primary" disabled={busy} onClick={saveEdit}>Guardar cambios</button>
              <button className="adm-btn ghost" onClick={() => { setEdit(false); setEditErr('') }}>Cancelar</button>
            </div>
          </div>
        </Card>
      )}

      <div className="adm-grid">
        <Card title="Negocio">
          <dl>
            <Row k="Rubro">{r.rubro}</Row>
            <Row k="Categoría en el tótem">{r.categoria ? categoriaLabel(r.categoria) : <span className="adm-muted">Se asigna al aprobar</span>}</Row>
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
            {([['ig', 'Instagram'], ['fb', 'Facebook'], ['web', 'Sitio web']] as const).map(([k, nombre]) => (
              <Row key={k} k={nombre}>
                {r.links?.[k] ? <a href={r.links[k]} target="_blank" rel="noopener noreferrer">{etiquetaRed(k, r.links[k]!)}</a> : '—'}
              </Row>
            ))}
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

      {r.offers.some((o) => o.photos?.length) && (
        <Card title="Fotografías">
          <div className="adm-fotos">
            {r.offers.flatMap((o) => (o.photos ?? []).map((f) => (
              <a key={f.id} href={f.url} target="_blank" rel="noopener noreferrer">
                <img src={f.url} alt={f.name} />
                <span>{o.name}</span>
              </a>
            )))}
          </div>
        </Card>
      )}

      <div className="adm-grid">
        <Card title="Horarios">
          {r.hours ? <p>{r.hours.days}, {r.hours.from}–{r.hours.to}.{r.hours.byReservation ? ' Atención previa reserva.' : ''}</p> : <p className="adm-muted">No indicó horarios (se mostrará «Atención previa reserva»).</p>}
        </Card>
        <Card title="Descripción">
          <p className={r.description ? '' : 'adm-muted'}>{r.description || 'Sin descripción.'}</p>
          <p className={r.descriptionEn ? '' : 'adm-muted'} lang="en"><b>EN:</b> {r.descriptionEn || 'Sin traducción: en inglés se mostrará el texto en español.'}</p>
        </Card>
      </div>

      <Card title="Ubicación">
        <dl>
          <Row k="Referencia escrita">{r.address}</Row>
          <Row k="Comuna">{r.comuna}</Row>
          <Row k="Coordenadas">
            {r.lat !== null && r.lng !== null
              ? <>{r.lat.toFixed(6)}, {r.lng.toFixed(6)} <span className="adm-muted">({(r.locationSourceLabel ?? 'Confirmada por quien registra').toLowerCase()})</span></>
              : <span className="adm-muted">Sin ubicar: no se encontró la dirección. No se puede publicar sin coordenadas.</span>}
          </Row>
          {r.locationDetail && <Row k="Origen del punto">{r.locationDetail}</Row>}
          {r.catalogRef && <Row k="Catálogo oficial">{r.catalogRef}</Row>}
        </dl>
        {r.lat !== null && r.lng !== null && <MapPin key={r.id} lat={r.lat} lng={r.lng} label={r.name} />}
        {r.locationSource === 'geocodificada' && <p className="adm-alert warn"><b>Ubicación aproximada:</b> el punto se buscó a partir de la dirección escrita. Compáralo con la referencia antes de validar la ubicación.</p>}
        <p className="adm-note">Compara el pin con la referencia escrita y con las calles y lugares cercanos.</p>
      </Card>

      {reviewable && (
        <Card title="Dictamen">
          <div className="adm-checks">
            <label className="adm-check"><input type="checkbox" checked={r.checks.rut} disabled={busy} onChange={(e) => check('rut', e.target.checked)} /><span>Revisé el RUT en el portal del SII y corresponde a un negocio formalizado.</span></label>
            <label className="adm-check"><input type="checkbox" checked={r.checks.location} disabled={busy} onChange={(e) => check('location', e.target.checked)} /><span>La ubicación es coherente con la referencia y está dentro de la comuna.</span></label>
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
              <label className="adm-field">
                <span>Categoría con que aparecerá en el tótem</span>
                <select value={cat} onChange={(e) => setCat(e.target.value)}>
                  <option value="">Elige una categoría</option>
                  {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </label>
              <div className="adm-actions"><button className="adm-btn primary" disabled={busy || !cat} onClick={approve}>Sí, publicar</button><button className="adm-btn ghost" onClick={close}>Cancelar</button></div>
            </div>
          )}
          {panel === 'observe' && (
            <div className="adm-confirm">
              <label className="adm-field"><span>¿Qué debe corregir el solicitante? Se le enviará por correo.</span>
                <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ej.: El pin está sobre el río; confirma el punto en tierra." />
              </label>
              <div className="adm-actions"><button className="adm-btn warn" disabled={busy || msg.trim().length < 10} onClick={observe}>Enviar observación</button><button className="adm-btn ghost" onClick={close}>Cancelar</button></div>
            </div>
          )}
          {panel === 'reject' && (
            <div className="adm-confirm">
              <label className="adm-field"><span>Motivo del rechazo (obligatorio)</span>
                <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Explica por qué se rechaza." />
              </label>
              <label className="adm-check"><input type="checkbox" checked={final} onChange={(e) => setFinal(e.target.checked)} /><span>Rechazo definitivo por causa territorial: sin derecho a reenvío.</span></label>
              <div className="adm-actions"><button className="adm-btn danger" disabled={busy || msg.trim().length < 5} onClick={reject}>Confirmar rechazo</button><button className="adm-btn ghost" onClick={close}>Cancelar</button></div>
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
              <div className="adm-actions"><button className="adm-btn warn" disabled={busy} onClick={inactivate}>Confirmar inactivación</button><button className="adm-btn ghost" onClick={close}>Cancelar</button></div>
            </div>
          )}
        </Card>
      )}

      {r.status === 'INACTIVA' && (
        <Card title="Ficha inactiva">
          <p className="adm-muted">No se ve en el tótem. Se puede reactivar cuando corresponda.</p>
          <div className="adm-decide"><button className="adm-btn primary" disabled={busy} onClick={reactivate}>Reactivar y publicar</button></div>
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
