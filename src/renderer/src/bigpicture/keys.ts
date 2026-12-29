import { useLayoutEffect, useRef } from 'react'
import type { Sound } from './sounds'

/**
 * Qué hace cada botón donde está el foco. Una pieza de big picture declara sus acciones
 * (`useBindings`) y el mando las busca subiendo desde lo enfocado: la más cercana gana.
 * Sirven a la vez para actuar y para la leyenda de abajo («Ⓐ Jugar  ⓧ Ficha»).
 */

export type Action = 'a' | 'b' | 'x' | 'y' | 'start' | 'lb' | 'rb' | 'lt' | 'rt' | 'rs'

export interface Binding {
  /** Lo que pone la leyenda; una función para lo que depende del elemento enfocado. */
  label?: string | ((el: HTMLElement) => string | null | undefined)
  /** Devuelve false para dejar que lo haga el comportamiento normal. */
  run: (el: HTMLElement) => unknown
  /** Actúa, pero no sale en la leyenda. */
  hidden?: boolean
  /** El sonido al actuar (null: ninguno, porque ya suena la propia acción). Por defecto, el del botón. */
  sound?: Sound | null
  /**
   * La tecla que lo hace con el teclado del PC, cuando no es la de siempre: en el teclado en
   * pantalla se escribe directamente, así que Retroceso borra e Intro acepta. null: con el
   * teclado no se enseña.
   */
  key?: string | null
}

/** null: el botón no hace nada aquí (ni lo de por defecto). */
export type Bindings = Partial<Record<Action, Binding | null>>

const registry = new WeakMap<Element, Bindings>()

/** Pon el `ref` en la pieza cuyas acciones valen para ella y todo lo que tiene dentro. */
export function useBindings<T extends HTMLElement>(bindings: Bindings) {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    if (ref.current) registry.set(ref.current, bindings)
  })
  return ref
}

/** La acción de `action` más cercana subiendo desde `el` (sin pasar de `stop`). */
export function findBinding(el: HTMLElement | null, action: Action, stop?: HTMLElement | null): { binding: Binding | null; owner: HTMLElement } | null {
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    const b = registry.get(n)
    if (b && action in b) return { binding: b[action] ?? null, owner: n }
    if (n === stop) break
  }
  return null
}

export function bindingLabel(b: Binding, el: HTMLElement): string | null {
  if (b.hidden) return null
  return (typeof b.label === 'function' ? b.label(el) : b.label) ?? null
}
