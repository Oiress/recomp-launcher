import { CircleAlert, CircleArrowUp, CircleCheck, Cloud, Compass, Gamepad2, Info, MonitorPlay, RefreshCw, Settings2, Smartphone, X, type LucideIcon } from 'lucide-react'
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

export function TopBar({
  state,
  refreshing,
  onRefresh,
  onAccount,
  onLauncherUpdate,
  onBigPicture
}: {
  state: AppState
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
      <div className="wordmark">
        <span className="wordmark__re">Recomp</span>
        <span>Launcher</span>
        <span className="wordmark__sub">v{state.version}</span>
      </div>
      <div className="topbar__spacer" />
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
      <button type="button" className="chip" onClick={onRefresh} disabled={refreshing} title="Buscar versiones nuevas en GitHub">
        <RefreshCw size={14} className={refreshing ? 'spin' : undefined} />
        {refreshing ? 'Buscando…' : 'Buscar novedades'}
      </button>
      <button type="button" className="chip" onClick={onAccount} title={gh.connected ? 'Tu cuenta y la nube' : 'Conecta tu cuenta de GitHub'}>
        {gh.connected ? (
          gh.avatarUrl ? (
            <img className="chip__avatar" src={artUrl(gh.avatarUrl)} alt="" />
          ) : (
            <span className="chip__dot chip__dot--ok" />
          )
        ) : (
          <span className="chip__dot chip__dot--warn" />
        )}
        {gh.connected ? gh.login : 'Conectar GitHub'}
        {gh.connected && state.cloud.enabled && <Cloud size={14} aria-label="Nube activada" />}
      </button>
      <button type="button" className="chip chip--bp" onClick={onBigPicture} title="Big picture: la interfaz para la tele y el mando (también con el botón Vista o Guía del mando)">
        <MonitorPlay size={14} />
        Big picture
      </button>
    </header>
  )
}

const DOCK: { id: ViewId; label: string; Icon: LucideIcon; gem: string }[] = [
  { id: 'library', label: 'Biblioteca', Icon: Gamepad2, gem: 'gem--library' },
  { id: 'discover', label: 'Descubrir', Icon: Compass, gem: 'gem--discover' },
  { id: 'cloud', label: 'Nube', Icon: Cloud, gem: 'gem--cloud' },
  { id: 'remote', label: 'Android', Icon: Smartphone, gem: 'gem--remote' },
  { id: 'settings', label: 'Ajustes', Icon: Settings2, gem: 'gem--settings' }
]

/** Las secciones en el orden del dock (big picture usa el mismo, con sus mismos nombres y gemas). */
export const SECTIONS = DOCK

/** Las de este sistema: jugar desde Android (Sunshine) solo está hecho para Windows. */
export const sectionsFor = (os: PlatformInfo['os'] | undefined): typeof DOCK => (os === 'linux' ? DOCK.filter((s) => s.id !== 'remote') : DOCK)

export function Dock({ view, onChange, os }: { view: ViewId; onChange: (v: ViewId) => void; os?: PlatformInfo['os'] }) {
  return (
    <nav className="dock" aria-label="Secciones">
      {sectionsFor(os).map(({ id, label, Icon, gem }) => (
        <button
          key={id}
          type="button"
          className={view === id ? 'dock__btn is-active' : 'dock__btn'}
          data-label={label}
          aria-label={label}
          aria-current={view === id ? 'page' : undefined}
          onClick={() => onChange(id)}
        >
          <span className={`gem ${gem}`}>
            <Icon size={24} strokeWidth={2.2} />
          </span>
        </button>
      ))}
    </nav>
  )
}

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
