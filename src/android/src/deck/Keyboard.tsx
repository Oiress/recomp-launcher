// Teclado en pantalla del modo Deck: escribir con el mando en un campo de texto (pegar un enlace…), que
// cambia según se teclea, o dar un texto al aceptar (buscar). Ⓧ espacio, Ⓨ borrar, Start aceptar y Ⓑ
// cerrar. Con un teclado de verdad se escribe directamente.
import { useEffect, useRef, useState } from 'react'
import { useBindings } from '@renderer/bigpicture/keys'
import { sound } from '@renderer/bigpicture/sounds'
import { useBack } from '../lib/back'
import { focusFirst } from '../lib/spatial'

const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjklñ', 'zxcvbnm.-']

/** Cambia el valor de un campo controlado por React como si se hubiera tecleado. */
function setValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

/** Lo que se escribe, y qué se hace con ello. */
export interface Writing {
  value: string
  placeholder: string
  /** Una contraseña o un token: no se enseña. */
  secret?: boolean
  /** Lo que hace aceptar, si hace algo más («Buscar»). */
  ok?: string
  /** Con cada tecla. */
  onType?: (text: string) => void
  /** Al cerrarlo: el texto si se ha aceptado; si no, null. */
  onDone?: (text: string | null) => void
}

/** Escribir en un campo de la página. */
export function writeIn(el: HTMLInputElement | HTMLTextAreaElement): Writing {
  return { value: el.value, placeholder: el.placeholder, secret: el instanceof HTMLInputElement && el.type === 'password', onType: (v) => setValue(el, v) }
}

/** Lo último que se ha escrito, si no cabe entero. */
function shown(text: string): string {
  return text.length > 44 ? `…${text.slice(-43)}` : text
}

export function DeckKeyboard({ writing, onClose }: { writing: Writing; onClose: (text: string | null) => void }) {
  const [shift, setShift] = useState(false)
  const [text, setText] = useState(writing.value)
  const box = useRef<HTMLDivElement>(null)
  const ok = writing.ok ?? 'Aceptar'
  useBack(() => onClose(null))

  const write = (v: string) => {
    setText(v)
    writing.onType?.(v)
  }
  const type = (ch: string) => {
    sound('key')
    write(text + (shift ? ch.toUpperCase() : ch))
    if (shift) setShift(false)
  }
  const erase = () => {
    sound('key')
    write(text.slice(0, -1))
  }

  const ref = useBindings<HTMLDivElement>({
    // Ⓐ pulsa la tecla enfocada (con su sonido, no el de elegir).
    a: { label: 'Escribir', run: (el) => el instanceof HTMLButtonElement && el.click(), sound: null },
    x: { label: 'Espacio', run: () => type(' '), sound: null },
    y: { label: 'Borrar', run: erase, sound: null },
    start: { label: ok, run: () => onClose(text) },
    b: { label: 'Cerrar', run: () => onClose(null) }
  })

  const live = useRef({ type, erase })
  live.current = { type, erase }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if (e.key === 'Backspace') live.current.erase()
      else if (e.key.length === 1) live.current.type(e.key)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    requestAnimationFrame(() => box.current && focusFirst(box.current))
  }, [])

  return (
    <div
      className="dk-osk-backdrop"
      data-layer
      ref={ref}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose(null)
      }}
    >
      <div className="dk-osk" ref={box} role="dialog" aria-label="Teclado">
        <div className="dk-osk__text" aria-live="polite">
          {shown(writing.secret ? '•'.repeat(text.length) : text)}
          <span className="dk-osk__caret" />
          {!text && <span className="dk-osk__ph">{writing.placeholder}</span>}
        </div>
        {ROWS.map((row, i) => (
          <div className="dk-osk__row" key={row}>
            {i === 3 && (
              <button type="button" className={shift ? 'dk-key dk-key--wide is-on' : 'dk-key dk-key--wide'} onClick={() => setShift(!shift)}>
                ⇧
              </button>
            )}
            {[...row].map((ch, j) => (
              <button type="button" className="dk-key" key={ch} data-autofocus={i === 1 && j === 0 ? true : undefined} onClick={() => type(ch)}>
                {shift ? ch.toUpperCase() : ch}
              </button>
            ))}
          </div>
        ))}
        <div className="dk-osk__row">
          {[':', '/', '_', '@'].map((ch) => (
            <button type="button" className="dk-key" key={ch} onClick={() => type(ch)}>
              {ch}
            </button>
          ))}
          <button type="button" className="dk-key dk-key--space" onClick={() => type(' ')}>
            Espacio
          </button>
          <button type="button" className="dk-key dk-key--wide" onClick={erase} aria-label="Borrar">
            ⌫
          </button>
          <button type="button" className="dk-key dk-key--ok" onClick={() => onClose(text)}>
            {ok}
          </button>
        </div>
      </div>
    </div>
  )
}
