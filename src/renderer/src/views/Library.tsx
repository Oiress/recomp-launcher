import { useEffect, useRef, useState } from 'react'
import { CircleArrowUp, CircleStop, Disc3, Download, FolderInput, FolderOpen, LoaderCircle, PanelRightOpen, Play, Plus, Puzzle, Sparkles, Trophy } from 'lucide-react'
import { completedAchievements, isPerfect } from '@shared/completed'
import { forgeName, repoLabel } from '@shared/forge'
import type { CatalogEntry, GameView, TaskState } from '@shared/types'
import { api } from '../lib/api'
import { artUrl } from '../lib/art'
import { useApp } from '../lib/context'
import { needsSetup, useGameActions } from '../lib/gameActions'
import { ago, bytes, playTime } from '../lib/format'
import { AntivirusBadge, AntivirusNotice } from '../components/Antivirus'
import { CompletedSeal, CompletedWall, completedWhen } from '../components/Completed'
import { ConsolePill, Cover, ProgressPill, Seg } from '../components/ui'
import { downloadsFor } from '../lib/os'

export type ShelfFilter = 'all' | 'installed' | 'completed'

/** Las vistas de la biblioteca: todos, los instalados y los que has terminado. */
export const SHELF_FILTERS: { id: ShelfFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'installed', label: 'Instalados' },
  { id: 'completed', label: 'Completados' }
]

export function LibraryView({
  games,
  all,
  total,
  installedCount,
  selected,
  onSelect,
  onActivate,
  filter,
  setFilter
}: {
  games: GameView[]
  /** Toda la biblioteca (`games` es lo que deja ver el filtro). */
  all: GameView[]
  total: number
  installedCount: number
  selected: GameView | null
  onSelect: (id: string) => void
  onActivate: (g: GameView) => void
  filter: ShelfFilter
  setFilter: (f: ShelfFilter) => void
}) {
  const { tasks } = useApp()
  if (filter === 'completed') {
    return (
      <div className="library library--done">
        <CompletedWall games={all} head={<ShelfHead total={total} installedCount={installedCount} filter={filter} setFilter={setFilter} />} />
      </div>
    )
  }
  return (
    <div className="library">
      {selected && <Backdrop key={selected.entry.id} entry={selected.entry} />}
      <section className="hero" aria-live="polite">
        {selected ? (
          <Hero key={selected.entry.id} game={selected} task={tasks[selected.entry.id]} />
        ) : (
          <div className="hero__body">
            <h1 className="hero__title">Tu biblioteca está vacía</h1>
            <p className="hero__desc">Añade recompilaciones desde Descubrir o pegando el enlace de su repositorio (GitHub, Gitea o Forgejo).</p>
          </div>
        )}
      </section>
      <Shelf
        games={games}
        total={total}
        installedCount={installedCount}
        selectedId={selected?.entry.id}
        onSelect={onSelect}
        onActivate={onActivate}
        filter={filter}
        setFilter={setFilter}
      />
    </div>
  )
}

function Backdrop({ entry }: { entry: CatalogEntry }) {
  const hero = artUrl(entry.art?.hero)
  const src = hero ?? artUrl(entry.art?.cover)
  const [ready, setReady] = useState(false)
  if (!src) return null
  return (
    <div className="backdrop" aria-hidden="true">
      <div className={`backdrop__img${hero ? '' : ' backdrop__img--blur'}${ready ? ' is-ready' : ''}`}>
        <img src={src} alt="" draggable={false} onLoad={() => setReady(true)} />
      </div>
    </div>
  )
}

