import { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, Link, Search } from 'lucide-react'
import { consoleInfo, FAMILIES } from '@shared/consoles'
import { repoUrl, sameRepo } from '@shared/forge'
import { AntivirusBadge } from '../components/Antivirus'
import { Cover, cssVars, Seg } from '../components/ui'
import { api, type DiscoverGroup, type DiscoverItem, type DiscoverResult } from '../lib/api'
import { errMsg, useApp } from '../lib/context'
import { useBp } from './context'
import { Hint } from './Glyph'
import { useBindings } from './keys'
import { userMoved } from './nav'

type Scope = 'consoles' | 'all'

const recomps = (n: number): string => (n === 1 ? '1 recomp' : `${n.toLocaleString('es-ES')} recomps`)
const titleOf = (id: string): string => (id === 'other' ? 'Sin clasificar' : consoleInfo(id).name)

/**
 * El nombre en el carril: bajo «Nintendo», «Switch 2» y «Switch» se distinguen; «Nintendo Swi…»
 * y «Nintendo Swit…» no. Solo se quita la marca de los nombres largos y si queda una palabra.
 */
function railName(id: string, family: string): string {
  const full = titleOf(id)
  const rest = full.startsWith(`${family} `) ? full.slice(family.length + 1) : ''
  return full.length > 14 && /^[a-z]/i.test(rest) ? rest : full
}

/**
 * Descubrir en big picture: las consolas a la izquierda (como el menú de consolas de iiSU;
 * basta con pararse en una para verla) y sus recomps a la derecha. Y busca, X añade una
 * pegando su enlace y A sobre una carátula la añade (o abre su ficha si ya la tienes).
 */
