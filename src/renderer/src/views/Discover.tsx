import { useEffect, useState } from 'react'
import { Check, Link, Plus, Search } from 'lucide-react'
import { api, type DiscoverItem } from '../lib/api'
import { errMsg, useApp } from '../lib/context'
import { ConsolePill, Cover, Seg } from '../components/ui'

type Scope = 'consoles' | 'all'

export function DiscoverView() {
  const { openAdd, goTo, run } = useApp()
  const [q, setQ] = useState('')
  const [scope, setScope] = useState<Scope>('consoles')
  const [url, setUrl] = useState('')
  const [items, setItems] = useState<DiscoverItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    const t = window.setTimeout(
      () => {
        api.discover(q, scope).then(
          (r) => {
            if (!alive) return
            setItems(r)
            setError(null)
          },
          (err) => {
            if (alive) setError(errMsg(err))
          }
        )
      },
      q ? 260 : 0
    )
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [q, scope])

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">Descubrir</h1>
          <p className="page__lead">Recompilaciones para PC publicadas en GitHub. Añade las que quieras a tu biblioteca; el juego base siempre lo pones tú.</p>
        </div>
      </div>

      <form
        className="add-bar"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (url.trim()) openAdd(url.trim())
        }}
      >
        <Link size={18} />
        <input
          className="input"
          placeholder="¿Has encontrado otra? Pega su repositorio: github.com/usuario/proyecto"
          value={url}
          onChange={(ev) => setUrl(ev.target.value)}
          spellCheck={false}
        />
        <button type="submit" className="btn btn--small" disabled={!url.trim()}>
          <Plus size={16} />
          Añadir
        </button>
      </form>

      <div className="discover-tools">
        <label className="search">
          <Search size={16} />
          <input className="input" placeholder="Buscar por juego, proyecto o consola" value={q} onChange={(ev) => setQ(ev.target.value)} spellCheck={false} />
        </label>
        {items && <span className="shelf__count">{q ? `${items.length} resultados` : 'Las más descargadas'}</span>}
        <div className="discover-tools__end">
          <Seg
            value={scope}
            onChange={setScope}
            options={[
              { id: 'consoles', label: 'Juegos de consola' },
              { id: 'all', label: 'Todo, también PC' }
            ]}
          />
        </div>
      </div>

      {error && <div className="empty">No he podido cargar el catálogo: {error}</div>}
      {!items && !error && <div className="empty">Cargando catálogo…</div>}
      {items && !items.length && <div className="empty">Nada con «{q}». Si conoces el repositorio, pégalo arriba.</div>}

      <div className="discover-grid">
        {items?.map((it) => (
          <button
            key={`${it.entry.id}-${it.entry.repo}`}
            type="button"
            className="disc-card"
            onClick={() => (it.inLibrary ? goTo('library', it.entry.repo) : openAdd(`https://github.com/${it.entry.repo}`))}
            title={it.inLibrary ? 'Ya está en tu biblioteca' : `Añadir ${it.entry.name}`}
          >
            <span className="disc-card__cover">
              <Cover entry={it.entry} />
              {it.inLibrary && (
                <span className="tile__badge tile__badge--play" title="En tu biblioteca">
                  <Check size={12} />
                </span>
              )}
            </span>
            <span className="disc-card__name">{it.entry.name}</span>
            <span className="disc-card__meta">
              <ConsolePill id={it.entry.console} />
              {it.version && (
                <span className="mono disc-card__version" title={it.version}>
                  {it.version}
                </span>
              )}
              {it.size && <span className="disc-card__size">{it.size}</span>}
            </span>
          </button>
        ))}
      </div>

      <p className="hint">
        Catálogo de descubrimiento:{' '}
        <button type="button" className="link" onClick={() => void run(() => api.openUrl('https://recomplauncher.com'))}>
          RecompLauncher
        </button>
        . Las recomps que añades se guardan en tu biblioteca y se sincronizan con tu nube si la tienes activada.
      </p>
    </div>
  )
}
