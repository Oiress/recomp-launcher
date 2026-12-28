import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, CircleArrowUp, CloudDownload, Play, Plus, ShieldAlert, Sparkles, Trophy, type LucideIcon } from 'lucide-react'
import { completedAchievements, completedByYear, isPerfect } from '@shared/completed'
import type { CatalogEntry, CompletedGame, GameView, TaskState } from '@shared/types'
import { AntivirusBadge, AntivirusNotice } from '../components/Antivirus'
import { completedAgo, completedDate, completedEntry, completedFacts, CompletedSeal, completedWhen } from '../components/Completed'
import { ConsolePill, Cover } from '../components/ui'
import { useApp } from '../lib/context'
import { needsSetup, statusKind, statusText } from '../lib/gameActions'
import type { ShelfFilter } from '../views/Library'
import { useBp } from './context'
import { useBindings } from './keys'

/** Lo que hace A sobre un juego de la fila (o null si ahora no hace nada). */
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

/** Un botón redondo de la portada (como los de la Switch: noticias, eShop, álbum, ajustes…). */
export interface HomeLink {
  id: string
  label: string
  Icon: LucideIcon
  /** Su color: el del icono dentro del círculo. */
  tone: string
  run: () => void
}

/**
 * La portada de big picture, como el menú HOME de la Switch: la fila de carátulas de tus juegos,
 * con el nombre del elegido encima, y debajo los botones redondos (Descubrir, Completados, Nube…).
 * A juega (o prepara), X abre la ficha, Menú sus opciones e Y cambia entre todos e instalados.
 * «Completados» es una pantalla aparte, como el álbum de la Switch.
 */
export function Home({
  games,
  all,
  total,
  selected,
  onSelect,
  filter,
  setFilter,
  onPrimary,
  onMenu,
  onDoneMenu,
  onLeaveDone,
  onPick,
  links
}: {
  games: GameView[]
  /** Toda la biblioteca (`games` es lo que deja ver el filtro). */
  all: GameView[]
  total: number
  selected: GameView | null
  onSelect: (id: string) => void
  filter: ShelfFilter
  setFilter: (f: ShelfFilter) => void
  onPrimary: (g: GameView) => void
  onMenu: (g: GameView) => void
  onDoneMenu: (c: CompletedGame) => void
  onLeaveDone: () => void
  /** En «Completados», el juego elegido: big picture pone su fondo, como el de la fila en la portada. */
  onPick: (entry: CatalogEntry | undefined) => void
  links: HomeLink[]
}) {
  if (filter === 'completed') return <DonePage all={all} onDoneMenu={onDoneMenu} onLeave={onLeaveDone} onPick={onPick} />
  return (
    <GamesHome
      games={games}
      total={total}
      selected={selected}
      onSelect={onSelect}
      filter={filter}
      setFilter={setFilter}
      onPrimary={onPrimary}
      onMenu={onMenu}
      links={links}
    />
  )
}

