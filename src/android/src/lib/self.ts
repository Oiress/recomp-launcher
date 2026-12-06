// El propio launcher, como si fuera un juego más: se actualiza con el APK que publica cada release
// (RecompLauncher-<versión>-android.apk), con el mismo instalador y las mismas comprobaciones.
import type { AndroidEntry } from '@shared/android'

export const SELF_PACKAGE = 'io.github.oiress.recomplauncher'

export const SELF: AndroidEntry = {
  id: 'recomp-launcher',
  name: 'Recomp Launcher',
  repo: 'Oiress/recomp-launcher',
  console: 'other',
  kind: 'port',
  asset: '^RecompLauncher-.*-android\\.apk$',
  package: SELF_PACKAGE,
  source: 'builtin'
}

/** Si la versión `tag` («v0.3.0») es más nueva que `current` («0.2.1»). */
export function isNewer(tag: string, current: string): boolean {
  const parts = (v: string) =>
    v
      .replace(/^v/i, '')
      .split(/[-+]/)[0]
      .split('.')
      .map((x) => parseInt(x, 10) || 0)
  const a = parts(tag)
  const b = parts(current)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0)
    if (d) return d > 0
  }
  return false
}
