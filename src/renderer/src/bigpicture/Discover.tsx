import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, LoaderCircle, Search, ShieldAlert } from 'lucide-react'
import { consoleInfo } from '@shared/consoles'
import { repoLabel, repoUrl } from '@shared/forge'
import type { CatalogEntry, DiscoverEntry } from '@shared/types'
import { AntivirusBadge } from '../components/Antivirus'
import { ConsoleIcon } from '../components/ConsoleIcon'
import { Cover } from '../components/ui'
import { api } from '../lib/api'
import { errMsg, useApp } from '../lib/context'
import { consolesOf, consoleTitle, gamesOf, projectOf, searchList } from './catalogList'
import { useBp, useBpInput } from './context'
import { Glyph } from './Glyph'
import { useBindings } from './keys'
import { Shelf, type ShelfCell } from './Shelf'
import type { ShelfSpec, ShelfView } from './shelfMath'

type Tab = 'all' | 'consoles'

/** Dónde estás en Descubrir. */
interface Place {
  tab: Tab
  /** «Por consola»: la que has abierto. */
  console: string | null
  /** Lo que has buscado en «Todos los juegos» y dentro de esa consola. */
  find: string
  findIn: string
}

const GAMES: ShelfSpec = {
  grid: { min: 148, gapX: 20, gapY: 26, ratio: 4 / 3, under: 0, top: 52, bottom: 30 },
  list: { row: 68, top: 8, bottom: 20 }
}
const CONSOLES: ShelfSpec = {
  grid: { min: 148, gapX: 20, gapY: 18, ratio: 0.74, under: 34, top: 16, bottom: 24 },
  list: { row: 60, top: 8, bottom: 20 }
}

const VIEW_KEY = 'rl:bp-discover-view'

// Mientras el launcher siga abierto, al volver a Descubrir estás donde lo dejaste, y sin esperar a la lista.
let lastList: DiscoverEntry[] | null = null
let lastPlace: Place = { tab: 'all', console: null, find: '', findIn: '' }
const lastAt = new Map<string, number>()

/**
 * Descubrir en big picture: «Todos los juegos» y «Por consola» (la lista de consolas; al pulsar una, sus
 * juegos). LT y RT cambian de una a otra, y RS, entre cuadrícula y lista. Y busca, X añade una recomp por
 * su enlace y A sobre un juego lo añade, o abre su ficha si ya lo tienes.
 */
