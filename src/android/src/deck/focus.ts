// El foco del modo Deck, que no se pierde nunca (moverse con la cruceta está en lib/spatial.ts).
//
// El contenido es lo que lleva `data-nav-main` y no está tapado (`inert`): la sección o, encima, la ficha
// de un juego. Sobre él, siempre, la barra de secciones.
// - Al cambiar de sección o abrir una ficha, el foco entra en ella. Si aún no hay dónde ponerlo (está
//   cargando), espera en el botón de la sección, en la barra, y entra en cuanto lo haya si no lo has movido.
// - Al cerrar la ficha, vuelve a donde estaba.
// - Si desaparece lo que lo tenía, se queda en su mismo sitio: su fila, su tarjeta… Al pulsar «Iniciar
//   sesión», por ejemplo, en el botón que sale en su lugar, no en el de otra tarjeta.
// Con el dedo no hace nada: la primera tecla lo pone donde estaba.
import { useLayoutEffect, useRef, type RefObject } from 'react'
import { focusables, focusEl, focusFirst, topLayer } from '../lib/spatial'

/** Lo último que tuvo el foco en una capa o en el contenido, dónde estaba y lo que lo contiene, de dentro afuera. */
interface Spot {
  el: HTMLElement
  box: DOMRect
  around: HTMLElement[]
}

/** Cuánto espera en la barra a que la sección tenga algo que enfocar. */
const WAIT = 30_000
/** Un botón que se apaga un momento mientras trabaja se queda con el foco si vuelve antes de esto. */
const PATIENCE = 600

const byKeys = (): boolean => document.documentElement.dataset.input === 'keys'

/** Lo que separa dos tramos (0 si se tocan). */
const gap = (a0: number, a1: number, b0: number, b1: number): number => Math.max(0, a0 - b1, b0 - a1)

function closest(all: HTMLElement[], box: DOMRect): HTMLElement | undefined {
  let best: HTMLElement | undefined
  let score = Infinity
  for (const el of all) {
    const r = el.getBoundingClientRect()
    const away = Math.hypot(gap(r.left, r.right, box.left, box.right), gap(r.top, r.bottom, box.top, box.bottom))
    const side = Math.hypot((r.left + r.right - box.left - box.right) / 2, (r.top + r.bottom - box.top - box.bottom) / 2)
    const n = away + side * 0.1
    if (n < score) {
      score = n
      best = el
    }
  }
  return best
}

/** Nada tiene el foco, o lo tiene algo que ya no se puede usar. */
function lost(): boolean {
  const a = document.activeElement
  return !a || a === document.body || !!a.closest('[inert]') || a.matches(':disabled')
}

export class Keeper {
  private root: HTMLElement | null = null
  private readonly spots = new WeakMap<HTMLElement, Spot>()
  private waiting: { at: HTMLElement | null; until: number } | null = null
  private raf = 0
  private patience = 0

