import { readdir, readFile, stat } from 'node:fs/promises'
import { dirname, extname, join, resolve, sep } from 'node:path'
import type { Achievement, AchievementsView } from '@shared/types'

/**
 * Logros de las recomps que los tienen.
 *
 * Hoy: Community Achievements (un mod de Modtopia para Pokopia). Guarda en
 * config/community_achievements/accounts/<perfil>/achievements.json una lista con
 * id, name, description, unlocked, unlockTime (segundos), progress, total, rarity (%)
 * y unlockedIcon (ruta relativa a ese fichero). Solo se lee: el launcher nunca lo cambia.
 *
 * Sin dependencias de Electron: se puede probar con Node.
 */

const CA_ROOT = ['config', 'community_achievements']
const MIME: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

interface ProfileFile {
  profile: string
  file: string
  mtimeMs: number
}

async function profileFiles(installDir: string): Promise<ProfileFile[]> {
  const base = join(installDir, ...CA_ROOT, 'accounts')
  let names: string[] = []
  try {
    names = (await readdir(base, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name)
  } catch {
    return []
  }
  const out: ProfileFile[] = []
  for (const profile of names) {
    const file = join(base, profile, 'achievements.json')
    const st = await stat(file).catch(() => null)
    if (st?.isFile()) out.push({ profile, file, mtimeMs: st.mtimeMs })
  }
  return out.sort((a, b) => b.mtimeMs - a.mtimeMs)
}

/** Icono como data: URL, solo si está dentro de la carpeta del mod de logros. */
async function iconData(base: string, rel: string | undefined, root: string): Promise<string | undefined> {
  if (!rel || /^[a-z][a-z0-9+.-]*:/i.test(rel)) return undefined
  const p = resolve(base, rel)
  const mime = MIME[extname(p).toLowerCase()]
  if (!mime || !p.startsWith(root + sep)) return undefined
  try {
    const st = await stat(p)
    if (!st.isFile() || st.size > 512 * 1024) return undefined
    return `data:${mime};base64,${(await readFile(p)).toString('base64')}`
  } catch {
    return undefined
  }
}

export async function readAchievements(installDir: string, wantedProfile?: string, withIcons = true): Promise<AchievementsView | null> {
  const files = await profileFiles(installDir)
  const pick = files.find((f) => f.profile === wantedProfile) ?? files[0]
  if (!pick) return null
  let raw: unknown
  try {
    raw = JSON.parse(await readFile(pick.file, 'utf8'))
  } catch {
    throw new Error('El fichero de logros está a medio escribir o roto. Vuelve a abrir esta pestaña en un momento.')
  }
  if (!Array.isArray(raw)) throw new Error('El fichero de logros no tiene el formato esperado.')
  const root = resolve(installDir, ...CA_ROOT)
  const items: Achievement[] = []
  for (const r of raw.slice(0, 5000)) {
    if (!r || typeof r !== 'object') continue
    const a = r as Record<string, unknown>
    const id = str(a.id)
    if (!id) continue
    const unlocked = a.unlocked === true
    const t = num(a.unlockTime)
    items.push({
      id,
      name: str(a.name) ?? id,
      description: str(a.description) ?? '',
      unlocked,
      unlockedAt: unlocked && t ? new Date(t * 1000).toISOString() : undefined,
      progress: num(a.progress),
      total: num(a.total),
      rarity: num(a.rarity),
      icon: withIcons ? await iconData(dirname(pick.file), str(a.unlockedIcon) ?? str(a.icon), root) : undefined
    })
  }
  return {
    source: 'Community Achievements',
    profile: pick.profile,
    profiles: files.map((f) => f.profile),
    updatedAt: new Date(pick.mtimeMs).toISOString(),
    unlocked: items.filter((i) => i.unlocked).length,
    total: items.length,
    items
  }
}

const summaries = new Map<string, { mtimeMs: number; value: { unlocked: number; total: number } }>()

/** Cuántos llevas (sin iconos, y sin releer el fichero si no ha cambiado). */
export async function achievementsSummary(installDir: string): Promise<{ unlocked: number; total: number } | null> {
  const f = (await profileFiles(installDir))[0]
  if (!f) return null
  const hit = summaries.get(f.file)
  if (hit && hit.mtimeMs === f.mtimeMs) return hit.value
  const view = await readAchievements(installDir, f.profile, false)
  if (!view) return null
  const value = { unlocked: view.unlocked, total: view.total }
  summaries.set(f.file, { mtimeMs: f.mtimeMs, value })
  return value
}
