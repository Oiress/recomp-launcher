import { consoleArt } from '../lib/consoleArt'

/**
 * El icono de una consola (los dibujos, en lib/consoleArt.ts), del color del texto. Si no va junto a su
 * nombre, `title` lo dice.
 */
export function ConsoleIcon({ id, size = 24, title }: { id: string; size?: number; title?: string }) {
  const a = consoleArt(id)
  return (
    <svg className="console-icon" viewBox="0 0 32 32" width={size} height={size} fill="currentColor" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <g transform={a.turn ? `rotate(${a.turn} 16 16)` : undefined}>
        <path d={a.d} fillRule="evenodd" />
        {a.s && <path d={a.s} fill="none" stroke="currentColor" strokeWidth={a.w ?? 2} strokeLinecap="round" strokeLinejoin="round" />}
      </g>
    </svg>
  )
}