  /** Empieza a vigilar `root`, el modo Deck entero. Devuelve cómo parar. */
  attach(root: HTMLElement): () => void {
    this.root = root
    const mo = new MutationObserver(() => {
      this.arrive()
      this.later()
    })
    mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['inert', 'disabled'] })
    root.addEventListener('focusin', this.onFocusIn)
    root.addEventListener('focusout', this.later)
    root.addEventListener('scroll', this.later, { capture: true, passive: true })
    return () => {
      mo.disconnect()
      root.removeEventListener('focusin', this.onFocusIn)
      root.removeEventListener('focusout', this.later)
      root.removeEventListener('scroll', this.later, { capture: true })
      cancelAnimationFrame(this.raf)
      window.clearTimeout(this.patience)
      this.raf = this.patience = 0
    }
  }

  /** La sección o, si está abierta, la ficha. null si las tapa un menú. */
  content(): HTMLElement | null {
    const all = [...(this.root?.querySelectorAll<HTMLElement>('[data-nav-main]') ?? [])].filter((m) => !m.closest('[inert]'))
    return all[all.length - 1] ?? null
  }

  /** Entra en el contenido: por donde empieza o, si se vuelve a él (`back`), por donde estabas. */
  enter(back = false): void {
    const c = this.content()
    if (!byKeys()) {
      if (c && !back) this.spots.delete(c)
      return
    }
    if (topLayer() !== document.body) return
    this.waiting = null
    if (c && this.into(c, back)) return
    const at = this.root?.querySelector<HTMLElement>('.dk-top [data-nav-active]') ?? null
    this.waiting = { at, until: Date.now() + WAIT }
    focusEl(at)
  }

  /** Vuelve a poner el foco en lo que se ve: donde estaba o en lo más cercano. */
  recover(): boolean {
    window.clearTimeout(this.patience)
    this.patience = 0
    const area = this.area()
    if (area && this.into(area, true)) return true
    if (topLayer() !== document.body) return false
    this.enter()
    return !lost()
  }

  /** Lo que se está usando: lo de encima (un menú, un diálogo) o el contenido. */
  private area(): HTMLElement | null {
    const layer = topLayer()
    return layer === document.body ? this.content() : layer
  }

  /** Pone el foco en `area`: por donde empieza o, con `back`, donde estaba o donde diga la lista nueva. */
  private into(area: HTMLElement, back: boolean): boolean {
    // Una estantería sin pintar todavía: sin esto, entraría en lo que tenga encima.
    if (area.querySelector('.bp-shelf__in:empty')) return false
    const spot = back ? this.spots.get(area) : undefined
    if (!spot) return focusFirst(area)
    const all = focusables(area)
    if (all.includes(spot.el)) return focusEl(spot.el)
    for (const near of [...spot.around, area]) {
      const inside = near.isConnected ? all.filter((el) => near.contains(el)) : []
      const pick = (attr: string) => inside.find((el) => el.hasAttribute(attr))
      if (inside.length) return focusEl(pick('data-autofocus') ?? pick('data-nav-default') ?? closest(inside, spot.box))
    }
    return false
  }

  private readonly onFocusIn = (e: FocusEvent): void => {
    const el = e.target as HTMLElement
    const area = el.closest<HTMLElement>('[data-layer], [data-nav-main]')
    if (area) {
      const around: HTMLElement[] = []
      for (let n = el.parentElement; n && n !== area; n = n.parentElement) around.push(n)
      this.spots.set(area, { el, box: el.getBoundingClientRect(), around })
    }
    if (this.waiting && el !== this.waiting.at) this.waiting = null
  }

  /** Esperaba en la barra: si la sección ya tiene algo, entra. */
  private arrive(): void {
    const w = this.waiting
    if (!w) return
    const a = document.activeElement
    if (Date.now() > w.until || !byKeys() || (a !== w.at && a !== document.body)) {
      this.waiting = null
      return
    }
    const c = topLayer() === document.body ? this.content() : null
    if (c && this.into(c, false)) this.waiting = null
  }

  private readonly later = (): void => {
    if (!this.raf)
      this.raf = requestAnimationFrame(() => {
        this.raf = 0
        this.check()
      })
  }

  private check(): void {
    const area = this.area()
    const spot = area && this.spots.get(area)
    // Al desplazarse la pantalla, lo enfocado cambia de sitio.
    if (spot?.el === document.activeElement) spot.box = spot.el.getBoundingClientRect()
    if (!byKeys() || this.waiting || !lost()) return
    const el = spot?.el
    if (el?.isConnected && el.matches(':disabled')) {
      if (!this.patience)
        this.patience = window.setTimeout(() => {
          this.patience = 0
          if (byKeys() && lost()) this.recover()
        }, PATIENCE)
      return
    }
    this.recover()
  }
}

/** Quien guarda el foco dentro de `root`. */
export function useKeeper(root: RefObject<HTMLElement | null>): Keeper {
  const ref = useRef<Keeper | null>(null)
  const keeper = (ref.current ??= new Keeper())
  useLayoutEffect(() => (root.current ? keeper.attach(root.current) : undefined), [keeper, root])
  return keeper
}
