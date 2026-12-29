// Catálogo de la app Android: juegos con APK publicado en GitHub (decompilaciones,
// recompilaciones y ports), sin ficheros del juego dentro. El jugador pone siempre los suyos.

import type { SaveKind } from './savesync'
import type { CatalogArt } from './types'

/**
 * Qué clase de proyecto es:
 * - decomp: decompilación, código fuente reconstruido (Ship of Harkinian, zelda3, RSDK, DevilutionX…);
 * - recomp: recompilación estática del ejecutable original (N64Recomp, XenonRecomp…);
 * - port: reimplementación o motor propio que usa los datos del juego (Sonic 3 A.I.R.…).
 */
export type AndroidKind = 'decomp' | 'recomp' | 'port'

export const KIND_LABEL: Record<AndroidKind, string> = {
  decomp: 'Decompilación',
  recomp: 'Recompilación',
  port: 'Port'
}

/** Un juego del catálogo Android (el curado del repo o uno añadido desde Descubrir). */
export interface AndroidEntry {
  /** Único, en minúsculas con guiones («soh», «dusklight»). */
  id: string
  /** Juego, tal y como se muestra («Zelda: Ocarina of Time»). */
  name: string
  /** Proyecto («Ship of Harkinian»). */
  project?: string
  /** Repositorio de GitHub donde se publica el APK, «owner/name». */
  repo: string
  /** Proyecto original, si esto es un port a Android de otro repositorio. */
  upstream?: string
  /** Consola de origen: un id de `consoles.ts` (n64, gc, snes, genesis, ps2, pc…). */
  console: string
  kind: AndroidKind
  description?: string
  /** Lo que pone el jugador desde su copia (nunca se descarga): ROM, disco o datos, con versión y hash si se sabe. */
  requires?: string
  /** Pasos para dejar esos ficheros listos en el móvil, en español llano. */
  setup?: string[]
  tags?: string[]
  art?: CatalogArt
  /** Expresión regular del fichero de la release: el APK, o un zip que lo lleva dentro. */
  asset?: string
  /** Si `asset` es un zip: expresión regular del APK de dentro. */
  apkInZip?: string
  /** Variante para móviles de 32 bits (armeabi-v7a), si la release la publica aparte. */
  assetArm32?: string
  /** Paquete de Android (`applicationId`). */
  package?: string
  /** SHA-256 del certificado con el que se firma el APK, en hexadecimal y minúsculas. */
  signature?: string
  /** SDK mínimo (API) del APK. */
  minSdk?: number
  /** ABIs del código nativo (arm64-v8a, armeabi-v7a, x86_64…). */
  abis?: string[]
  /** Lo que necesita de gráficos («Vulkan 1.1», «OpenGL ES 3.2»…). */
  graphics?: string
  /**
   * Dónde guarda las partidas. {storage} = almacenamiento compartido (/storage/emulated/0), {data} =
   * Android/data/<paquete>/files (otras apps no lo ven desde Android 11: el launcher llega con su
   * servicio de partidas, ver AdbAccess.kt), {internal} = datos privados (no llega nadie). El launcher
   * sube a tu GitHub todo lo que alcanza (ver groupsOf en src/android/src/lib/cloud.ts). En el último
   * trozo vale un patrón («controllerPak_*.sav», «save-randomizer-*»).
   */
  saves?: string[]
  /**
   * Partida compartida con la versión de PC: las dos usan la misma nube del launcher (las copias del
   * juego de PC en tu repositorio privado), así que puedes seguir en el móvil donde lo dejaste en el PC.
   */
  crossSave?: AndroidCrossSave
  /** Dónde van los ficheros del jugador, en palabras («la propia app los pide al abrirla», ruta…). */
  data?: string
  /** Mods: formato, carpeta y comunidad. Vacío si no tiene. */
  mods?: string
  /** Logros: si los tiene y dónde los escribe. */
  achievements?: string
  /** Mando y controles táctiles. */
  controls?: string
  /** Aviso importante para el jugador (p. ej. «cada versión va firmada con otra clave»). */
  notes?: string
  links?: { label: string; url: string }[]
  /** Acepta versiones preliminares (pre-releases). */
  prerelease?: boolean
  /** De dónde viene: el catálogo del repo, Descubrir (recomplauncher.com) o el jugador. */
  source?: 'builtin' | 'discover' | 'user'
}

/** Con qué juego del catálogo de PC comparte la partida, y dónde está en el móvil cada parte. */
export interface AndroidCrossSave {
  /** Id del juego en catalog/catalog.json: la nube es la suya (la release «saves-<id>»). */
  pc: string
  /**
   * Cada entrada de las `saves` del juego de PC que tiene su sitio en el móvil, por su posición. Las
   * que no salen aquí (ajustes del PC, por ejemplo) no se tocan en ningún lado.
   */
  entries: AndroidSaveMap[]
  /** Aviso para el jugador: versiones que deben ir a la par, lo que no se comparte… */
  note?: string
  /**
   * `own`: el port de Android numera sus versiones a su manera (Banjo va por la 0.1.2 en el móvil y
   * por la 1.0.2 en el PC). Entonces no se comparan con las del PC antes de restaurar, y las copias
   * que hace el móvil no la llevan.
   */
  versions?: 'own'
}

export interface AndroidSaveMap {
  /** Posición de la entrada en las `saves` del juego de PC. */
  index: number
  /**
   * Dónde está en el móvil: en {storage} (con «Acceso a todos los archivos») o en {data} (con el
   * servicio de partidas de Android/data). Nunca en {internal}: ahí no llega nadie. Para `glob`, el
   * último trozo es el patrón («*.sav»).
   */
  path: string
  /** Igual que en el PC: una carpeta entera, un fichero o los ficheros de una carpeta que casan con un patrón. */
  kind: SaveKind
  /** Solo para `file`: cómo se llama en el PC, si en el móvil tiene otro nombre (Banjo). */
  pcName?: string
  /** Lo que no va en las copias, como `saves_exclude` del PC («logs», «*.tmp»). */
  exclude?: string[]
}

export interface AndroidCatalogFile {
  version: number
  updated: string
  games: AndroidEntry[]
  /**
   * Fichas que la app publicada aún no sabe usar (una partida en {data}, por ejemplo), en grupos con la
   * primera versión de la app que sí sabe. Esa versión y las más nuevas las añaden a `games`; las
   * anteriores solo leen `games` y no las ven. Como `fromLauncher` en catalog/catalog.json.
   */
  fromApp?: { version: string; games: AndroidEntryPart[] }[]
}

/**
 * Una ficha de `fromApp`: entera o, si el juego ya está en `games`, su id y solo lo que le añade o le
 * cambia (su `crossSave`, por ejemplo). Así las apps de antes no pierden el juego.
 */
export type AndroidEntryPart = Pick<AndroidEntry, 'id'> & Partial<AndroidEntry>

/** Nombre de la versión de Android de cada API (para «necesita Android 9»). */
export const ANDROID_VERSIONS: Record<number, string> = {
  21: '5.0',
  22: '5.1',
  23: '6',
  24: '7',
  25: '7.1',
  26: '8',
  27: '8.1',
  28: '9',
  29: '10',
  30: '11',
  31: '12',
  32: '12L',
  33: '13',
  34: '14',
  35: '15',
  36: '16',
  37: '17'
}

export function androidVersion(sdk?: number): string {
  if (!sdk) return '?'
  return ANDROID_VERSIONS[sdk] ? `Android ${ANDROID_VERSIONS[sdk]}` : `API ${sdk}`
}
