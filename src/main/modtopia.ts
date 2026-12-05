import { createHash } from 'node:crypto'
import { createReadStream, type Dirent } from 'node:fs'
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { parse as parseToml, stringify as stringifyToml } from 'smol-toml'
import yauzl from 'yauzl'
import type { InstalledMod, ModSetting, ModSettingValue, ModsView } from '@shared/types'

/**
 * Mods de Modtopia, el cargador de mods de Pokopia (Recompia y Pokopia Native).
 *
 * Lo que un launcher puede tocar, según docs/HOST.md de github.com/Dittobyte/modtopia:
 *   mods/*.pkmod                          paquetes (un zip con mod.toml)
 *   mods/modtopia.toml                    orden de carga e interruptores (order, disabled, enabled)
 *   mods/.modtopia/known-code.toml        código que el jugador ha permitido, por el SHA-256 del paquete
 *   config/<id>.toml                      ajustes de cada mod
 *   config/accounts/<perfil>/<id>.toml    lo que un perfil cambia (lo que no pone, lo hereda)
 *
 * El propio juego lee todo esto al arrancar, así que los cambios cuentan la próxima vez que se abre.
 * Este módulo no depende de Electron: se puede probar con Node sobre una copia de la carpeta.
 */

const ID_RE = /^[a-z0-9][a-z0-9_.-]*$/i
const PROFILE_RE = /^[A-Za-z0-9_.-]+$/
const KEY_RE = /^[A-Za-z0-9_-]+$/
const SETTING_TYPES = ['bool', 'number', 'choice', 'text', 'key'] as const

type Table = Record<string, unknown>

/* --------------------------------- utilidades --------------------------------- */

async function exists(p: string): Promise<boolean> {
  try {
    await stat(p)
    return true
  } catch {
    return false
  }
}

function sha256File(file: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const h = createHash('sha256')
    createReadStream(file)
      .on('data', (c) => h.update(c))
      .on('error', reject)
      .on('end', () => resolve(h.digest('hex')))
  })
}

/** Escribe sin dejar el fichero a medias si algo falla (el juego también lo lee). */
async function writeSafely(file: string, text: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  await writeFile(tmp, text, 'utf8')
  try {
    await rename(tmp, file)
  } catch {
    // En Windows falla si otro programa lo tiene abierto sin compartir el borrado: escribimos encima.
    await writeFile(file, text, 'utf8')
    await rm(tmp, { force: true })
  }
}

const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'bigint' ? Number(v) : undefined)
const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function leadingComments(text: string): string[] {
  const out: string[] = []
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*#/.test(line)) out.push(line.trimEnd())
    else break
  }
  return out
}

async function readToml(file: string): Promise<{ text: string; data: Table; problem?: string }> {
  let text = ''
  try {
    text = await readFile(file, 'utf8')
  } catch {
    return { text: '', data: {} }
  }
  try {
    return { text, data: text.trim() ? (parseToml(text) as Table) : {} }
  } catch (err) {
    return { text, data: {}, problem: (err as Error).message.split('\n')[0] }
  }
}

/* --------------------------------- paquetes --------------------------------- */

interface PackageInfo {
  manifest: Table
  hasCode: boolean
  sha256: string
  size: number
  mtimeMs: number
}

const packageCache = new Map<string, PackageInfo>()

