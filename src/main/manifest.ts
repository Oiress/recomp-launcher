import { execFile } from 'node:child_process'
import { readdir, readFile, stat } from 'node:fs/promises'
import { isAbsolute, join, normalize, resolve, sep } from 'node:path'
import type { CatalogEntry, InstalledGame, ManifestSummary, RecompManifest, RLInput, RLInputFormat, RLPathEntry, RLPrepareOption } from '@shared/types'
import { mergeManifest } from './manifestmerge'
import { gameDirs, guestFor, isElf, isLinux, systemDirs, variantOf, type HostDirs } from './platform'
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

/** Para qué sistema son los programas del juego: los de Windows también con Proton. */
export type ProgramOs = 'windows' | 'linux'

export function programOs(game?: Pick<InstalledGame, 'variant'>): ProgramOs {
  return variantOf(game) === 'native' ? 'linux' : 'windows'
}

const WINDOWS_PROGRAM = /\.(exe|bat|cmd)$/i

/** ¿Este programa del manifiesto vale en ese sistema? (Un manifiesto puede nombrar los de Windows y los de Linux.) */
export function programFor(path: string, os: ProgramOs): boolean {
  if (os === 'windows') return WINDOWS_PROGRAM.test(path)
  return !WINDOWS_PROGRAM.test(path) && !/\.(dll|so(\.\d+)*|dylib|app|command)$/i.test(path)
}

/**
 * El manifiesto de un juego instalado, como lo ve este sistema. En Windows y con Proton, el del juego con lo que
 * añade el catálogo. Con la versión para Linux, además lo que el catálogo dice para Linux (`linux.manifest`), y sin
 * la preparación ni las acciones que solo tienen programa de Windows: con ellos, el juego se quedaría en «Falta
 * prepararlo» sin poder prepararse.
 */
export async function gameManifest(
  installDir: string,
  entry: Pick<CatalogEntry, 'manifest' | 'linux'> | undefined,
  game?: Pick<InstalledGame, 'variant'>
): Promise<RecompManifest | undefined> {
  if (programOs(game) === 'windows') return loadManifest(installDir, entry?.manifest)
  const patch = entry?.linux?.manifest
  let m = await loadManifest(installDir, mergeManifest(entry?.manifest, patch))
  // Otra vez, sin añadir nada: lo de Linux también corrige lo que solo trae el manifiesto del juego. En la primera
  // mezcla, un ajuste que no se sostiene solo (sin opciones, como el que esconde la API gráfica) y que el catálogo
  // no tiene se queda fuera.
  if (m && patch) m = mergeManifest(m, patch, { add: false })
  if (!m) return m
  const linux = (list?: string[] | string): boolean => programList(list).some((p) => programFor(p, 'linux'))
  if (m.prepare && !linux(m.prepare.program)) delete m.prepare
  // Una acción sin programa propio abre el de jugar, que aquí ya es el de Linux («Abrir Forge», «Jugar sin tus mods»).
  if (m.actions) m.actions = m.actions.filter((a) => !a.run || !programList(a.run.program).length || linux(a.run.program))
  return m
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
  /**
   * Las carpetas del usuario que ve el juego: {config}, {local}, {documents} y {home}. Sin ellas, las de este
   * sistema (en Linux, ~/.config y ~/.local/share). Con Proton, las de Windows dentro del prefijo del juego.
   */
  dirs?: HostDirs
  /** Con Proton, para lo que se le pasa al programa: cómo ve él una ruta de Linux (Z:\…). */
  guest?: (path: string) => string
}

export function makeCtx(installDir: string, inputs: Record<string, string> = {}, dirs?: HostDirs, guest?: (path: string) => string): ExpandCtx {
  return { install: installDir, data: join(installDir, 'recompdata'), inputs, pad: 'xbox', dirs, guest }
}

type CtxGame = Pick<InstalledGame, 'id' | 'installDir' | 'inputs' | 'variant'>

