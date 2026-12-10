import { execFile } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute, join, normalize, resolve, sep } from 'node:path'
import { app } from 'electron'
import type { CatalogEntry, InstalledGame, ManifestSummary, RecompManifest, RLInput, RLInputFormat, RLPathEntry, RLPrepareOption } from '@shared/types'
import { mergeManifest } from './manifestmerge'
import { exists, isDir } from './util'

/**
 * Soporte del formato abierto `recomplauncher.json` (el que usan RecompLauncher
 * y muchos recomps). Con él sabemos qué programa arrancar, qué pedirle al
 * jugador, cómo preparar el juego y dónde están las partidas.
 */

/**
 * El recomplauncher.json del juego, con lo que añade o corrige el catálogo (`patch`, de la
 * entrada del juego). Si el juego no trae manifiesto, el del catálogo hace de manifiesto.
 */
export async function loadManifest(installDir: string, patch?: RecompManifest): Promise<RecompManifest | undefined> {
  let file: RecompManifest | undefined
  try {
    const text = await readFile(join(installDir, 'recomplauncher.json'), 'utf8')
    file = normalizeManifest(JSON.parse(text.replace(/^﻿/, '')))
    if (file) file.fromFile = true
  } catch {
    file = undefined
  }
  return mergeManifest(file, patch)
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
      case 'game': // formato antiguo: {game} es la copia del juego, como {input:game}
      case 'input': {
        const id = key.toLowerCase() === 'game' ? 'game' : arg
        const v = id ? ctx.inputs[id] : undefined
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
  const base = manifest?.saves?.length ? manifest.saves : (entry.saves ?? [])
  return [...base, ...(manifest?.saves_add ?? []).filter((s) => !base.includes(s))]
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
    // Los ficheros están, pero la versión cambió desde la última preparación (salvo juegos que
    // conservan lo preparado entre versiones).
    if (manifest.prepare.keep_on_update && game.preparedTag) return false
    return !!game.tag && game.preparedTag !== game.tag
  }
  return game.preparedTag !== game.tag
}

/**
 * ¿Hay que dejar esta ruta como está hasta la primera preparación? Dentro de la carpeta del juego
 * no se crea nada antes de preparar: TotK, por ejemplo, falla si `game\` trae algo más que totk.ini.
 */
export async function untouchedUntilPrepared(manifest: RecompManifest | undefined, game: InstalledGame, path: string): Promise<boolean> {
  if (!manifest?.prepare || game.preparedTag) return false
  const root = resolve(game.installDir).toLowerCase()
  if (!resolve(path).toLowerCase().startsWith(root + sep)) return false
  return !(await prepareDone(manifest, makeCtx(game.installDir, game.inputs)))
}

export async function summarize(
  manifest: RecompManifest | undefined,
  entry: CatalogEntry,
  game: InstalledGame,
  shared: Record<string, string> = {}
): Promise<ManifestSummary> {
  const inputs = manifest?.inputs ?? []
  const sharedValues: Record<string, string> = {}
  for (const inp of inputs) if (inp.shared && shared[inp.shared]) sharedValues[inp.id] = shared[inp.shared]
  return {
    hasManifest: !!manifest?.fromFile,
    inputs,
    sharedValues,
    prepareOptions: await visibleOptions(manifest?.prepare?.options),
    rebuildsWithoutCopy: await rebuildsWithoutCopy(manifest, game),
    hasPrepare: !!manifest?.prepare,
    prepareLabel: manifest?.prepare?.label,
    needsPrepare: await needsPrepare(manifest, game),
    saves: saveSpecs(manifest, entry, game),
    folders: Object.keys(manifest?.folders ?? {}),
    actions: manifest?.actions ?? [],
    hasSettings: !!manifest?.settings?.length
  }
}

/* ------------------------- ficheros que pide la preparación ------------------------- */