function Hero({ game, task }: { game: GameView; task?: TaskState }) {
  const { openSheet, openCompleted, run } = useApp()
  const actions = useGameActions()
  const e = game.entry
  const done = game.completed
  const inst = game.installed
  const logo = artUrl(e.art?.logo)
  const [logoFailed, setLogoFailed] = useState(false)
  const needsGame = (!inst || needsSetup(game)) && !!e.requires

  return (
    <div className="hero__body">
      <div className="hero__eyebrow">
        <ConsolePill id={e.console} />
        {e.project && e.project !== e.name && <span>{e.project}</span>}
        <span className="mono">{repoLabel(e)}</span>
        {done && (
          <button type="button" className="done-pill" onClick={() => openCompleted(e.id)} title="El día que lo terminaste">
            <Trophy size={13} strokeWidth={2.4} />
            Completado {completedWhen(done.at)}
          </button>
        )}
      </div>
      {logo && !logoFailed ? (
        <img className="hero__logo" src={logo} alt={e.name} draggable={false} onError={() => setLogoFailed(true)} />
      ) : (
        <h1 className="hero__title">{e.name}</h1>
      )}
      {e.description && <p className="hero__desc">{e.description}</p>}
      {e.antivirus && <AntivirusNotice flag={e.antivirus} installed={!!inst} />}
      {needsGame && (
        <div className="needs">
          <Disc3 size={18} />
          <div>
            <span className="needs__text">{e.requires}</span>
            <small>Usa tu propia copia del juego. El launcher nunca la descarga.</small>
          </div>
        </div>
      )}
      <div className="hero__actions">
        <PrimaryAction game={game} task={task} />
        <button type="button" className="icon-btn" title="Detalles, partidas y ajustes" aria-label="Detalles" onClick={() => openSheet(e.id)}>
          <PanelRightOpen size={20} />
        </button>
        {inst && (
          <button
            type="button"
            className="icon-btn"
            title="Abrir la carpeta del juego"
            aria-label="Abrir la carpeta del juego"
            onClick={() => void run(() => api.openFolder(e.id, 'install'))}
          >
            <FolderOpen size={20} />
          </button>
        )}
        <button
          type="button"
          className={done ? 'icon-btn is-done' : 'icon-btn'}
          title={done ? 'Completado: cambiar el día o quitarlo' : 'Marcar como completado'}
          aria-label={done ? 'Completado: cambiar el día o quitarlo' : 'Marcar como completado'}
          onClick={() => (done ? openCompleted(e.id) : void actions.markCompleted(game))}
        >
          <Trophy size={20} />
        </button>
      </div>
      <HeroMeta game={game} />
    </div>
  )
}

function HeroMeta({ game }: { game: GameView }) {
  const { openSheet } = useApp()
  const inst = game.installed
  const latest = game.latest
  if (inst) {
    const ach = game.extras?.achievements
    const mods = game.extras?.mods
    const modsNote = mods && (mods.updates ? `${mods.updates} con versión nueva` : mods.pending ? `${mods.pending} sin permitir` : '')
    return (
      <div className="hero__meta">
        <span>
          Versión <b className="mono">{inst.version ?? '?'}</b>
        </span>
        {inst.playSeconds ? (
          <span>
            Has jugado <b>{playTime(inst.playSeconds)}</b>
          </span>
        ) : (
          <span>Sin jugar todavía</span>
        )}
        {inst.lastPlayed && (
          <span>
            Última partida <b>{ago(inst.lastPlayed)}</b>
          </span>
        )}
        {ach?.ready && (
          <button
            type="button"
            className="meta-chip"
            title={ach.kind === 'trophies' ? 'Ver tus trofeos' : 'Ver tus logros'}
            onClick={() => openSheet(game.entry.id, 'achievements')}
          >
            <Trophy size={14} />
            <b>{ach.unlocked}</b>
            <span>
              de {ach.total} {ach.kind === 'trophies' ? 'trofeos' : 'logros'}
            </span>
          </button>
        )}
        {mods && (
          <button type="button" className="meta-chip" title={modsNote ? `Mods: ${modsNote}` : 'Ver tus mods'} onClick={() => openSheet(game.entry.id, 'mods')}>
            <Puzzle size={14} />
            <b>{mods.enabled}</b>
            <span>
              {mods.installed !== mods.enabled ? `de ${mods.installed} ` : ''}
              {mods.installed === 1 ? 'mod' : 'mods'}
            </span>
            {modsNote && <span className={mods.updates ? 'meta-chip__dot meta-chip__dot--update' : 'meta-chip__dot'} />}
          </button>
        )}
      </div>
    )
  }
  if (!latest) {
    return <div className="hero__meta">{game.releaseChecked ? <span>No hay versiones para {downloadsFor()} publicadas en {forgeName(game.entry)}.</span> : <span>Consultando {forgeName(game.entry)}…</span>}</div>
  }
  return (
    <div className="hero__meta">
      <span>
        Última versión <b className="mono">{latest.version}</b> · {ago(latest.publishedAt)}
      </span>
      {latest.asset ? (
        <span>
          Descarga de <b>{bytes(latest.asset.size)}</b>
        </span>
      ) : (
        <span>Sin descarga para {downloadsFor()}</span>
      )}
    </div>
  )
}

