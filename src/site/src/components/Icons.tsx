import type { PadFamily } from '@renderer/lib/gamepad'
import type { Platform } from '../data/types'

/** El sistema de una descarga, en un color. Dibujos nuestros, como los de las consolas. */
const SYSTEMS: Record<Platform, string> = {
  windows: 'M3 5.6 10.7 4.5v7H3zM12 4.3 21 3v8.5h-9zM3 12.8h7.7v7L3 18.7zM12 12.8h9V21l-9-1.3z',
  // Un pingüino de frente: el cuerpo, con la barriga, los ojos y los pies recortados.
  linux:
    'M12 2c-2.6 0-4.3 1.9-4.3 4.6 0 1.3.1 2.4-.5 3.6-.7 1.4-2 2.8-2.6 4.6-.3.9-.4 1.8-.2 2.6-.9.5-1.9.9-2 1.7-.1.9 1.2 1.3 2.6 1.7 1.3.4 2.2 1.2 3.3 1.1.8 0 1.3-.4 1.6-.9.7-.2 1.4-.3 2.1-.3s1.4.1 2.1.3c.3.5.8.9 1.6.9 1.1.1 2-.7 3.3-1.1 1.4-.4 2.7-.8 2.6-1.7-.1-.8-1.1-1.2-2-1.7.2-.8.1-1.7-.2-2.6-.6-1.8-1.9-3.2-2.6-4.6-.6-1.2-.5-2.3-.5-3.6C16.3 3.9 14.6 2 12 2zM10.2 5.7c.5 0 .9.5.9 1.2s-.4 1.2-.9 1.2-.9-.5-.9-1.2.4-1.2.9-1.2zm3.6 0c.5 0 .9.5.9 1.2s-.4 1.2-.9 1.2-.9-.5-.9-1.2.4-1.2.9-1.2zM12 8.3c.9 0 2.2.6 2.2 1.1 0 .6-1.3 1.5-2.2 1.5s-2.2-.9-2.2-1.5c0-.5 1.3-1.1 2.2-1.1zm-2.6 3.3c.8.6 1.7.9 2.6.9s1.8-.3 2.6-.9c.9 1.3 1.8 3 1.8 4.7 0 .8-.2 1.6-.6 2.2-.4-.2-.9-.1-1.1.4-.2.4-.2.9-.2 1.3-.8-.2-1.6-.3-2.5-.3s-1.7.1-2.5.3c0-.4 0-.9-.2-1.3-.2-.5-.7-.6-1.1-.4-.4-.6-.6-1.4-.6-2.2 0-1.7.9-3.4 1.8-4.7z',
  android:
    'M7.1 3.2a.7.7 0 0 1 1 .2l1.3 2.1a9 9 0 0 1 5.2 0l1.3-2.1a.7.7 0 1 1 1.2.7l-1.2 2A8.2 8.2 0 0 1 20.5 13h-17a8.2 8.2 0 0 1 4.6-6.9l-1.2-2a.7.7 0 0 1 .2-.9zM8.5 9a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm7 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM3.5 14.5h17V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18z'
}

export function SystemIcon({ id, size = 20, title }: { id: Platform; size?: number; title?: string }) {
  return (
    <svg className="so-icon" viewBox="0 0 24 24" width={size} height={size} fill="currentColor" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d={SYSTEMS[id]} fillRule="evenodd" />
    </svg>
  )
}

export function GithubIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

const FACE: Record<PadFamily, Record<'a' | 'b' | 'x' | 'y', string>> = {
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y' },
  nintendo: { a: 'A', b: 'B', x: 'X', y: 'Y' },
  playstation: { a: '✕', b: '○', x: '□', y: '△' }
}
const SHOULDERS: Record<PadFamily, [string, string]> = { xbox: ['LB', 'RB'], playstation: ['L1', 'R1'], nintendo: ['L', 'R'] }

/** Un botón del mando que tengas conectado. */
export function PadButtonIcon({ b, family }: { b: 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'dpad'; family: PadFamily }) {
  if (b === 'dpad')
    return (
      <svg className="boton boton--cruz" viewBox="0 0 20 20" width="22" height="22" aria-hidden>
        <path d="M7.5 1.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill="currentColor" opacity=".35" />
        <path d="M1.5 7.5h6v5h-6zM12.5 7.5h6v5h-6z" fill="currentColor" />
      </svg>
    )
  if (b === 'lb' || b === 'rb') return <span className="boton boton--hombro">{SHOULDERS[family][b === 'lb' ? 0 : 1]}</span>
  return <span className={`boton boton--${family} boton--${b}`}>{FACE[family][b]}</span>
}
