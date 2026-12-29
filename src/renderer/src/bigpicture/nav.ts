/**
 * Navegación espacial para el mando (big picture).
 *
 * Desde lo que tiene el foco, «derecha» es lo que está a la derecha de verdad, no lo
 * siguiente en el HTML. Funciona sobre cualquier pantalla (también las de escritorio que
 * big picture reutiliza) sin que cada una tenga que declarar su rejilla:
 *
 * - Capas: lo que esté encima (un diálogo, el teclado, el explorador) se queda con el
 *   mando. Al cerrarse, el foco vuelve a donde estaba antes de abrirla.
 * - Grupos (`data-nav-group`): una fila recuerda dónde la dejaste; al volver a ella, entras
 *   por ahí. `data-nav-entry="active"` entra por el elemento activo (pestañas) y
 *   `data-nav-entry="first"` por el primero (el contenido de una ficha).
 * - Selectores (`data-nav-value`): izquierda y derecha cambian el valor en vez de moverse.
 * - `data-nav-default`: dónde empieza el foco en una capa. `data-nav-skip`: fuera del mando.
 * - `data-nav-wall="x"` (o `"y"`, o `"both"`): en ese eje no se sale de ahí. La fila de la
 *   portada, como en la Switch: a la izquierda del primer juego no hay nada.
 * - `data-nav-speed`: cuánto más deprisa se desplaza ahí con el stick derecho (en una lista de miles).
 * - El foco nunca se pierde: si desaparece lo que lo tenía, pasa a lo más cercano (del contenido, si estaba en él: no salta a la barra).
 */

export type Dir = 'up' | 'down' | 'left' | 'right'

export interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

const CANDIDATES = 'button, a[href], input, select, textarea, [tabindex], [data-nav]'
const LAYERS = '.bp-layer, .modal'
const TEXT_TYPES = new Set(['text', 'search', 'url', 'password', 'email', 'tel', 'number'])

export function isTextField(el: Element | null): el is HTMLInputElement | HTMLTextAreaElement {
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled
  return el instanceof HTMLInputElement && TEXT_TYPES.has(el.type) && !el.readOnly && !el.disabled
}

/** Cómo queda un elemento visto desde el foco, yendo en una dirección. */
export interface Fit {
  /** En la franja del foco: se solapan en el otro eje (la misma fila o columna). */
  beam: boolean
  /** Entero más allá del foco en esa dirección. */
  past: boolean
  /** Lo que hay que avanzar hasta su borde cercano y hasta el lejano. */
  near: number
  far: number
  /** Desvío de centro a centro en el otro eje. */
  side: number
}

/**
 * Cómo queda `to` desde `from` yendo hacia `dir`, o null si no está en esa dirección. Las
 * reglas son las de Android (FocusFinder), probadas en millones de teles: tiene que asomar más
 * allá del foco por ese lado y no taparlo por el otro (un campo ancho que queda debajo no está
 * «a la izquierda» aunque su centro lo esté).
 */
export function fit(from: Box, to: Box, dir: Dir): Fit | null {
  const horizontal = dir === 'left' || dir === 'right'
  const forward = dir === 'right' || dir === 'down'
  const fs = horizontal ? from.left : from.top
  const fe = horizontal ? from.right : from.bottom
  const ts = horizontal ? to.left : to.top
  const te = horizontal ? to.right : to.bottom
  const ok = forward ? (fs < ts || fe <= ts) && fe < te : (fe > te || fs >= te) && fs > ts
  if (!ok) return null
  const cs = horizontal ? from.top : from.left
  const ce = horizontal ? from.bottom : from.right
  const ks = horizontal ? to.top : to.left
  const ke = horizontal ? to.bottom : to.right
  return {
    beam: Math.min(ce, ke) > Math.max(cs, ks),
    past: forward ? ts >= fe : te <= fs,
    near: Math.max(0, forward ? ts - fe : fs - te),
    far: Math.max(1, forward ? te - fe : fs - ts),
    side: Math.abs((cs + ce) / 2 - (ks + ke) / 2)
  }
}

/**
 * ¿Es `a` mejor destino que `b`? Primero la franja: en horizontal, lo que está en la misma
 * fila gana siempre; en vertical, lo de la misma columna gana salvo que el otro quede entero
 * más cerca. Si la franja no decide, la distancia, con lo que se avanza pesando mucho más que
 * lo que se desvía (así «abajo» es la fila de abajo, no un elemento alineado tres filas más allá).
 */