/** Lee mod.toml de un .pkmod (arriba del zip o dentro de una carpeta) y mira si trae código (bin/). */
function readZipManifest(file: string): Promise<{ manifest: Table; hasCode: boolean }> {
  return new Promise((resolve, reject) => {
    yauzl.open(file, { lazyEntries: true, autoClose: false }, (err, zip) => {
      if (err || !zip) return reject(new Error('El paquete no es un zip válido.'))
      const names: yauzl.Entry[] = []
      const fail = (e: Error): void => {
        zip.close()
        reject(e)
      }
      zip.on('error', fail)
      zip.on('entry', (e: yauzl.Entry) => {
        if (names.length < 20000) names.push(e)
        zip.readEntry()
      })
      zip.on('end', () => {
        const top = names.filter((e) => /^([^/]+\/)?mod\.toml$/.test(e.fileName)).sort((a, b) => a.fileName.length - b.fileName.length)[0]
        if (!top) return fail(new Error('El paquete no trae mod.toml.'))
        if (top.uncompressedSize > 512 * 1024) return fail(new Error('El mod.toml del paquete es demasiado grande.'))
        const prefix = top.fileName.slice(0, -'mod.toml'.length)
        const hasCode = names.some((e) => e.fileName.startsWith(`${prefix}bin/`) && !e.fileName.endsWith('/'))
        zip.openReadStream(top, (e2, rs) => {
          if (e2 || !rs) return fail(new Error('No se pudo leer el mod.toml del paquete.'))
          const chunks: Buffer[] = []
          rs.on('data', (c: Buffer) => chunks.push(c))
          rs.on('error', fail)
          rs.on('end', () => {
            zip.close()
            try {
              resolve({ manifest: parseToml(Buffer.concat(chunks).toString('utf8')) as Table, hasCode })
            } catch (e3) {
              reject(new Error(`El mod.toml del paquete no es válido: ${(e3 as Error).message.split('\n')[0]}`))
            }
          })
        })
      })
      zip.readEntry()
    })
  })
}

export async function readPackage(file: string): Promise<PackageInfo> {
  const st = await stat(file)
  const cached = packageCache.get(file)
  if (cached && cached.size === st.size && cached.mtimeMs === st.mtimeMs) return cached
  const [zip, sha256] = await Promise.all([readZipManifest(file), sha256File(file)])
  const info: PackageInfo = { ...zip, sha256, size: st.size, mtimeMs: st.mtimeMs }
  packageCache.set(file, info)
  return info
}

interface Item {
  kind: InstalledMod['kind']
  file: string
  path: string
  manifest?: Table
  hasCode: boolean
  sha256?: string
  size?: number
  problem?: string
}

/** Lo que hay en mods/: paquetes, carpetas con mod.toml y mods de solo archivos (LayeredFS). */
async function scanItems(installDir: string): Promise<Item[]> {
  const dir = join(installDir, 'mods')
  let entries: Dirent[] = []
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const out: Item[] = []
  for (const d of entries) {
    if (d.name.startsWith('.')) continue
    const p = join(dir, d.name)
    if (d.isFile() && /\.pkmod$/i.test(d.name)) {
      try {
        const info = await readPackage(p)
        out.push({ kind: 'package', file: d.name, path: p, manifest: info.manifest, hasCode: info.hasCode, sha256: info.sha256, size: info.size })
      } catch (err) {
        out.push({ kind: 'package', file: d.name, path: p, hasCode: false, problem: (err as Error).message })
      }
    } else if (d.isDirectory()) {
      const toml = await readToml(join(p, 'mod.toml'))
      if (toml.text) out.push({ kind: 'folder', file: d.name, path: p, manifest: toml.data, hasCode: await exists(join(p, 'bin')), problem: toml.problem })
      else out.push({ kind: 'data', file: d.name, path: p, hasCode: false })
    } else if (d.isFile() && /\.zip$/i.test(d.name)) {
      out.push({ kind: 'data', file: d.name, path: p, hasCode: false })
    }
  }
  return out
}

function itemId(it: Item): string {
  return str(it.manifest?.id)?.trim() ?? it.file.replace(/\.(pkmod|zip)$/i, '')
}

/* ------------------------- orden, interruptores y permisos ------------------------- */

interface LoadOrder {
  order: string[]
  disabled: string[]
  enabled: string[]
  hadEnabled: boolean
  rest: Table
  header: string[]
  problem?: string
}

const ORDER_FILE = (dir: string): string => join(dir, 'mods', 'modtopia.toml')
const KNOWN_FILE = (dir: string): string => join(dir, 'mods', '.modtopia', 'known-code.toml')