/** Para las rutas que mira el launcher (partidas, ficheros de la preparación, ajustes): las de este sistema. */
export function gameCtx(game: CtxGame, inputs: Record<string, string> = game.inputs ?? {}): ExpandCtx {
  return makeCtx(game.installDir, inputs, gameDirs(game.id, game))
}

/** Para los argumentos y el entorno del programa: con Proton, las rutas como las ve Windows. */
export function argCtx(game: CtxGame, inputs: Record<string, string> = game.inputs ?? {}): ExpandCtx {
  return makeCtx(game.installDir, inputs, gameDirs(game.id, game), guestFor(game))
}

/** Rellena {install}, {data}, {input:id}... Devuelve null si falta un input. */
export function expand(text: string, ctx: ExpandCtx): string | null {
  let missing = false
  let dirs = ctx.dirs
  const host = (): HostDirs => (dirs ??= systemDirs())
  const g = (path: string): string => (ctx.guest ? ctx.guest(path) : path)
  const out = text.replace(/\{([a-z_]+)(?::([^}]+))?\}/gi, (whole, key: string, arg?: string) => {
    switch (key.toLowerCase()) {
      case 'install':
        return g(ctx.install)
      case 'data':
        return g(ctx.data)
      case 'documents':
        return g(host().documents)
      case 'local':
        return g(host().local)
      case 'config':
      case 'appdata':
        return g(host().config)
      case 'home':
        return g(host().home)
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
        return g(v)
      }
      default:
        return whole
    }
  })
  if (missing) return null
  // Con Proton, lo que sigue a una ruta («{install}/roms/x.nsp») va también con «\».
  return ctx.guest ? out.replace(/[A-Z]:\\[^\s"';]*/g, (m) => m.replace(/\//g, '\\')) : out
}

export function expandPath(text: string, ctx: ExpandCtx): string | null {
  const v = expand(text, ctx)
  return v === null ? null : normalize(v)
}

export function programList(p?: string[] | string): string[] {
  if (!p) return []
  return Array.isArray(p) ? p : [p]
}

/**
 * El primer programa de la lista que existe en la carpeta del juego y vale en este sistema: en Windows (y con
 * Proton), un .exe, .bat o .cmd; con la versión para Linux, lo demás (un AppImage, un binario, un .sh).
 */
export async function resolveProgram(installDir: string, list: string[], os: ProgramOs = isLinux ? 'linux' : 'windows'): Promise<string | undefined> {
  for (const p of list) {
    if (!programFor(p, os)) continue
    const abs = isAbsolute(p) ? p : join(installDir, p)
    if ((await stat(abs).catch(() => null))?.isFile()) return abs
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

const NOT_GAME_LINUX = /^(7za?|curl|updater?|update|crashpad_handler|crash_?reporter|.*helper.*|ffmpeg|python[\d.]*|unins.*|uninstall.*)$/i

/**
 * Ejecutables candidatos en la carpeta del juego (raíz y bin/). Para Linux: los AppImage, luego los binarios
 * (ELF, sin las bibliotecas .so) y luego los .sh.
 */
export async function findExecutables(installDir: string, os: ProgramOs = isLinux ? 'linux' : 'windows'): Promise<string[]> {
  const out: string[] = []
  const elf: string[] = []
  const sh: string[] = []
  for (const sub of ['', 'bin']) {
    try {
      for (const d of await readdir(join(installDir, sub), { withFileTypes: true })) {
        if (!d.isFile()) continue
        const rel = sub ? `${sub}/${d.name}` : d.name
        if (os === 'windows') {
          if (/\.exe$/i.test(d.name) && !NOT_GAME_EXE.test(d.name)) out.push(rel)
        } else if (/\.appimage$/i.test(d.name)) out.push(rel)
        else if (/\.sh$/i.test(d.name)) sh.push(rel)
        else if (!/\.(so(\.\d+)*|dll|exe|bat|cmd|json|txt|md|ini|toml|cfg|png|jpg|ico|pak|bin|dat|zip|7z|gz|xz)$/i.test(d.name) && !NOT_GAME_LINUX.test(d.name) && (await isElf(join(installDir, rel))))
          elf.push(rel)
      }
    } catch {
      /* carpeta inexistente */
    }
  }
  return [...out, ...elf, ...sh]
}

/** Lista de rutas de partidas: manifiesto > elección manual > catálogo. */
export function saveSpecs(manifest: RecompManifest | undefined, entry: CatalogEntry, game?: InstalledGame): string[] {
  if (game?.savesOverride?.length) return game.savesOverride
  const base = manifest?.saves?.length ? manifest.saves : (entry.saves ?? [])
  return [...base, ...(manifest?.saves_add ?? []).filter((s) => !base.includes(s))]
}

/**
 * Las partidas que se enseñan en la ficha. Con la versión para Linux y el apartado de partidas del catálogo, sus
 * rutas de Linux (las que se copian).
 */
export function shownSaves(manifest: RecompManifest | undefined, entry: CatalogEntry, game: InstalledGame): string[] {
  if (programOs(game) === 'linux' && !game.savesOverride?.length && entry.linux?.saves?.length) return entry.linux.saves.map((s) => s.path)
  return saveSpecs(manifest, entry, game)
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
  const ctx = gameCtx(game)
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
  return !(await prepareDone(manifest, gameCtx(game)))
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
    prepareOptions: await visibleOptions(manifest?.prepare?.options, programOs(game)),
    rebuildsWithoutCopy: await rebuildsWithoutCopy(manifest, game),
    hasPrepare: !!manifest?.prepare,
    prepareLabel: manifest?.prepare?.label,
    needsPrepare: await needsPrepare(manifest, game),
    saves: shownSaves(manifest, entry, game),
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
  return !!(await keptBuildDir(manifest, gameCtx(game)))
}

/* ------------------------------ casillas de la preparación ------------------------------ */

let gpuCache: Promise<{ nvidia: boolean; amd: boolean } | null> | undefined

/** En Linux: una RTX la dice el controlador de NVIDIA (/proc/driver/nvidia); una Radeon, el fabricante de su tarjeta (0x1002). */
async function linuxGpus(): Promise<{ nvidia: boolean; amd: boolean } | null> {
  let nvidia = false
  let amd = false
  for (const g of await readdir('/proc/driver/nvidia/gpus').catch(() => [] as string[]))
    if (/\bRTX\b/i.test(await readFile(`/proc/driver/nvidia/gpus/${g}/information`, 'utf8').catch(() => ''))) nvidia = true
  for (const c of await readdir('/sys/class/drm').catch(() => [] as string[]))
    if (/^card\d+$/.test(c) && (await readFile(`/sys/class/drm/${c}/device/vendor`, 'utf8').catch(() => '')).trim() === '0x1002') amd = true
  return { nvidia, amd }
}

/** Qué GPU hay (para enseñar las casillas de DLSS solo con una RTX y las de FSR 4 con una Radeon). */
function gpus(): Promise<{ nvidia: boolean; amd: boolean } | null> {
  if (isLinux) return (gpuCache ??= linuxGpus().catch(() => null))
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

/**
 * Casillas que tocan en este equipo: las del sistema de los programas del juego (Windows también con Proton) y, si
 * la casilla lo dice, la GPU que hay.
 */
export async function visibleOptions(options: RLPrepareOption[] | undefined, os: ProgramOs = isLinux ? 'linux' : 'windows'): Promise<RLPrepareOption[]> {
  if (!options?.length) return []
  const g = options.some((o) => o.gpu) ? await gpus() : null
  return options.filter((o) => (!o.os?.length || o.os.includes(os)) && (!o.gpu || !g || g[o.gpu]))
}

/** Si la casilla empieza marcada: con licencia, nunca (aceptarla es cosa del jugador). */
export function optionDefault(o: RLPrepareOption): boolean {
  return o.license ? false : (o.default ?? true)
}