export function beats(a: Fit, b: Fit, horizontal: boolean): boolean {
  const beam = (x: Fit, y: Fit): boolean => x.beam && !y.beam && (horizontal || !y.past || x.near < y.far)
  if (beam(a, b)) return true
  if (beam(b, a)) return false
  return 13 * a.near ** 2 + a.side ** 2 < 13 * b.near ** 2 + b.side ** 2
}

/** De arriba abajo y de izquierda a derecha (con tolerancia para lo que está en la misma fila). */
export function readingOrder<T extends { r: Box }>(items: T[]): T[] {
  return [...items].sort((a, b) => (Math.abs(a.r.top - b.r.top) > 8 ? a.r.top - b.r.top : a.r.left - b.r.left))
}

interface Cand {
  el: HTMLElement
  r: DOMRect
}

export function isNavigable(el: HTMLElement): boolean {
  if ((el as HTMLButtonElement).disabled) return false
  if (el.getAttribute('aria-disabled') === 'true') return false
  if (el instanceof HTMLInputElement && (el.readOnly || el.type === 'hidden')) return false
  if (el.tabIndex < 0 && !el.hasAttribute('data-nav')) return false
  if (el.closest('[data-nav-skip], [inert], [aria-hidden="true"]')) return false
  // Dentro de un selector ‹ valor ›, cuenta el selector entero, no sus flechas.
  if (el.parentElement?.closest('[data-nav-value]')) return false
  const r = el.getBoundingClientRect()
  if (r.width < 2 || r.height < 2) return false
  return getComputedStyle(el).visibility !== 'hidden'
}

function candidates(layer: HTMLElement): Cand[] {
  const out: Cand[] = []
  for (const el of layer.querySelectorAll<HTMLElement>(CANDIDATES)) if (isNavigable(el)) out.push({ el, r: el.getBoundingClientRect() })
  return out
}

/** La capa de arriba: la última abierta (las capas van en el HTML en el orden en que se apilan). */
export function topLayer(root: HTMLElement): HTMLElement {
  const layers = root.querySelectorAll<HTMLElement>(LAYERS)
  for (let i = layers.length - 1; i >= 0; i--) if (layers[i].getClientRects().length) return layers[i]
  return root.querySelector<HTMLElement>('.bp-main') ?? root
}

/* ------------------------------ memoria de grupos ------------------------------ */

const memory = new WeakMap<Element, HTMLElement>()

function remember(el: HTMLElement): void {
  for (let g = el.closest<HTMLElement>('[data-nav-group]'); g; g = g.parentElement?.closest<HTMLElement>('[data-nav-group]') ?? null) memory.set(g, el)
}

function isActiveItem(el: HTMLElement): boolean {
  return (
    el.getAttribute('aria-current') === 'page' ||
    el.getAttribute('aria-current') === 'true' ||
    el.getAttribute('aria-selected') === 'true' ||
    el.getAttribute('aria-pressed') === 'true' ||
    el.classList.contains('is-on') ||
    el.classList.contains('is-active')
  )
}

/**
 * Al entrar en un grupo desde fuera: su activo (pestañas, el juego elegido), donde lo dejaste
 * o su primero, según el grupo.
 */
function enterGroup(group: HTMLElement, best: HTMLElement, all: Cand[]): HTMLElement {
  const inside = all.filter((c) => group.contains(c.el))
  const entry = group.dataset.navEntry
  if (entry === 'active') {
    const a = inside.find((c) => isActiveItem(c.el))
    if (a) return a.el
  }
  const mem = memory.get(group)
  if (mem && inside.some((c) => c.el === mem)) return mem
  if (entry === 'first' || entry === 'active') {
    const f = readingOrder(inside)[0]
    if (f) return f.el
  }
  return best
}

/* ------------------------------ mover y enseñar ------------------------------ */

const reducedMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * Lleva lo enfocado a la vista con margen (el `scroll-margin` de big picture), sin pegarlo al borde.
 * Dentro de `data-nav-center` se centra: en horizontal por defecto (una tira de juegos),
 * `data-nav-center="y"` en vertical y `"both"` en los dos.
 */
