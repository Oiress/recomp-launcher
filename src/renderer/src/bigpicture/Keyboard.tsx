import { useCallback, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { ArrowBigUp, ArrowBigUpDash, ChevronLeft, ChevronRight, ClipboardPaste, Delete, Eye, EyeOff } from 'lucide-react'
import type { KeyboardRequest } from './context'
import { Hint } from './Glyph'
import { useBindings } from './keys'
import { sound } from './sounds'

/**
 * Teclado en pantalla para escribir con el mando (o con el ratón). Se abre al pulsar A sobre
 * cualquier campo de texto de big picture y devuelve lo escrito. Los botones, como en Xbox:
 * X borra, Y espacio, LB/RB mueven el cursor, LT mayúsculas, RT símbolos, Menú acepta y
 * B cancela. Con un teclado físico también se puede escribir directamente.
 *
 * Una contraseña o un token se enseñan tapados y no se guardan en ningún sitio: el valor
 * solo pasa al campo que lo pidió.
 */

export interface KeyboardHandle {
  key: (ev: KeyboardEvent) => void
}

type Layout = 'abc' | 'sym'
type Shift = 'off' | 'once' | 'lock'

const ABC = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ñ'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '-']
]

const SYM = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['á', 'é', 'í', 'ó', 'ú', 'ü', 'ç', '¿', '¡', '€'],
  ['@', '#', '%', '&', '*', '(', ')', '_', '=', '+'],
  ['/', '\\', ':', ';', '!', '?', '"', "'", '<', '>']
]

const NUM = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3']
]

const URL_BITS = ['https://', 'github.com/', '.com', '/']

interface Text {
  value: string
  caret: number
}