export function BpDiscover() {
  const { state, openAdd } = useApp()
  const bp = useBp()
  const [q, setQ] = useState('')
  const [scope, setScope] = useState<Scope>('consoles')
  const [only, setOnly] = useState<string | null>(null)
  const [result, setResult] = useState<DiscoverResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const mainRef = useRef<HTMLDivElement>(null)
  const railTimer = useRef(0)

  useEffect(() => {
    let alive = true
    api.discover(q, scope, only ?? undefined).then(
      (r) => {
        if (!alive) return
        setResult(r)
        setError(null)
      },
      (err) => alive && setError(errMsg(err))
    )
    return () => {
      alive = false
    }
  }, [q, scope, only])

  useEffect(() => () => window.clearTimeout(railTimer.current), [])
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [only, q, scope])

  const groups = result?.groups ?? []
  const selected = only ? groups.find((g) => g.console === only) : undefined
  useEffect(() => {
    if (result && only && !selected) setOnly(null)
  }, [result, only, selected])

  const families = FAMILIES.map((f) => ({ ...f, groups: groups.filter((g) => consoleInfo(g.console).family === f.id) })).filter((f) => f.groups.length)

  /** En el carril, pararse en una consola la abre (con un respiro, para poder pasar de largo; y solo si has llegado tú). */
  const railFocus = (id: string | null) => {
    window.clearTimeout(railTimer.current)
    if (id !== only && userMoved()) railTimer.current = window.setTimeout(() => setOnly(id), 220)
  }

  const search = async () => {
    const v = await bp.keyboard({ title: 'Buscar recomps', value: q, placeholder: 'Juego, proyecto o consola' })
    if (v !== null) setQ(v.trim())
  }
  const addByLink = async () => {
    const v = await bp.keyboard({ title: 'Enlace del repositorio (GitHub, Gitea o Forgejo)', value: '', placeholder: 'github.com/usuario/proyecto', kind: 'url' })
    if (v?.trim()) openAdd(v.trim())
  }
  const activate = (it: DiscoverItem) => {
    // Por servidor y nombre: el mismo «usuario/proyecto» en otro servidor es otro proyecto.
    const mine = state.games.find((g) => sameRepo(g.entry, it.entry))
    if (mine) bp.openGame(mine.entry.id)
    else openAdd(repoUrl(it.entry))
  }

  const rootRef = useBindings<HTMLDivElement>({
    y: { label: 'Buscar', run: () => void search() },
    x: { label: 'Añadir por enlace', run: () => void addByLink() }
  })
  const gridRef = useBindings<HTMLDivElement>({
    a: {
      label: (el) => (el.closest('[data-in-library]') ? 'Ver ficha' : el.closest('[data-repo]') ? 'Añadir' : null),
      run: () => false
    }
  })

  const card = (it: DiscoverItem) => (
    <button
      key={`${it.entry.id}-${it.entry.repo}`}
      type="button"
      className="bp-card"
      data-repo={it.entry.repo}
      data-in-library={it.inLibrary ? '' : undefined}
      aria-label={`${it.entry.name}${it.inLibrary ? ' (en tu biblioteca)' : ''}${it.entry.antivirus ? ', con aviso de antivirus' : ''}`}
      onClick={() => activate(it)}
    >
      <span className="bp-card__cover">
        <Cover entry={it.entry} />
        {it.inLibrary && (
          <span className="tile__badge tile__badge--play" title="En tu biblioteca">
            <Check size={13} />
          </span>
        )}
        {it.entry.antivirus && <AntivirusBadge size={13} />}
      </span>
      <span className="bp-card__name">{it.entry.name}</span>
      <span className="bp-card__meta">
        {it.entry.antivirus && <span className="bp-card__av">Antivirus</span>}
        {it.version && <span className="mono">{it.version}</span>}
        {it.size && <span>{it.size}</span>}
      </span>
    </button>
  )

  const row = (g: DiscoverGroup) => (
    <section key={g.console} className="bp-disc__row" style={cssVars({ '--c': consoleInfo(g.console).color })}>
      <header className="bp-disc__rowhead">
        <h3>{titleOf(g.console)}</h3>
        <span>{recomps(g.count)}</span>
      </header>
      <div className="bp-disc__strip" data-nav-center="" data-nav-group="">
        {g.items.map(card)}
        {g.count > g.items.length && (
          <button type="button" className="bp-card bp-card--more" onClick={() => setOnly(g.console)}>
            <span className="bp-card__cover">
              <ChevronRight size={30} />
              <span>Ver las {g.count.toLocaleString('es-ES')}</span>
            </span>
          </button>
        )}
      </div>
    </section>
  )

  return (
    <div className="bp-disc" ref={rootRef}>
      <nav className="bp-disc__rail" aria-label="Consolas" data-nav-group="" data-nav-entry="active">
        <button
          type="button"
          className={!only ? 'bp-rail is-on' : 'bp-rail'}
          aria-pressed={!only}
          data-nav-default={!only ? '' : undefined}
          onFocus={() => railFocus(null)}
          onClick={() => setOnly(null)}
        >
          <span className="bp-rail__dot" />
          <span className="bp-rail__name">Todas</span>
          <span className="bp-rail__n">{result ? result.total.toLocaleString('es-ES') : '…'}</span>
        </button>
        {families.map((f) => (
          <div key={f.id} className="bp-rail__family" role="group" aria-label={f.name}>
            <span className="bp-rail__brand">{f.name}</span>
            {f.groups.map((g) => {
              const on = only === g.console
              return (
                <button
                  key={g.console}
                  type="button"
                  className={on ? 'bp-rail is-on' : 'bp-rail'}
                  style={cssVars({ '--c': consoleInfo(g.console).color })}
                  aria-pressed={on}
                  data-nav-default={on ? '' : undefined}
                  aria-label={titleOf(g.console)}
                  onFocus={() => railFocus(g.console)}
                  onClick={() => setOnly(g.console)}
                >
                  <span className="bp-rail__dot" />
                  <span className="bp-rail__name">{railName(g.console, f.name)}</span>
                  <span className="bp-rail__n">{g.count.toLocaleString('es-ES')}</span>
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="bp-disc__main" ref={mainRef}>
        <header className="bp-disc__head">
          <div>
            <h1>{selected ? titleOf(selected.console) : 'Todas las consolas'}</h1>
            <p>
              {result
                ? q
                  ? `${result.total.toLocaleString('es-ES')} resultados para «${q}»`
                  : selected
                    ? recomps(selected.count)
                    : `${recomps(result.total)} para PC en GitHub · ${groups.length} consolas`
                : 'Cargando catálogo…'}
            </p>
          </div>
          <div className="bp-disc__tools">
            <button type="button" className={q ? 'bp-search has-value' : 'bp-search'} onClick={() => void search()}>
              <Search size={18} />
              <span>{q || 'Buscar'}</span>
              <Hint b="y" />
            </button>
            {q && (
              <button type="button" className="btn btn--small btn--ghost" onClick={() => setQ('')}>
                Quitar búsqueda
              </button>
            )}
            <Seg
              value={scope}
              onChange={setScope}
              options={[
                { id: 'consoles', label: 'De consola' },
                { id: 'all', label: 'También PC' }
              ]}
            />
            <button type="button" className="btn btn--small" onClick={() => void addByLink()}>
              <Link size={16} />
              Pegar enlace
              <Hint b="x" />
            </button>
          </div>
        </header>

        {error && <div className="bp-empty">No he podido cargar el catálogo: {error}</div>}
        {result && !result.total && <div className="bp-empty">Nada con «{q}». Si conoces el repositorio, añádelo con su enlace (X).</div>}

        <div ref={gridRef}>
          {selected ? (
            <div className="bp-disc__grid" style={cssVars({ '--c': consoleInfo(selected.console).color })}>
              {selected.items.map(card)}
            </div>
          ) : (
            families.map((f) => f.groups.map(row))
          )}
        </div>

        <p className="bp-disc__note">
          Catálogo de descubrimiento de RecompLauncher. El launcher descarga la recomp desde su GitHub; el juego base siempre lo pones tú.
        </p>
      </div>
    </div>
  )
}