/** El formato de un input que encaja con lo elegido (por extensión, o carpeta). */
export async function chosenFormat(inp: RLInput, value: string): Promise<RLInputFormat | undefined> {
  const formats: RLInputFormat[] = inp.formats?.length ? inp.formats : [{ type: 'file' }]
  const folder = await isDir(value)
  const ext = /\.([^.\\/]+)$/.exec(value)?.[1]?.toLowerCase()
  return (
    formats.find((f) => (folder ? f.type === 'folder' : f.type === 'file' && !!ext && (f.extensions ?? []).some((e) => e.toLowerCase() === ext))) ??
    formats.find((f) => (folder ? f.type === 'folder' : f.type === 'file' && !f.extensions?.length))
  )
}

/**
 * Qué inputs hacen falta con lo elegido. Los que nombra algún `requires` (las keys de un .nsp,
 * la clave común de un .wud) solo hacen falta cuando el formato elegido los pide; el resto,
 * si no son opcionales.
 */
export function requiredInputs(inputs: RLInput[], chosen: (RLInputFormat | undefined)[]): Set<string> {
  const named = new Set(inputs.flatMap((i) => (i.formats ?? []).flatMap((f) => f.requires ?? [])))
  const out = new Set<string>()
  for (const inp of inputs) if (!inp.optional && !named.has(inp.id)) out.add(inp.id)
  for (const f of chosen) for (const id of f?.requires ?? []) out.add(id)
  return out
}

/** Primera carpeta de `folders.game` que existe (donde la preparación guarda lo que sacó de tu copia). */
async function keptBuildDir(manifest: RecompManifest, ctx: ExpandCtx): Promise<string | undefined> {
  const f = manifest.folders?.game
  if (!f) return undefined
  const list = typeof f === 'string' ? [{ path: f }] : f
  for (const e of list) {
    if (e.if) {
      const cond = expandPath(e.if, ctx)
      if (!cond || !(await exists(cond))) continue
    }
    const p = expandPath(e.path, ctx)
    if (p && (await exists(p))) return p
  }
  return undefined
}

/**
 * Con `keeps_copy` y una preparación anterior que dejó su copia, se puede reconstruir sin tu
 * juego (p. ej. tras una actualización): entonces no se pasan los argumentos con {input:game}.
 */
export async function rebuildsWithoutCopy(manifest: RecompManifest | undefined, game: InstalledGame): Promise<boolean> {
  if (!manifest?.prepare?.keeps_copy || !game.preparedTag) return false
  if (!manifest.folders?.game) return true
  return !!(await keptBuildDir(manifest, makeCtx(game.installDir, game.inputs)))
}

/* ------------------------------ casillas de la preparación ------------------------------ */

let gpuCache: Promise<{ nvidia: boolean; amd: boolean } | null> | undefined

/** Qué GPU hay (para enseñar las casillas de DLSS solo con una RTX y las de FSR 4 con una Radeon). */
function gpus(): Promise<{ nvidia: boolean; amd: boolean } | null> {
  gpuCache ??= new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', '(Get-CimInstance Win32_VideoController).Name -join "|"'],
      { windowsHide: true, timeout: 15_000 },
      (err, stdout) => {
        if (err) return resolve(null)
        const names = String(stdout)
        resolve({ nvidia: /\bRTX\b/i.test(names), amd: /\b(AMD|Radeon)\b/i.test(names) })
      }
    )
  })
  return gpuCache
}

/** Casillas que tocan en este PC (Windows y, si la casilla lo dice, la GPU que hay). */
export async function visibleOptions(options: RLPrepareOption[] | undefined): Promise<RLPrepareOption[]> {
  if (!options?.length) return []
  const g = options.some((o) => o.gpu) ? await gpus() : null
  return options.filter((o) => (!o.os?.length || o.os.includes('windows')) && (!o.gpu || !g || g[o.gpu]))
}

/** Si la casilla empieza marcada: con licencia, nunca (aceptarla es cosa del jugador). */
export function optionDefault(o: RLPrepareOption): boolean {
  return o.license ? false : (o.default ?? true)
}