function GamesHome({
  games,
  total,
  selected,
  onSelect,
  filter,
  setFilter,
  onPrimary,
  onMenu,
  links
}: {
  games: GameView[]
  total: number
  selected: GameView | null
  onSelect: (id: string) => void
  filter: ShelfFilter
  setFilter: (f: ShelfFilter) => void
  onPrimary: (g: GameView) => void
  onMenu: (g: GameView) => void
  links: HomeLink[]
}) {
  const { tasks, goTo } = useApp()
  const bp = useBp()
  const labelRef = useRef<HTMLParagraphElement>(null)
  const [onAdd, setOnAdd] = useState(false)
  const gameOf = (el: HTMLElement): GameView | undefined => {
    const id = el.closest<HTMLElement>('[data-id]')?.dataset.id
    return id ? games.find((g) => g.entry.id === id) : undefined
  }

  const rootRef = useBindings<HTMLDivElement>({
    y: {
      label: filter === 'installed' ? 'Ver todos' : 'Solo instalados',
      run: () => setFilter(filter === 'installed' ? 'all' : 'installed')
    }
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

  const linksRef = useBindings<HTMLElement>({
    a: {
      label: 'Abrir',
      run: (el) => {
        const b = el.closest<HTMLElement>('.bp-hb')
        if (!b) return false
        b.click()
      }
    }
  })

  // El nombre del elegido va encima de su carátula, como en la Switch, y la sigue cuando la fila se desplaza.
  // Sin salirse de la pantalla: si no cabe, se corre hacia la izquierda.
  const place = useRef(() => {})
  place.current = () => {
    const strip = stripRef.current
    const label = labelRef.current
    const row = label?.parentElement
    if (!strip || !label || !row) return
    const tile = strip.querySelector<HTMLElement>(onAdd ? '.bp-tile--add' : '.bp-tile.is-selected')
    if (!tile) return
    const r = row.getBoundingClientRect()
    const t = tile.getBoundingClientRect()
    const safe = parseFloat(getComputedStyle(row).getPropertyValue('--bp-safe')) || 48
    const max = Math.max(safe, r.width - safe - label.offsetWidth)
    const x = Math.min(Math.max(t.left - r.left, safe), max)
    label.style.translate = `${Math.round(x)}px 0`
    // Si el elegido se ha ido de la vista (con la rueda o el stick derecho), el nombre se va con él.
    label.style.visibility = t.right < r.left || t.left > r.right ? 'hidden' : ''
  }
  useLayoutEffect(() => place.current())

  // Al llegar, la fila ya enseña el juego elegido, sin ir hasta él (como al encender la Switch).
  // Con el foco en la fila la mueve el mando, salvo si el elegido cambia de sitio (al instalarlo
  // sube con los instalados): entonces la fila va con él.
  const selIndex = selected ? games.findIndex((g) => g.entry.id === selected.entry.id) : -1
  const lastSel = useRef<{ id?: string; index: number }>({ index: -1 })
  useLayoutEffect(() => {
    const id = selected?.entry.id
    const moved = id !== undefined && id === lastSel.current.id && selIndex !== lastSel.current.index
    lastSel.current = { id, index: selIndex }
    const strip = stripRef.current
    const tile = strip?.querySelector<HTMLElement>('.bp-tile.is-selected')
    if (!strip || !tile) return
    const active = document.activeElement
    const inside = strip.contains(active)
    if (inside && !(moved && active === tile)) return
    tile.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: inside ? 'smooth' : 'instant' })
  }, [selected?.entry.id, selIndex, games.length])

  useEffect(() => {
    const strip = stripRef.current
    const label = labelRef.current
    if (!strip || !label) return
    let raf = 0
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0
        place.current()
      })
    }
    const ro = new ResizeObserver(queue)
    ro.observe(label)
    ro.observe(strip)
    strip.addEventListener('scroll', queue, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      strip.removeEventListener('scroll', queue)
    }
    // Una vez: la fila y la etiqueta viven lo que vive la portada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const task = selected ? tasks[selected.entry.id] : undefined
  const note = !games.length
    ? total
      ? 'Ningún juego instalado. Pulsa Y para ver todos los de tu biblioteca.'
      : 'Tu biblioteca está vacía: añade recompilaciones desde Descubrir. El juego base siempre lo pones tú, desde tu propia copia.'
    : null

  return (
    <div className="bp-home" ref={rootRef}>
      <section className="bp-row" aria-label="Juegos">
        <p className="bp-row__label" ref={labelRef} aria-live="polite">
          {onAdd || !selected ? (
            <span className="bp-row__name">Añadir recomp</span>
          ) : (
            <>
              <span className="bp-row__name">{selected.entry.name}</span>
              <span className={`bp-status bp-status--${statusKind(selected)}`}>{statusText(selected, task)}</span>
              {selected.completed && (
                <span className="bp-row__done">
                  <Trophy size={14} strokeWidth={2.4} />
                  Completado {completedWhen(selected.completed.at)}
                </span>
              )}
              {selected.entry.antivirus && (
                <span className="bp-row__av">
                  <ShieldAlert size={14} />
                  Aviso de antivirus
                </span>
              )}
            </>
          )}
        </p>
        <div className="bp-strip" ref={stripRef} data-nav-group="" data-nav-entry="active" data-nav-wall="x">
          {games.map((g) => (
            <Tile
              key={g.entry.id}
              game={g}
              task={tasks[g.entry.id]}
              selected={g.entry.id === selected?.entry.id}
              onSelect={() => onSelect(g.entry.id)}
              onOpen={() => onPrimary(g)}
            />
          ))}
          <button
            type="button"
            className="bp-tile bp-tile--add"
            aria-label="Añadir recomp (Descubrir)"
            data-nav-default={games.length ? undefined : ''}
            onFocus={() => setOnAdd(true)}
            onBlur={() => setOnAdd(false)}
            onClick={() => goTo('discover')}
          >
            <Plus size={64} strokeWidth={1.5} />
          </button>
        </div>
      </section>

      <nav className="bp-hbs" aria-label="Accesos" ref={linksRef} data-nav-group="" data-nav-wall="x">
        {links.map((l) => (
          <button key={l.id} type="button" className={`bp-hb bp-hb--${l.tone}`} data-go={l.id} aria-label={l.label} onClick={l.run}>
            <span className="bp-hb__disc">
              <l.Icon size={30} strokeWidth={2.1} />
            </span>
            <span className="bp-hb__label">{l.label}</span>
          </button>
        ))}
      </nav>

      {/* Abajo, donde la Switch no pone nada: lo que hay que saber del elegido (el aviso de antivirus) o por qué la fila está vacía. */}
      <div className="bp-home__note">
        {note ? (
          <p className="bp-home__hint">{note}</p>
        ) : selected?.entry.antivirus ? (
          <AntivirusNotice key={selected.entry.id} flag={selected.entry.antivirus} installed={!!selected.installed} variant="bp" />
        ) : null}
      </div>
    </div>
  )
}

