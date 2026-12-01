import { CATS, pinUrl, type CatId } from '../data/categories'
import { useI18n } from '../i18n'
import './CategoryChips.css'

/** Filtros por categoría: ícono + texto (nunca solo color). El activo crece y pasa a fondo blanco. */
export default function CategoryChips({ active, onSelect }: { active: CatId; onSelect: (c: CatId) => void }) {
  const { t } = useI18n()
  return (
    <div className="chips" role="group" aria-label={t('filters')}>
      {CATS.map((c) => (
        <button key={c.id} className={`chip${c.id === active ? ' active' : ''}`} aria-pressed={c.id === active} onClick={() => onSelect(c.id)}>
          <svg className="ico" viewBox={`0 0 360 ${c.h}`} aria-hidden="true">
            <image href={pinUrl(c)} width="360" height={c.h} />
          </svg>
          {t(c.id)}
        </button>
      ))}
    </div>
  )
}
