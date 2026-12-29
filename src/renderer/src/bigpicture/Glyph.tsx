import type { ReactNode } from 'react'
import type { PadFamily } from '../lib/gamepad'
import { useBpInput } from './context'
import type { Action } from './keys'

export type InputKind = 'pad' | 'keyboard' | 'mouse'
export type GlyphName = Action | 'select' | 'dpad' | 'dpad-h' | 'rstick'

/** Cómo se llama cada botón en el teclado (cuando lo último que has usado es el teclado). */
const KEYS: Record<GlyphName, string> = {
  a: 'Intro',
  b: 'Retroceso',
  x: 'X',
  y: 'Y',
  start: 'M',
  select: 'Esc',
  lb: 'Q',
  rb: 'E',
  lt: 'RePág',
  rt: 'AvPág',
  rs: 'V',
  dpad: '↑↓←→',
  'dpad-h': '←→',
  rstick: 'Rueda'
}

const FACE: Record<PadFamily, Record<'a' | 'b' | 'x' | 'y', string>> = {
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y' },
  nintendo: { a: 'A', b: 'B', x: 'X', y: 'Y' },
  playstation: { a: '✕', b: '○', x: '□', y: '△' }
}

const SHOULDERS: Record<PadFamily, Record<'lb' | 'rb' | 'lt' | 'rt', string>> = {
  xbox: { lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT' },
  playstation: { lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2' },
  nintendo: { lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR' }
}

/** Pulsar el stick derecho. */
const STICK: Record<PadFamily, string> = { xbox: 'RS', playstation: 'R3', nintendo: 'R' }

/** El botón tal como lo ves en tu mando (o la tecla, si usas el teclado). */
export function Glyph({ b, family, input }: { b: GlyphName; family: PadFamily; input: InputKind }) {
  if (input === 'keyboard') return <kbd className="bp-glyph bp-glyph--key">{KEYS[b]}</kbd>
  if (b === 'a' || b === 'b' || b === 'x' || b === 'y') {
    return (
      <span className={`bp-glyph bp-glyph--face bp-glyph--${family} bp-glyph--${b}`} aria-label={FACE[family][b]}>
        {FACE[family][b]}
      </span>
    )
  }
  if (b === 'lb' || b === 'rb' || b === 'lt' || b === 'rt') {
    return <span className={`bp-glyph bp-glyph--shoulder bp-glyph--${b}`}>{SHOULDERS[family][b]}</span>
  }
  if (b === 'rs') {
    return (
      <span className="bp-glyph bp-glyph--press" aria-label="Pulsar el stick derecho">
        {STICK[family]}
      </span>
    )
  }
  if (b === 'start') {
    return (
      <span className="bp-glyph bp-glyph--round" aria-label="Menú">
        {family === 'nintendo' ? '+' : <MenuIcon />}
      </span>
    )
  }
  if (b === 'select') {
    return (
      <span className="bp-glyph bp-glyph--round" aria-label="Vista">
        {family === 'nintendo' ? '−' : <ViewIcon />}
      </span>
    )
  }
  if (b === 'rstick') return <span className="bp-glyph bp-glyph--round bp-glyph--stick">R</span>
  return <DpadIcon horizontal={b === 'dpad-h'} />
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden>
      <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function ViewIcon() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden>
      <rect x="1.5" y="1.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="6.5" y="6.5" width="8" height="8" rx="1.5" fill="currentColor" />
    </svg>
  )
}

function DpadIcon({ horizontal }: { horizontal: boolean }) {
  return (
    <span className="bp-glyph bp-glyph--dpad" aria-label="Cruceta">
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
        <path
          d="M7.5 1.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"
          fill="currentColor"
          opacity="0.35"
        />
        {horizontal ? (
          <path d="M1.5 7.5h6v5h-6zM12.5 7.5h6v5h-6z" fill="currentColor" />
        ) : (
          <path d="M7.5 1.5h5v6h-5zM7.5 12.5h5v6h-5zM1.5 7.5h6v5h-6zM12.5 7.5h6v5h-6z" fill="currentColor" />
        )}
      </svg>
    </span>
  )
}

/**
 * Un botón del mando con lo que hace al lado («Ⓨ Buscar»), con el mando o la tecla que estés usando.
 * `keyLabel`: la tecla cuando no es la de siempre (null: con el teclado no se enseña).
 */
export function Hint({ b, children, className, keyLabel }: { b: GlyphName; children?: ReactNode; className?: string; keyLabel?: string | null }) {
  const { family, input } = useBpInput()
  if (input === 'mouse') return null
  if (input === 'keyboard' && keyLabel === null) return null
  return (
    <span className={className ? `bp-hint ${className}` : 'bp-hint'}>
      {input === 'keyboard' && keyLabel ? <kbd className="bp-glyph bp-glyph--key">{keyLabel}</kbd> : <Glyph b={b} family={family} input={input} />}
      {children && <span>{children}</span>}
    </span>
  )
}
