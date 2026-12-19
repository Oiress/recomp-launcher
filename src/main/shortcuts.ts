import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { app, nativeImage, shell, type NativeImage } from 'electron'
import type { CatalogEntry, ShortcutPlace, ShortcutResult } from '@shared/types'
import { launcherIconFile } from './appicon'
import { artFile } from './art'
import { getEntry } from './catalog'
import { emit } from './events'
import { launcherInvocation } from './invocation'
import { paths } from './paths'
import { xdgDirs } from './platformcore'
import { desktopEntryText, desktopFileName, icoFromPngs, shortcutCommand, shortcutFileName } from './shortcutcore'
import { store } from './store'
import { exists } from './util'

/**
 * Accesos directos de los juegos (ver shortcutcore.ts). Con doble clic abren el launcher y el juego.
 * Van al escritorio o al menú Inicio (en su carpeta «Recomp Launcher»), con el icono del juego.
 */

/** Pruebas: una carpeta aparte en lugar del escritorio y el menú Inicio de verdad. */
const testDir = (): string | undefined => process.env.RL_SHORTCUT_DIR || undefined

function shortcutDir(where: ShortcutPlace): string {
  const test = testDir()
  if (where === 'desktop') return test ? join(test, 'Escritorio') : app.getPath('desktop')
  const programs = test ? join(test, 'Menu Inicio') : join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs')
  return join(programs, 'Recomp Launcher')
}

const PLACE: Record<ShortcutPlace, string> = { desktop: 'el escritorio', start: 'el menú Inicio' }

export async function createGameShortcut(id: string, where: ShortcutPlace): Promise<ShortcutResult> {
  if (process.platform !== 'win32' && process.platform !== 'linux') throw new Error('Los accesos directos solo se crean en Windows y Linux.')
  if (where !== 'desktop' && where !== 'start') throw new Error('Sitio no válido.')
  const entry = await getEntry(id)
  if (!store.game(id)?.installDir) throw new Error('Instala el juego antes de crear su acceso directo.')
  if (process.platform === 'linux') return createLinuxShortcut(entry, where)

  const { target, args } = shortcutCommand(launcherInvocation(), id)
  const dir = shortcutDir(where)
  await mkdir(dir, { recursive: true })
  // Si ya hay uno con ese nombre que no es nuestro (uno tuyo al ejecutable del juego, por ejemplo), no se toca:
  // este va con otro nombre. Uno nuestro de este juego se pone al día.
  let file: string | undefined
  let replaced = false
  for (const name of [entry.name, `${entry.name} (Recomp Launcher)`, ...[2, 3, 4, 5].map((n) => `${entry.name} (Recomp Launcher ${n})`)]) {
    const candidate = join(dir, shortcutFileName(name))
    if (!(await exists(candidate))) {
      file = candidate
      break
    }
    if (isOurs(candidate, target, id)) {
      file = candidate
      replaced = true
      break
    }
  }
  if (!file) throw new Error(`Ya hay varios accesos directos con el nombre de ${entry.name} en ${PLACE[where]}.`)

  const icon = await gameIcon(entry).catch(() => undefined)
  const ok = shell.writeShortcutLink(file, 'create', {
    target,
    args,
    cwd: dirname(target),
    description: `Abre ${entry.name} con Recomp Launcher`,
    // Sin imagen del juego, el del launcher.
    icon: icon ?? target,
    iconIndex: 0
  })
  if (!ok) throw new Error(`Windows no dejó crear el acceso directo en ${PLACE[where]}.`)
  return { path: file, place: where, replaced }
}

/** Un acceso directo que ya abre este juego con el launcher (este, o el mismo desde otra carpeta). */
function isOurs(file: string, target: string, id: string): boolean {
  try {
    const link = shell.readShortcutLink(file)
    return basename(link.target).toLowerCase() === basename(target).toLowerCase() && (link.args ?? '').split(/\s+/).includes(`--rl-play=${id}`)
  } catch {
    return false
  }
}

/* ------------------------------ Linux ------------------------------ */

/**
 * En Linux, un .desktop: en el escritorio, o en el menú de aplicaciones (~/.local/share/applications, donde también
 * lo encuentra Steam en «Añadir un juego que no es de Steam»).
 */
