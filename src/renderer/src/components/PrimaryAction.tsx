import { CircleArrowUp, CircleStop, Download, FolderInput, LoaderCircle, Play, Sparkles } from 'lucide-react'
import type { GameView, TaskState } from '@shared/types'
import { api } from '../lib/api'
import { useApp } from '../lib/context'
import { needsSetup, useGameActions } from '../lib/gameActions'
import { ProgressPill } from './ui'

/** El botón principal de un juego (Jugar, Preparar, Instalar…) o su progreso. El mismo en el escritorio y en big picture. */
export function PrimaryAction({ game, task }: { game: GameView; task?: TaskState }) {
  const { play, install, openSetup, openAdopt, run } = useApp()
  const actions = useGameActions()
  const e = game.entry
  const forceClose = () => actions.forceClose(game)
  if (task)
    return (
      <ProgressPill
        task={task}
        onCancel={task.cancellable ? () => void run(() => api.cancel(e.id)) : undefined}
        onOpen={task.kind === 'prepare' ? () => openSetup(e.id) : undefined}
      />
    )
  if (game.running) {
    return (
      <>
        <div className="playing" role="status">
          <span className="playing__dot" />
          Jugando ahora
        </div>
        <button type="button" className="btn" onClick={() => void forceClose()} title="Cerrar el juego aunque no responda">
          <CircleStop size={18} />
          Forzar cierre
        </button>
      </>
    )
  }
  switch (game.status) {
    case 'needs-setup':
      return (
        <button type="button" className="btn btn--primary" onClick={() => openSetup(e.id)}>
          <Sparkles size={20} />
          Preparar
        </button>
      )
    case 'installed':
      return (
        <button type="button" className="btn btn--primary" onClick={() => void play(e.id)}>
          <Play size={20} fill="currentColor" />
          Jugar
        </button>
      )
    case 'update-available':
      return (
        <>
          {needsSetup(game) ? (
            <button type="button" className="btn btn--primary" onClick={() => openSetup(e.id)}>
              <Sparkles size={20} />
              Preparar
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={() => void play(e.id)}>
              <Play size={20} fill="currentColor" />
              Jugar
            </button>
          )}
          <button type="button" className="btn btn--update" onClick={() => void install(e.id)}>
            <CircleArrowUp size={18} />
            Actualizar a {game.latest?.version}
          </button>
        </>
      )
    case 'busy':
    case 'running':
      return (
        <button type="button" className="btn btn--primary" disabled>
          <LoaderCircle size={20} className="spin" />
          Un momento…
        </button>
      )
    default:
      return (
        <>
          <button type="button" className="btn btn--primary" disabled={!game.latest?.asset} onClick={() => void install(e.id)}>
            <Download size={20} />
            Instalar
          </button>
          <button type="button" className="btn" onClick={() => openAdopt(e.id)} title="Usar una carpeta donde ya lo tienes">
            <FolderInput size={18} />
            Ya lo tengo
          </button>
        </>
      )
  }
}