export function BpDiscover() {
  const { state, openAdd } = useApp()
  const bp = useBp()
  const [list, setList] = useState(lastList)
  const [error, setError] = useState<string | null>(null)
  const [tries, setTries] = useState(0)
  const [place, setPlaceState] = useState(lastPlace)
  const [view, setView] = useState<ShelfView>(() => (localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'))
  /** El cambio de lista lo has hecho tú aquí: el foco entra en la nueva. */
  const grab = useRef(false)

  useEffect(() => {
    let alive = true
    api.discoverAll().then(
      (l) => {
        lastList = l
        if (alive) {
          setList(l)
          setError(null)
        }
      },
      (err) => alive && setError(errMsg(err))
    )
    return () => {
      alive = false
    }
  }, [tries])

  const setPlace = (patch: Partial<Place>) => {
    grab.current = true
    setPlaceState((p) => (lastPlace = { ...p, ...patch }))
  }

  const { tab } = place
  const opened = tab === 'consoles' ? place.console : null
  const onConsoles = tab === 'consoles' && !opened
  const find = onConsoles ? '' : opened ? place.findIn : place.find

  const consoles = useMemo(() => consolesOf(list ?? []), [list])
  const games = useMemo(() => {
    if (!list || onConsoles) return []
    return searchList(opened ? gamesOf(list, opened) : list, find)
  }, [list, onConsoles, opened, find])
  // Las que ya tienes, por servidor y nombre: el mismo «usuario/proyecto» en otro servidor es otro proyecto.
  const mine = useMemo(() => new Map(state.games.map((g) => [repoLabel(g.entry).toLowerCase(), g.entry.id])), [state.games])

  const flip = () => setPlace({ tab: tab === 'all' ? 'consoles' : 'all' })
  const clear = () => setPlace(opened ? { findIn: '' } : { find: '' })
  const leave = () => setPlace({ console: null, findIn: '' })
  const toggleView = () => {
    const next = view === 'grid' ? 'list' : 'grid'
    localStorage.setItem(VIEW_KEY, next)
    setView(next)
  }
  const retry = () => {
    grab.current = true
    setError(null)
    setTries((n) => n + 1)
  }
  const search = async () => {
    const v = await bp.keyboard({ title: opened ? `Buscar en ${consoleTitle(opened)}` : 'Buscar', value: find, placeholder: 'Juego o proyecto' })
    if (v === null || v.trim() === find) return
    // En la lista de consolas se buscan juegos: los resultados salen en «Todos los juegos».
    setPlace(opened ? { findIn: v.trim() } : { tab: 'all', find: v.trim() })
  }
  const addByLink = async () => {
    const v = await bp.keyboard({ title: 'Enlace del repositorio (GitHub, Gitea o Forgejo)', value: '', placeholder: 'github.com/usuario/proyecto', kind: 'url' })
    if (v?.trim()) openAdd(v.trim())
  }

  const rootRef = useBindings<HTMLDivElement>({
    a: { label: (el) => (el.closest('.bp-shelf') ? (onConsoles ? 'Abrir' : el.closest('.is-mine') ? 'Ficha' : 'Añadir') : null), run: () => false },
    ...(find ? { b: { label: 'Quitar búsqueda', run: clear } } : opened ? { b: { label: 'Consolas', run: leave } } : {}),
    x: { label: 'Añadir por enlace', run: () => void addByLink() },
    y: { label: 'Buscar', run: () => void search() },
    // Van junto a las dos secciones, arriba: en la leyenda sobran.
    lt: { hidden: true, run: flip },
    rt: { hidden: true, run: flip },
    rs: { label: view === 'grid' ? 'Lista' : 'Cuadrícula', run: toggleView }
  })

  const consoleCell = (i: number): ShelfCell => {
    const c = consoles[i]
    return {
      className: view === 'grid' ? 'bp-con' : 'bp-con bp-line',
      label: `${c.name}, ${c.count === 1 ? '1 juego' : `${c.count} juegos`}`,
      onClick: () => {
        lastAt.delete(`${c.id}|`)
        setPlace({ console: c.id, findIn: '' })
      },
      body: (
        <>
          <span className="bp-con__art">
            <ConsoleIcon id={c.id} size={view === 'grid' ? 74 : 36} />
          </span>
          <span className="bp-con__name">{c.name}</span>
          {view === 'list' && <span className="bp-con__n">{c.count.toLocaleString('es-ES')}</span>}
        </>
      )
    }
  }

  const gameCell = (i: number): ShelfCell => {
    const e = games[i]
    const id = mine.get(repoLabel(e).toLowerCase())
    const project = projectOf(e)
    const c = consoleInfo(e.console)
    const base = {
      label: [e.name, project, c.name, id && 'en tu biblioteca', e.antivirus && 'con aviso de antivirus'].filter(Boolean).join(', '),
      onClick: () => (id ? bp.openGame(id) : openAdd(repoUrl(e)))
    }
    if (view === 'list')
      return {
        ...base,
        className: `bp-gline bp-line${id ? ' is-mine' : ''}`,
        body: (
          <>
            <span className="bp-gline__art">
              <LateCover entry={e} />
            </span>
            <span className="bp-gline__text">
              <b>{e.name}</b>
              {project && <small>{project}</small>}
            </span>
            {e.antivirus && <ShieldAlert size={22} className="bp-gline__av" />}
            {id && <Check size={22} strokeWidth={2.6} className="bp-gline__mine" />}
            {!opened && (
              <span className="bp-gline__console">
                {c.short}
                <ConsoleIcon id={e.console} size={32} />
              </span>
            )}
          </>
        )
      }
    return {
      ...base,
      className: `bp-gcard${id ? ' is-mine' : ''}`,
      body: (
        <>
          <span className="bp-gcard__art">
            <LateCover entry={e} />
            {!opened && (
              <span className="bp-gcard__stamp">
                <ConsoleIcon id={e.console} size={30} />
              </span>
            )}
          </span>
          {e.antivirus && <AntivirusBadge size={14} />}
          {id && (
            <span className="tile__badge tile__badge--play">
              <Check size={14} strokeWidth={2.6} />
            </span>
          )}
          <span className="bp-gcard__tip">
            <b>{e.name}</b>
            {project && <small>{project}</small>}
          </span>
        </>
      )
    }
  }

  const key = onConsoles ? 'consoles' : `${opened ?? ''}|${find}`
  const count = onConsoles ? consoles.length : games.length
  // La estantería lee `grab` al aparecer; después, un cambio que no hagas aquí ya no se lleva el foco.
  useEffect(() => {
    grab.current = false
  }, [key, count > 0])

  return (
    <div className="bp-disc" ref={rootRef} data-bp-keys="">
      <header className="bp-disc__head">
        <span className="bp-disc__where">
          {opened && (
            <button type="button" className="bp-disc__console" data-nav-skip="" aria-label={`${consoleTitle(opened)}: volver a las consolas`} onClick={leave}>
              <ConsoleIcon id={opened} size={34} />
              <span>{consoleTitle(opened)}</span>
            </button>
          )}
        </span>
        <Tabs tab={tab} onPick={(t) => t !== tab && setPlace({ tab: t })} />
        <span className="bp-disc__find">
          {find && (
            <button type="button" data-nav-skip="" aria-label="Quitar búsqueda" onClick={clear}>
              <Search size={19} strokeWidth={2.4} />
              <span>{find}</span>
            </button>
          )}
        </span>
      </header>

      {error && !list ? (
        <div className="bp-disc__empty">
          <p>No he podido cargar el catálogo: {error}</p>
          <button type="button" className="btn" data-nav-default="" onClick={retry}>
            Reintentar
          </button>
        </div>
      ) : !list ? (
        <div className="bp-disc__empty">
          <LoaderCircle size={36} className="spin" />
        </div>
      ) : count ? (
        <Shelf
          key={key}
          count={count}
          view={view}
          spec={onConsoles ? CONSOLES : GAMES}
          label={onConsoles ? 'Consolas' : opened ? consoleTitle(opened) : 'Todos los juegos'}
          start={lastAt.get(key) ?? 0}
          grab={grab.current}
          onActive={(i) => lastAt.set(key, i)}
          cell={onConsoles ? consoleCell : gameCell}
        />
      ) : (
        <div className="bp-disc__empty">
          <p>{find ? `Nada con «${find}»` : 'El catálogo está vacío'}</p>
          {find && (
            <button type="button" className="btn" data-nav-default="" autoFocus onClick={clear}>
              Quitar búsqueda
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Las dos secciones, con los gatillos a los lados. El cursor no pasa por ellas: con el ratón se pulsan. */
function Tabs({ tab, onPick }: { tab: Tab; onPick: (t: Tab) => void }) {
  const { family, input } = useBpInput()
  const kind = input === 'mouse' ? 'pad' : input
  const one = (id: Tab, label: string) => (
    <button type="button" role="tab" className="bp-disc__tab" aria-selected={tab === id} onClick={() => onPick(id)}>
      {label}
    </button>
  )
  return (
    <div className="bp-disc__tabs" role="tablist" aria-label="Descubrir" data-nav-skip="">
      <Glyph b="lt" family={family} input={kind} />
      {one('all', 'Todos los juegos')}
      {one('consoles', 'Por consola')}
      <Glyph b="rt" family={family} input={kind} />
    </div>
  )
}

const seen = new Set<string>()

/** La carátula, tras un respiro la primera vez: al pasar deprisa no se descargan las que ni llegas a ver. */
function LateCover({ entry }: { entry: CatalogEntry }) {
  const src = entry.art?.cover
  const [go, setGo] = useState(() => !src || seen.has(src))
  useEffect(() => {
    if (go) return
    const t = window.setTimeout(() => {
      if (src) seen.add(src)
      setGo(true)
    }, 110)
    return () => window.clearTimeout(t)
  }, [go, src])
  return go ? <Cover entry={entry} /> : null
}