export function Keyboard({ req, onClose, handle }: { req: KeyboardRequest; onClose: (value: string | null) => void; handle: MutableRefObject<KeyboardHandle | null> }) {
  const kind = req.kind ?? 'text'
  const numeric = kind === 'number' || kind === 'decimal'
  const [text, setText] = useState<Text>({ value: req.value, caret: req.value.length })
  const [layout, setLayout] = useState<Layout>('abc')
  const [shift, setShift] = useState<Shift>('off')
  const [reveal, setReveal] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const latest = useRef(text)
  latest.current = text

  const max = req.maxLength && req.maxLength > 0 ? req.maxLength : Infinity

  const insert = useCallback(
    (s: string) => {
      setText((t) => {
        const room = max - t.value.length
        if (room <= 0) return t
        const add = s.slice(0, room)
        return { value: t.value.slice(0, t.caret) + add + t.value.slice(t.caret), caret: t.caret + add.length }
      })
      setNote(null)
    },
    [max]
  )

  const typeKey = useCallback(
    (k: string) => {
      const upper = shift !== 'off' && layout === 'abc'
      insert(upper ? k.toUpperCase() : k)
      if (shift === 'once') setShift('off')
      sound('key')
    },
    [insert, shift, layout]
  )

  const backspace = useCallback(() => {
    setText((t) => (t.caret ? { value: t.value.slice(0, t.caret - 1) + t.value.slice(t.caret), caret: t.caret - 1 } : t))
    sound('key')
  }, [])

  const del = useCallback(() => setText((t) => (t.caret < t.value.length ? { value: t.value.slice(0, t.caret) + t.value.slice(t.caret + 1), caret: t.caret } : t)), [])

  const caret = useCallback((d: number | 'start' | 'end') => {
    setText((t) => ({ ...t, caret: d === 'start' ? 0 : d === 'end' ? t.value.length : Math.max(0, Math.min(t.value.length, t.caret + d)) }))
    sound('move')
  }, [])

  const clear = useCallback(() => {
    setText({ value: '', caret: 0 })
    sound('key')
  }, [])

  const paste = useCallback(async () => {
    try {
      const clip = (await navigator.clipboard.readText()).replace(/[\r\n]+/g, ' ').trim()
      if (!clip) {
        setNote('El portapapeles está vacío.')
        return
      }
      insert(clip)
      sound('key')
    } catch {
      setNote('No he podido leer el portapapeles.')
      sound('error')
    }
  }, [insert])

  const toggleShift = useCallback(() => {
    setShift((s) => (s === 'off' ? 'once' : s === 'once' ? 'lock' : 'off'))
    sound('key')
  }, [])

  const toggleLayout = useCallback(() => {
    setLayout((l) => (l === 'abc' ? 'sym' : 'abc'))
    sound('key')
  }, [])

  const accept = useCallback(() => {
    sound('select')
    onClose(latest.current.value)
  }, [onClose])

  const cancel = useCallback(() => {
    sound('back')
    onClose(null)
  }, [onClose])

  // Teclado físico: se escribe directamente aunque el foco esté en las teclas de pantalla.
  useEffect(() => {
    handle.current = {
      key: (ev) => {
        const k = ev.key
        let done = true
        if (k === 'Escape') cancel()
        else if (k === 'Enter') accept()
        else if (k === 'Backspace') backspace()
        else if (k === 'Delete') del()
        else if (k === 'ArrowLeft') caret(-1)
        else if (k === 'ArrowRight') caret(1)
        else if (k === 'Home') caret('start')
        else if (k === 'End') caret('end')
        else if ((k === 'v' || k === 'V') && ev.ctrlKey && !ev.altKey) void paste()
        // AltGr llega como Ctrl+Alt (la @ de un teclado español): eso sí se escribe.
        else if (k.length === 1 && !ev.metaKey && !(ev.ctrlKey && !ev.altKey)) {
          if (!numeric || /[0-9.,-]/.test(k)) insert(k)
        } else done = false
        if (done) ev.preventDefault()
      }
    }
    return () => {
      handle.current = null
    }
  }, [handle, accept, cancel, backspace, del, caret, paste, insert, numeric])

  const ref = useBindings<HTMLDivElement>({
    // Con el teclado del PC se escribe directamente: la leyenda enseña sus teclas, no las del mando.
    a: { label: 'Escribir', run: () => false, key: null },
    b: { label: 'Cancelar', run: cancel, sound: null, key: 'Esc' },
    x: { label: 'Borrar', run: backspace, sound: null, key: 'Retroceso' },
    y: numeric ? null : { label: 'Espacio', run: () => typeKey(' '), sound: null, key: null },
    lb: { label: 'Cursor', run: () => caret(-1), sound: null, key: '←' },
    rb: { label: 'Cursor', run: () => caret(1), sound: null, key: '→' },
    lt: numeric ? null : { label: shift === 'off' ? 'Mayúsculas' : shift === 'once' ? 'Bloq. mayús.' : 'Minúsculas', run: toggleShift, sound: null, key: null },
    rt: numeric ? null : { label: layout === 'abc' ? 'Símbolos' : 'Letras', run: toggleLayout, sound: null, key: null },
    start: { label: 'Aceptar', run: accept, sound: null, key: 'Intro' }
  })

  const masked = kind === 'password' && !reveal
  const shown = masked ? '•'.repeat(text.value.length) : text.value
  const before = shown.slice(0, text.caret)
  const after = shown.slice(text.caret)
  const rows = layout === 'abc' ? ABC : SYM
  const upper = shift !== 'off' && layout === 'abc'

  const key = (label: ReactNode, onPress: () => void, opts: { cls?: string; aria?: string; def?: boolean; disabled?: boolean; k?: string } = {}) => (
    <button
      key={opts.k}
      type="button"
      className={`bp-key${opts.cls ? ` ${opts.cls}` : ''}`}
      aria-label={opts.aria}
      data-nav-default={opts.def ? '' : undefined}
      disabled={opts.disabled}
      onClick={onPress}
    >
      {label}
    </button>
  )

  return (
    <div className={`bp-osk${numeric ? ' bp-osk--num' : ''}`} ref={ref} role="dialog" aria-label={`Escribir: ${req.title}`}>
      <div className="bp-osk__top">
        <div className="bp-osk__title">{req.title}</div>
        <div className={`bp-osk__field${masked ? ' is-masked' : ''}`} aria-live="polite">
          {text.value ? (
            <span className="bp-osk__text">
              {before}
              <span className="bp-osk__caret" />
              {after}
            </span>
          ) : (
            <span className="bp-osk__placeholder">
              <span className="bp-osk__caret" />
              {req.placeholder || 'Escribe…'}
            </span>
          )}
        </div>
        <div className="bp-osk__meta">
          {note ? <span className="bp-osk__note">{note}</span> : max !== Infinity ? <span>{`${text.value.length} de ${max}`}</span> : null}
          <span className="bp-osk__hints">
            <Hint b="x" keyLabel="Retroceso">
              Borrar
            </Hint>
            {!numeric && (
              <Hint b="y" keyLabel={null}>
                Espacio
              </Hint>
            )}
            <Hint b="start" keyLabel="Intro">
              Aceptar
            </Hint>
          </span>
        </div>
      </div>

      {numeric ? (
        <div className="bp-osk__pad">
          <div className="bp-osk__grid bp-osk__grid--num">
            {NUM.map((row, r) => row.map((k, c) => key(k, () => typeKey(k), { k: `${r}-${c}`, def: r === 0 && c === 0 })))}
            {key('−', () => typeKey('-'), { k: 'minus', aria: 'Menos' })}
            {key('0', () => typeKey('0'), { k: 'zero' })}
            {kind === 'decimal' ? key(',', () => typeKey(','), { k: 'comma', aria: 'Coma decimal' }) : key('', () => undefined, { k: 'blank', disabled: true })}
          </div>
          <div className="bp-osk__side">
            {key(<Delete size={22} />, backspace, { k: 'bs', aria: 'Borrar', cls: 'bp-key--wide' })}
            {key('Vaciar', clear, { k: 'clear', cls: 'bp-key--wide' })}
            {key('Aceptar', accept, { k: 'ok', cls: 'bp-key--ok bp-key--wide bp-key--tall' })}
          </div>
        </div>
      ) : (
        <div className="bp-osk__pad">
          <div className="bp-osk__grid">
            {rows.map((row, r) =>
              row.map((k, c) => key(upper ? k.toUpperCase() : k, () => typeKey(k), { k: `${r}-${c}`, def: r === 1 && c === 0 }))
            )}
            {key(shift === 'lock' ? <ArrowBigUpDash size={22} /> : <ArrowBigUp size={22} />, toggleShift, {
              k: 'shift',
              aria: 'Mayúsculas',
              cls: `bp-key--fn${shift !== 'off' ? ' is-on' : ''}`,
              disabled: layout !== 'abc'
            })}
            {key(layout === 'abc' ? '#+=' : 'abc', toggleLayout, { k: 'layout', aria: layout === 'abc' ? 'Símbolos' : 'Letras', cls: 'bp-key--fn' })}
            {key('Espacio', () => typeKey(' '), { k: 'space', cls: 'bp-key--space' })}
            {key(<ChevronLeft size={22} />, () => caret(-1), { k: 'left', aria: 'Cursor a la izquierda', cls: 'bp-key--fn' })}
            {key(<ChevronRight size={22} />, () => caret(1), { k: 'right', aria: 'Cursor a la derecha', cls: 'bp-key--fn' })}
            {key(<Delete size={22} />, backspace, { k: 'bs', aria: 'Borrar', cls: 'bp-key--fn' })}
            {key('Aceptar', accept, { k: 'ok', cls: 'bp-key--ok' })}
          </div>
          <div className="bp-osk__side">
            {kind === 'url' && URL_BITS.map((b) => key(b, () => (insert(b), sound('key')), { k: `u-${b}`, cls: 'bp-key--wide bp-key--mono' }))}
            {key(
              <>
                <ClipboardPaste size={18} />
                Pegar
              </>,
              () => void paste(),
              { k: 'paste', cls: 'bp-key--wide' }
            )}
            {key('Vaciar', clear, { k: 'clear', cls: 'bp-key--wide' })}
            {kind === 'password' &&
              key(
                <>
                  {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
                  {reveal ? 'Tapar' : 'Mostrar'}
                </>,
                () => setReveal((v) => !v),
                { k: 'reveal', cls: 'bp-key--wide' }
              )}
          </div>
        </div>
      )}
    </div>
  )
}
