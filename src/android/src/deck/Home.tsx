// Portada del modo Deck, como el menú HOME de la Switch: en el centro de la pantalla, la fila de tus juegos
// (el último que jugaste primero), cada uno con su carátula, la misma que en la interfaz táctil, y el nombre
// del elegido en un globo encima. Detrás, el fondo del elegido (Backdrop, en Deck.tsx). Los que no están
// instalados se ven apagados y con una nube, como los programas archivados de la Switch. Ⓐ juega (o abre la
// ficha si no está instalado) y Ⓧ abre la ficha.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { AndroidEntry } from '@shared/android'
import { useBindings } from '@renderer/bigpicture/keys'
import { Art, Icon } from '../components/ui'
import { isInstalled, libraryEntries, updateFor, useApp, type State } from '../lib/app'
import type { Player } from '../views/Cloud'
import { jobText } from '../views/Library'

/** El elegido es «Descubrir más juegos», al final de la fila. */
const ADD = '+descubrir'
/** Lo que sale el cursor por cada lado de la carátula: el globo del nombre empieza en su borde. */
const RING = 8

// Al volver de otra sección sigue elegido el mismo.
let lastSel: string | null = null

export function DeckHome({
  onOpen,
  onDiscover,
  player,
  onSelected
}: {
  onOpen: (id: string) => void
  onDiscover: () => void
  player: Player
  /** El juego elegido, para poner su fondo detrás; null en «Descubrir más juegos» y al salir de la portada. */
  onSelected: (id: string | null) => void
}) {
  const s = useApp()
  const mine = libraryEntries(s)
  // Sin juegos todavía: los del catálogo del launcher, para empezar.
  const list = useMemo(() => (mine.length ? mine : s.curated.slice(0, 12)), [mine, s.curated])
  /** El elegido: un juego o, al final de la fila, «Descubrir más juegos» (ADD). */
  const [selId, setSelId] = useState(lastSel)
  const select = (id: string) => setSelId((lastSel = id))
  const addRef = useBindings<HTMLButtonElement>({ a: { label: 'Abrir', run: () => false } })
  const sel = list.find((e) => e.id === selId) ?? list[0] ?? null
  const onAdd = selId === ADD || !sel
  const stripRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLParagraphElement>(null)

  const selected = onAdd ? null : (sel?.id ?? null)
  useEffect(() => onSelected(selected), [selected])
  useEffect(() => () => onSelected(null), [])

  // Al llegar, la fila ya enseña el elegido, sin ir hasta él. Y si cambia el orden, también: al volver de un
  // juego, pasa a ser el primero.
  const order = list.map((e) => e.id).join()
  useLayoutEffect(() => {
    stripRef.current?.querySelector('.dk-cover.is-selected')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
  }, [s.ready, order])

  // El nombre del elegido va encima de su carátula, como en la Switch, desde el borde del cursor, y lo sigue
  // cuando la fila se desplaza. Sin salirse de la pantalla: si no cabe, se corre hacia la izquierda.
  const place = useRef(() => {})
  place.current = () => {
    const strip = stripRef.current
    const label = labelRef.current
    const row = label?.parentElement
    if (!strip || !label || !row) return
    const tile = strip.querySelector<HTMLElement>('.dk-cover.is-selected')
    if (!tile) return
    const r = row.getBoundingClientRect()
    const t = tile.getBoundingClientRect()
    const edge = (parseFloat(getComputedStyle(strip).paddingLeft) || 28) - RING
    const max = Math.max(edge, r.width - edge - label.offsetWidth)
    const x = Math.min(Math.max(t.left - r.left - RING, edge), max)
    label.style.transform = `translateX(${Math.round(x)}px)`
    // Si el elegido se ha ido de la vista (al desplazar la fila con el dedo), el nombre se va con él.
    label.style.visibility = t.right < r.left || t.left > r.right ? 'hidden' : ''
  }
  useLayoutEffect(() => place.current())

  useEffect(() => {
    const strip = stripRef.current
    const label = labelRef.current
    if (!strip || !label) return
    let raf = 0
    const queue = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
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
    // Una vez por fila: hasta que hay juegos no hay fila.
  }, [s.ready])

  if (!s.ready) return <div className="dk-home" />
  const job = !onAdd && sel ? jobText(s, sel) : null
  return (
    <div className="dk-home">
      <section className="dk-home__row" aria-label="Juegos">
        <p className="dk-tip dk-home__label" ref={labelRef} aria-live="polite">
          <b>{onAdd || !sel ? 'Descubrir más juegos' : sel.name}</b>
          {/* Que esté instalado o que haya versión nueva ya se ve en su carátula. */}
          {job && <small>{job.pct !== undefined ? `${job.text} · ${Math.round(job.pct * 100)} %` : job.text}</small>}
        </p>
        {/* Izquierda y derecha no salen de la fila; al volver a ella desde fuera, al elegido (spatial.ts). */}
        <div className="dk-strip" ref={stripRef} data-nav-wall="x" data-nav-entry="">
          {list.map((e) => (
            <HomeCover key={e.id} entry={e} s={s} selected={!onAdd && e.id === sel?.id} onSelect={() => select(e.id)} onOpen={onOpen} player={player} />
          ))}
          <button
            ref={addRef}
            type="button"
            className={onAdd ? 'dk-cover dk-cover--add is-selected' : 'dk-cover dk-cover--add'}
            aria-label="Descubrir más juegos"
            data-autofocus={onAdd ? true : undefined}
            data-nav-active={onAdd ? '' : undefined}
            onClick={onDiscover}
            onFocus={() => select(ADD)}
          >
            <Icon name="plus" size={56} />
          </button>
        </div>
      </section>

      {/* Abajo, donde la Switch no pone nada: por qué la fila trae juegos que no tienes. */}
      {!mine.length && <p className="dk-home__note">No tienes ningún juego instalado: estos son del catálogo.</p>}
    </div>
  )
}

