import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { GameSettingRow, InstalledGame, RecompManifest, RLConfig } from '@shared/types'
import { gameCtx, gameManifest, resolvePathEntries } from './manifest'
import { getEntry } from './catalog'
import { guestFor } from './platform'
import { store } from './store'
import { lineGet, lineSet } from './inilines'

/**
 * Edición de los ficheros de ajustes de cada recomp (INI, TOML o JSON),
 * tal y como los describe su recomplauncher.json. INI y TOML se editan línea
 * a línea: comentarios, orden y claves desconocidas se respetan.
 */

type Values = Record<string, string>

function jsonGet(obj: unknown, key: string): string | undefined {
  let cur: unknown = obj
  for (const part of key.split('/')) {
    if (!cur || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[part]
  }
  if (cur === undefined) return undefined
  return typeof cur === 'string' ? cur : JSON.stringify(cur)
}

function jsonSet(obj: Record<string, unknown>, key: string, value: string): void {
  const parts = key.split('/')
  let cur: Record<string, unknown> = obj
  for (const p of parts.slice(0, -1)) {
    if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {}
    cur = cur[p] as Record<string, unknown>
  }
  let v: unknown = value
  try {
    v = JSON.parse(value)
  } catch {
    v = value
  }
  cur[parts[parts.length - 1]] = v
}

interface OpenConfig {
  def: RLConfig
  path: string
  text: string
  existed: boolean
}

async function openConfig(game: InstalledGame, def: RLConfig): Promise<OpenConfig | null> {
  // Donde lo lee el juego: en Linux, ~/.config o ~/.local/share; con Proton, dentro de su prefijo.
  const path = await resolvePathEntries(def.file, gameCtx(game))
  if (!path) return null
  try {
    return { def, path, text: await readFile(path, 'utf8'), existed: true }
  } catch {
    return { def, path, text: def.format === 'json' ? '{}' : '', existed: false }
  }
}

function getValue(c: OpenConfig, key: string): string | undefined {
  if (c.def.format === 'json') {
    try {
      return jsonGet(JSON.parse(c.text || '{}'), key)
    } catch {
      return undefined
    }
  }
  return lineGet(c.text, key, c.def.format === 'toml' ? 'toml' : 'ini')
}

function setValues(c: OpenConfig, values: Values): void {
  if (c.def.format === 'json') {
    let obj: Record<string, unknown> = {}
    try {
      obj = JSON.parse(c.text || '{}') as Record<string, unknown>
    } catch {
      obj = {}
    }
    for (const [k, v] of Object.entries(values)) jsonSet(obj, k, v)
    c.text = JSON.stringify(obj, null, 2)
    return
  }
  for (const [k, v] of Object.entries(values)) c.text = lineSet(c.text, k, v, c.def.format === 'toml' ? 'toml' : 'ini')
}

async function saveConfig(c: OpenConfig): Promise<void> {
  await mkdir(dirname(c.path), { recursive: true })
  await writeFile(c.path, c.text, 'utf8')
}

async function configsFor(gameId: string): Promise<{ manifest: RecompManifest; configs: Map<string, OpenConfig> } | null> {
  const game = store.game(gameId)
  if (!game) return null
  const entry = await getEntry(gameId).catch(() => undefined)
  const manifest = await gameManifest(game.installDir, entry, game)
  if (!manifest) return null
  const configs = new Map<string, OpenConfig>()
  for (const def of manifest.config ?? []) {
    const c = await openConfig(game, def)
    if (c) configs.set(def.id ?? 'main', c)
  }
  return { manifest, configs }
}

const NUMBER = /^\s*-?\d+(?:\.\d+)?\s*$/

/**
 * El valor del fichero es el de la opción. También si es el mismo número escrito de otra manera: de un JSON, el
 * `1.0` que escribe el juego se lee como «1», y la opción del catálogo puede decir «1.0».
 */
export function sameValue(got: string | undefined, want: string): boolean {
  if (got === want) return true
  return got !== undefined && NUMBER.test(got) && NUMBER.test(want) && Number(got) === Number(want)
}

/** Ajustes del juego, con la opción que está activa ahora. */
export async function readGameSettings(gameId: string): Promise<GameSettingRow[]> {
  const loaded = await configsFor(gameId)
  if (!loaded) return []
  const { manifest, configs } = loaded
  const game = store.game(gameId)
  const advancedGroups = new Set((manifest.groups ?? []).filter((g) => g.advanced).map((g) => g.id))
  const rows: GameSettingRow[] = []
  const valueOf = (cfgId: string, key: string, defaults?: Values): string | undefined => {
    const c = configs.get(cfgId)
    const v = c ? getValue(c, key) : undefined
    return v ?? defaults?.[key]
  }
  // Valores por defecto de todos los ajustes, para evaluar los "when".
  const allDefaults: Values = {}
  for (const s of manifest.settings ?? []) Object.assign(allDefaults, s.defaults ?? {})

  for (const s of manifest.settings ?? []) {
    if (!s.choices?.length) continue // deslizadores y teclas: en una versión futura
    const cfgId = s.in ?? 'main'
    let current = -1
    let raw: string | undefined
    if (cfgId === 'args') {
      current = game?.argSettings?.[s.id] ?? 0
    } else {
      current = s.choices.findIndex((ch) =>
        Object.entries(ch.set ?? {}).every(([k, v]) => sameValue(valueOf(cfgId, k, s.defaults) ?? '', v))
      )
      if (current < 0) {
        const firstKey = Object.keys(s.choices[0].set ?? {})[0]
        raw = firstKey ? valueOf(cfgId, firstKey, s.defaults) : undefined
      }
    }
    let disabled = false
    if (s.when) {
      disabled = !Object.entries(s.when).every(([k, v]) => {
        for (const c of configs.values()) {
          const got = getValue(c, k)
          if (got !== undefined) return sameValue(got, v)
        }
        return sameValue(allDefaults[k], v)
      })
    }
    rows.push({
      id: s.id,
      label: s.label,
      group: s.group,
      help: s.help,
      advanced: s.advanced || (s.group ? advancedGroups.has(s.group) : false),
      disabled,
      choices: s.choices.map((c) => c.label),
      current,
      raw
    })
  }
  // Los de un mismo grupo, juntos (los que añade el catálogo llegan al final), en el orden en que aparece cada grupo.
  const firstOf = new Map<string, number>()
  rows.forEach((r, i) => {
    if (!firstOf.has(r.group ?? '')) firstOf.set(r.group ?? '', i)
  })
  return rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => firstOf.get(a.r.group ?? '')! - firstOf.get(b.r.group ?? '')! || a.i - b.i)
    .map(({ r }) => r)
}

