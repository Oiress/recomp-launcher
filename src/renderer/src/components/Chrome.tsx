import { CircleAlert, CircleArrowUp, CircleCheck, Cloud, Compass, Gamepad2, Info, MonitorPlay, RefreshCw, Settings2, Smartphone, UserRound, X, type LucideIcon } from 'lucide-react'
import type { AppState, PlatformInfo } from '@shared/types'
import { artUrl } from '../lib/art'
import { launcherUpdateLabel } from './LauncherUpdate'
import type { ViewId } from '../lib/context'
import type { Toast } from '../lib/useLauncher'

export function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <div className="ambient__glow ambient__glow--a" />
      <div className="ambient__glow ambient__glow--b" />
      <div className="ambient__glow ambient__glow--c" />
      <div className="ambient__dots" />
    </div>
  )
}

/**
 * La barra de arriba: a la izquierda, el nombre; en el centro, las secciones; a la derecha, buscar versiones
 * nuevas, tu cuenta y big picture (y la versión nueva del launcher, si la hay). Por lo demás, sirve para mover
 * la ventana.
 */
export function TopBar({
  state,
  view,
  onView,
  refreshing,
  onRefresh,
  onAccount,
  onLauncherUpdate,
  onBigPicture
}: {
  state: AppState
  view: ViewId
  onView: (v: ViewId) => void
  refreshing: boolean
  onRefresh: () => void
  onAccount: () => void
  onLauncherUpdate: () => void
  onBigPicture: () => void
}) {
  const gh = state.github
  const lu = state.launcherUpdate
  return (
    <header className="topbar">
      <div className="topbar__side">
        <div className="wordmark">
          <span className="wordmark__re">Recomp</span>
          <span>Launcher</span>
          <span className="wordmark__sub">v{state.version}</span>
        </div>
      </div>
      <nav className="topnav" aria-label="Secciones">
        {sectionsFor(state.platform?.os).map(({ id, label, Icon }) => (
          <button key={id} type="button" className={view === id ? 'topnav__btn is-active' : 'topnav__btn'} title={label} aria-label={label} aria-current={view === id ? 'page' : undefined} onClick={() => onView(id)}>
            <Icon size={17} strokeWidth={2.2} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="topbar__side topbar__side--end">
        {lu && (
          <button
            type="button"
            className={lu.state === 'error' ? 'chip chip--update is-error' : 'chip chip--update'}
            onClick={onLauncherUpdate}
            title={`Versión nueva del launcher: la ${lu.version} (tienes la ${lu.current})`}
          >
            <CircleArrowUp size={14} />
            {launcherUpdateLabel(lu)}
          </button>
        )}
        <button type="button" className="chip chip--icon" onClick={onRefresh} disabled={refreshing} title={refreshing ? 'Buscando versiones nuevas…' : 'Buscar versiones nuevas de tus juegos'} aria-label="Buscar versiones nuevas de tus juegos">
          <RefreshCw size={15} className={refreshing ? 'spin' : undefined} />
        </button>
        <button type="button" className={gh.connected ? 'chip chip--fold' : 'chip chip--fold chip--connect'} onClick={onAccount} title={gh.connected ? `${gh.login}: tu cuenta y la nube` : 'Conecta tu cuenta de GitHub'}>
          {gh.connected && gh.avatarUrl ? <img className="chip__avatar" src={artUrl(gh.avatarUrl)} alt="" /> : <UserRound size={15} />}
          <span className="chip__label">{gh.connected ? gh.login : 'Conectar GitHub'}</span>
          {gh.connected && state.cloud.enabled && <Cloud size={14} aria-label="Nube activada" />}
        </button>
        <button type="button" className="chip chip--fold" onClick={onBigPicture} title="Big picture: la interfaz para la tele y el mando (también con el botón Vista o Guía del mando)" aria-label="Big picture">
          <MonitorPlay size={15} />
          <span className="chip__label">Big picture</span>
        </button>
      </div>
    </header>
  )
}

/** Las secciones, en su orden. Big picture usa las mismas, con sus mismos nombres. */
const SECTIONS: { id: ViewId; label: string; Icon: LucideIcon }[] = [
  { id: 'library', label: 'Biblioteca', Icon: Gamepad2 },
  { id: 'discover', label: 'Descubrir', Icon: Compass },
  { id: 'cloud', label: 'Nube', Icon: Cloud },
  { id: 'remote', label: 'Android', Icon: Smartphone },
  { id: 'settings', label: 'Ajustes', Icon: Settings2 }
]

/** Las de este sistema: jugar desde Android (Sunshine) solo está hecho para Windows. */
export const sectionsFor = (os: PlatformInfo['os'] | undefined): typeof SECTIONS => (os === 'linux' ? SECTIONS.filter((s) => s.id !== 'remote') : SECTIONS)

export function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => {
        const Icon = t.level === 'success' ? CircleCheck : t.level === 'error' ? CircleAlert : Info
        return (
          <div key={t.id} className={`toast toast--${t.level}`} role={t.level === 'error' ? 'alert' : 'status'}>
            <Icon size={18} />
            <p>{t.message}</p>
            <button type="button" className="toast__close" aria-label="Cerrar aviso" onClick={() => onDismiss(t.id)}>
              <X size={15} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
