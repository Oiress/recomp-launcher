import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CircleArrowUp, Compass, Crown, Disc3, FolderOpen, Plus, Search, ShieldAlert, Trophy, TriangleAlert, X } from 'lucide-react'
import { completedAchievements, isPerfect } from '@shared/completed'
import { consoleInfo } from '@shared/consoles'
import { forgeName, repoLabel } from '@shared/forge'
import type { CatalogEntry, GameView, TaskState } from '@shared/types'
import { projectOf } from '../bigpicture/catalogList'
import { AntivirusNotice } from '../components/Antivirus'
import { CompletedSeal, CompletedWall, completedWhen } from '../components/Completed'
import { ConsoleIcon } from '../components/ConsoleIcon'
import { GameSections } from '../components/GameSheet'
import { PrimaryAction } from '../components/PrimaryAction'
import { Cover, cssVars, Seg } from '../components/ui'
import { api } from '../lib/api'
import { artUrl } from '../lib/art'
import { useApp, type SheetTab } from '../lib/context'
import { ago, bytes, playTime } from '../lib/format'
import { needsSetup, useGameActions } from '../lib/gameActions'
import { sideGroups, type ListFilter } from '../lib/libraryList'
import { downloadsFor } from '../lib/os'
import { useBackdrop } from '../lib/useBackdrop'
import { searchInDiscover } from './Discover'
import '../styles/library.css'

/** Lo que enseña la biblioteca: todos, los instalados o los que has terminado. */
export type ShelfFilter = ListFilter | 'completed'

/** La sección abierta en la ficha de un juego. `jump` cambia cada vez que se pide ir a ella desde otro sitio. */
export interface OpenTab {
  id: string
  tab: SheetTab
  jump?: number
}

/**
 * La biblioteca del escritorio: a la izquierda, tus juegos; a la derecha, el que has elegido (su portada, el botón
 * de jugar, el aviso de antivirus si lo tiene y las secciones de su ficha) o los que has completado.
 */
export function LibraryView({
  games,
  selected,
  onSelect,
  onActivate,
  filter,
  listFilter,
  onListFilter,
  onCompleted,
  tab,
  onTab
}: {
  games: GameView[]
  selected: GameView | null
  onSelect: (id: string) => void
  onActivate: (g: GameView) => void
  filter: ShelfFilter
  listFilter: ListFilter
  onListFilter: (f: ListFilter) => void
  onCompleted: () => void
  tab: OpenTab | null
  onTab: (id: string, tab: SheetTab) => void
}) {
  const { tasks, goTo } = useApp()
  const onWall = filter === 'completed'
  const { layers, loaded } = useBackdrop(onWall ? undefined : selected?.entry)
  const id = selected?.entry.id
  const open = tab && tab.id === id ? tab : undefined
  return (
    <div className="library">
      <div className="lib-art" aria-hidden="true">
        {layers.map((l) => (
          <div key={l.id} className={`lib-art__img${l.blur ? ' is-blur' : ''}${l.ready ? ' is-ready' : ''}`}>
            <img src={l.src} alt="" draggable={false} onLoad={() => loaded(l.id)} onError={() => loaded(l.id)} />
          </div>
        ))}
      </div>
      <Sidebar
        games={games}
        selectedId={id}
        onWall={onWall}
        filter={listFilter}
        onFilter={onListFilter}
        onSelect={onSelect}
        onActivate={onActivate}
        onCompleted={onCompleted}
      />
      {onWall ? (
        <CompletedWall games={games} />
      ) : selected ? (
        <GamePage key={id} game={selected} task={tasks[selected.entry.id]} tab={open} onTab={(t) => onTab(selected.entry.id, t)} />
      ) : (
        <section className="gp gp--empty">
          <h1 className="gp__title">Tu biblioteca está vacía</h1>
          <p>Añade recompilaciones desde Descubrir o pegando allí el enlace de su repositorio.</p>
          <button type="button" className="btn btn--primary" onClick={() => goTo('discover')}>
            <Compass size={20} />
            Ir a Descubrir
          </button>
        </section>
      )}
    </div>
  )
}

/* ------------------------------ la barra lateral ------------------------------ */

