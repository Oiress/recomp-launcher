// Teclado en pantalla del modo Deck: escribir con el mando en un campo de texto (buscar, pegar un enlace…).
// Escribe en el campo según se teclea. Ⓧ espacio, Ⓨ borrar, Start aceptar y Ⓑ cerrar.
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

/** Lo último que se ha escrito, si no cabe entero. */
function shown(text: string): string {
  return text.length > 44 ? `…${text.slice(-43)}` : text
}

export function DeckKeyboard({ target, onClose }: { target: HTMLInputElement | HTMLTextAreaElement; onClose: (accepted: boolean) => void }) {
  const [shift, setShift] = useState(false)
  const [text, setText] = useState(target.value)
  const box = useRef<HTMLDivElement>(null)
  useBack(() => onClose(false))

  const write = (v: string) => {
    setText(v)
    setValue(target, v)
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
    start: { label: 'Aceptar', run: () => onClose(true) },
    b: { label: 'Cerrar', run: () => onClose(false) }
  })

  useEffect(() => {
    requestAnimationFrame(() => box.current && focusFirst(box.current))
  }, [])

  const password = target instanceof HTMLInputElement && target.type === 'password'
  return (
    <div
      className="dk-osk-backdrop"
      data-layer
      ref={ref}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose(false)
      }}
    >
      <div className="dk-osk" ref={box} role="dialog" aria-label="Teclado">
        <div className="dk-osk__text" aria-live="polite">
          {shown(password ? '•'.repeat(text.length) : text)}
          <span className="dk-osk__caret" />
          {!text && <span className="dk-osk__ph">{target.placeholder}</span>}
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
          <button type="button" className="dk-key dk-key--ok" onClick={() => onClose(true)}>
            Aceptar
          </button>
        </div>
      </div>
    </div>
  )
}
