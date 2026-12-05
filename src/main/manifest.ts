import { readdir, readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute, join, normalize } from 'node:path'
import { app } from 'electron'
import type { CatalogEntry, InstalledGame, ManifestSummary, RecompManifest, RLInput, RLPathEntry } from '@shared/types'
import { exists } from './util'

/**
 * Soporte del formato abierto `recomplauncher.json` (el que usan RecompLauncher
 * y muchos recomps). Con él sabemos qué programa arrancar, qué pedirle al
 * jugador, cómo preparar el juego y dónde están las partidas.
 */

export async function loadManifest(installDir: string): Promise<RecompManifest | undefined> {
  try {
    const text = await readFile(join(installDir, 'recomplauncher.json'), 'utf8')
    return normalizeManifest(JSON.parse(text.replace(/^﻿/, '')))
  } catch {
    return undefined
  }
}

export function normalizeManifest(raw: unknown): RecompManifest | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const m = raw as RecompManifest & { game?: RLInput & { kind?: string } }
  // El campo "game" de nivel superior está obsoleto: se lee como el input "game".
  if (m.game && typeof m.game === 'object') {
    const inputs = m.inputs ?? []
    if (!inputs.some((i) => i.id === 'game')) {
      const g = m.game
      inputs.unshift({
        id: 'game',
        label: g.label,
        help: g.help,
        formats: g.formats ?? [{ type: g.kind === 'folder' ? 'folder' : 'file' }],
        check: g.check
      })
    }
    m.inputs = inputs
    delete m.game
  }
  return m
}

export interface ExpandCtx {
  install: string
  data: string
  inputs: Record<string, string>
  pad: string
}

export function makeCtx(installDir: string, inputs: Record<string, string> = {}): ExpandCtx {
  return { install: installDir, data: join(installDir, 'recompdata'), inputs, pad: 'xbox' }
}

/** Rellena {install}, {data}, {input:id}... Devuelve null si falta un input. */
export function expand(text: string, ctx: ExpandCtx): string | null {
  let missing = false
  const out = text.replace(/\{([a-z_]+)(?::([^}]+))?\}/gi, (whole, key: string, arg?: string) => {
    switch (key.toLowerCase()) {
      case 'install':
        return ctx.install
      case 'data':
        return ctx.data
      case 'documents':
        return app.getPath('documents')
      case 'local':
        return process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local')
      case 'config':
      case 'appdata':
        return app.getPath('appData')
      case 'home':
        return homedir()
      case 'pad':
        return ctx.pad
      case 'input': {
        const v = arg ? ctx.inputs[arg] : undefined
        if (!v) {
          missing = true
          return ''
        }
        return v
      }
      default:
        return whole
    }
  })
  return missing ? null : out
}

export function expandPath(text: string, ctx: ExpandCtx): string | null {
  const v = expand(text, ctx)
  return v === null ? null : normalize(v)
}

export function programList(p?: string[] | string): string[] {
  if (!p) return []
  return Array.isArray(p) ? p : [p]
}

/** El primer programa de la lista que existe en la carpeta del juego. */
export async function resolveProgram(installDir: string, list: string[]): Promise<string | undefined> {
  for (const p of list) {
    if (!/\.(exe|bat|cmd)$/i.test(p)) continue // en Windows ignoramos AppImage, binarios de Linux, etc.
    const abs = isAbsolute(p) ? p : join(installDir, p)
    if (await exists(abs)) return abs
  }
  return undefined
}

/** Primera entrada cuyo `if` existe; si no, la primera sin `if`. */
export async function resolvePathEntries(entries: RLPathEntry[] | string | undefined, ctx: ExpandCtx): Promise<string | undefined> {
  if (!entries) return undefined
  const list = typeof entries === 'string' ? [{ path: entries }] : entries
  for (const e of list) {
    if (e.if) {
      const cond = expandPath(e.if, ctx)
      if (cond && (await exists(cond))) return expandPath(e.path, ctx) ?? undefined
    }
  }
  const fallback = list.find((e) => !e.if)
  return fallback ? (expandPath(fallback.path, ctx) ?? undefined) : undefined
}

const NOT_GAME_EXE = /^(unins\d*|uninstall|vc_?redist.*|vcredist.*|dxsetup|dxwebsetup|crashpad_handler|crash_?reporter|7za?|curl|updater?|update|.*helper.*|ffmpeg|python\w*|pythonw)\.exe$/i

/** Ejecutables candidatos en la carpeta del juego (raíz y bin/). */
export async function findExecutables(installDir: string): Promise<string[]> {
  const out: string[] = []
  for (const sub of ['', 'bin']) {
    try {
      for (const d of await readdir(join(installDir, sub), { withFileTypes: true })) {
        if (d.isFile() && /\.exe$/i.test(d.name) && !NOT_GAME_EXE.test(d.name)) out.push(sub ? `${sub}/${d.name}` : d.name)
      }
    } catch {
      /* carpeta inexistente */
    }
  }
  return out
}

/** Lista de rutas de partidas: manifiesto > elección manual > catálogo. */
export function saveSpecs(manifest: RecompManifest | undefined, entry: CatalogEntry, game?: InstalledGame): string[] {
  if (game?.savesOverride?.length) return game.savesOverride
  if (manifest?.saves?.length) return manifest.saves
  return entry.saves ?? []
}

export async function prepareDone(manifest: RecompManifest | undefined, ctx: ExpandCtx): Promise<boolean> {
  const done = manifest?.prepare?.done ?? []
  if (!done.length) return false
  for (const d of done) {
    const p = expandPath(d, ctx)
    if (!p || !(await exists(p))) return false
  }
  return true
}

export async function needsPrepare(manifest: RecompManifest | undefined, game: InstalledGame): Promise<boolean> {
  if (!manifest?.prepare) return false
  const ctx = makeCtx(game.installDir, game.inputs)
  const doneFiles = manifest.prepare.done ?? []
  if (doneFiles.length) {
    if (!(await prepareDone(manifest, ctx))) return true
    // Los ficheros están, pero la versión cambió desde la última preparación.
    return !!game.tag && game.preparedTag !== game.tag
  }
  return game.preparedTag !== game.tag
}

export async function summarize(
  manifest: RecompManifest | undefined,
  entry: CatalogEntry,
  game: InstalledGame
): Promise<ManifestSummary> {
  return {
    hasManifest: !!manifest,
    inputs: manifest?.inputs ?? [],
    prepareLabel: manifest?.prepare?.label,
    needsPrepare: await needsPrepare(manifest, game),
    saves: saveSpecs(manifest, entry, game),
    folders: Object.keys(manifest?.folders ?? {}),
    actions: manifest?.actions ?? [],
    hasSettings: !!manifest?.settings?.length
  }
}
