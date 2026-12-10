import { ShieldAlert } from 'lucide-react'
import type { AntivirusFlag } from '@shared/types'
import { api } from '../lib/api'
import { useApp, type ConfirmOptions } from '../lib/context'

/**
 * Aviso de antivirus de una recomp (catalog/antivirus.md): qué antivirus la marcó, en qué versión y dónde
 * verlo. Solo avisa: instalarla, o seguir usándola, lo decide el usuario. «Ver el aviso» es un botón para
 * que también se llegue con el mando.
 *
 * - `hero`: en la portada de la biblioteca;
 * - `flat`: dentro de una ficha o de un diálogo;
 * - `bp`: en la portada de big picture, con el motivo en dos líneas como mucho (entero, en la ficha).
 */
export function AntivirusNotice({ flag, installed, variant = 'hero' }: { flag: AntivirusFlag; installed?: boolean; variant?: 'hero' | 'flat' | 'bp' }) {
  const { run } = useApp()
  const decide = installed ? 'decides tú si la sigues usando' : 'decides tú si la instalas'
  const url = flag.url
  const open = url ? () => void run(() => api.openUrl(url)) : undefined
  if (variant === 'bp')
    return (
      <div className="bp-needs bp-needs--antivirus" role="note">
        <ShieldAlert size={18} />
        <span>
          <span className="bp-needs__text">
            <b>Aviso de antivirus.</b> {flag.reason}
          </span>
          <small>Es un aviso, no un bloqueo: {decide}.</small>
        </span>
        {open && (
          <button type="button" className="btn btn--small bp-needs__action" onClick={open}>
            Ver el aviso
          </button>
        )}
      </div>
    )
  return (
    <div className={`needs needs--antivirus${variant === 'flat' ? ' needs--flat' : ''}`} role="note">
      <ShieldAlert size={18} />
      <div>
        <span className="needs__text">
          <b>Aviso de antivirus.</b> {flag.reason}
        </span>
        <small>Es un aviso, no un bloqueo: {decide}.</small>
      </div>
      {open && (
        <button type="button" className="btn btn--small btn--ghost needs__action" onClick={open}>
          Ver el aviso
        </button>
      )}
    </div>
  )
}

/** La marca de las carátulas (biblioteca y Descubrir): el motivo va en la portada o en la ficha. */
export function AntivirusBadge({ size = 12 }: { size?: number }) {
  return (
    <span className="tile__badge tile__badge--antivirus" title="Aviso de antivirus">
      <ShieldAlert size={size} />
    </span>
  )
}

/**
 * Un aviso ya visto (aceptado al instalar, o contado al abrir) no se vuelve a contar hasta que cambia de fecha.
 * Se guarda en este PC, por juego.
 */
const seenKey = (id: string): string => `rl:antivirus:${id}`
export const antivirusSeen = (id: string, flag: AntivirusFlag): boolean => localStorage.getItem(seenKey(id)) === flag.date
export const markAntivirusSeen = (id: string, flag: AntivirusFlag): void => localStorage.setItem(seenKey(id), flag.date)

/** Lo que se pregunta antes de instalar una recomp con aviso de antivirus. */
export function antivirusConfirm(name: string, flag: AntivirusFlag): ConfirmOptions {
  return {
    title: `${name} tiene un aviso de antivirus`,
    body: `${flag.reason} Es solo un aviso: si te fías del proyecto, puedes instalarla igualmente.`,
    confirmLabel: 'Instalar igualmente',
    danger: true
  }
}
