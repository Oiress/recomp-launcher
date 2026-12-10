/**
 * Qué fichero de una release es el de Windows x64. Sin Electron, para poder probarlo con Node.
 */

export interface PickableAsset {
  name: string
  state?: string
}

const REJECT = [
  /\.(sha256|sha512|md5|sig|asc|txt|md|json|pdb|sym|blockmap|yml|yaml)$/i,
  /(source|[-_.]src[-_.]|debug|symbols|sha256sums|checksums)/i,
  /(linux|ubuntu|steam-?deck|flatpak|macos|[-_.]mac[-_.]|osx|darwin|android|ios[-_.]|switch-?homebrew)/i,
  /\.(apk|appimage|dmg|pkg|deb|rpm|tar\.gz|tar\.xz|tar\.zst|tgz|tar|xz|gz|nro|nsp|vpk)$/i,
  /\.msi$/i,
  /(server|dedicated|shader-?translator|sdk)[-_.]/i
]

/**
 * Las releases de un juego según su `releaseTag` del catálogo: las de etiqueta que encaja. Sin
 * expresión, o si está mal escrita, todas.
 */
export function releasesOfEntry<T extends { tag_name: string }>(releases: T[], releaseTag?: string): T[] {
  if (!releaseTag) return releases
  let re: RegExp
  try {
    re = new RegExp(releaseTag, 'i')
  } catch {
    return releases
  }
  return releases.filter((r) => re.test(r.tag_name))
}

/**
 * Un .exe que se presenta como instalador o programa de preparación («Juego-Setup.exe»,
 * «ssrecomp-setup-windows-x86_64.exe», que compila el juego con tu copia y lo abre). Solo se elige
 * si la release no trae otra cosa para Windows: un zip o el ejecutable del juego van antes.
 */
export function isSetupExe(name: string): boolean {
  return /(setup|installer).*\.exe$/i.test(name)
}

/** Puntúa un asset para Windows x64. Devuelve -1 si no vale. */
export function scoreAsset(name: string): number {
  const n = name.toLowerCase()
  if (REJECT.some((r) => r.test(n))) return -1
  const archive = /\.(zip|7z)$/.test(n)
  const exe = /\.exe$/.test(n)
  if (!archive && !exe) return -1
  let s = archive ? 10 : 4
  if (/\.zip$/.test(n)) s += 1
  if (/(windows|win64|win-x64|win_x64|[-_.]win[-_.]|-win\.|x64-win)/.test(n)) s += 6
  if (/(x64|x86_64|amd64|64-?bit|win64)/.test(n)) s += 2
  const arm = /(arm64|aarch64)/.test(n)
  if (arm) s += process.arch === 'arm64' ? 4 : -30
  if (/(x86(?![-_]?64)|32-?bit|i386|i686)/.test(n)) s -= 4
  // Variantes para procesadores viejos o para depurar: solo si no hay otra.
  if (/(no-?avx\d*|legacy|compat)/.test(n)) s -= 3
  return s
}

function best<T extends PickableAsset>(assets: T[]): T | undefined {
  let found: T | undefined
  let bestScore = 0
  for (const a of assets) {
    const s = scoreAsset(a.name)
    if (s > bestScore) {
      found = a
      bestScore = s
    }
  }
  return found
}

export interface AssetPick<T> {
  asset: T
  /** Es un .exe de instalación o preparación, elegido porque la release no trae otra cosa para Windows. */
  setupOnly: boolean
}

/**
 * El fichero para Windows de una release: el que nombra la expresión del catálogo (`asset`) o, sin
 * ella o si no encaja con ninguno, el mejor puntuado. Un .exe de instalación o preparación, solo si
 * no hay otro.
 */
export function pickAssetDetail<T extends PickableAsset>(assets: T[], pattern?: string): AssetPick<T> | undefined {
  const ready = assets.filter((a) => !a.state || a.state === 'uploaded')
  if (pattern) {
    try {
      const re = new RegExp(pattern, 'i')
      const hit = ready.find((a) => re.test(a.name))
      if (hit) return { asset: hit, setupOnly: false }
    } catch {
      /* expresión mal escrita: seguimos con la heurística */
    }
  }
  const normal = best(ready.filter((a) => !isSetupExe(a.name)))
  if (normal) return { asset: normal, setupOnly: false }
  const setup = best(ready.filter((a) => isSetupExe(a.name)))
  return setup ? { asset: setup, setupOnly: true } : undefined
}

export function pickAsset<T extends PickableAsset>(assets: T[], pattern?: string): T | undefined {
  return pickAssetDetail(assets, pattern)?.asset
}
