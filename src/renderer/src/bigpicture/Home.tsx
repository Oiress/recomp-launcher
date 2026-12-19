import { useState } from 'react'
import { CircleArrowUp, Compass, Disc3, LayoutList, Play, Plus, Puzzle, Sparkles, Trophy } from 'lucide-react'
import { forgeName } from '@shared/forge'
import type { GameView, TaskState } from '@shared/types'
import { AntivirusBadge, AntivirusNotice } from '../components/Antivirus'
import { ConsolePill, Cover, Seg } from '../components/ui'
import { artUrl } from '../lib/art'
import { useApp } from '../lib/context'
import { needsSetup, statusKind, statusText } from '../lib/gameActions'
import { ago, playTime } from '../lib/format'
import { PrimaryAction, type ShelfFilter } from '../views/Library'
import { useBp } from './context'
import { Hint } from './Glyph'
import { useBindings } from './keys'
import { focusEl } from './nav'
import { downloadsFor } from '../lib/os'

/** Lo que hace A sobre un juego de la tira (o null si ahora no hace nada). */
export function primaryLabel(g: GameView, task?: TaskState): string | null {
  if (task) return task.kind === 'prepare' ? 'Ver el progreso' : null
  if (g.running) return null
  if (needsSetup(g)) return 'Preparar'
  switch (g.status) {
    case 'needs-setup':
      return 'Preparar'
    case 'installed':
    case 'update-available':
      return 'Jugar'
    case 'busy':
    case 'running':
      return null
    default:
      return 'Ver ficha'
  }
}

/**
 * La portada de big picture: el juego elegido a lo grande (su arte de fondo, su logo, cómo
 * está y su botón principal) y abajo la tira de juegos, como el menú de la Switch. A juega
 * (o prepara), X abre la ficha, Menú sus opciones e Y cambia entre todos e instalados.
 */
