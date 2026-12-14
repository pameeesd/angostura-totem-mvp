import type { Channel } from '../data/places'
import { useI18n } from '../i18n'
import { etiquetaRed } from '../lib/redes'
import './ChannelIcons.css'

export const ICONS: Record<Channel, string> = {
  tel: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  wsp: '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"/><path d="M9 9.5c.3 1.9 2.6 4.2 4.5 4.5l1-1.2 1.8.8"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>',
  fb: '<path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V9H6.5v3.5H9V21h3.5v-8.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
}

export function Icon({ canal }: { canal: Channel }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[canal] }} />
  )
}

/**
 * Canales de contacto publicados, cada uno con su ícono y su nombre al lado: el usuario del negocio en la red
 * (@tienda) si lo informó, o el nombre de la red. Si no hay ninguno, «Sin contacto publicado».
 */
export default function ChannelIcons({ redes, links }: { redes: Channel[]; links?: Partial<Record<'ig' | 'fb' | 'web', string>> }) {
  const { t } = useI18n()
  return (
    <div className="picons">
      {redes.length ? (
        redes.map((r) => {
          const url = r === 'ig' || r === 'fb' || r === 'web' ? links?.[r] : undefined
          return (
            <span key={r} className="picon">
              <i><Icon canal={r} /></i>
              <b>{url && (r === 'ig' || r === 'fb' || r === 'web') ? etiquetaRed(r, url) : t(r)}</b>
            </span>
          )
        })
      ) : (
        <em>{t('noRedes')}</em>
      )}
    </div>
  )
}
