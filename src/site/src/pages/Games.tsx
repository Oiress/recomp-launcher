import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { consolesOf } from '@renderer/bigpicture/catalogList'
import { ConsoleIcon } from '@renderer/components/ConsoleIcon'
import { consoleInfo } from '@shared/consoles'
import { Card } from '../components/Card'
import { SystemIcon } from '../components/Icons'
import { browse, EVERYTHING, fromQuery, toQuery, type Browse, type Order } from '../data/browse'
import type { GameCard, Platform } from '../data/types'
import { link } from '../lib/links'
import { useArrows } from '../lib/pad'
import { count } from '../lib/text'

const ORDERS: { id: Order; name: string }[] = [
  { id: 'nuevo', name: 'Novedad' },
  { id: 'az', name: 'A-Z' }
]
const PLATFORM: { id: Platform; name: string }[] = [
  { id: 'windows', name: 'Windows' },
  { id: 'linux', name: 'Linux' },
  { id: 'android', name: 'Android' }
]

export function Games({ games }: { games: GameCard[] }) {
  const consoles = useMemo(() => consolesOf(games), [games])
  const [b, setB] = useState<Browse>(EVERYTHING)
  const ready = useRef(false)

  // La página llega con todos; lo que pida la dirección se pone al abrirla (y al ir atrás o adelante).
  useEffect(() => {
    const read = () => setB(fromQuery(location.search, consoles.map((c) => c.id)))
    read()
    if (location.hash === '#buscar') document.getElementById('buscar')?.focus()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [consoles])
  useEffect(() => {
    if (!ready.current) {
      ready.current = true
      return
    }
    delete document.documentElement.dataset.espera
    const to = location.pathname + toQuery(b)
    if (to !== location.pathname + location.search) history.replaceState(history.state, '', to)
  }, [b])

  const list = useMemo(() => browse(games, b), [games, b])
  const set = (x: Partial<Browse>) => setB((o) => ({ ...o, ...x }))
  const grid = useArrows<HTMLUListElement>('both')
  const filtered = b.console || b.platform || b.query.trim()

  return (
    <div className="disc">
      <h1 className="sr">Juegos</h1>
      <Consoles consoles={consoles} total={games.length} on={b.console} choose={(console) => set({ console })} />
      <div className="wrap wrap--wide">
        <div className="disc__barra">
          <p className="disc__cuantos" aria-live="polite">
            <b>{b.console ? consoleInfo(b.console).name : 'Todos'}</b> {count(list.length, 'juego', 'juegos')}
          </p>
          <label className="busca">
            <Search size={18} strokeWidth={2.2} aria-hidden />
            <input id="buscar" type="search" placeholder="Buscar" aria-label="Buscar un juego" autoComplete="off" spellCheck={false} value={b.query} onChange={(e) => set({ query: e.target.value })} />
            {b.query && (
              <button type="button" onClick={() => set({ query: '' })} aria-label="Borrar la búsqueda">
                <X size={16} strokeWidth={2.4} />
              </button>
            )}
          </label>
          <div className="seg seg--so" role="group" aria-label="Sistema">
            <button type="button" aria-pressed={!b.platform} onClick={() => set({ platform: undefined })}>
              Todos
            </button>
            {PLATFORM.map((p) => (
              <button key={p.id} type="button" aria-pressed={b.platform === p.id} onClick={() => set({ platform: p.id })}>
                <SystemIcon id={p.id} size={16} />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label="Orden">
            {ORDERS.map((o) => (
              <button key={o.id} type="button" aria-pressed={b.order === o.id} onClick={() => set({ order: o.id })}>
                {o.name}
              </button>
            ))}
          </div>
        </div>
        {list.length ? (
          <ul className="rejilla" ref={grid}>
            {list.map((g, i) => (
              <li key={g.id}>
                <Card game={g} sizes="(max-width: 560px) 46vw, (max-width: 900px) 30vw, 210px" first={i < 6} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="vacio">
            <p>Aquí no hay ninguno así.</p>
            <button className="btn btn--glass" type="button" onClick={() => setB(EVERYTHING)}>
              Ver todos
            </button>
          </div>
        )}
        <p className="disc__pie">
          {filtered && !list.length ? 'Puede que esté en el launcher: ' : 'Estos son los que hemos revisado uno a uno. '}
          Descubrir, en el <a href={link.home}>launcher</a>, tiene más de tres mil, y puedes añadir cualquiera con el enlace de su repositorio.
        </p>
      </div>
    </div>
  )
}

/** La barra de consolas de Descubrir. Si no cabe, se desplaza, y sus bordes dicen que hay más. */
function Consoles({ consoles, total, on, choose }: { consoles: { id: string; count: number }[]; total: number; on?: string; choose: (id?: string) => void }) {
  const [more, setMore] = useState({ left: false, right: false })
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = strip.current
    if (!el) return
    const look = () => {
      const left = el.scrollLeft > 4
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
      setMore((m) => (m.left === left && m.right === right ? m : { left, right }))
    }
    look()
    const size = new ResizeObserver(look)
    size.observe(el)
    el.addEventListener('scroll', look, { passive: true })
    return () => {
      size.disconnect()
      el.removeEventListener('scroll', look)
    }
  }, [])
  useEffect(() => {
    const el = strip.current
    const item = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (el && item) el.scrollTo({ left: item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2, behavior: 'smooth' })
  }, [on])
  const slide = (d: number) => strip.current?.scrollBy({ left: d * strip.current.clientWidth * 0.7, behavior: 'smooth' })

  return (
    <div className={`conbar${more.left ? ' has-left' : ''}${more.right ? ' has-right' : ''}`}>
      <div className="conbar__strip" ref={strip} role="group" aria-label="Consola">
        <button type="button" className="conbar__item" aria-pressed={!on} onClick={() => choose(undefined)}>
          <span className="conbar__todos" aria-hidden>
            {total}
          </span>
          Todos
        </button>
        {consoles.map((c) => {
          const info = consoleInfo(c.id)
          return (
            <button key={c.id} type="button" className="conbar__item" aria-pressed={on === c.id} style={{ '--c': info.color } as React.CSSProperties} onClick={() => choose(on === c.id ? undefined : c.id)} title={info.name}>
              <ConsoleIcon id={c.id} size={30} />
              {info.short}
            </button>
          )
        })}
      </div>
      <button type="button" className="conbar__more conbar__more--left" onClick={() => slide(-1)} aria-label="Ver las de antes" tabIndex={-1} data-nav-skip>
        <ChevronLeft size={22} />
      </button>
      <button type="button" className="conbar__more conbar__more--right" onClick={() => slide(1)} aria-label="Ver más consolas" tabIndex={-1} data-nav-skip>
        <ChevronRight size={22} />
      </button>
    </div>
  )
}