export function Home({
  games,
  total,
  installedCount,
  selected,
  onSelect,
  filter,
  setFilter,
  onPrimary,
  onMenu
}: {
  games: GameView[]
  total: number
  installedCount: number
  selected: GameView | null
  onSelect: (id: string) => void
  filter: ShelfFilter
  setFilter: (f: ShelfFilter) => void
  onPrimary: (g: GameView) => void
  onMenu: (g: GameView) => void
}) {
  const { tasks, goTo } = useApp()
  const bp = useBp()
  const gameOf = (el: HTMLElement): GameView | undefined => {
    const id = el.closest<HTMLElement>('[data-id]')?.dataset.id
    return id ? games.find((g) => g.entry.id === id) : undefined
  }

  const rootRef = useBindings<HTMLDivElement>({
    y: { label: filter === 'all' ? 'Solo instalados' : 'Ver todos', run: () => setFilter(filter === 'all' ? 'installed' : 'all') }
  })
  const stripRef = useBindings<HTMLDivElement>({
    a: {
      label: (el) => {
        const g = gameOf(el)
        return g ? primaryLabel(g, tasks[g.entry.id]) : null
      },
      run: (el) => {
        const g = gameOf(el)
        if (!g) return false
        onPrimary(g)
      }
    },
    x: {
      label: (el) => (gameOf(el) ? 'Ficha' : null),
      run: (el) => {
        const g = gameOf(el)
        if (!g) return false
        bp.openGame(g.entry.id)
      }
    },
    start: {
      label: (el) => (gameOf(el) ? 'Opciones' : null),
      run: (el) => {
        const g = gameOf(el)
        if (!g) return false
        onMenu(g)
      }
    }
  })

  // B en los botones de arriba vuelve a la tira, al juego elegido; Menú abre sus opciones.
  const heroRef = useBindings<HTMLElement>({
    start: {
      label: selected ? 'Opciones' : undefined,
      run: () => {
        if (!selected) return false
        onMenu(selected)
      }
    },
    b: {
      label: 'Juegos',
      run: (el) => {
        const tile = el.closest('.bp-home')?.querySelector<HTMLElement>('.bp-tile.is-selected')
        if (!tile) return false
        focusEl(tile)
      }
    }
  })

  return (
    <div className="bp-home" ref={rootRef}>
      <section className="bp-hero" aria-live="polite" ref={heroRef}>
        {selected ? (
          <Hero key={selected.entry.id} game={selected} task={tasks[selected.entry.id]} onMenu={() => onMenu(selected)} />
        ) : (
          <div className="bp-hero__body">
            <h1 className="bp-hero__title">{total ? 'Ningún juego instalado' : 'Tu biblioteca está vacía'}</h1>
            <p className="bp-hero__desc">
              {total ? 'Pulsa Y para ver todos los juegos de tu biblioteca.' : 'Añade recompilaciones desde Descubrir. El juego base siempre lo pones tú, desde tu propia copia.'}
            </p>
            <div className="bp-hero__actions">
              <button type="button" className="btn btn--primary" data-nav-default="" onClick={() => (total ? setFilter('all') : goTo('discover'))}>
                {total ? <LayoutList size={20} /> : <Compass size={20} />}
                {total ? 'Ver todos' : 'Ir a Descubrir'}
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="bp-shelf" aria-label="Juegos">
        <div className="bp-shelf__head">
          <span className="bp-shelf__title">Biblioteca</span>
          <span className="bp-shelf__count">
            {installedCount} instalados · {total} en total
          </span>
          <span className="bp-shelf__filter">
            <Hint b="y" />
            <Seg
              value={filter}
              onChange={setFilter}
              options={[
                { id: 'all', label: 'Todos' },
                { id: 'installed', label: 'Instalados' }
              ]}
            />
          </span>
        </div>
        <div className="bp-strip" ref={stripRef} data-nav-center="" data-nav-group="" data-nav-entry="active">
          {games.map((g) => (
            <Tile key={g.entry.id} game={g} task={tasks[g.entry.id]} selected={g.entry.id === selected?.entry.id} onSelect={() => onSelect(g.entry.id)} />
          ))}
          <button type="button" className="bp-tile bp-tile--add" onClick={() => goTo('discover')} aria-label="Añadir recomp (Descubrir)" data-nav-default={games.length ? undefined : ''}>
            <span className="bp-tile__frame">
              <Plus size={34} />
              <span>Añadir</span>
            </span>
          </button>
        </div>
      </section>
    </div>
  )
}

function Hero({ game, task, onMenu }: { game: GameView; task?: TaskState; onMenu: () => void }) {
  const bp = useBp()
  const e = game.entry
  const inst = game.installed
  const logo = artUrl(e.art?.logo)
  const [logoFailed, setLogoFailed] = useState(false)
  const needsGame = (!inst || needsSetup(game)) && !!e.requires
  const ach = game.extras?.achievements
  const mods = game.extras?.mods

  return (
    <div className="bp-hero__body">
      <div className="bp-hero__eyebrow">
        <ConsolePill id={e.console} />
        {e.project && e.project !== e.name && <span>{e.project}</span>}
        <span className={`bp-status bp-status--${statusKind(game)}`}>{statusText(game, task)}</span>
      </div>
      {logo && !logoFailed ? (
        <img className="bp-hero__logo" src={logo} alt={e.name} draggable={false} onError={() => setLogoFailed(true)} />
      ) : (
        <h1 className="bp-hero__title">{e.name}</h1>
      )}
      <div className="bp-hero__meta">
        {inst ? (
          <>
            <span>
              Versión <b className="mono">{inst.version ?? '?'}</b>
            </span>
            <span>{inst.playSeconds ? <>Has jugado <b>{playTime(inst.playSeconds)}</b></> : 'Sin jugar todavía'}</span>
            {inst.lastPlayed && (
              <span>
                Última partida <b>{ago(inst.lastPlayed)}</b>
              </span>
            )}
          </>
        ) : game.latest ? (
          <span>
            Última versión <b className="mono">{game.latest.version}</b> · {ago(game.latest.publishedAt)}
          </span>
        ) : (
          <span>{game.releaseChecked ? `Sin versiones para ${downloadsFor()} en ${forgeName(game.entry)}` : `Consultando ${forgeName(game.entry)}…`}</span>
        )}
      </div>
      {e.description && <p className="bp-hero__desc">{e.description}</p>}
      {e.antivirus && <AntivirusNotice flag={e.antivirus} installed={!!inst} variant="bp" />}
      {needsGame && (
        <div className="bp-needs">
          <Disc3 size={18} />
          <span>
            <span className="bp-needs__text">{e.requires}</span>
            <small>Usa tu propia copia del juego. El launcher nunca la descarga.</small>
          </span>
        </div>
      )}
      <div className="bp-hero__actions">
        <PrimaryAction game={game} task={task} />
        <button type="button" className="btn" onClick={() => bp.openGame(e.id)}>
          <LayoutList size={18} />
          Ficha
        </button>
        <button type="button" className="btn btn--ghost" onClick={onMenu}>
          <Hint b="start" />
          Opciones
        </button>
      </div>
      {(ach?.ready || mods) && (
        <div className="bp-hero__chips">
          {ach?.ready && (
            <button type="button" className="meta-chip" onClick={() => bp.openGame(e.id, 'achievements')}>
              <Trophy size={15} />
              <b>{ach.unlocked}</b>
              <span>de {ach.total} logros</span>
            </button>
          )}
          {mods && (
            <button type="button" className="meta-chip" onClick={() => bp.openGame(e.id, 'mods')}>
              <Puzzle size={15} />
              <b>{mods.enabled}</b>
              <span>{mods.installed === 1 ? 'mod' : 'mods'}</span>
              {(mods.updates > 0 || mods.pending > 0) && <span className={mods.updates ? 'meta-chip__dot meta-chip__dot--update' : 'meta-chip__dot'} />}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Tile({ game, task, selected, onSelect }: { game: GameView; task?: TaskState; selected: boolean; onSelect: () => void }) {
  const e = game.entry
  let badge = null
  if (game.running) badge = <span className="tile__badge tile__badge--play" title="Jugando"><Play size={12} fill="currentColor" /></span>
  else if (needsSetup(game)) badge = <span className="tile__badge tile__badge--setup" title="Falta prepararlo"><Sparkles size={13} /></span>
  else if (game.status === 'update-available') badge = <span className="tile__badge tile__badge--update" title="Actualización disponible"><CircleArrowUp size={14} /></span>
  const pct = task?.progress != null ? Math.round(task.progress * 100) : null
  return (
    <button
      type="button"
      className={`bp-tile${selected ? ' is-selected' : ''}${game.installed ? '' : ' is-missing'}`}
      data-id={e.id}
      aria-label={e.name}
      aria-pressed={selected}
      data-nav-default={selected ? '' : undefined}
      onFocus={onSelect}
      onClick={onSelect}
    >
      <span className="bp-tile__frame">
        <Cover entry={e} className="bp-tile__img" />
        {task && (
          <span className="bp-tile__progress">
            <span className={pct == null ? 'is-indeterminate' : undefined} style={{ width: `${pct ?? 35}%` }} />
          </span>
        )}
      </span>
      {e.antivirus && <AntivirusBadge size={13} />}
      {badge}
      <span className="bp-tile__name">{e.name}</span>
    </button>
  )
}