export async function writeGameSetting(gameId: string, settingId: string, choice: number): Promise<void> {
  const loaded = await configsFor(gameId)
  if (!loaded) throw new Error('Este juego no tiene ajustes que el launcher sepa editar.')
  const s = loaded.manifest.settings?.find((x) => x.id === settingId)
  const ch = s?.choices?.[choice]
  if (!s || !ch) throw new Error('Ajuste desconocido.')
  const cfgId = s.in ?? 'main'
  if (cfgId === 'args') {
    const game = store.game(gameId)
    await store.updateGame(gameId, { argSettings: { ...(game?.argSettings ?? {}), [s.id]: choice } })
    return
  }
  const c = loaded.configs.get(cfgId)
  if (!c) throw new Error('No encuentro el fichero de ajustes del juego.')
  if (!c.existed && c.def.new) setValues(c, c.def.new)
  setValues(c, ch.set ?? {})
  await saveConfig(c)
}

/** Antes de jugar: claves que el recomp necesita (always / ensure / new / game_path). */
export async function applyLaunchConfig(gameId: string): Promise<void> {
  const loaded = await configsFor(gameId)
  if (!loaded) return
  const game = store.game(gameId)
  for (const c of loaded.configs.values()) {
    const before = c.text
    const values: Values = {}
    if (!c.existed && c.def.new) Object.assign(values, c.def.new)
    for (const [k, v] of Object.entries(c.def.ensure ?? {})) if (!getValue(c, k)) values[k] = v
    Object.assign(values, c.def.always ?? {})
    // Con Proton, el juego lee la ruta como la ve Windows (Z:\…).
    const chosen = game?.inputs?.game
    const gamePath = chosen ? (guestFor(game)?.(chosen) ?? chosen) : undefined
    if (c.def.game_path && gamePath) values[c.def.game_path] = c.def.format === 'toml' ? JSON.stringify(gamePath) : gamePath
    if (Object.keys(values).length) setValues(c, values)
    if (c.text !== before) await saveConfig(c)
  }
}

/** Argumentos de los ajustes que van por línea de comandos. */
export async function settingArgs(gameId: string, manifest: RecompManifest | undefined): Promise<string[]> {
  const game = store.game(gameId)
  const out: string[] = []
  for (const s of manifest?.settings ?? []) {
    if (s.in !== 'args' || !s.choices?.length) continue
    const idx = game?.argSettings?.[s.id] ?? 0
    out.push(...(s.choices[idx]?.args ?? []))
  }
  return out
}