async function readLoadOrder(installDir: string): Promise<LoadOrder> {
  const { text, data, problem } = await readToml(ORDER_FILE(installDir))
  const { order, disabled, enabled, ...rest } = data
  return {
    order: strList(order),
    disabled: strList(disabled),
    enabled: strList(enabled),
    hadEnabled: enabled !== undefined,
    rest,
    header: leadingComments(text),
    problem: problem && `mods/modtopia.toml no se puede leer (${problem}). Corrígelo o bórralo para empezar de cero.`
  }
}

async function writeLoadOrder(installDir: string, lo: LoadOrder): Promise<void> {
  if (lo.problem) throw new Error(lo.problem)
  const data: Table = { order: [...new Set(lo.order)], disabled: [...new Set(lo.disabled)] }
  if (lo.enabled.length || lo.hadEnabled) data.enabled = [...new Set(lo.enabled)]
  Object.assign(data, lo.rest)
  const header = lo.header.length
    ? lo.header
    : ["# Modtopia: the order mods load in (first loads first; a later mod's files win) and the switches.", '# Kept by the game, its launchers and Recomp Launcher; changes take effect at the next start.']
  await writeSafely(ORDER_FILE(installDir), `${header.join('\n')}\n${stringifyToml(data).trim()}\n`)
}

async function readKnownCode(installDir: string): Promise<{ code: Record<string, string>; rest: Table; header: string[]; problem?: string }> {
  const { text, data, problem } = await readToml(KNOWN_FILE(installDir))
  const { code, ...rest } = data
  const out: Record<string, string> = {}
  if (code && typeof code === 'object') for (const [k, v] of Object.entries(code as Table)) if (typeof v === 'string') out[k] = v
  return { code: out, rest, header: leadingComments(text), problem }
}

async function writeKnownCode(installDir: string, kc: { code: Record<string, string>; rest: Table; header: string[]; problem?: string }): Promise<void> {
  if (kc.problem) throw new Error(`mods/.modtopia/known-code.toml no se puede leer (${kc.problem}).`)
  const header = kc.header.length ? kc.header : ['# Code mods the player has allowed, by their checksum: a new or changed one is pointed out before it runs.']
  await writeSafely(KNOWN_FILE(installDir), `${header.join('\n')}\n${stringifyToml({ ...kc.rest, code: kc.code }).trim()}\n`)
}

/* ---------------------------------- ajustes ---------------------------------- */

type SettingDef = Omit<ModSetting, 'value'>

function settingDefs(manifest: Table | undefined): SettingDef[] {
  const raw = Array.isArray(manifest?.settings) ? (manifest.settings as unknown[]) : []
  const out: SettingDef[] = []
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue
    const s = r as Table
    const key = str(s.key)
    const type = SETTING_TYPES.find((t) => t === s.type)
    if (!key || !KEY_RE.test(key) || !type || s.hidden === true) continue
    const def: SettingDef = { key, type, label: str(s.label) ?? key, default: '' }
    if (s.restart === true) def.restart = true
    if (type === 'number') {
      def.min = num(s.min)
      def.max = num(s.max)
      def.step = num(s.step)
    }
    if (type === 'choice') def.choices = strList(s.choices)
    def.default = coerce(def, s.default) ?? fallbackValue(def)
    out.push(def)
  }
  return out
}

function fallbackValue(def: SettingDef): ModSettingValue {
  if (def.type === 'bool') return false
  if (def.type === 'number') return def.min !== undefined && def.min > 0 ? def.min : 0
  if (def.type === 'choice') return def.choices?.[0] ?? ''
  return ''
}

function coerce(def: SettingDef, raw: unknown): ModSettingValue | undefined {
  switch (def.type) {
    case 'bool':
      return typeof raw === 'boolean' ? raw : undefined
    case 'number':
      return num(raw)
    case 'choice':
      return typeof raw === 'string' && def.choices?.includes(raw) ? raw : undefined
    default:
      return typeof raw === 'string' ? raw : undefined
  }
}

