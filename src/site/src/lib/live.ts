// La ficha de un juego trae las descargas de cuando se publicó la web, unas horas antes. Si han pasado más de dos, al
// abrirla se pregunta a GitHub por las de ahora, y se elige con las mismas reglas. Va sin sesión: GitHub deja hacer 60
// consultas por hora a cada conexión, y las del launcher van en la misma cuenta, así que cada respuesta vale media hora.
// Si no contesta, se queda lo que traía la página.
import { useEffect, useState } from 'react'
import type { IndexRelease } from '@shared/releaseindex'
import { refreshed } from '../data/downloads'
import type { SiteGame } from '../data/types'

const OLD = 2 * 3600_000
const KEEP = 30 * 60_000

const asking = new Map<string, Promise<IndexRelease[] | undefined>>()

/** Las releases de un repositorio, o nada si GitHub no contesta. Dos a la vez son una sola consulta. */
function releases(repo: string): Promise<IndexRelease[] | undefined> {
  const key = repo.toLowerCase()
  const hit = asking.get(key) ?? ask(key).catch(() => undefined)
  asking.set(key, hit)
  return hit
}

async function ask(repo: string): Promise<IndexRelease[]> {
  const key = `releases ${repo}`
  const saved = read(key)
  if (saved) return saved
  const r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=15`, { headers: { accept: 'application/vnd.github+json' } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  // Solo lo que hace falta para elegir, y solo ficheros que de verdad son de ese repositorio.
  const from = `https://github.com/${repo}/releases/download/`
  const list = ((await r.json()) as IndexRelease[]).map((x) => ({
    ...x,
    body: null,
    html_url: `https://github.com/${repo}/releases/tag/${encodeURIComponent(x.tag_name)}`,
    assets: x.assets
      .filter((a) => a.browser_download_url.toLowerCase().startsWith(from))
      .map(({ id, name, size, browser_download_url, digest, state }) => ({ id, name, size, browser_download_url, digest, state }))
  })) as IndexRelease[]
  try {
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), list }))
  } catch {
    /* lleno o apagado: la próxima vez se pregunta otra vez */
  }
  return list
}

function read(key: string): IndexRelease[] | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') as { at: number; list: IndexRelease[] } | null
    return saved && Date.now() - saved.at < KEEP ? saved.list : undefined
  } catch {
    return undefined
  }
}

/** Las descargas de un juego: las de la página y, si han pasado horas, las que diga GitHub. */
export function useDownloads(game: SiteGame, generatedAt: string): Pick<SiteGame, 'downloads' | 'proton'> {
  const [live, setLive] = useState<Pick<SiteGame, 'downloads' | 'proton'>>(game)
  useEffect(() => {
    if (Date.now() - Date.parse(generatedAt) < OLD) return
    let on = true
    const pc = game.pc && !game.pc.source.host ? releases(game.pc.source.repo) : undefined
    const android = game.android && releases(game.android.source.repo)
    void Promise.all([pc, android]).then(([a, b]) => {
      if (on && (a || b)) setLive(refreshed(game, a, b))
    })
    return () => {
      on = false
    }
  }, [game, generatedAt])
  return live
}
