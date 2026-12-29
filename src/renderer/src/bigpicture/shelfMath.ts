/**
 * Las cuentas de una estantería larga (Shelf.tsx): dónde va cada elemento, en cuadrícula o en lista, y
 * cuáles hay que pintar. En Descubrir hay más de tres mil juegos: pintarlos todos no da para el mando.
 * No depende de la página: se prueba con Node (tests/bigpicture.mjs).
 */

export type ShelfView = 'grid' | 'list'

/** Las medidas que pone cada pantalla, en px del lienzo de 720. */
export interface ShelfSpec {
  grid: {
    /** Ancho mínimo de cada elemento: caben tantos por fila como quepan con él. */
    min: number
    gapX: number
    gapY: number
    /** Alto de su imagen por cada px de ancho, y lo que lleva debajo. */
    ratio: number
    under: number
    top: number
    bottom: number
  }
  list: { row: number; top: number; bottom: number }
}

export interface ShelfLayout {
  cols: number
  cellW: number
  cellH: number
  /** De una fila a la siguiente, y de una columna a la siguiente. */
  stepX: number
  stepY: number
  top: number
  height: number
  count: number
}

/** Cuántas filas de más se pintan por encima y por debajo de lo que se ve. */
const SPARE = 2

export function shelfLayout(view: ShelfView, width: number, count: number, spec: ShelfSpec): ShelfLayout {
  if (view === 'list') {
    const { row, top, bottom } = spec.list
    return { cols: 1, cellW: width, cellH: row, stepX: width, stepY: row, top, height: top + count * row + bottom, count }
  }
  const { min, gapX, gapY, ratio, under, top, bottom } = spec.grid
  const cols = Math.max(1, Math.floor((width + gapX) / (min + gapX)))
  const cellW = (width - gapX * (cols - 1)) / cols
  const cellH = Math.round(cellW * ratio) + under
  const rows = Math.ceil(count / cols)
  return { cols, cellW, cellH, stepX: cellW + gapX, stepY: cellH + gapY, top, height: top + rows * (cellH + gapY) - (rows ? gapY : 0) + bottom, count }
}

export function cellAt(i: number, l: ShelfLayout): { left: number; top: number; col: number } {
  const col = i % l.cols
  return { left: col * l.stepX, top: l.top + Math.floor(i / l.cols) * l.stepY, col }
}

/**
 * Los que hay que pintar: las filas que se ven, con alguna de más, y las de alrededor del que tiene el foco
 * aunque no se vea (mover el foco necesita que el siguiente ya exista, y el enfocado no puede desaparecer).
 */
export function cellsToRender(l: ShelfLayout, scrollTop: number, viewH: number, active: number): number[] {
  if (!l.count) return []
  const last = Math.ceil(l.count / l.cols) - 1
  const clamp = (r: number): number => Math.min(last, Math.max(0, r))
  const rows = new Set<number>()
  const add = (from: number, to: number): void => {
    for (let r = clamp(from); r <= clamp(to); r++) rows.add(r)
  }
  add(Math.floor((scrollTop - l.top) / l.stepY) - SPARE, Math.floor((scrollTop + viewH - l.top) / l.stepY) + SPARE)
  const row = Math.floor(active / l.cols)
  add(row - SPARE, row + SPARE)
  const out: number[] = []
  for (const r of [...rows].sort((a, b) => a - b)) for (let i = r * l.cols; i < Math.min(l.count, (r + 1) * l.cols); i++) out.push(i)
  return out
}

/**
 * Tras desplazar con el stick derecho: dónde cae el foco para seguir a la vista (la misma columna, en la
 * fila entera más cercana), o null si el enfocado aún se ve.
 */
export function landing(l: ShelfLayout, scrollTop: number, viewH: number, active: number): number | null {
  if (!l.count) return null
  const at = cellAt(active, l).top
  if (at + l.cellH > scrollTop && at < scrollTop + viewH) return null
  const last = Math.ceil(l.count / l.cols) - 1
  const first = Math.ceil((scrollTop - l.top) / l.stepY)
  const end = Math.floor((scrollTop + viewH - l.top - l.cellH) / l.stepY)
  const row = Math.min(last, Math.max(0, at < scrollTop ? first : Math.max(first, end)))
  return Math.min(l.count - 1, row * l.cols + (active % l.cols))
}

/** El desplazamiento que deja un elemento a la vista, hacia el centro (al llegar o al cambiar de vista). */
export function scrollFor(i: number, l: ShelfLayout, viewH: number): number {
  if (i < l.cols) return 0
  const y = cellAt(i, l).top - (viewH - l.cellH) / 2
  return Math.round(Math.max(0, Math.min(y, l.height - viewH)))
}
