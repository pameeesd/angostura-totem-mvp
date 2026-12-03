import { useRef, useState } from 'react'
import { useReg } from '../ctx'
import { FotoIlegible, subirFoto } from '../services'
import type { Photo } from '../types'

const MAX_PHOTOS = 5
const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

/**
 * Fotografías opcionales de una oferta: arrastrar y soltar o seleccionar archivos. Cada una se sube al elegirla.
 * `onChange` recibe una función porque la subida termina después y no debe pisar lo que se escribió mientras.
 */
export default function PhotoPicker({ photos, onChange }: { photos: Photo[]; onChange: (cambio: (p: Photo[]) => Photo[]) => void }) {
  const { t } = useReg()
  const input = useRef<HTMLInputElement>(null)
  const replaceId = useRef<string | null>(null)
  const [over, setOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)

  const take = async (files: FileList | File[]) => {
    const list = Array.from(files)
    if (!list.length) return
    setError(null)
    const replacing = replaceId.current
    replaceId.current = null
    let valid: File[] = []
    for (const f of list) {
      if (!TYPES.includes(f.type)) { setError(t('photoBadType')); continue }
      if (f.size > MAX_BYTES) { setError(t('photoTooBig')); continue }
      valid.push(f)
    }
    const libres = MAX_PHOTOS - photos.length + (replacing ? 1 : 0)
    if (valid.length > libres) { setError(t('photoMax')); valid = valid.slice(0, libres) }
    if (!valid.length) return
    setLoading(true)
    const subidas: Photo[] = []
    for (const f of valid) {
      try {
        subidas.push(await subirFoto(f))
      } catch (e) {
        setError(t(e instanceof FotoIlegible ? 'photoBadType' : 'photoUploadError'))
      }
    }
    if (subidas.length) {
      onChange((actuales) => [...actuales.filter((p) => p.id !== replacing), ...subidas].slice(0, MAX_PHOTOS))
    }
    setLoading(false)
  }

  const pick = (replace: string | null = null) => {
    replaceId.current = replace
    input.current?.click()
  }
  const remove = (id: string) => onChange((actuales) => actuales.filter((p) => p.id !== id))

  return (
    <div className="photos">
      <p className="field-label">{t('photosLabel')}</p>
      <input ref={input} type="file" accept={TYPES.join(',')} multiple hidden onChange={(e) => { if (e.target.files) take(e.target.files); e.target.value = '' }} />

      {photos.length === 0 && !loading && (
        <div
          className={`drop${over ? ' over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true) }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}
        >
          <strong>{t('dropHere')}</strong>
          <button type="button" className="chip-btn" onClick={() => pick()}>{t('pickFiles')}</button>
          <span className="small">{t('orPick')}</span>
        </div>
      )}

      {loading && <div className="loading-row" role="status"><span className="spin" />{t('photoLoading')}</div>}

      {photos.length > 0 && (
        <div className="thumbs">
          {photos.map((p) => (
            <div key={p.id}>
              <div className="thumb">
                <img className="pic" src={p.url} alt="" />
                <div className="thumb-info">
                  <b>{p.name}</b>
                  <div className="thumb-actions">
                    <button type="button" className="chip-btn" onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? t('hidePhoto') : t('viewPhoto')}</button>
                    <button type="button" className="chip-btn" onClick={() => pick(p.id)}>{t('replace')}</button>
                    <button type="button" className="chip-btn" onClick={() => remove(p.id)}>{t('remove')}</button>
                  </div>
                </div>
              </div>
              {open === p.id && <img className="photo-big" src={p.url} alt={p.name} style={{ marginTop: 12 }} />}
            </div>
          ))}
          <p className="small">{photos.length === 1 ? t('photoCount', { n: 1 }) : t('photoCountN', { n: photos.length })}</p>
          {photos.length < MAX_PHOTOS && <button type="button" className="chip-btn" style={{ alignSelf: 'flex-start' }} onClick={() => pick()}>{t('addMorePhotos')}</button>}
        </div>
      )}

      {error && <p className="field-msg err" role="alert">{error}</p>}
      <p className="small">{t('noPhotosOk')}</p>
      {photos.length > 0 && <p className="small" style={{ fontSize: 11 }}>{t('photoDemo')}</p>}
    </div>
  )
}
