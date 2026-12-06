// Catálogo de la app Android: juegos con APK publicado en GitHub (decompilaciones,
// recompilaciones y ports), sin ficheros del juego dentro. El jugador pone siempre los suyos.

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
   * Android/data/<paquete>/files (otras apps no lo ven desde Android 11), {internal} = datos privados.
   */
  saves?: string[]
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

export interface AndroidCatalogFile {
  version: number
  updated: string
  games: AndroidEntry[]
}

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
