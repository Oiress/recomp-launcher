// Descubrir: el catálogo del launcher (revisado a fondo) y, debajo, lo que trae el catálogo público
// agrupado por consola. Se puede buscar, filtrar por clase y añadir un repositorio pegando su enlace.
import { useContext, useMemo, useRef, useState } from 'react'
import { KIND_LABEL, type AndroidEntry, type AndroidKind } from '@shared/android'
import { consoleInfo, consoleRank } from '@shared/consoles'
import { Art, ConsoleChip, Dialog, Empty, Icon, Spinner } from '../components/ui'
import { DeckCtx } from '../deck/pad'
import { allEntries, isInstalled, useApp, type State } from '../lib/app'
import { addRepo } from '../lib/actions'
import { errorText } from '../lib/native'

export type Filter = 'all' | AndroidKind

export const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'decomp', label: 'Decompilaciones' },
  { id: 'recomp', label: 'Recompilaciones' },
  { id: 'port', label: 'Ports' }
]

function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

export function matches(e: AndroidEntry, q: string): boolean {
  if (!q) return true
  const hay = norm([e.name, e.project, e.repo, consoleInfo(e.console).name, consoleInfo(e.console).short, ...(e.tags ?? [])].join(' '))
  return norm(q)
    .split(/\s+/)
    .every((w) => hay.includes(w))
}

export function compatible(s: State, e: AndroidEntry): boolean {
  const d = s.device
  if (!d) return true
  if (e.minSdk && e.minSdk > d.sdk) return false
  if (e.abis?.length && !e.abis.some((a) => d.abis.includes(a))) return false
  return true
}

export function Discover({ onOpen, searchRef }: { onOpen: (id: string) => void; searchRef: React.RefObject<HTMLInputElement | null> }) {
  const s = useApp()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [adding, setAdding] = useState(false)
  const all = allEntries(s)
  const shown = useMemo(() => all.filter((e) => (filter === 'all' || e.kind === filter) && matches(e, q)), [all, filter, q])
  const curated = shown.filter((e) => e.source === 'builtin')
  const groups = useMemo(() => {
    const map = new Map<string, AndroidEntry[]>()
    for (const e of shown) {
      if (e.source === 'builtin') continue
      const list = map.get(e.console) ?? []
      list.push(e)
      map.set(e.console, list)
    }
    return [...map.entries()]
      .sort((a, b) => consoleRank(a[0]) - consoleRank(b[0]))
      .map(([id, list]) => ({ id, list: list.sort((a, b) => a.name.localeCompare(b.name, 'es')) }))
  }, [shown])

  return (
    <div className="view discover">
      <div className="searchbar">
        <Icon name="search" size={20} />
        <input
          ref={searchRef}
          type="search"
          placeholder="Buscar juego, proyecto o consola"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
        />
        {q && (
          <button type="button" className="iconbtn iconbtn--small" onClick={() => setQ('')} aria-label="Borrar la búsqueda">
            <Icon name="close" size={18} />
          </button>
        )}
      </div>
      <div className="filters" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            className={filter === f.id ? 'pill is-on' : 'pill'}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {curated.length > 0 && (
        <section className="shelf">
          <h2 className="heading">
            Catálogo del launcher <small>revisados a fondo</small>
          </h2>
          <div className="shelf__row">
            {curated.map((e) => (
              <Card key={e.id} entry={e} s={s} onOpen={onOpen} />
            ))}
          </div>
        </section>
      )}

      {groups.map((g) => (
        <section key={g.id} className="group">
          <h2 className="heading">
            <span className="dot" style={{ background: consoleInfo(g.id).color }} />
            {consoleInfo(g.id).name} <small>{g.list.length}</small>
          </h2>
          <div className="rows">
            {g.list.map((e) => (
              <Row key={e.id} entry={e} s={s} onOpen={onOpen} />
            ))}
          </div>
        </section>
      ))}

      {!shown.length &&
        (s.catalogLoading ? (
          <div className="view--center">
            <Spinner />
          </div>
        ) : (
          <Empty icon="search" title={q ? 'No encuentro nada con eso' : 'El catálogo está vacío'}>
            <p>{q ? 'Prueba con otro nombre, o añade el repositorio si sabes cuál es.' : 'Comprueba la conexión y vuelve a intentarlo.'}</p>
          </Empty>
        ))}

      <section className="addrepo">
        <p>¿Falta alguno? Si publica un APK en sus releases de GitHub, añádelo con su enlace.</p>
        <button type="button" className="btn btn--glass" onClick={() => setAdding(true)}>
          <Icon name="plus" /> Añadir un repositorio
        </button>
      </section>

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

function Card({ entry, s, onOpen }: { entry: AndroidEntry; s: State; onOpen: (id: string) => void }) {
  const installed = isInstalled(s, entry)
  return (
    <button type="button" className="card" onClick={() => onOpen(entry.id)}>
      <span className="card__media">
        <Art entry={entry} kind="cover" className="card__art" />
        {installed && (
          <span className="card__badge">
            <Icon name="check" size={14} /> Instalado
          </span>
        )}
      </span>
      <span className="card__name">{entry.name}</span>
      <span className="card__sub">
        <ConsoleChip id={entry.console} /> {KIND_LABEL[entry.kind]}
      </span>
    </button>
  )
}

function Row({ entry, s, onOpen }: { entry: AndroidEntry; s: State; onOpen: (id: string) => void }) {
  const installed = isInstalled(s, entry)
  const ok = compatible(s, entry)
  return (
    <button type="button" className="row" onClick={() => onOpen(entry.id)}>
      <Art entry={entry} kind="icon" className="row__art" />
      <span className="row__text">
        <span className="row__name">{entry.name}</span>
        <span className="row__sub">
          {entry.project ? `${entry.project} · ` : ''}
          {KIND_LABEL[entry.kind]}
          {!ok && <em className="row__warn"> · No va en tu móvil</em>}
        </span>
      </span>
      {installed ? <Icon name="check" className="row__ok" /> : <Icon name="chevron" className="row__go" />}
    </button>
  )
}

export function AddRepo({ onClose, onAdded }: { onClose: () => void; onAdded: (id: string) => void }) {
  /** En modo Deck, Ⓐ en el campo (Intro) abre el teclado en pantalla: no lo envía. */
  const deck = useContext(DeckCtx)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const submit = async () => {
    if (!url.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const e = await addRepo(url)
      onAdded(e.id)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      title="Añadir un repositorio"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn--primary" onClick={() => void submit()} disabled={busy || !url.trim()}>
            {busy ? <Spinner /> : <Icon name="plus" />} Añadir
          </button>
        </>
      }
    >
      <p>Pega el enlace de GitHub del proyecto. Tiene que publicar un APK en sus releases.</p>
      <input
        ref={input}
        className="field"
        type="url"
        inputMode="url"
        placeholder="https://github.com/autor/proyecto"
        value={url}
        data-autofocus
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && !deck && void submit()}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      {error && <p className="error">{error}</p>}
      <p className="fine">El launcher no lo ha revisado: lo que necesite para jugar lo explica su página.</p>
    </Dialog>
  )
}
