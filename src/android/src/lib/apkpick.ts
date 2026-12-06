// Qué fichero de una release se descarga para este móvil: el APK (o el zip que lo lleva) que dice el
// catálogo o, si no lo dice, el mejor que se encuentre (mismos criterios que scripts/inspect-repo.mjs).
import type { AndroidEntry } from '@shared/android'
import type { GhAsset, GhRelease } from './github'

export interface Pick {
  release: GhRelease
  asset: GhAsset
  /** El APK va dentro de un zip. */
  zip: boolean
}

const SIDE = /\.(sha256|sha1|md5|sig|asc|txt|json|idsig)$/i

function regex(source: string | undefined): RegExp | null {
  if (!source) return null
  try {
    return new RegExp(source, 'i')
  } catch {
    return null
  }
}

/** Si el móvil solo tiene ABIs de 32 bits (armeabi-v7a). */
export function only32(abis: string[]): boolean {
  return abis.length > 0 && !abis.some((a) => /64/.test(a))
}

function score(name: string, abis: string[]): number {
  let s = /\.apk$/i.test(name) ? 6 : /\.zip$/i.test(name) ? 2 : -10
  const arm64 = /arm64|aarch64|v8a/i.test(name)
  const arm32 = /armeabi|arm32|armv7|v7a/i.test(name) && !arm64
  const x86 = /x86/i.test(name) && !/x86_64|x64/i.test(name)
  const x64 = /x86_64|x64/i.test(name)
  if (/universal/i.test(name)) s += 2
  if (arm64) s += abis.includes('arm64-v8a') ? 2 : -8
  if (arm32) s += only32(abis) ? 3 : -3
  if (x86) s += abis.includes('x86') ? 2 : -8
  if (x64) s += abis.includes('x86_64') ? 2 : -8
  if (/debug|dbg|symbols|unsigned/i.test(name)) s -= 3
  return s
}

/** El fichero para este móvil dentro de una release, o null si no trae ninguno que valga. */
export function pickAsset(release: GhRelease, entry: AndroidEntry, abis: string[]): Pick | null {
  const wanted = (only32(abis) && regex(entry.assetArm32)) || regex(entry.asset)
  const usable = release.assets.filter((a) => !SIDE.test(a.name) && !/\.(apks|xapk|aab)$/i.test(a.name))
  if (wanted) {
    const a = usable.find((x) => wanted.test(x.name))
    return a ? { release, asset: a, zip: /\.zip$/i.test(a.name) } : null
  }
  const best = usable
    .filter((a) => /\.apk$/i.test(a.name) || (/android/i.test(a.name) && /\.zip$/i.test(a.name)))
    .map((a) => ({ a, s: score(a.name, abis) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s)[0]
  return best ? { release, asset: best.a, zip: /\.zip$/i.test(best.a.name) } : null
}

/** La release más nueva con un fichero para este móvil (las preliminares, solo si se aceptan). */
export function pickRelease(list: GhRelease[], entry: AndroidEntry, abis: string[], prerelease: boolean): Pick | null {
  for (const r of list) {
    if (r.prerelease && !(prerelease || entry.prerelease)) continue
    const p = pickAsset(r, entry, abis)
    if (p) return p
  }
  return null
}

/** «v1.2.0» y «1.2.0» son la misma versión. */
export function sameVersion(tag: string | undefined, versionName: string | undefined): boolean {
  if (!tag || !versionName) return false
  // Sin lo que vaya antes del primer número: «v», «release-», «Av» (sm64coopdx), «android-v» (BanjoRecomp)…
  const norm = (s: string) => s.trim().toLowerCase().replace(/^[^0-9]*/, '')
  const a = norm(tag)
  const b = norm(versionName)
  if (!a || !b) return false
  return a === b || a.startsWith(`${b}-`) || b.startsWith(`${a}-`) || b.startsWith(`${a}+`)
}