function Sidebar({
  games,
  selectedId,
  onWall,
  filter,
  onFilter,
  onSelect,
  onActivate,
  onCompleted
}: {
  games: GameView[]
  selectedId?: string
  /** Se están viendo los completados, no un juego. */
  onWall: boolean
  filter: ListFilter
  onFilter: (f: ListFilter) => void
  onSelect: (id: string) => void
  onActivate: (g: GameView) => void
  onCompleted: () => void
}) {
  const { state, tasks, goTo } = useApp()
  const [q, setQ] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const { installed, rest } = useMemo(() => sideGroups(games, filter, q), [games, filter, q])
  const shown = [...installed, ...rest]
  const searching = !!q.trim()
  // Se entra en la lista por el juego abierto; si el filtro lo esconde, por el primero.
  const entry = shown.find((g) => g.entry.id === selectedId) ?? shown[0]
  const rowOf = (id: string) => listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)

  useEffect(() => {
    if (selectedId && !searching) rowOf(selectedId)?.scrollIntoView({ block: 'nearest' })
  }, [selectedId, filter, searching])

  const toFirst = () => {
    if (!shown[0]) return
    onSelect(shown[0].entry.id)
    rowOf(shown[0].entry.id)?.focus()
  }
  const inDiscover = () => {
    searchInDiscover(q.trim())
    goTo('discover')
  }

  const group = (title: string, list: GameView[], heading: boolean): ReactNode =>
    list.length > 0 && (
      <section aria-label={title}>
        {heading && (
          <h2 className="side__group">
            {title} <span>{list.length}</span>
          </h2>
        )}
        {list.map((g) => (
          <GameRow
            key={g.entry.id}
            game={g}
            task={tasks[g.entry.id]}
            current={!onWall && g.entry.id === selectedId}
            entry={g === entry}
            onSelect={() => onSelect(g.entry.id)}
            onActivate={() => onActivate(g)}
          />
        ))}
      </section>
    )

  return (
    <aside className="side" aria-label="Tus juegos">
      <div className="side__top">
        <label className="search side__search">
          <Search size={16} />
          <input
            className="input"
            value={q}
            placeholder="Buscar"
            aria-label="Buscar en tu biblioteca"
            title="Ctrl+F"
            spellCheck={false}
            data-search=""
            onChange={(ev) => setQ(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Escape') {
                ev.stopPropagation()
                if (q) setQ('')
                else ev.currentTarget.blur()
              } else if (ev.key === 'Enter' || ev.key === 'ArrowDown') {
                ev.preventDefault()
                toFirst()
              }
            }}
          />
          {q && (
            <button type="button" className="side__clear" aria-label="Quitar búsqueda" title="Quitar búsqueda" onClick={() => setQ('')}>
              <X size={14} />
            </button>
          )}
        </label>
        <Seg
          value={filter}
          onChange={onFilter}
          options={[
            { id: 'all', label: 'Todos' },
            { id: 'installed', label: 'Instalados' }
          ]}
        />
        <button type="button" className={onWall ? 'side__done is-on' : 'side__done'} aria-current={onWall ? 'true' : undefined} onClick={onCompleted}>
          <Trophy size={17} strokeWidth={2.2} />
          Completados
          {state.completed.length > 0 && <span>{state.completed.length}</span>}
        </button>
      </div>

      <div className="side__list" ref={listRef}>
        {group('Instalados', installed, rest.length > 0)}
        {group('Sin instalar', rest, installed.length > 0)}
        {!shown.length &&
          (searching ? (
            <div className="side__none">
              Nada con «{q.trim()}».
              <button type="button" className="btn btn--small" onClick={inDiscover}>
                <Compass size={15} />
                Buscar en Descubrir
              </button>
            </div>
          ) : (
            <div className="side__none">{games.length ? 'Aún no has instalado ninguno.' : 'Aquí irán tus juegos.'}</div>
          ))}
      </div>

      <button type="button" className="side__add" onClick={() => goTo('discover')}>
        <Plus size={18} />
        Añadir recomp
      </button>
    </aside>
  )
}

/** Sin carátula, el hueco va del color de la consola: el nombre ya está al lado. */
const blankColor = (e: CatalogEntry) => cssVars({ '--c': e.art?.accent ?? consoleInfo(e.console).color })

/** Lo que hay que saber de un juego sin abrirlo, si hay algo: qué se está haciendo, que falta prepararlo… */
function rowState(game: GameView, task?: TaskState): { kind: string; text: string } | null {
  if (task) return { kind: 'task', text: task.progress != null ? `${task.label} · ${Math.round(task.progress * 100)} %` : task.label }
  if (game.running) return { kind: 'running', text: 'Jugando ahora' }
  if (needsSetup(game)) return { kind: 'setup', text: 'Falta prepararlo' }
  if (game.status === 'update-available') return { kind: 'update', text: `Nueva versión ${game.latest?.version ?? ''}` }
  return null
}

