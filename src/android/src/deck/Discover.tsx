// Descubrir en el modo Deck: una fila de carátulas por consola, con el catálogo del launcher primero.
// Ⓨ busca (con el teclado en pantalla) y Ⓐ abre la ficha.
import { useMemo, useState } from 'react'
import { KIND_LABEL, type AndroidEntry } from '@shared/android'
import { consoleInfo, consoleRank } from '@shared/consoles'
import { Art, Empty, Icon, Spinner } from '../components/ui'
import { allEntries, isInstalled, useApp, type State } from '../lib/app'
import { AddRepo, compatible, FILTERS, matches, type Filter } from '../views/Discover'

export function DeckDiscover({ onOpen, searchRef }: { onOpen: (id: string) => void; searchRef: React.RefObject<HTMLInputElement | null> }) {
  const s = useApp()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [adding, setAdding] = useState(false)
  const all = allEntries(s)
  const shown = useMemo(() => all.filter((e) => (filter === 'all' || e.kind === filter) && matches(e, q)), [all, filter, q])
  const shelves = useMemo(() => {
    const out: { id: string; title: string; note?: string; color?: string; list: AndroidEntry[] }[] = []
    const curated = shown.filter((e) => e.source === 'builtin')
    if (curated.length) out.push({ id: 'curated', title: 'Catálogo del launcher', note: 'revisados a fondo', list: curated })
    const map = new Map<string, AndroidEntry[]>()
    for (const e of shown) {
      if (e.source === 'builtin') continue
      const list = map.get(e.console) ?? []
      list.push(e)
      map.set(e.console, list)
    }
    for (const [id, list] of [...map.entries()].sort((a, b) => consoleRank(a[0]) - consoleRank(b[0])))
      out.push({ id, title: consoleInfo(id).name, color: consoleInfo(id).color, list: list.sort((a, b) => a.name.localeCompare(b.name, 'es')) })
    return out
  }, [shown])

  return (
    <div className="dk-discover">
      <div className="dk-discover__bar">
        <label className="dk-search">
          <Icon name="search" size={20} />
          <input
            ref={searchRef}
            type="search"
            placeholder="Buscar juego, proyecto o consola"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        {q && (
          <button type="button" className="dk-pill" onClick={() => setQ('')}>
            <Icon name="close" size={16} /> Borrar
          </button>
        )}
        <div className="dk-pills" role="tablist" aria-label="Qué enseñar">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              className={filter === f.id ? 'dk-pill is-on' : 'dk-pill'}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button type="button" className="dk-pill" onClick={() => setAdding(true)}>
          <Icon name="plus" size={16} /> Añadir un repositorio
        </button>
      </div>

      {shelves.map((sh, i) => (
        <section key={sh.id} className="dk-row">
          <h2 className="dk-heading">
            {sh.color && <span className="dot" style={{ background: sh.color }} />}
            {sh.title} <small>{sh.note ?? sh.list.length}</small>
          </h2>
          <div className="dk-row__items">
            {sh.list.map((e, j) => (
              <DiscoverTile key={e.id} entry={e} s={s} onOpen={onOpen} first={i === 0 && j === 0} />
            ))}
          </div>
        </section>
      ))}

      {!shown.length &&
        (s.catalogLoading ? (
          <div className="dk-center">
            <Spinner />
          </div>
        ) : (
          <Empty icon="search" title={q ? 'No encuentro nada con eso' : 'El catálogo está vacío'}>
            <p>{q ? 'Prueba con otro nombre, o añade el repositorio si sabes cuál es.' : 'Comprueba la conexión y vuelve a intentarlo.'}</p>
          </Empty>
        ))}

      {adding && (
        <AddRepo
          onClose={() => setAdding(false)}
          onAdded={(id) => {
            setAdding(false)
            onOpen(id)
          }}
        />
      )}
    </div>
  )
}

function DiscoverTile({ entry, s, onOpen, first }: { entry: AndroidEntry; s: State; onOpen: (id: string) => void; first: boolean }) {
  const installed = isInstalled(s, entry)
  const ok = compatible(s, entry)
  return (
    <button
      type="button"
      className="dk-tile dk-tile--small"
      data-autofocus={first ? true : undefined}
      aria-label={entry.name}
      onClick={() => onOpen(entry.id)}
    >
      <span className="dk-tile__media">
        <Art entry={entry} kind="cover" className="dk-tile__art" />
        {installed ? (
          <span className="dk-badge">
            <Icon name="check" size={13} /> Instalado
          </span>
        ) : !ok ? (
          <span className="dk-badge dk-badge--warn">No va en tu móvil</span>
        ) : null}
      </span>
      <span className="dk-tile__name">{entry.name}</span>
      <span className="dk-tile__sub">
        {KIND_LABEL[entry.kind]}
        {entry.project ? ` · ${entry.project}` : ''}
      </span>
    </button>
  )
}
