import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { cellAt, cellsToRender, landing, scrollFor, shelfLayout, type ShelfSpec, type ShelfView } from './shelfMath'

/** Lo que pinta cada elemento. El botón, su sitio y el foco los pone la estantería. */
export interface ShelfCell {
  className: string
  label: string
  body: ReactNode
  onClick: () => void
}

/**
 * Una estantería larga para el mando, en cuadrícula o en lista: solo pinta lo que se ve (las cuentas, en
 * shelfMath.ts). Recuerda en cuál estás al cambiar de vista. Si desplazas con el stick derecho, al parar el
 * foco se queda en lo que ves en vez de volver a donde estaba.
 */
export function Shelf({
  count,
  view,
  spec,
  label,
  start,
  grab,
  onActive,
  cell
}: {
  count: number
  view: ShelfView
  spec: ShelfSpec
  label: string
  /** Dónde empieza: donde lo dejaste. */
  start: number
  /** El foco entra aquí nada más aparecer (has cambiado de lista con un botón). */
  grab: boolean
  onActive: (i: number) => void
  cell: (i: number) => ShelfCell
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [scrollTop, setScrollTop] = useState(0)
  const [active, setActive] = useState(() => Math.min(Math.max(0, start), Math.max(0, count - 1)))
  const layout = useMemo(() => shelfLayout(view, size.w, count, spec), [view, size.w, count, spec])
  const ready = size.w > 0
  const now = useRef({ layout, active })
  now.current = { layout, active }

  useLayoutEffect(() => {
    const box = boxRef.current
    const inner = innerRef.current
    if (!box || !inner) return
    const read = () => {
      const w = inner.clientWidth
      const h = box.clientHeight
      // Bajo la ficha de un juego no se pinta: se queda con lo que medía.
      if (w && h) setSize((s) => (s.w === w && s.h === h ? s : { w, h }))
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(box)
    return () => ro.disconnect()
  }, [])

  // Al aparecer, al cambiar de vista o de tamaño: el elegido, a la vista. Sin animación.
  useLayoutEffect(() => {
    const box = boxRef.current
    if (!box || !ready) return
    const y = scrollFor(now.current.active, layout, size.h)
    box.scrollTop = y
    setScrollTop(y)
  }, [ready, layout, size.h])

  useLayoutEffect(() => {
    if (ready && grab) focusCell(boxRef.current, now.current.active)
    // Solo al aparecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  const settle = useRef(0)
  useEffect(() => () => window.clearTimeout(settle.current), [])
  const onScroll = () => {
    const box = boxRef.current
    if (!box) return
    // Se vuelve a pintar al pasar de fila, no con cada píxel (se pintan dos de más por cada lado).
    const row = (y: number): number => Math.floor(y / layout.stepY)
    if (row(box.scrollTop) !== row(scrollTop)) setScrollTop(box.scrollTop)
    window.clearTimeout(settle.current)
    settle.current = window.setTimeout(() => {
      if (!box.contains(document.activeElement)) return
      const i = landing(now.current.layout, box.scrollTop, box.clientHeight, now.current.active)
      if (i !== null) focusCell(box, i)
    }, 140)
  }

  return (
    <div className={`bp-shelf bp-shelf--${view}`} ref={boxRef} onScroll={onScroll} role="group" aria-label={label} data-nav-group="" data-nav-entry="active" data-nav-wall="x" data-nav-speed="2.5">
      <div className="bp-shelf__in" ref={innerRef} style={{ height: layout.height }}>
        {ready &&
          cellsToRender(layout, scrollTop, size.h, active).map((i) => {
            const c = cell(i)
            const at = cellAt(i, layout)
            // El nombre del enfocado sale encima y no se sale de la pantalla: crece hacia el lado con más sitio.
            const right = at.col >= layout.cols / 2
            const room = right ? at.left + layout.cellW : size.w - at.left
            return (
              <button
                key={i}
                type="button"
                className={`bp-cell ${c.className}${right ? ' is-right' : ''}`}
                style={{ left: at.left, top: at.top, width: layout.cellW, height: layout.cellH, '--room': `${Math.floor(room)}px` } as CSSProperties}
                data-i={i}
                aria-label={c.label}
                aria-current={i === active ? 'true' : undefined}
                data-nav-default={i === active ? '' : undefined}
                onFocus={() => {
                  setActive(i)
                  onActive(i)
                }}
                onClick={c.onClick}
              >
                {c.body}
              </button>
            )
          })}
      </div>
    </div>
  )
}

function focusCell(box: HTMLElement | null, i: number): void {
  box?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.focus({ preventScroll: true })
}