/** La carátula del juego, la misma que en el escritorio (si no tiene, su nombre). */
export function GameArt({ entry }: { entry: CatalogEntry }) {
  return <Cover entry={entry} className="bp-art" />
}

function Tile({ game, task, selected, onSelect, onOpen }: { game: GameView; task?: TaskState; selected: boolean; onSelect: () => void; onOpen: () => void }) {
  const e = game.entry
  let badge = null
  if (game.running) badge = <span className="tile__badge tile__badge--play" title="Jugando"><Play size={13} fill="currentColor" /></span>
  else if (needsSetup(game)) badge = <span className="tile__badge tile__badge--setup" title="Falta prepararlo"><Sparkles size={14} /></span>
  else if (game.status === 'update-available') badge = <span className="tile__badge tile__badge--update" title="Actualización disponible"><CircleArrowUp size={15} /></span>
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
      // Con el ratón, como tocar dos veces en la Switch: lo mismo que A.
      onDoubleClick={onOpen}
    >
      <span className="bp-tile__frame">
        <GameArt entry={e} />
        {task && (
          <span className="bp-tile__progress">
            <span className={pct == null ? 'is-indeterminate' : undefined} style={{ width: `${pct ?? 35}%` }} />
          </span>
        )}
      </span>
      {e.antivirus && <AntivirusBadge size={14} />}
      {badge}
      {/* Sin instalar, como los programas archivados de la Switch: la nube abajo a la izquierda. */}
      {!game.installed && !task && (
        <span className="bp-tile__cloud" title="Sin instalar">
          <CloudDownload size={16} />
        </span>
      )}
      {game.completed && <CompletedSeal className="bp-tile__seal" perfect={isPerfect(completedAchievements(game.completed, game.extras?.achievements))} />}
    </button>
  )
}

/* ------------------------------ completados ------------------------------ */

/**
 * «Completados», una pantalla aparte como el álbum de la Switch: arriba el elegido (cuándo lo
 * terminaste y lo que llevabas) y debajo todos, por años, también los que ya no están en tu
 * biblioteca. A abre su ficha (o, si ya no está, su apunte), Menú sus opciones y B vuelve.
 */
