import { useEffect, useState } from 'react'
import {
  Bell,
  CircleAlert,
  CircleArrowUp,
  CircleCheck,
  CircleStop,
  Info,
  ListTree,
  LogOut,
  Maximize,
  Minimize,
  MonitorUp,
  Play,
  Power,
  RefreshCw,
  X
} from 'lucide-react'
import type { GameView } from '@shared/types'
import { launcherUpdateLabel } from '../components/LauncherUpdate'
import { api } from '../lib/api'
import { artUrl } from '../lib/art'
import { useApp } from '../lib/context'
import { useGameActions } from '../lib/gameActions'
import { ago, playTime } from '../lib/format'
import type { Toast } from '../lib/useLauncher'
import { useBp } from './context'
import { useBindings } from './keys'

export interface ToastEntry extends Toast {
  at: number
}

/**
 * La guía (botón Guía o Vista del mando, o Esc): lo que está pasando y lo que vale en cualquier
 * pantalla, como la de Xbox. El juego abierto y su cierre forzado, las tareas en curso,
 * los juegos recientes, los avisos que ya se fueron, buscar novedades, pantalla completa,
 * volver al escritorio y cerrar el launcher.
 */
export function Guide({
  onClose,
  history,
  onClearHistory,
  refreshing,
  onRefresh,
  fullscreen,
  onFullscreen,
  onExit,
  onQuit
}: {
  onClose: () => void
  history: ToastEntry[]
  onClearHistory: () => void
  refreshing: boolean
  onRefresh: () => void
  fullscreen: boolean
  onFullscreen: (on: boolean) => void
  onExit: () => void
  onQuit: () => void
}) {
  const { state, tasks, run, openSetup, openLauncherUpdate } = useApp()
  const actions = useGameActions()
  const bp = useBp()
  const now = useClock()
  const games = state.games
  const running = games.filter((g) => g.running)
  const taskList = Object.values(tasks)
  const nameOf = (id: string) => games.find((g) => g.entry.id === id)?.entry.name ?? id
  const recent = games
    .filter((g) => g.installed?.lastPlayed && !g.running)
    .sort((a, b) => (b.installed?.lastPlayed ?? '').localeCompare(a.installed?.lastPlayed ?? ''))
    .slice(0, 4)
  const gh = state.github
  const lu = state.launcherUpdate

  /** Cierra la guía y después hace la acción (las que piden confirmación abren su diálogo encima). */
  const then = (fn: () => unknown) => () => {
    onClose()
    requestAnimationFrame(() => void fn())
  }

  const ref = useBindings<HTMLDivElement>({
    // Con el teclado, la misma tecla que la abre (Retroceso también la cierra).
    b: { label: 'Cerrar', run: onClose, key: 'Esc' }
  })

  return (
    <aside className="bp-guide" ref={ref} aria-label="Guía">
      <header className="bp-guide__head">
        <div className="bp-guide__brand">
          <span className="wordmark__re">Recomp</span> Launcher
          <small className="mono">v{state.version}</small>
        </div>
        <div className="bp-guide__clock">
          {now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
          <small>{now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</small>
        </div>
      </header>

      <div className="bp-guide__account">
        {gh.connected && gh.avatarUrl ? <img src={artUrl(gh.avatarUrl)} alt="" /> : <span className={gh.connected ? 'chip__dot chip__dot--ok' : 'chip__dot chip__dot--warn'} />}
        <div>
          <b>{gh.connected ? gh.login : 'GitHub sin conectar'}</b>
          <small>{gh.connected ? (state.cloud.enabled ? 'Nube activada: tus partidas van a tu repositorio privado' : 'Nube apagada') : 'Conéctalo en Nube para guardar tus partidas'}</small>
        </div>
      </div>

      <div className="bp-guide__scroll" data-nav-center="y">
        {(running.length > 0 || taskList.length > 0) && (
          <section className="bp-guide__section">
            <h3>Ahora</h3>
            {running.map((g) => (
              <div key={g.entry.id} className="bp-guide__now">
                <GameThumb game={g} />
                <div className="bp-guide__now-text">
                  <b>{g.entry.name}</b>
                  <small>Jugando ahora</small>
                </div>
                <button type="button" className="btn btn--small btn--danger" onClick={then(() => actions.forceClose(g))}>
                  <CircleStop size={16} />
                  Forzar cierre
                </button>
              </div>
            ))}
            {taskList.map((t) => (
              <div key={t.gameId} className="bp-guide__now">
                <div className="bp-guide__task">
                  <b>
                    {t.label} · {nameOf(t.gameId)}
                  </b>
                  <span className="bp-guide__bar">
                    <span className={t.progress == null ? 'is-indeterminate' : undefined} style={{ width: `${Math.round((t.progress ?? 0.35) * 100)}%` }} />
                  </span>
                  {t.detail && <small>{t.detail}</small>}
                </div>
                {t.kind === 'prepare' && (
                  <button type="button" className="btn btn--small" onClick={then(() => openSetup(t.gameId))}>
                    <ListTree size={16} />
                    Ver
                  </button>
                )}
                {t.cancellable && (
                  <button type="button" className="btn btn--small btn--ghost" onClick={() => void run(() => api.cancel(t.gameId))}>
                    <X size={16} />
                    Cancelar
                  </button>
                )}
              </div>
            ))}
          </section>
        )}

        {recent.length > 0 && (
          <section className="bp-guide__section">
            <h3>Recientes</h3>
            <div className="bp-guide__recent">
              {recent.map((g) => (
                <button key={g.entry.id} type="button" className="bp-guide__game" onClick={then(() => bp.openGame(g.entry.id))} aria-label={g.entry.name}>
                  <GameThumb game={g} />
                  <span>
                    <b>{g.entry.name}</b>
                    <small>
                      {ago(g.installed?.lastPlayed)} · {playTime(g.installed?.playSeconds)}
                    </small>
                  </span>
                  <Play size={16} className="bp-guide__go" />
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="bp-guide__section">
          <h3>Launcher</h3>
          {lu && (
            <button type="button" className="bp-guide__item is-update" onClick={then(openLauncherUpdate)}>
              <CircleArrowUp size={20} />
              <span>
                {launcherUpdateLabel(lu)}
                <small>Tienes la {lu.current}. Se instala al reiniciar, sin tocar tus juegos.</small>
              </span>
            </button>
          )}
          <button type="button" className="bp-guide__item" disabled={refreshing} onClick={onRefresh}>
            <RefreshCw size={20} className={refreshing ? 'spin' : undefined} />
            <span>
              {refreshing ? 'Buscando…' : 'Buscar novedades'}
              <small>Versiones nuevas de tus recomps</small>
            </span>
          </button>
          <button type="button" className="bp-guide__item" role="switch" aria-checked={fullscreen} onClick={() => onFullscreen(!fullscreen)}>
            {fullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
            <span>
              Pantalla completa
              <small>{fullscreen ? 'Activada' : 'Desactivada'}</small>
            </span>
          </button>
          <button type="button" className="bp-guide__item" onClick={then(onExit)}>
            <MonitorUp size={20} />
            <span>
              Volver al escritorio
              <small>La interfaz de ratón de siempre</small>
            </span>
          </button>
          <button type="button" className="bp-guide__item is-danger" onClick={then(onQuit)}>
            <Power size={20} />
            <span>
              Cerrar el launcher
              <small>{running.length ? 'Hay un juego abierto: piénsalo antes' : 'Sale del todo'}</small>
            </span>
          </button>
        </section>

        <section className="bp-guide__section">
          <h3>
            <Bell size={16} />
            Avisos
            {history.length > 0 && (
              <button type="button" className="btn btn--small btn--ghost bp-guide__clear" onClick={onClearHistory}>
                Borrar
              </button>
            )}
          </h3>
          {history.length === 0 && <p className="bp-guide__empty">Nada nuevo.</p>}
          {history
            .slice()
            .reverse()
            .slice(0, 8)
            .map((t) => {
              const Icon = t.level === 'success' ? CircleCheck : t.level === 'error' ? CircleAlert : Info
              return (
                <div key={t.id} className={`bp-guide__toast is-${t.level}`} tabIndex={-1} data-nav="">
                  <Icon size={18} />
                  <span>
                    {t.message}
                    <small>{ago(new Date(t.at).toISOString())}</small>
                  </span>
                </div>
              )
            })}
        </section>
      </div>

      <footer className="bp-guide__foot">
        <LogOut size={14} />
        Guía: botón Guía o Vista del mando, o Esc en el teclado.
      </footer>
    </aside>
  )
}

function GameThumb({ game }: { game: GameView }) {
  const src = artUrl(game.entry.art?.icon ?? game.entry.art?.cover)
  return src ? <img className="bp-guide__thumb" src={src} alt="" draggable={false} /> : <span className="bp-guide__thumb is-empty" />
}

function useClock(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000)
    return () => window.clearInterval(t)
  }, [])
  return now
}