async function createLinuxShortcut(entry: CatalogEntry, where: ShortcutPlace): Promise<ShortcutResult> {
  const inv = launcherInvocation()
  const test = testDir()
  const dir =
    where === 'desktop'
      ? test
        ? join(test, 'Escritorio')
        : app.getPath('desktop')
      : test
        ? join(test, 'Menu Inicio')
        : join(xdgDirs(process.env, homedir()).data, 'applications')
  await mkdir(dir, { recursive: true })
  const names =
    where === 'start'
      ? [`recomp-launcher-${entry.id}.desktop`]
      : [entry.name, `${entry.name} (Recomp Launcher)`, ...[2, 3, 4, 5].map((n) => `${entry.name} (Recomp Launcher ${n})`)].map(desktopFileName)
  let file: string | undefined
  let replaced = false
  for (const name of names) {
    const candidate = join(dir, name)
    const text = await readFile(candidate, 'utf8').catch(() => null)
    if (text === null) {
      file = candidate
      break
    }
    if (new RegExp(`^X-RecompLauncher-Game=${entry.id}\\s*$`, 'm').test(text)) {
      file = candidate
      replaced = true
      break
    }
  }
  if (!file) throw new Error(`Ya hay varios accesos directos con el nombre de ${entry.name} en ${PLACE[where]}.`)
  // Sin carátula, el del launcher (en Windows, el .lnk ya lleva el del ejecutable).
  const icon = (await gameIcon(entry, 'png').catch(() => undefined)) ?? launcherIconFile()
  const exec = [inv.exe, ...(inv.appPath ? [inv.appPath] : []), ...(inv.userDataDir ? [`--user-data-dir=${inv.userDataDir}`] : []), `--rl-play=${entry.id}`]
  await writeFile(file, desktopEntryText({ name: entry.name, comment: `Abre ${entry.name} con Recomp Launcher`, exec, icon, gameId: entry.id }))
  // Para que el escritorio lo abra con doble clic (en GNOME, además, marcado como de confianza).
  await chmod(file, 0o755)
  if (where === 'desktop') execFile('gio', ['set', file, 'metadata::trusted', 'true'], () => undefined)
  return { path: file, place: where, replaced }
}

/* ------------------------------ el icono ------------------------------ */

const ICON_SIZES = [256, 64, 48, 32, 24, 16]

/**
 * El icono del juego en un .ico: su icono cuadrado del catálogo o, si no lo tiene, su carátula entera sobre fondo
 * transparente. Cada imagen distinta va en un fichero con otro nombre, porque Windows guarda los iconos en caché.
 */
async function gameIcon(entry: CatalogEntry, format: 'ico' | 'png' = 'ico'): Promise<string | undefined> {
  const src = entry.art?.icon ?? entry.art?.cover
  if (!src) return undefined
  const file = await artFile(src)
  if (!file) return undefined
  const img = nativeImage.createFromPath(file)
  // Lo que nativeImage no sabe leer (webp, avif) sale vacío.
  if (img.isEmpty()) return undefined
  const square = contain(img, 256)
  // En Linux, un PNG de 256 px (el escritorio lo escala).
  const data =
    format === 'png' ? square.toPNG() : icoFromPngs(ICON_SIZES.map((size) => ({ size, png: square.resize({ width: size, height: size, quality: 'best' }).toPNG() })))
  const dir = join(paths.userData(), 'icons')
  await mkdir(dir, { recursive: true })
  const out = join(dir, `${entry.id}-${createHash('sha1').update(data).digest('hex').slice(0, 10)}.${format}`)
  if (!(await exists(out))) await writeFile(out, data)
  return out
}

/** La imagen entera dentro de un cuadrado de `side` píxeles, centrada y con el resto transparente. */
function contain(img: NativeImage, side: number): NativeImage {
  const { width, height } = img.getSize()
  if (width === height) return img.resize({ width: side, height: side, quality: 'best' })
  const scale = side / Math.max(width, height)
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))
  const bitmap = img.resize({ width: w, height: h, quality: 'best' }).toBitmap()
  const stride = bitmap.length / h
  const out = Buffer.alloc(side * side * 4)
  const x0 = Math.floor((side - w) / 2)
  const y0 = Math.floor((side - h) / 2)
  for (let y = 0; y < h; y++) bitmap.copy(out, ((y0 + y) * side + x0) * 4, y * stride, y * stride + w * 4)
  return nativeImage.createFromBitmap(out, { width: side, height: side })
}

/* ------------------------------ abrir el juego ------------------------------ */

let pendingLaunch: string | null = null

/** Un acceso directo ha pedido este juego: la interfaz lo recoge (al cargar, o con el aviso si ya estaba abierta). */
export function requestLaunch(id: string): void {
  pendingLaunch = id
  emit({ type: 'launch' })
}

/** El juego pedido, una sola vez. */
export function takeLaunch(): string | null {
  const id = pendingLaunch
  pendingLaunch = null
  return id
}