export function reveal(el: HTMLElement): void {
  const axis = el.closest<HTMLElement>('[data-nav-center]')?.dataset.navCenter
  const x = axis !== undefined && axis !== 'y'
  const y = axis === 'y' || axis === 'both'
  el.scrollIntoView({ block: y ? 'center' : 'nearest', inline: x ? 'center' : 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' })
}

export function focusEl(el: HTMLElement): void {
  el.focus({ preventScroll: true })
  reveal(el)
}

/** Lo marcado con `data-nav-default`, si no el botón principal, si no lo primero en orden de lectura. */
function focusFirst(scope: HTMLElement): boolean {
  const def = [...scope.querySelectorAll<HTMLElement>('[data-nav-default]')].find(isNavigable)
  if (def) {
    focusEl(def)
    return true
  }
  const all = candidates(scope)
  const primary = all.find((c) => c.el.classList.contains('btn--primary'))
  const first = primary ?? readingOrder(all)[0]
  if (!first) return false
  focusEl(first.el)
  return true
}

function activeIn(layer: HTMLElement): HTMLElement | null {
  const a = document.activeElement as HTMLElement | null
  return a && a !== document.body && layer.contains(a) ? a : null
}

function scrollParent(el: HTMLElement, stop: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p && p !== stop.parentElement; p = p.parentElement) {
    const cs = getComputedStyle(p)
    const y = /(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2
    const x = /(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 2
    if (y || x) return p
  }
  return null
}

export type MoveResult = 'moved' | 'value' | 'edge'

export class FocusManager {
  /** Capas abiertas: a dónde volver al cerrar cada una y lo último que tuvo el foco dentro. */
  private stack: { layer: HTMLElement; ret: HTMLElement | null; focus?: HTMLElement }[] = []
  private lastRect: DOMRect | null = null
  /** Lo último estaba en el contenido (`data-nav-main`), no en la barra de secciones. */
  private lastInMain = false
  private raf = 0
  private observer: MutationObserver
  private readonly root: HTMLElement
  private readonly onChange: () => void

  constructor(root: HTMLElement, onChange: () => void) {
    this.root = root
    this.onChange = onChange
    this.observer = new MutationObserver(() => this.schedule())
    this.observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'class', 'aria-disabled'] })
    root.addEventListener('focusin', this.onFocusIn)
    root.addEventListener('focusout', this.onFocusOut)
    this.schedule()
  }

  destroy(): void {
    this.observer.disconnect()
    this.root.removeEventListener('focusin', this.onFocusIn)
    this.root.removeEventListener('focusout', this.onFocusOut)
    cancelAnimationFrame(this.raf)
    cancelAnimationFrame(this.lostRaf)
  }

  private last: HTMLElement | null = null
  private lostRaf = 0
  /**
   * El foco espera en el respaldo de la capa (la pestaña de la sección) porque el contenido aún
   * no tenía nada que enfocar (Android y Ajustes cargan un momento después): entra en cuanto lo
   * tenga, si nadie lo ha movido mientras.
   */
  private pending: { main: HTMLElement; at: HTMLElement; until: number } | null = null

  private onFocusIn = (e: FocusEvent): void => {
    const el = e.target as HTMLElement
    remember(el)
    this.last = el
    this.lastRect = el.getBoundingClientRect()
    this.lastInMain = !!el.closest('[data-nav-main]')
    // Se apunta en su capa. Una capa que aún no está en la pila (un diálogo con autoFocus, que
    // mete el foco antes de que la veamos) no borra lo último de la de debajo: ahí se vuelve.
    const owner = el.closest<HTMLElement>(LAYERS) ?? this.root.querySelector<HTMLElement>('.bp-main') ?? this.root
    const entry = this.stack.find((s) => s.layer === owner)
    if (entry) entry.focus = el
    this.onChange()
  }

  /**
   * El foco se ha ido a ninguna parte (un clic en el fondo, un campo que se quita el foco al
   * pulsar Intro, algo que se deshabilita): vuelve a donde estaba o a lo más cercano.
   * Si la ventana entera pierde el foco (un juego abierto), no se toca nada.
   */
  private onFocusOut = (): void => {
    cancelAnimationFrame(this.lostRaf)
    this.lostRaf = requestAnimationFrame(() => {
      const a = document.activeElement
      if (a && a !== document.body) return
      if (!document.hasFocus()) return
      // Si se ha cerrado (o abierto) una capa, manda la pila: el foco vuelve a donde estaba antes de abrirla.
      if (this.stack.some((e) => !e.layer.isConnected) || this.stack[this.stack.length - 1]?.layer !== this.layer()) return this.sync()
      const top = this.layer()
      const last = this.last
      if (last && last.isConnected && top.contains(last) && isNavigable(last)) last.focus({ preventScroll: true })
      else this.focusNearest(top)
    })
  }

  schedule(): void {
    if (this.raf) return
    this.raf = requestAnimationFrame(() => {
      this.raf = 0
      this.sync()
    })
  }

  layer(): HTMLElement {
    return topLayer(this.root)
  }

  focused(): HTMLElement | null {
    return activeIn(this.layer())
  }

  /** Capas abiertas y cerradas desde la última vez: a quién le toca el foco. */
  sync(): void {
    const top = this.layer()
    let ret: HTMLElement | null = null
    for (let i = this.stack.length - 1; i >= 0; i--) {
      if (!this.stack[i].layer.isConnected) {
        ret = this.stack[i].ret ?? ret
        this.stack.splice(i, 1)
      }
    }
    const idx = this.stack.findIndex((e) => e.layer === top)
    const active = document.activeElement as HTMLElement | null
    if (idx === -1) {
      // Capa nueva: se guarda a dónde volver al cerrarla (si ya se llevó el foco, lo último de la de debajo).
      const below = this.stack[this.stack.length - 1]?.focus
      const prev = below && below.isConnected && !top.contains(below) ? below : null
      const from = active && active !== document.body && !top.contains(active) ? active : (prev ?? ret)
      this.stack.push({ layer: top, ret: from })
      if (!activeIn(top)) this.focusDefault(top)
    } else {
      if (idx < this.stack.length - 1) ret = this.stack.splice(idx + 1)[0].ret ?? ret
      if (!activeIn(top)) {
        const back = [ret, this.stack[idx].focus].find((e) => e && e.isConnected && top.contains(e) && isNavigable(e))
        if (back) focusEl(back)
        else this.focusNearest(top)
      }
    }
    const p = this.pending
    if (p) {
      const stale = !p.main.isConnected || p.main.hasAttribute('inert') || document.activeElement !== p.at || performance.now() > p.until
      if (stale || focusFirst(p.main)) this.pending = null
    }
    this.onChange()
  }

  /**
   * Dónde empieza el foco en una capa. En la principal, antes el contenido (`data-nav-main`) que
   * la barra de secciones de arriba: si el contenido aún no tiene nada, lo que la capa marque.
   */
  focusDefault(layer: HTMLElement = this.layer()): boolean {
    this.pending = null
    const main = layer.querySelector<HTMLElement>('[data-nav-main]:not([inert])')
    if (!main || main === layer) return focusFirst(layer)
    if (focusFirst(main)) return true
    const ok = focusFirst(layer)
    const at = document.activeElement as HTMLElement | null
    if (ok && at && at !== document.body) this.pending = { main, at, until: performance.now() + 30_000 }
    return ok
  }

  /**
   * Lo más cercano a donde estaba el foco (cuando lo que lo tenía desaparece). Si estaba en el contenido,
   * se queda en el contenido; si ahí ya no hay nada (está cargando), espera en la sección abierta.
   */
  focusNearest(layer: HTMLElement = this.layer()): void {
    const main = this.lastInMain ? layer.querySelector<HTMLElement>('[data-nav-main]:not([inert])') : null
    const all = candidates(main ?? layer)
    const last = this.lastRect
    if (!all.length && !main) return
    if (!all.length || !last) {
      this.focusDefault(layer)
      return
    }
    const cx = (last.left + last.right) / 2
    const cy = (last.top + last.bottom) / 2
    let best = all[0]
    let bestD = Infinity
    for (const c of all) {
      const d = Math.hypot((c.r.left + c.r.right) / 2 - cx, (c.r.top + c.r.bottom) / 2 - cy)
      if (d < bestD) {
        best = c
        bestD = d
      }
    }
    focusEl(best.el)
  }

  move(dir: Dir): MoveResult {
    const layer = this.layer()
    const cur = activeIn(layer)
    if (cur && (dir === 'left' || dir === 'right') && cur.hasAttribute('data-nav-value')) {
      cur.dispatchEvent(new KeyboardEvent('keydown', { key: dir === 'left' ? 'ArrowLeft' : 'ArrowRight', bubbles: true, cancelable: true }))
      return 'value'
    }
    const all = candidates(layer)
    if (!cur || !all.some((c) => c.el === cur)) {
      if (!all.length) return 'edge'
      this.focusDefault(layer)
      return 'moved'
    }
    const from = cur.getBoundingClientRect()
    const horizontal = dir === 'left' || dir === 'right'
    const wall = cur.closest<HTMLElement>(horizontal ? '[data-nav-wall="x"], [data-nav-wall="both"]' : '[data-nav-wall="y"], [data-nav-wall="both"]')
    let best: Cand | null = null
    let bestFit: Fit | null = null
    for (const c of all) {
      if (c.el === cur) continue
      if (wall && !wall.contains(c.el)) continue
      const f = fit(from, c.r, dir)
      if (f && (!bestFit || beats(f, bestFit, horizontal))) {
        best = c
        bestFit = f
      }
    }
    if (!best) return 'edge'
    // ¿Entramos en un grupo desde fuera? Se usa el de más afuera que no contenga el actual.
    let group: HTMLElement | null = null
    for (let g = best.el.parentElement?.closest<HTMLElement>('[data-nav-group]') ?? null; g && layer.contains(g); g = g.parentElement?.closest<HTMLElement>('[data-nav-group]') ?? null) {
      if (g.contains(cur)) break
      group = g
    }
    const target = group ? enterGroup(group, best.el, all) : best.el
    focusEl(target)
    return 'moved'
  }

  /** Tab y Mayús+Tab: siguiente y anterior en orden de lectura, dentro de la capa. */
  step(delta: 1 | -1): MoveResult {
    const layer = this.layer()
    const all = readingOrder(candidates(layer))
    if (!all.length) return 'edge'
    const cur = activeIn(layer)
    const i = all.findIndex((c) => c.el === cur)
    const next = all[i < 0 ? 0 : i + delta]
    if (!next) return 'edge'
    focusEl(next.el)
    return 'moved'
  }

  /** Gatillos: una página entera arriba o abajo (o a los lados en una fila). */
  page(delta: 1 | -1): MoveResult {
    const layer = this.layer()
    const cur = activeIn(layer)
    const all = candidates(layer)
    if (!all.length) return 'edge'
    if (!cur) {
      this.focusDefault(layer)
      return 'moved'
    }
    const scroller = scrollParent(cur, layer)
    const ordered = readingOrder(all)
    if (!scroller) {
      const target = delta > 0 ? ordered[ordered.length - 1] : ordered[0]
      if (!target || target.el === cur) return 'edge'
      focusEl(target.el)
      return 'moved'
    }
    const r = cur.getBoundingClientRect()
    const sr = scroller.getBoundingClientRect()
    const vertical = scroller.scrollHeight > scroller.clientHeight + 2
    const jump = (vertical ? sr.height : sr.width) * 0.85 * delta
    const tx = (r.left + r.right) / 2 + (vertical ? 0 : jump)
    const ty = (r.top + r.bottom) / 2 + (vertical ? jump : 0)
    let best: Cand | null = null
    let bestD = Infinity
    for (const c of all) {
      if (c.el === cur || !scroller.contains(c.el)) continue
      const ahead = vertical ? (c.r.top + c.r.bottom) / 2 - (r.top + r.bottom) / 2 : (c.r.left + c.r.right) / 2 - (r.left + r.right) / 2
      if (Math.sign(ahead) !== delta) continue
      const d = Math.hypot((c.r.left + c.r.right) / 2 - tx, (c.r.top + c.r.bottom) / 2 - ty)
      if (d < bestD) {
        best = c
        bestD = d
      }
    }
    if (!best) return 'edge'
    focusEl(best.el)
    return 'moved'
  }

  /** Stick derecho: desplaza lo que se pueda desplazar alrededor del foco (o la capa entera). */
  scroll(dx: number, dy: number): void {
    const layer = this.layer()
    const cur = activeIn(layer)
    let target: HTMLElement | null = null
    for (let p: HTMLElement | null = cur ?? layer; p && p !== layer.parentElement; p = p.parentElement) {
      const cs = getComputedStyle(p)
      if ((dy && /(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2) || (dx && /(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 2)) {
        target = p
        break
      }
    }
    if (!target) {
      target = [...layer.querySelectorAll<HTMLElement>('*')].find((p) => {
        const cs = getComputedStyle(p)
        return /(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2
      }) ?? null
    }
    const k = Number(target?.dataset.navSpeed) || 1
    target?.scrollBy({ left: dx * k, top: dy * k })
  }
}