/** Un juego en la barra. El elegido lleva su propio arte de fondo y la luz de su color. */
function GameRow({
  game,
  task,
  current,
  entry,
  onSelect,
  onActivate
}: {
  game: GameView
  task?: TaskState
  current: boolean
  entry: boolean
  onSelect: () => void
  onActivate: () => void
}) {
  const e = game.entry
  const st = rowState(game, task)
  const tall = !!game.installed || !!st
  const console = consoleInfo(e.console)
  const art = current ? artUrl(e.art?.hero ?? e.art?.cover) : undefined
  return (
    <button
      type="button"
      className={`grow${tall ? '' : ' grow--slim'}${game.installed ? '' : ' is-missing'}${current ? ' is-current' : ''}`}
      data-id={e.id}
      title={e.name}
      tabIndex={entry ? 0 : -1}
      aria-current={current ? 'true' : undefined}
      onClick={onSelect}
      onDoubleClick={onActivate}
    >
      {art && (
        <span className="grow__art" aria-hidden="true">
          <img src={art} alt="" draggable={false} />
        </span>
      )}
      {e.art?.cover ? (
        <span className="grow__cover">
          <Cover entry={e} />
        </span>
      ) : (
        <span className="grow__cover blank" style={blankColor(e)} />
      )}
      <span className="grow__text">
        <b>{e.name}</b>
        {tall && (
          <small>
            <ConsoleIcon id={e.console} size={15} title={console.name} />
            {st ? <span className={`grow__state grow__state--${st.kind}`}>{st.text}</span> : <span>{console.short}</span>}
          </small>
        )}
      </span>
      {e.antivirus && (
        <span className="grow__av" title="Aviso de antivirus" role="img" aria-label="Aviso de antivirus">
          <ShieldAlert size={16} strokeWidth={2.2} />
        </span>
      )}
      {game.completed && <CompletedSeal className="grow__seal" perfect={isPerfect(completedAchievements(game.completed, game.extras?.achievements))} />}
      {!tall && <ConsoleIcon id={e.console} size={18} title={console.name} />}
      {task && (
        <span className="grow__progress">
          <span className={task.progress == null ? 'is-indeterminate' : undefined} style={{ width: `${Math.round((task.progress ?? 0.35) * 100)}%` }} />
        </span>
      )}
    </button>
  )
}

/* ------------------------------ la página del juego ------------------------------ */

function GamePage({ game, task, tab, onTab }: { game: GameView; task?: TaskState; tab?: OpenTab; onTab: (t: SheetTab) => void }) {
  const { openCompleted, run } = useApp()
  const actions = useGameActions()
  const e = game.entry
  const inst = game.installed
  const project = projectOf(e)
  const logo = artUrl(e.art?.logo)
  const [logoFailed, setLogoFailed] = useState(false)
  const done = game.completed
  return (
    <section className="gp" aria-label={e.name}>
      <header className="gp__head">
        {/* Sin imagen de fondo propia, la portada es su carátula, con el icono de su consola. */}
        {!e.art?.hero &&
          (e.art?.cover ? (
            <span className="gp__cover">
              <Cover entry={e} />
              <span className="stamp">
                <ConsoleIcon id={e.console} size={26} />
              </span>
            </span>
          ) : (
            <span className="gp__cover blank" style={blankColor(e)}>
              <ConsoleIcon id={e.console} size={88} />
            </span>
          ))}
        <div className="gp__id">
          {logo && !logoFailed ? (
            <h1 className="gp__logo">
              <img src={logo} alt={e.name} draggable={false} onError={() => setLogoFailed(true)} />
            </h1>
          ) : (
            <h1 className="gp__title">{e.name}</h1>
          )}
          <p className="gp__from">
            <span className="gp__console">
              <ConsoleIcon id={e.console} size={26} />
              {consoleInfo(e.console).name}
            </span>
            {/* El repositorio entero, al pasar por encima (y en los enlaces de la ficha). */}
            {project ? <span title={repoLabel(e)}>{project}</span> : <span className="mono">{repoLabel(e)}</span>}
          </p>
        </div>
      </header>

      <div
        className="gp__bar"
        onKeyDown={(ev) => {
          const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0
          if (!d) return
          const all = [...ev.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled])')]
          const next = all[all.indexOf(document.activeElement as HTMLElement) + d]
          // En el primero, la izquierda no se gasta aquí: vuelve a la lista (App).
          if (!next && d < 0) return
          ev.preventDefault()
          next?.focus()
        }}
      >
        <div className="gp__actions">
          <PrimaryAction game={game} task={task} />
        </div>
        <Facts game={game} onTab={onTab} />
        <div className="gp__tools">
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
          {done ? (
            <button type="button" className="icon-btn is-done" title="Completado: cambiar el día o quitarlo" aria-label={`Completado ${completedWhen(done.at)}`} onClick={() => openCompleted(e.id)}>
              {isPerfect(completedAchievements(done, game.extras?.achievements)) ? <Crown size={19} /> : <Trophy size={19} />}
              {completedWhen(done.at).replace(/^el /, '')}
            </button>
          ) : (
            <button type="button" className="icon-btn" title="Marcar como completado" aria-label="Marcar como completado" onClick={() => void actions.markCompleted(game)}>
              <Trophy size={20} />
            </button>
          )}
        </div>
      </div>

      {e.antivirus && <AntivirusNotice flag={e.antivirus} installed={!!inst} />}
      {/* Sin instalar, lo dice «Información», que es la sección que se abre. */}
      {inst && needsSetup(game) && e.requires && (
        <div className="needs needs--flat">
          <Disc3 size={18} />
          <div>
            <span className="needs__text">{e.requires}</span>
            <small>Usa tu propia copia del juego. El launcher nunca la descarga.</small>
          </div>
        </div>
      )}

      <GameSections game={game} tab={tab?.tab} jump={tab?.jump} onTab={onTab} />
    </section>
  )
}

