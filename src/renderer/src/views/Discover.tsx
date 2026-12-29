import { useDeferredValue, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight, Download, LayoutGrid, LoaderCircle, Plus, RefreshCw, Search, X } from 'lucide-react'
import { consoleInfo, FAMILIES } from '@shared/consoles'
import { parseRepoInput, repoLabel, repoUrl } from '@shared/forge'
import type { DiscoverEntry } from '@shared/types'
import { consolesOf, consoleTitle, isConsoleGame, projectOf, searchList, sortList, type DiscoverOrder } from '../bigpicture/catalogList'
import { cellAt, cellsToRender, shelfLayout, type ShelfSpec } from '../bigpicture/shelfMath'
import { AntivirusBadge } from '../components/Antivirus'
import { ConsoleIcon } from '../components/ConsoleIcon'
import { cssVars, LateCover, Seg, Toggle } from '../components/ui'
import { api } from '../lib/api'
import { useApp } from '../lib/context'
import { daysAgo, shortNumber } from '../lib/format'
import { useDiscoverList } from '../lib/useDiscoverList'
import '../styles/discover.css'

const ORDERS: { id: DiscoverOrder; label: string }[] = [
  { id: 'downloads', label: 'Descargas' },
  { id: 'new', label: 'Novedad' },
  { id: 'name', label: 'A-Z' }
]
const ORDER_KEY = 'rl:discover-order'
const PC_KEY = 'rl:discover-pc'

/** Las medidas de la cuadrícula: la carátula y, debajo, el nombre (dos líneas) y el proyecto. */
const GRID: ShelfSpec = {
  grid: { min: 158, gapX: 20, gapY: 22, ratio: 4 / 3, under: 68, top: 8, bottom: 12 },
  list: { row: 1, top: 0, bottom: 0 }
}

// Mientras el launcher siga abierto, al volver a Descubrir estás donde lo dejaste.
interface Place {
  q: string
  console: string | null
  /** Hasta dónde habías bajado, en qué juego estabas y en qué lista. */
  key: string
  top: number
  at: number
}
let last: Place = { q: '', console: null, key: '', top: 0, at: 0 }

/** Deja puesta una búsqueda en todas las consolas (desde la biblioteca, si allí no está). */
export function searchInDiscover(q: string): void {
  last = { q, console: null, key: '', top: 0, at: 0 }
}

const games = (n: number): string => (n === 1 ? '1 juego' : `${n.toLocaleString('es-ES')} juegos`)

/**
 * Descubrir en el escritorio: arriba, la barra de consolas; debajo, todos sus juegos en una cuadrícula, por
 * descargas, por novedad o de la A a la Z. El mismo campo busca y, si pegas el enlace de un repositorio, lo añade.
 */
