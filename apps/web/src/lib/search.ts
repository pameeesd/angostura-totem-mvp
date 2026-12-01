import type { Place } from '../data/places'

/** Minúsculas y sin tildes: la búsqueda las ignora. */
export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Busca por nombre, categoría (en el idioma activo), dirección o comuna. `q` ya viene normalizado. */
export const matches = (p: Place, q: string, catLabel: string) =>
  !q || [p.name, catLabel, p.dir, p.comuna].some((v) => norm(v).includes(q))