function HomeCover({
  entry,
  s,
  selected,
  onSelect,
  onOpen,
  player
}: {
  entry: AndroidEntry
  s: State
  selected: boolean
  onSelect: () => void
  onOpen: (id: string) => void
  player: Player
}) {
  const installed = isInstalled(s, entry)
  const job = jobText(s, entry)
  const update = updateFor(s, entry)
  const canPlay = installed && !s.jobs[entry.id]
  const ref = useBindings<HTMLButtonElement>(
    canPlay
      ? {
          a: { label: player.checking === entry.id ? 'Comprobando…' : 'Jugar', run: () => player.start(entry) },
          x: { label: 'Ficha', run: () => onOpen(entry.id), sound: null }
        }
      : { a: { label: 'Ficha', run: () => onOpen(entry.id), sound: null } }
  )
  return (
    <button
      ref={ref}
      type="button"
      className={`dk-cover${selected ? ' is-selected' : ''}${installed ? '' : ' is-off'}`}
      data-autofocus={selected ? true : undefined}
      data-nav-active={selected ? '' : undefined}
      aria-label={entry.name}
      onClick={() => onOpen(entry.id)}
      onFocus={onSelect}
    >
      <span className="dk-cover__frame">
        {/* La carátula de la interfaz táctil; sin ninguna, su nombre. */}
        <Art entry={entry} kind="cover" named className="dk-cover__art" />
        {job && (
          <span className="dk-cover__progress">
            <span className={job.pct === undefined ? 'is-indeterminate' : undefined} style={{ width: `${Math.round((job.pct ?? 0.35) * 100)}%` }} />
          </span>
        )}
      </span>
      {update && !job && (
        <span className="dk-cover__badge" title="Nueva versión">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path d="M12 18.5V6M6.5 11.5 12 6l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
      {/* Sin instalar, como los programas archivados de la Switch: la nube abajo a la izquierda. */}
      {!installed && !job && (
        <span className="dk-cover__cloud" title="Sin instalar">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
            <path
              d="M7 17.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.5 1.5 3.75 3.75 0 0 1 .6 7.4M12 11.5v8M9 16.5l3 3 3-3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}
    </button>
  )
}
