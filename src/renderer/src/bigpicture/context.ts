import { createContext, useContext, type ReactNode } from 'react'
import type { SheetTab } from '../lib/context'
import type { PadFamily } from '../lib/gamepad'
import type { InputKind } from './Glyph'

/** Lo que se pide al teclado en pantalla. */
export interface KeyboardRequest {
  /** Qué se está escribiendo («Nombre de este PC»). */
  title: string
  value: string
  placeholder?: string
  /** password se enseña tapado; url añade atajos (github.com/, Pegar); number y decimal, el teclado numérico. */
  kind?: 'text' | 'password' | 'url' | 'number' | 'decimal'
  maxLength?: number
}

/** Lo que se pide al explorador: un archivo (con sus extensiones) o una carpeta. */
export interface BrowserRequest {
  mode: 'file' | 'folder'
  title: string
  /** Sin punto: ['xci', 'nsp']. */
  extensions?: string[]
  /** Carpeta por la que empezar. */
  start?: string
}

export interface MenuItem {
  id: string
  label: string
  icon?: ReactNode
  /** Una línea más pequeña debajo. */
  hint?: string
  danger?: boolean
  disabled?: boolean
  /** Opción elegida ahora (en una lista de opciones). */
  checked?: boolean
}

export interface MenuRequest {
  title: string
  subtitle?: string
  items: MenuItem[]
  /** La opción que empieza con el foco. */
  current?: string
}

/** Lo que big picture ofrece a sus pantallas. */
export interface BpApi {
  keyboard: (req: KeyboardRequest) => Promise<string | null>
  browse: (req: BrowserRequest) => Promise<string | null>
  menu: (req: MenuRequest) => Promise<string | null>
  openGame: (id: string, tab?: SheetTab) => void
  closeGame: () => void
  toggleGuide: () => void
}

export const BpContext = createContext<BpApi | null>(null)

export function useBp(): BpApi {
  const v = useContext(BpContext)
  if (!v) throw new Error('Solo dentro de big picture')
  return v
}

/** Con qué se maneja ahora (para pintar los botones del mando o las teclas). */
export interface BpInput {
  family: PadFamily
  input: InputKind
}

export const BpInputContext = createContext<BpInput>({ family: 'xbox', input: 'pad' })

export function useBpInput(): BpInput {
  return useContext(BpInputContext)
}