/** El botón principal de un juego (Jugar, Preparar, Instalar…) o su progreso. También lo usa big picture. */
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

function Shelf({
  games,
  total,
  installedCount,
  selectedId,
  onSelect,
  onActivate,
  filter,
  setFilter
}: {
  games: GameView[]
  total: number
  installedCount: number
  selectedId?: string
  onSelect: (id: string) => void
  onActivate: (g: GameView) => void
  filter: ShelfFilter
  setFilter: (f: ShelfFilter) => void
}) {
  const { tasks, goTo } = useApp()
  const track = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!selectedId) return
    const el = track.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(selectedId)}"]`)
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [selectedId])

  return (
    <section className="shelf" aria-label="Juegos">
      <ShelfHead total={total} installedCount={installedCount} filter={filter} setFilter={setFilter} />
      <div className="shelf__track" ref={track}>
        {games.map((g) => (
          <Tile
            key={g.entry.id}
            game={g}
            task={tasks[g.entry.id]}
            selected={g.entry.id === selectedId}
            onSelect={() => onSelect(g.entry.id)}
            onActivate={() => onActivate(g)}
          />
        ))}
        <button type="button" className="tile tile--add" onClick={() => goTo('discover')}>
          <span className="tile__frame">
            <span>
              <Plus size={26} />
              Añadir recomp
            </span>
          </span>
        </button>
      </div>
    </section>
  )
}

function ShelfHead({
  total,
  installedCount,
  filter,
  setFilter
}: {
  total: number
  installedCount: number
  filter: ShelfFilter
  setFilter: (f: ShelfFilter) => void
}) {
  return (
    <div className="shelf__head">
      <span className="shelf__title">Biblioteca</span>
      <span className="shelf__count">
        {installedCount} instalados · {total} en total
      </span>
      <div className="shelf__filters">
        <Seg value={filter} onChange={setFilter} options={SHELF_FILTERS} />
      </div>
    </div>
  )
}

function Tile({
  game,
  task,
  selected,
  onSelect,
  onActivate
}: {
  game: GameView
  task?: TaskState
  selected: boolean
  onSelect: () => void
  onActivate: () => void
}) {
  const e = game.entry
  let badge = null
  if (game.running) badge = <span className="tile__badge tile__badge--play" title="Jugando"><Play size={11} fill="currentColor" /></span>
  else if (needsSetup(game)) badge = <span className="tile__badge tile__badge--setup" title="Falta prepararlo"><Sparkles size={12} /></span>
  else if (game.status === 'update-available') badge = <span className="tile__badge tile__badge--update" title="Actualización disponible"><CircleArrowUp size={13} /></span>

  const pct = task?.progress != null ? Math.round(task.progress * 100) : null
  return (
    <button
      type="button"
      className={`tile${selected ? ' is-selected' : ''}${game.installed ? '' : ' is-missing'}`}
      data-id={e.id}
      title={e.name}
      aria-label={e.name}
      aria-pressed={selected}
      onClick={onSelect}
      onFocus={onSelect}
      onDoubleClick={onActivate}
    >
      <span className="tile__frame">
        <Cover entry={e} className="tile__img" />
        {task && (
          <span className="tile__progress">
            <span style={{ width: `${pct ?? 35}%` }} />
          </span>
        )}
      </span>
      {e.antivirus && <AntivirusBadge />}
      {badge}
      {game.completed && <CompletedSeal className="tile__seal" perfect={isPerfect(completedAchievements(game.completed, game.extras?.achievements))} />}
    </button>
  )
}