/** Un dato del juego. Si lleva a algún sitio, es un botón. */
function Fact({ label, title, onClick, className, children }: { label: string; title?: string; onClick?: () => void; className?: string; children: ReactNode }) {
  const cls = className ? `fact ${className}` : 'fact'
  const body = (
    <>
      <small>{label}</small>
      <b>{children}</b>
    </>
  )
  return onClick ? (
    <button type="button" className={cls} title={title} onClick={onClick}>
      {body}
    </button>
  ) : (
    <span className={cls} title={title}>
      {body}
    </span>
  )
}

/** Los datos junto al botón de jugar: lo que llevas jugado o, sin instalar, lo que se descargaría. */
function Facts({ game, onTab }: { game: GameView; onTab: (t: SheetTab) => void }) {
  const inst = game.installed
  const latest = game.latest
  const ach = game.extras?.achievements
  const mods = game.extras?.mods
  const achievements = ach?.ready && (
    <Fact label={ach.kind === 'trophies' ? 'Trofeos' : 'Logros'} title={ach.kind === 'trophies' ? 'Ver tus trofeos' : 'Ver tus logros'} onClick={() => onTab('achievements')}>
      {ach.unlocked} de {ach.total}
    </Fact>
  )
  if (inst) {
    const modsNote = mods && (mods.updates ? `${mods.updates} con versión nueva` : mods.pending ? `${mods.pending} sin permitir` : '')
    return (
      <div className="gp__facts">
        <Fact label="Tiempo jugado">{inst.playSeconds ? playTime(inst.playSeconds) : 'Sin jugar'}</Fact>
        {inst.lastPlayed && <Fact label="Última partida">{ago(inst.lastPlayed)}</Fact>}
        <Fact label="Versión" title={`Versión ${inst.version ?? '?'}: ver todas`} onClick={() => onTab('versions')}>
          <span className="fact__version">{inst.version ?? '?'}</span>
        </Fact>
        {achievements}
        {mods && (
          <Fact label="Mods" className={mods.updates ? 'fact--update' : modsNote ? 'fact--warn' : undefined} title={modsNote ? `Mods: ${modsNote}` : 'Ver tus mods'} onClick={() => onTab('mods')}>
            {mods.enabled}
            {mods.installed !== mods.enabled && ` de ${mods.installed}`}
            {modsNote && (mods.updates ? <CircleArrowUp size={15} strokeWidth={2.4} aria-label={modsNote} /> : <TriangleAlert size={15} strokeWidth={2.4} aria-label={modsNote} />)}
          </Fact>
        )}
      </div>
    )
  }
  if (!latest)
    return (
      <div className="gp__facts">
        <p>{game.releaseChecked ? `No hay versiones para ${downloadsFor()} publicadas en ${forgeName(game.entry)}.` : `Consultando ${forgeName(game.entry)}…`}</p>
        {achievements}
      </div>
    )
  return (
    <div className="gp__facts">
      <Fact label="Última versión" title={`Versión ${latest.version}: ver todas`} onClick={() => onTab('versions')}>
        <span className="fact__version">{latest.version}</span>
      </Fact>
      <Fact label="Publicada">{ago(latest.publishedAt)}</Fact>
      {latest.asset ? <Fact label="Descarga">{bytes(latest.asset.size)}</Fact> : <p>Sin descarga para {downloadsFor()}</p>}
      {achievements}
    </div>
  )
}