function DonePage({
  all,
  onDoneMenu,
  onLeave,
  onPick
}: {
  all: GameView[]
  onDoneMenu: (c: CompletedGame) => void
  onLeave: () => void
  onPick: (entry: CatalogEntry | undefined) => void
}) {
  const { state, openCompleted } = useApp()
  const bp = useBp()
  const list = state.completed
  const byId = new Map(all.map((g) => [g.entry.id, g]))
  const [selId, setSelId] = useState<string | null>(null)
  const sel = list.find((c) => c.id === selId) ?? list[0] ?? null
  // El fondo es el del elegido. Se avisa solo si cambia: completedEntry hace un objeto nuevo en cada pintada.
  const selEntry = sel ? completedEntry(sel, byId.get(sel.id)) : undefined
  const pickKey = selEntry ? [selEntry.id, selEntry.art?.hero, selEntry.art?.cover].join('\n') : ''
  const picked = useRef(selEntry)
  picked.current = selEntry
  useEffect(() => onPick(picked.current), [pickKey, onPick])
  const recordOf = (el: HTMLElement): CompletedGame | undefined => {
    const id = el.closest<HTMLElement>('[data-id]')?.dataset.id
    return id ? list.find((c) => c.id === id) : undefined
  }
  /** A: la ficha si sigue en tu biblioteca; si no, su apunte. */
  const open = (c: CompletedGame) => (byId.has(c.id) ? bp.openGame(c.id) : openCompleted(c.id))

  const gridRef = useBindings<HTMLDivElement>({
    a: {
      label: (el) => {
        const c = recordOf(el)
        return c ? (byId.has(c.id) ? 'Ficha' : 'Cambiar el día') : null
      },
      run: (el) => {
        const c = recordOf(el)
        if (!c) return false
        open(c)
      }
    },
    start: {
      label: (el) => (recordOf(el) ? 'Opciones' : null),
      run: (el) => {
        const c = recordOf(el)
        if (!c) return false
        onDoneMenu(c)
      }
    }
  })

  if (!sel) {
    return (
      <div className="bp-done bp-done--empty">
        <span className="bp-done__medal">
          <Trophy size={44} strokeWidth={1.8} />
        </span>
        <h2>Aún no has terminado ningún juego</h2>
        <p>Cuando termines uno, márcalo en sus opciones (el botón Menú) o en su ficha. Se queda aquí aunque luego lo desinstales.</p>
        <button type="button" className="btn" data-nav-default="" onClick={onLeave}>
          <ArrowLeft size={18} />
          Volver a tus juegos
        </button>
      </div>
    )
  }

  return (
    <div className="bp-done">
      <DoneInfo key={sel.id} c={sel} game={byId.get(sel.id)} />
      <div className="bp-done__scroll" ref={gridRef} data-nav-group="" data-nav-entry="active">
        {completedByYear(list).map((y) => (
          <section key={y.year} className="bp-done__year" aria-label={`Terminados en ${y.year}`}>
            <h3 className="bp-done__yhead">
              <b>{y.year}</b>
              <span>{y.games.length === 1 ? '1 juego' : `${y.games.length} juegos`}</span>
            </h3>
            {/* Izquierda y derecha no salen de los de ese año (si no, desde el último se iba a tu cuenta, arriba). */}
            <div className="bp-done__grid" data-nav-wall="x">
              {y.games.map((c) => {
                const game = byId.get(c.id)
                const entry = completedEntry(c, game)
                const perfect = isPerfect(completedAchievements(c, game?.extras?.achievements))
                const on = c.id === sel.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`bp-dtile${on ? ' is-selected' : ''}${perfect ? ' is-perfect' : ''}${game ? '' : ' is-gone'}`}
                    data-id={c.id}
                    aria-label={`${entry.name}, completado el ${completedDate(c.at)}`}
                    aria-pressed={on}
                    data-nav-default={on ? '' : undefined}
                    onFocus={() => setSelId(c.id)}
                    onClick={() => setSelId(c.id)}
                    onDoubleClick={() => open(c)}
                  >
                    <span className="bp-dtile__art">
                      <GameArt entry={entry} />
                    </span>
                    <span className="bp-dtile__date">{completedDate(c.at, true)}</span>
                    <CompletedSeal className="bp-dtile__seal" perfect={perfect} />
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

/** El completado elegido: su nombre, el día y lo que llevabas, como el título de la Switch encima de la fila. */
function DoneInfo({ c, game }: { c: CompletedGame; game?: GameView }) {
  const entry = completedEntry(c, game)
  const facts = completedFacts(c, game)
  const perfect = isPerfect(completedAchievements(c, game?.extras?.achievements))
  return (
    <section className="bp-done__info" aria-live="polite">
      <h2 className="bp-done__name">{entry.name}</h2>
      <p className="bp-done__when">
        <Trophy size={16} strokeWidth={2.4} />
        {perfect ? `Con todos los ${game?.extras?.achievements?.kind === 'trophies' ? 'trofeos' : 'logros'}. ` : ''}Lo terminaste el {completedDate(c.at)}{' '}
        <span>· {completedAgo(c.at)}</span>
      </p>
      <p className="bp-done__facts">
        <ConsolePill id={entry.console} />
        {facts.map((f) => (
          <span key={f}>{f}</span>
        ))}
        {!game && <span className="bp-done__gone">Ya no está en tu biblioteca</span>}
      </p>
    </section>
  )
}
