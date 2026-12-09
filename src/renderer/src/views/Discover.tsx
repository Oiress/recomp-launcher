import { Fragment, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronRight, Link, Plus, Search } from 'lucide-react'
import { consoleInfo, FAMILIES } from '@shared/consoles'
import { repoLabel, repoUrl } from '@shared/forge'
import { api, type DiscoverGroup, type DiscoverItem, type DiscoverResult } from '../lib/api'
import { errMsg, useApp } from '../lib/context'
import { AntivirusBadge } from '../components/Antivirus'
import { Cover, cssVars, Seg } from '../components/ui'

type Scope = 'consoles' | 'all'

const recomps = (n: number): string => (n === 1 ? '1 recomp' : `${n.toLocaleString('es-ES')} recomps`)
/** En Descubrir, las que el catálogo no asigna a ninguna consola van juntas como «Sin clasificar». */
const titleOf = (id: string): string => (id === 'other' ? 'Sin clasificar' : consoleInfo(id).name)
const chipOf = (id: string): string => (id === 'other' ? 'Sin clasificar' : consoleInfo(id).short)

export function DiscoverView() {
  const { openAdd, goTo, run } = useApp()
  const [q, setQ] = useState('')
  const [scope, setScope] = useState<Scope>('consoles')
  const [only, setOnly] = useState<string | null>(null)
  const [url, setUrl] = useState('')
  const [result, setResult] = useState<DiscoverResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const indexRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let alive = true
    const t = window.setTimeout(
      () => {
        api.discover(q, scope, only ?? undefined).then(
          (r) => {
            if (!alive) return
            setResult(r)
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
  }, [q, scope, only])

  const groups = result?.groups ?? []
  const selected = only ? groups.find((g) => g.console === only) : undefined
  // La búsqueda o el alcance pueden dejar sin nada a la consola elegida: entonces, todas.
  useEffect(() => {
    if (result && only && !selected) setOnly(null)
  }, [result, only, selected])

  const pick = (id: string | null): void => {
    setOnly(id)
    indexRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const families = FAMILIES.map((f) => ({ ...f, groups: groups.filter((g) => consoleInfo(g.console).family === f.id) })).filter(
    (f) => f.groups.length
  )

  const card = (it: DiscoverItem) => (
    <button
      key={`${it.entry.id}-${it.entry.host ?? ''}${it.entry.repo}`}
      type="button"
      className="disc-card"
      onClick={() => (it.inLibrary ? goTo('library', repoLabel(it.entry)) : openAdd(repoUrl(it.entry)))}
      title={`${it.inLibrary ? 'Ya está en tu biblioteca' : `Añadir ${it.entry.name}`}${it.entry.antivirus ? ' · Aviso de antivirus' : ''}`}
    >
      <span className="disc-card__cover">
        <Cover entry={it.entry} />
        {it.inLibrary && (
          <span className="tile__badge tile__badge--play" title="En tu biblioteca">
            <Check size={12} />
          </span>
        )}
        {it.entry.antivirus && <AntivirusBadge />}
      </span>
      <span className="disc-card__name">{it.entry.name}</span>
      <span className="disc-card__meta">
        {it.entry.antivirus && <span className="tag tag--bad">Antivirus</span>}
        {it.version && (
          <span className="mono disc-card__version" title={it.version}>
            {it.version}
          </span>
        )}
        {it.size && <span className="disc-card__size">{it.size}</span>}
      </span>
    </button>
  )

  const sectionHead = (g: DiscoverGroup, level: 'h2' | 'h3') => {
    const Title = level
    return (
      <>
        <Title className="disc-section__title">{titleOf(g.console)}</Title>
        <span className="shelf__count">{recomps(g.count)}</span>
      </>
    )
  }

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">Descubrir</h1>
          <p className="page__lead">Recompilaciones para PC publicadas en GitHub, Gitea o Forgejo, ordenadas por consola. Añade las que quieras a tu biblioteca; el juego base siempre lo pones tú.</p>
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
          placeholder="¿Has encontrado otra? Pega el enlace de su repositorio (GitHub, Gitea o Forgejo)"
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
        {result && (
          <span className="shelf__count">
            {q ? `${result.total.toLocaleString('es-ES')} resultados` : `${recomps(result.total)} · ${groups.length} consolas`}
          </span>
        )}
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
      {!result && !error && <div className="empty">Cargando catálogo…</div>}
      {result && !result.total && <div className="empty">Nada con «{q}». Si conoces el repositorio, pégalo arriba.</div>}

      {result && result.total > 0 && (
        <nav className="console-index" aria-label="Consolas" ref={indexRef}>
          <button type="button" className={`console-chip console-chip--all${!only ? ' is-on' : ''}`} aria-pressed={!only} onClick={() => pick(null)}>
            Todas
            <span className="console-chip__n">{result.total.toLocaleString('es-ES')}</span>
          </button>
          {families.map((f) => (
            <div key={f.id} className="console-index__family" role="group" aria-label={f.name}>
              <span className="console-index__brand">{f.name}</span>
              {f.groups.map((g) => {
                const c = consoleInfo(g.console)
                const on = only === g.console
                return (
                  <button
                    key={g.console}
                    type="button"
                    className={`console-chip${on ? ' is-on' : ''}`}
                    style={cssVars({ '--c': c.color })}
                    aria-pressed={on}
                    title={titleOf(g.console)}
                    onClick={() => pick(on ? null : g.console)}
                  >
                    {chipOf(g.console)}
                    <span className="console-chip__n">{g.count.toLocaleString('es-ES')}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </nav>
      )}

      {selected ? (
        <section className="disc-section" style={cssVars({ '--c': consoleInfo(selected.console).color })}>
          <header className="disc-section__head">
            <button type="button" className="disc-section__back" onClick={() => pick(null)}>
              <ArrowLeft size={15} />
              Todas las consolas
            </button>
          </header>
          <header className="disc-section__head">{sectionHead(selected, 'h2')}</header>
          <div className="discover-grid">{selected.items.map(card)}</div>
        </section>
      ) : (
        families.map((f) => (
          <Fragment key={f.id}>
            <h2 className="disc-family">{f.name}</h2>
            {f.groups.map((g) => (
              <section key={g.console} className="disc-section" style={cssVars({ '--c': consoleInfo(g.console).color })}>
                <header className="disc-section__head">
                  {sectionHead(g, 'h3')}
                  {g.count > g.items.length && (
                    <button type="button" className="disc-section__more" onClick={() => pick(g.console)}>
                      Ver las {g.count.toLocaleString('es-ES')}
                      <ChevronRight size={15} />
                    </button>
                  )}
                </header>
                <div className="disc-row">{g.items.map(card)}</div>
              </section>
            ))}
          </Fragment>
        ))
      )}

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