export function DiscoverView() {
  const { state, openAdd, goTo, run } = useApp()
  const { list, error, retry } = useDiscoverList()
  const [q, setQ] = useState(last.q)
  const [only, setOnly] = useState(last.console)
  const [pc, setPc] = useState(() => localStorage.getItem(PC_KEY) === '1')
  const [order, setOrder] = useState<DiscoverOrder>(() => ORDERS.find((o) => o.id === localStorage.getItem(ORDER_KEY))?.id ?? 'downloads')
  const query = useDeferredValue(q)
  last.q = q
  last.console = only

  const link = useMemo(() => parseRepoInput(query), [query])
  const consoles = useMemo(() => consolesOf(list ?? []), [list])
  const shown = useMemo(() => {
    const inPlace = (list ?? []).filter((e) => (only ? e.console === only : pc || isConsoleGame(e)))
    const found = searchList(inPlace, query)
    // Un enlace pegado: si el catálogo ya lo tiene, sale el primero, sea de la consola que sea.
    const known = link ? (list ?? []).filter((e) => repoLabel(e).toLowerCase() === repoLabel(link).toLowerCase()) : []
    return [...known, ...sortList(found, order).filter((e) => !known.includes(e))]
  }, [list, only, pc, query, link, order])
  // Las que ya tienes, por servidor y nombre: el mismo «usuario/proyecto» en otro servidor es otro proyecto.
  const mine = useMemo(() => new Set(state.games.map((g) => repoLabel(g.entry).toLowerCase())), [state.games])
  /** Lo que hay con esa búsqueda fuera de lo que se está viendo. */
  const elsewhere = list && !shown.length && query.trim() ? searchList(list, query).length : 0

  const pickOrder = (o: DiscoverOrder) => {
    localStorage.setItem(ORDER_KEY, o)
    setOrder(o)
  }
  const togglePc = (on: boolean) => {
    localStorage.setItem(PC_KEY, on ? '1' : '0')
    setPc(on)
  }
  const everywhere = () => {
    setOnly(null)
    if (!searchList(list ?? [], query).some(isConsoleGame)) togglePc(true)
  }
  const add = link && (
    <button type="submit" className="btn btn--small btn--accent">
      <Plus size={16} />
      Añadir
    </button>
  )

  const card = (e: DiscoverEntry): { title: string; onClick: () => void; body: ReactNode } => {
    const have = mine.has(repoLabel(e).toLowerCase())
    const project = projectOf(e)
    const when = daysAgo(e.since)
    const downloads = e.downloads !== undefined ? `${e.downloads.toLocaleString('es-ES')} descargas` : undefined
    return {
      title: [
        have ? `${e.name}: ya está en tu biblioteca` : `Añadir ${e.name}`,
        [e.version && `Versión ${e.version}`, e.size, downloads].filter(Boolean).join(' · '),
        when && `Primera versión: ${when}`,
        e.antivirus && 'Aviso de antivirus'
      ]
        .filter(Boolean)
        .join('\n'),
      onClick: () => (have ? goTo('library', repoLabel(e)) : openAdd(repoUrl(e))),
      body: (
        <>
          <span className="dcard__cover">
            <LateCover entry={e} />
            <span className="stamp">
              <ConsoleIcon id={e.console} size={24} title={consoleTitle(e.console)} />
            </span>
            {e.antivirus && <AntivirusBadge />}
            {have && (
              <span className="tile__badge tile__badge--play" title="En tu biblioteca">
                <Check size={13} strokeWidth={2.6} />
              </span>
            )}
          </span>
          <span className="dcard__name">{e.name}</span>
          <span className="dcard__meta">
            {project && <span className="dcard__project">{project}</span>}
            {order === 'new'
              ? when && <span className="dcard__n">{when}</span>
              : e.downloads !== undefined && (
                  <span className="dcard__n">
                    <Download size={12} strokeWidth={2.4} aria-label="Descargas" />
                    {shortNumber(e.downloads)}
                  </span>
                )}
          </span>
        </>
      )
    }
  }

  const key = `${only ?? ''}|${pc}|${order}|${query.trim()}`
  return (
    <div className="disc">
      <ConsoleBar consoles={consoles} only={only} onPick={setOnly} />

      <form
        className="disc__tools"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (parseRepoInput(q)) openAdd(q.trim())
        }}
      >
        <label className="search disc__search">
          <Search size={16} />
          <input
            className="input"
            value={q}
            placeholder="Busca un juego o pega el enlace de su repositorio"
            aria-label="Buscar un juego o pegar el enlace de un repositorio (GitHub, Gitea o Forgejo)"
            title="Ctrl+F"
            spellCheck={false}
            data-search=""
            onChange={(ev) => setQ(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key !== 'Escape') return
              ev.stopPropagation()
              if (q) setQ('')
              else ev.currentTarget.blur()
            }}
          />
          {(query.trim() || only) && list && <span className="disc__count">{games(shown.length)}</span>}
          {q && (
            <button type="button" className="side__clear" aria-label="Quitar búsqueda" title="Quitar búsqueda" onClick={() => setQ('')}>
              <X size={14} />
            </button>
          )}
        </label>
        {add}
        <div className="disc__end">
          {!only && (
            <span className="disc__pc">
              También PC y móvil
              <Toggle on={pc} onChange={togglePc} label="También juegos de PC y móvil" />
            </span>
          )}
          <Seg value={order} onChange={pickOrder} options={ORDERS} label="Ordenar por" />
        </div>
      </form>

      {!list ? (
        <div className="disc__empty">
          {error ? (
            <>
              <p>No he podido cargar el catálogo: {error}</p>
              <button type="button" className="btn" onClick={retry}>
                <RefreshCw size={17} />
                Reintentar
              </button>
            </>
          ) : (
            <LoaderCircle size={32} className="spin" aria-label="Cargando el catálogo" />
          )}
        </div>
      ) : shown.length ? (
        <GameGrid key={key} id={key} list={shown} card={card}>
          <p className="hint disc__from">
            Catálogo:{' '}
            <button type="button" className="link" onClick={() => void run(() => api.openUrl('https://recomplauncher.com'))}>
              RecompLauncher
            </button>
          </p>
        </GameGrid>
      ) : (
        <div className="disc__empty">
          <p>{link ? `${repoLabel(link)} no está en el catálogo, pero puedes añadirlo.` : `Nada con «${query.trim()}»${only ? ` en ${consoleTitle(only)}` : ''}.`}</p>
          {link ? (
            <button type="button" className="btn btn--primary" onClick={() => openAdd(q.trim())}>
              <Plus size={20} />
              Añadir
            </button>
          ) : (
            elsewhere > 0 && (
              <button type="button" className="btn" onClick={everywhere}>
                {elsewhere === 1 ? 'Ver el que hay' : `Ver los ${elsewhere.toLocaleString('es-ES')} que hay`} {only ? 'en otras consolas' : 'en PC y móvil'}
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}

/* ------------------------------ la barra de consolas ------------------------------ */

/**
 * Las consolas en una tira que se desplaza: con la rueda del ratón, con las flechas de los lados o con las del
 * teclado. Van por marcas, como en el resto de la app.
 */
function ConsoleBar({ consoles, only, onPick }: { consoles: { id: string; count: number }[]; only: string | null; onPick: (id: string | null) => void }) {
  const strip = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ left: false, right: false })
  const ready = consoles.length > 0

  useLayoutEffect(() => {
    const el = strip.current
    if (!el) return
    const look = () => {
      const left = el.scrollLeft > 2
      const right = el.scrollLeft < el.scrollWidth - el.clientWidth - 2
      setMore((m) => (m.left === left && m.right === right ? m : { left, right }))
    }
    look()
    const ro = new ResizeObserver(look)
    ro.observe(el)
    // La rueda desplaza la tira. Con React el aviso es pasivo y no se podría parar el de la página.
    const wheel = (ev: WheelEvent) => {
      if (Math.abs(ev.deltaY) <= Math.abs(ev.deltaX)) return
      ev.preventDefault()
      el.scrollLeft += ev.deltaY
    }
    el.addEventListener('scroll', look, { passive: true })
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', look)
      el.removeEventListener('wheel', wheel)
    }
  }, [ready])

  // Al volver a Descubrir, la elegida puede estar fuera de la vista.
  useLayoutEffect(() => {
    strip.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
    // Solo al aparecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  const page = (d: number) => {
    const el = strip.current
    el?.scrollBy({ left: d * el.clientWidth * 0.8, behavior: 'smooth' })
  }
  const onKeyDown = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (ev.key === 'ArrowDown') {
      const cell = document.querySelector<HTMLElement>('.dgrid [tabindex="0"]')
      if (!cell) return
      ev.preventDefault()
      cell.focus()
      return
    }
    const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    ev.preventDefault()
    const all = [...ev.currentTarget.querySelectorAll<HTMLElement>('button')]
    const next = all[all.indexOf(document.activeElement as HTMLElement) + d]
    next?.focus({ preventScroll: true })
    next?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }

  const item = (id: string | null, label: string, title: string, icon: ReactNode, color?: string) => (
    <button
      key={id ?? 'all'}
      type="button"
      className="conbar__item"
      style={color ? cssVars({ '--c': color }) : undefined}
      title={title}
      aria-pressed={only === id}
      tabIndex={only === id ? 0 : -1}
      onClick={() => onPick(id)}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
  const families = FAMILIES.map((f) => ({ ...f, list: consoles.filter((c) => consoleInfo(c.id).family === f.id) })).filter((f) => f.list.length)

  return (
    <div className={`conbar${more.left ? ' has-left' : ''}${more.right ? ' has-right' : ''}`}>
      <div className="conbar__strip" ref={strip} role="group" aria-label="Consolas" onKeyDown={onKeyDown}>
        {item(null, 'Todas', 'Todas las consolas', <LayoutGrid size={26} strokeWidth={1.9} />)}
        {families.map((f) => (
          <div key={f.id} className="conbar__family" role="group" aria-label={f.name}>
            {f.list.map(({ id, count }) => {
              const c = consoleInfo(id)
              return item(id, id === 'other' ? 'Sin clasificar' : c.short, `${consoleTitle(id)} · ${games(count)}`, <ConsoleIcon id={id} size={30} />, c.color)
            })}
          </div>
        ))}
      </div>
      <button type="button" className="conbar__more conbar__more--left" aria-label="Consolas anteriores" tabIndex={-1} onClick={() => page(-1)}>
        <ChevronLeft size={20} />
      </button>
      <button type="button" className="conbar__more conbar__more--right" aria-label="Más consolas" tabIndex={-1} onClick={() => page(1)}>
        <ChevronRight size={20} />
      </button>
    </div>
  )
}

/* ------------------------------ la cuadrícula ------------------------------ */

/**
 * La cuadrícula de juegos. Son miles: solo se pintan los que se ven y los de alrededor del foco (las cuentas, en
 * bigpicture/shelfMath.ts). Con las flechas se pasa de uno a otro.
 */
function GameGrid({ id, list, card, children }: { id: string; list: DiscoverEntry[]; card: (e: DiscoverEntry) => { title: string; onClick: () => void; body: ReactNode }; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [top, setTop] = useState(0)
  const [picked, setPicked] = useState(() => (last.key === id ? last.at : 0))
  // Al ponerse al día por detrás, la lista puede llegar más corta.
  const active = Math.min(picked, list.length - 1)
  const setActive = (i: number) => {
    last.at = i
    setPicked(i)
  }
  const goTo = useRef<number | null>(null)
  const l = useMemo(() => shelfLayout('grid', size.w, list.length, GRID), [size.w, list.length])

  useLayoutEffect(() => {
    const b = box.current
    const i = inner.current
    if (!b || !i) return
    const read = () => setSize((s) => (s.w === i.clientWidth && s.h === b.clientHeight ? s : { w: i.clientWidth, h: b.clientHeight }))
    read()
    const ro = new ResizeObserver(read)
    ro.observe(b)
    return () => ro.disconnect()
  }, [])

  const ready = size.w > 0
  // La misma lista que la última vez: donde la dejaste. Otra: arriba.
  useLayoutEffect(() => {
    if (!ready || !box.current) return
    if (last.key === id) box.current.scrollTop = last.top
    else last.at = 0
    last.key = id
    last.top = box.current.scrollTop
    setTop(last.top)
    // Solo al aparecer (cada lista es otra cuadrícula).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  const onScroll = () => {
    const y = box.current?.scrollTop ?? 0
    last.top = y
    // Se vuelve a pintar al pasar de fila, no con cada píxel (se pintan dos de más por cada lado).
    if (Math.floor(y / l.stepY) !== Math.floor(top / l.stepY)) setTop(y)
  }

  useLayoutEffect(() => {
    if (goTo.current === null) return
    goTo.current = null
    const el = box.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const onKeyDown = (ev: KeyboardEvent<HTMLDivElement>) => {
    const i = Number((ev.target as HTMLElement).dataset.i ?? -1)
    if (i < 0 || ev.ctrlKey || ev.altKey) return
    const end = list.length - 1
    const page = Math.max(1, Math.floor(size.h / l.stepY)) * l.cols
    const to: Record<string, number> = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - l.cols, ArrowDown: i + l.cols, PageUp: i - page, PageDown: i + page, Home: 0, End: end }
    if (to[ev.key] === undefined) return
    ev.preventDefault()
    if (ev.key === 'ArrowUp' && i < l.cols) {
      // Por encima de la primera fila está la barra de consolas.
      document.querySelector<HTMLElement>('.conbar [aria-pressed="true"]')?.focus()
      return
    }
    const n = Math.min(end, Math.max(0, to[ev.key]))
    if (n === i) return
    goTo.current = n
    setActive(n)
  }

  return (
    <div className="dgrid" ref={box} onScroll={onScroll} onKeyDown={onKeyDown}>
      <div className="dgrid__in" ref={inner} style={{ height: l.height }}>
        {ready &&
          cellsToRender(l, top, size.h, active).map((i) => {
            const e = list[i]
            const at = cellAt(i, l)
            const c = card(e)
            return (
              <button
                key={`${e.host ?? ''}/${e.repo}/${e.id}`}
                type="button"
                className="dcard"
                style={{ left: at.left, top: at.top, width: l.cellW, height: l.cellH }}
                data-i={i}
                tabIndex={i === active ? 0 : -1}
                title={c.title}
                onFocus={() => setActive(i)}
                onClick={c.onClick}
              >
                {c.body}
              </button>
            )
          })}
      </div>
      {children}
    </div>
  )
}