/** Valida y ajusta un valor nuevo al tipo, rango y paso del ajuste. */
function normalize(def: SettingDef, value: unknown): ModSettingValue {
  if (def.type === 'bool') {
    if (typeof value !== 'boolean') throw new Error('Ese ajuste es de sí o no.')
    return value
  }
  if (def.type === 'number') {
    let n = typeof value === 'number' ? value : Number(value)
    if (!Number.isFinite(n)) throw new Error('Escribe un número.')
    if (def.min !== undefined) n = Math.max(def.min, n)
    if (def.max !== undefined) n = Math.min(def.max, n)
    if (def.step && def.step > 0) {
      const base = def.min ?? 0
      n = base + Math.round((n - base) / def.step) * def.step
    }
    return Math.round(n * 1e6) / 1e6
  }
  if (typeof value !== 'string') throw new Error('Valor no válido.')
  if (def.type === 'choice' && !def.choices?.includes(value)) throw new Error('Esa opción no existe.')
  if (value.length > 200 || /[\r\n]/.test(value)) throw new Error('Texto demasiado largo.')
  return value
}

function tomlValue(v: ModSettingValue): string {
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (typeof v === 'number') return Number.isInteger(v) ? `${v}.0` : String(v)
  return JSON.stringify(v)
}

/** Cambia (o añade) `key = valor` sin tocar los comentarios ni el resto del fichero. */
export function upsertTomlKey(text: string, key: string, value: string, label?: string): string {
  const lines = text.split(/\r?\n/)
  let firstTable = lines.findIndex((l) => /^\s*\[/.test(l))
  if (firstTable < 0) firstTable = lines.length
  const re = new RegExp(`^\\s*(?:${escapeRe(key)}|"${escapeRe(key)}")\\s*=`)
  for (let i = 0; i < firstTable; i++) {
    if (re.test(lines[i])) {
      lines[i] = `${key} = ${value}`
      return lines.join('\n')
    }
  }
  const before = lines.slice(0, firstTable)
  while (before.length && !before[before.length - 1].trim()) before.pop()
  const add = [...(label ? [`# ${label.replace(/[\r\n]+/g, ' ')}`] : []), `${key} = ${value}`]
  const after = lines.slice(firstTable)
  return [...before, ...(before.length ? [''] : []), ...add, ...(after.length ? ['', ...after] : [''])].join('\n')
}

function globalSettingsFile(installDir: string, id: string): string {
  return join(installDir, 'config', `${id}.toml`)
}

function profileSettingsFile(installDir: string, profile: string, id: string): string {
  return join(installDir, 'config', 'accounts', profile, `${id}.toml`)
}

async function listProfiles(installDir: string): Promise<{ name: string; mtimeMs: number }[]> {
  const base = join(installDir, 'config', 'accounts')
  let dirs: Dirent[] = []
  try {
    dirs = await readdir(base, { withFileTypes: true })
  } catch {
    return []
  }
  const out: { name: string; mtimeMs: number }[] = []
  for (const d of dirs) {
    if (!d.isDirectory() || !PROFILE_RE.test(d.name)) continue
    const st = await stat(join(base, d.name)).catch(() => null)
    out.push({ name: d.name, mtimeMs: st?.mtimeMs ?? 0 })
  }
  return out.sort((a, b) => b.mtimeMs - a.mtimeMs)
}

/* ------------------------------------ vista ------------------------------------ */

export async function hasModtopia(installDir: string): Promise<boolean> {
  for (const p of ['mods/modtopia.toml', 'mods/.modtopia', 'modtopia/mappings']) if (await exists(join(installDir, p))) return true
  return false
}

/** Versión del juego para la que se preparó (la apunta el plan de enganches de los mods). */
async function gameVersion(installDir: string): Promise<string | undefined> {
  try {
    const head = (await readFile(join(installDir, 'mods', '.modtopia', 'hooks.tsv'), 'utf8')).slice(0, 400)
    return /^#\s*game\s+(\S+)/m.exec(head)?.[1]
  } catch {
    return undefined
  }
}

export async function readMods(installDir: string, wantedProfile?: string): Promise<ModsView> {
  const [items, lo, kc, profiles, version] = await Promise.all([
    scanItems(installDir),
    readLoadOrder(installDir),
    readKnownCode(installDir),
    listProfiles(installDir),
    gameVersion(installDir)
  ])
  const profile = profiles.find((p) => p.name === wantedProfile)?.name ?? profiles[0]?.name

  const mods: InstalledMod[] = []
  for (const it of items) {
    const m = it.manifest
    const id = itemId(it)
    const defs = settingDefs(m)
    let settings: ModSetting[] = []
    if (defs.length) {
      const global = (await readToml(globalSettingsFile(installDir, id))).data
      const own = profile ? (await readToml(profileSettingsFile(installDir, profile, id))).data : {}
      settings = defs.map((d) => ({ ...d, value: coerce(d, own[d.key]) ?? coerce(d, global[d.key]) ?? d.default }))
    }
    const enabled = lo.disabled.includes(id) ? false : lo.enabled.includes(id) || lo.order.includes(id) ? true : m?.enabled !== false
    mods.push({
      id,
      name: str(m?.name) ?? id,
      version: str(m?.version) ?? '',
      description: str(m?.description) ?? it.problem,
      authors: strList(m?.authors),
      license: str(m?.license),
      affects: str(m?.affects),
      network: strList(m?.network),
      kind: it.kind,
      file: it.file,
      size: it.size,
      sha256: it.sha256,
      hasCode: it.hasCode,
      // Las carpetas con código las permite el propio juego: su suma no es la de un paquete.
      allowed: !it.hasCode || it.kind !== 'package' || (!!it.sha256 && kc.code[id] === it.sha256),
      enabled,
      games: strList(m?.game),
      settings
    })
  }
  const pos = (id: string): number => {
    const i = lo.order.indexOf(id)
    return i < 0 ? Number.MAX_SAFE_INTEGER : i
  }
  mods.sort((a, b) => pos(a.id) - pos(b.id) || a.name.localeCompare(b.name))
  return { system: 'modtopia', gameVersion: version, profiles: profiles.map((p) => p.name), profile, mods, problem: lo.problem }
}

/* ---------------------------------- cambios ---------------------------------- */

async function findItems(installDir: string, id: string): Promise<Item[]> {
  if (!ID_RE.test(id)) throw new Error('Identificador de mod no válido.')
  const found = (await scanItems(installDir)).filter((it) => itemId(it) === id)
  if (!found.length) throw new Error('No encuentro ese mod en la carpeta de mods.')
  return found
}

export async function setModEnabled(installDir: string, id: string, on: boolean): Promise<void> {
  const [it] = await findItems(installDir, id)
  const lo = await readLoadOrder(installDir)
  lo.disabled = lo.disabled.filter((x) => x !== id)
  lo.enabled = lo.enabled.filter((x) => x !== id)
  if (!on) lo.disabled.push(id)
  // Un mod que viene apagado de serie y que el juego aún no ha visto necesita que lo enciendas expresamente.
  else if (!lo.order.includes(id) && it.manifest?.enabled === false) lo.enabled.push(id)
  await writeLoadOrder(installDir, lo)
}

/** Un puesto antes (-1) o después (+1) en el orden de carga. */
export async function moveMod(installDir: string, id: string, delta: number): Promise<void> {
  const view = await readMods(installDir)
  if (view.problem) throw new Error(view.problem)
  const ids = view.mods.filter((m) => m.kind !== 'data').map((m) => m.id)
  const i = ids.indexOf(id)
  const j = i + Math.sign(delta)
  if (i < 0) throw new Error('No encuentro ese mod en la carpeta de mods.')
  if (j < 0 || j >= ids.length) return
  ;[ids[i], ids[j]] = [ids[j], ids[i]]
  const lo = await readLoadOrder(installDir)
  // Al entrar en el orden, un mod apagado de serie se encendería: lo dejamos apagado.
  for (const m of view.mods) if (!m.enabled && !lo.order.includes(m.id) && !lo.disabled.includes(m.id)) lo.disabled.push(m.id)
  lo.order = [...ids, ...lo.order.filter((x) => !ids.includes(x))]
  await writeLoadOrder(installDir, lo)
}

/** Apunta el paquete como permitido: su código se ejecutará la próxima vez que abras el juego. */
export async function allowModCode(installDir: string, id: string): Promise<void> {
  const pkg = (await findItems(installDir, id)).find((it) => it.kind === 'package' && it.sha256)
  if (!pkg?.sha256) throw new Error('Ese mod no es un paquete que se pueda permitir desde aquí.')
  const kc = await readKnownCode(installDir)
  kc.code[id] = pkg.sha256
  await writeKnownCode(installDir, kc)
}

export async function removeMod(installDir: string, id: string): Promise<void> {
  const found = await findItems(installDir, id)
  for (const it of found) {
    try {
      await rm(it.path, { recursive: true, force: true })
    } catch {
      throw new Error('No se pudo borrar el mod: cierra el juego y vuelve a intentarlo.')
    }
  }
  // Copias desempaquetadas (mods/.modtopia/<id>-<versión>-<suma>): si el juego las usa, ya las limpiará él.
  const unpacked = join(installDir, 'mods', '.modtopia')
  const re = new RegExp(`^${escapeRe(id)}-.+-[0-9a-f]{12}$`)
  try {
    for (const d of await readdir(unpacked, { withFileTypes: true }))
      if (d.isDirectory() && re.test(d.name)) await rm(join(unpacked, d.name), { recursive: true, force: true }).catch(() => undefined)
  } catch {
    /* no hay copias desempaquetadas */
  }
  const lo = await readLoadOrder(installDir)
  if (!lo.problem && [lo.order, lo.disabled, lo.enabled].some((l) => l.includes(id))) {
    lo.order = lo.order.filter((x) => x !== id)
    lo.disabled = lo.disabled.filter((x) => x !== id)
    lo.enabled = lo.enabled.filter((x) => x !== id)
    await writeLoadOrder(installDir, lo)
  }
  const kc = await readKnownCode(installDir)
  if (!kc.problem && id in kc.code) {
    delete kc.code[id]
    await writeKnownCode(installDir, kc)
  }
}

export async function setModSetting(installDir: string, id: string, key: string, value: unknown, profile?: string): Promise<void> {
  const [it] = await findItems(installDir, id)
  const def = settingDefs(it.manifest).find((d) => d.key === key)
  if (!def) throw new Error('Ese ajuste no existe.')
  const v = normalize(def, value)
  // Si tu perfil ya cambia este ajuste, se cambia ahí; si no, en el general (que tu perfil hereda).
  let file = globalSettingsFile(installDir, id)
  if (profile && PROFILE_RE.test(profile)) {
    const own = profileSettingsFile(installDir, profile, id)
    if (key in (await readToml(own)).data) file = own
  }
  const { text } = await readToml(file)
  const name = str(it.manifest?.name) ?? id
  const base = text || `# ${name}${str(it.manifest?.version) ? ` ${str(it.manifest?.version)}` : ''}: settings\n`
  await writeSafely(file, `${upsertTomlKey(base, key, tomlValue(v), def.label).replace(/\n*$/, '')}\n`)
}

/**
 * Coloca un paquete descargado en mods/ con su nombre y quita las otras versiones del mismo mod.
 * Comprueba antes que de verdad es el mod que se pidió.
 */
export async function placePackage(installDir: string, downloaded: string, fileName: string, expectedId: string): Promise<void> {
  if (!/^[\w.+-]+\.pkmod$/i.test(fileName)) throw new Error('El nombre del paquete no es válido.')
  const info = await readPackage(downloaded)
  if (str(info.manifest.id) !== expectedId) throw new Error(`El paquete descargado es de otro mod (${String(info.manifest.id)}).`)
  const dir = join(installDir, 'mods')
  await mkdir(dir, { recursive: true })
  const dest = join(dir, fileName)
  const tmp = `${dest}.part`
  await copyFile(downloaded, tmp)
  await rename(tmp, dest)
  for (const it of await scanItems(installDir))
    if (it.kind === 'package' && it.file !== fileName && itemId(it) === expectedId) await rm(it.path, { force: true })
}
