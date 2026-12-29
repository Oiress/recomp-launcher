// Los botones del mando tal como los ves en el tuyo (Xbox, PlayStation o Nintendo), para la leyenda y
// las pistas del modo Deck. Mismos dibujos que big picture en el PC.
import type { ReactNode } from 'react'
import type { Action } from '@renderer/bigpicture/keys'
import type { PadFamily } from '@renderer/lib/gamepad'

export type GlyphName = Action | 'select' | 'dpad'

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

/** El stick derecho, que también es un botón: cada marca lo llama a su manera. */
const STICK: Record<PadFamily, string> = { xbox: 'RS', playstation: 'R3', nintendo: 'R' }

export function Glyph({ b, family }: { b: GlyphName; family: PadFamily }) {
  if (b === 'a' || b === 'b' || b === 'x' || b === 'y')
    return (
      <span className={`dk-glyph dk-glyph--face dk-glyph--${family} dk-glyph--${b}`} aria-label={FACE[family][b]}>
        {FACE[family][b]}
      </span>
    )
  if (b === 'lb' || b === 'rb' || b === 'lt' || b === 'rt') return <span className="dk-glyph dk-glyph--shoulder">{SHOULDERS[family][b]}</span>
  if (b === 'rs')
    return (
      <span className="dk-glyph dk-glyph--press" aria-label="Pulsar el stick derecho">
        {STICK[family]}
      </span>
    )
  if (b === 'start')
    return (
      <span className="dk-glyph dk-glyph--round" aria-label="Menú">
        {family === 'nintendo' ? '+' : family === 'playstation' ? <OptionsIcon /> : <MenuIcon />}
      </span>
    )
  if (b === 'select')
    return (
      <span className="dk-glyph dk-glyph--round" aria-label="Vista">
        {family === 'nintendo' ? '−' : <ViewIcon />}
      </span>
    )
  return (
    <span className="dk-glyph dk-glyph--dpad" aria-label="Cruceta">
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
        <path d="M7.5 1.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill="currentColor" opacity="0.35" />
        <path d="M7.5 1.5h5v6h-5zM7.5 12.5h5v6h-5zM1.5 7.5h6v5h-6zM12.5 7.5h6v5h-6z" fill="currentColor" />
      </svg>
    </span>
  )
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden>
      <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function OptionsIcon() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden>
      <path d="M3 4h10M3 8h10M3 12h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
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

/** Un botón con lo que hace al lado («Ⓨ Buscar»). */
export function Hint({ b, family, children }: { b: GlyphName; family: PadFamily; children?: ReactNode }) {
  return (
    <span className="dk-hint">
      <Glyph b={b} family={family} />
      {children && <span>{children}</span>}
    </span>
  )
}
