import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, Download, File, FileArchive, Folder, FolderCheck, HardDrive, Home, LoaderCircle, Monitor, FileText, Library } from 'lucide-react'
import type { FsEntry, FsListing, FsPlace } from '@shared/types'
import { api } from '../lib/api'
import { bytes, dateTime } from '../lib/format'
import type { BrowserRequest } from './context'
import { Hint } from './Glyph'
import { useBindings } from './keys'
import { focusEl } from './nav'
import { sound } from './sounds'

/**
 * Explorador de archivos para el mando: sustituye al diálogo de Windows (que no se puede
 * manejar con el mando) en todo lo que pide un archivo o una carpeta — tu copia del juego al
 * prepararlo, la carpeta de un juego que ya tenías, la de las partidas o la de las recomps.
 * Solo lee carpetas: no mueve, no borra y no abre nada.
 */

const LAST_DIR = 'rl:bp:lastDir'
const ARCHIVES = new Set(['zip', '7z', 'rar', 'xci', 'nsp', 'nsz', 'xcz', 'iso', 'wua', 'wux', 'rpx', 'wud', 'z64', 'n64', 'v64', 'xex'])

const PLACE_ICON = {
  drive: HardDrive,
  home: Home,
  desktop: Monitor,
  downloads: Download,
  documents: FileText,
  library: Library
} as const

function ext(name: string): string {
  const i = name.lastIndexOf('.')
  return i > 0 ? name.slice(i + 1).toLowerCase() : ''
}

function parentOf(p: string): string | null {
  const clean = p.replace(/[\\/]+$/, '')
  const i = Math.max(clean.lastIndexOf('\\'), clean.lastIndexOf('/'))
  if (i < 0) return null
  const up = clean.slice(0, i)
  return /^[a-z]:$/i.test(up) ? `${up}\\` : up || null
}

function baseName(p: string): string {
  const clean = p.replace(/[\\/]+$/, '')
  return clean.slice(Math.max(clean.lastIndexOf('\\'), clean.lastIndexOf('/')) + 1) || clean
}

export function FileBrowser({ req, onClose }: { req: BrowserRequest; onClose: (path: string | null) => void }) {
  const folderMode = req.mode === 'folder'
  const exts = useMemo(() => (req.extensions ?? []).map((e) => e.replace(/^\./, '').toLowerCase()).filter(Boolean), [req.extensions])
  const [places, setPlaces] = useState<FsPlace[] | null>(null)
  const [dir, setDir] = useState<string | null>(() => req.start || localStorage.getItem(LAST_DIR) || null)
  const [listing, setListing] = useState<FsListing | null>(null)
  const [loading, setLoading] = useState(false)
  const [showAll, setShowAll] = useState(false)
  /** Al subir, la carpeta de la que venías (para dejar el foco en ella). */
  const cameFrom = useRef<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const placesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    api.fsPlaces().then(
      (p) => alive && setPlaces(p),
      () => alive && setPlaces([])
    )
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!dir) {
      setListing(null)
      return
    }
    let alive = true
    setLoading(true)
    api
      .fsList(dir)
      .then(
        (l) => {
          if (!alive) return
          // Una carpeta recordada que ya no existe: se empieza por los sitios.
          if (l.error && !listing && dir === localStorage.getItem(LAST_DIR) && dir !== req.start) {
            localStorage.removeItem(LAST_DIR)
            setDir(null)
            return
          }
          setListing(l)
        },
        (err) => alive && setListing({ path: dir, entries: [], error: err instanceof Error ? err.message : String(err) })
      )
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // `listing` solo se mira para saber si es la primera carpeta: no debe relanzar la lectura.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dir, req.start])

  const entries = useMemo(() => {
    const all = listing?.entries ?? []
    if (folderMode) return all.filter((e) => e.dir)
    if (showAll || !exts.length) return all
    return all.filter((e) => e.dir || exts.includes(ext(e.name)))
  }, [listing, folderMode, showAll, exts])
  const hidden = (listing?.entries.length ?? 0) - entries.length

  // Al cambiar de carpeta, el foco va a la lista: a la carpeta de la que venías o a la primera.
  useLayoutEffect(() => {
    if (!listing) return
    const list = listRef.current
    if (!list) return
    const back = cameFrom.current
    cameFrom.current = null
    const target =
      (back && list.querySelector<HTMLElement>(`[data-path="${CSS.escape(back)}"]`)) || list.querySelector<HTMLElement>('button:not([disabled])')
    if (target) focusEl(target)
    // Solo al llegar a otra carpeta: al cambiar el filtro, el foco se queda donde está.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing])

  const open = useCallback((p: string) => {
    setDir(p)
    sound('open')
  }, [])

  const up = useCallback((): boolean => {
    if (!dir) return false
    const parent = listing?.parent ?? parentOf(dir)
    cameFrom.current = dir
    if (parent && parent !== dir) setDir(parent)
    else {
      setDir(null)
      requestAnimationFrame(() => {
        const p = placesRef.current?.querySelector<HTMLElement>(`[data-path="${CSS.escape(dir)}"]`) ?? placesRef.current?.querySelector<HTMLElement>('button')
        if (p) focusEl(p)
      })
    }
    sound('back')
    return true
  }, [dir, listing])

  const choose = useCallback(
    (p: string) => {
      localStorage.setItem(LAST_DIR, folderMode ? p : (parentOf(p) ?? p))
      sound('select')
      onClose(p)
    },
    [folderMode, onClose]
  )

  const ref = useBindings<HTMLDivElement>({
    // Solo el nombre en la leyenda («Aceptar» no dice si entra o elige); lo hace el clic de siempre.
    a: {
      label: (el) =>
        el.classList.contains('bp-entry') ? (el.classList.contains('is-dir') ? 'Abrir' : 'Elegir') : el.classList.contains('bp-place') ? 'Ir' : null,
      run: () => false
    },
    b: { label: dir ? 'Subir' : 'Cancelar', run: () => (up() ? undefined : onClose(null)) },
    x: folderMode && dir ? { label: 'Elegir esta carpeta', run: () => choose(dir) } : null,
    y: !folderMode && exts.length ? { label: showAll ? `Solo .${exts.join(', .')}` : 'Ver todos los archivos', run: () => setShowAll((v) => !v) } : null,
    start: null
  })

  const crumbs = dir ? dir.split(/[\\/]+/).filter(Boolean) : []
  // El sitio en el que estás: el más concreto que contiene la carpeta (la de recomps antes que C:).
  const inside = (base: string): boolean => {
    if (!dir) return false
    const d = dir.toLowerCase().replace(/[\\/]+/g, '\\').replace(/\\$/, '')
    const b = base.toLowerCase().replace(/[\\/]+/g, '\\').replace(/\\$/, '')
    return d === b || d.startsWith(`${b}\\`)
  }
  const here = places?.filter((p) => inside(p.path)).sort((a, b) => b.path.length - a.path.length)[0]?.path

  return (
    <div className="bp-files" ref={ref} role="dialog" aria-label={req.title}>
      <header className="bp-files__head">
        <div>
          <h2>{req.title}</h2>
          <p>
            {folderMode
              ? 'Entra en la carpeta y elígela con X, o con el botón de abajo.'
              : exts.length
                ? `Archivo ${exts.map((e) => `.${e}`).join(', ')}. Solo se lee la carpeta: no se mueve ni se sube nada.`
                : 'Elige un archivo. Solo se lee la carpeta: no se mueve ni se sube nada.'}
          </p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => onClose(null)}>
          Cancelar
        </button>
      </header>

      <div className="bp-files__body">
        <nav className="bp-files__places" ref={placesRef} aria-label="Sitios" data-nav-group="" data-nav-entry="active">
          {places === null && <div className="bp-files__empty">Buscando unidades…</div>}
          {places?.map((p, i) => {
            const Icon = PLACE_ICON[p.kind] ?? Folder
            const on = p.path === here
            const used = p.total && p.free !== undefined ? 1 - p.free / p.total : null
            return (
              <button
                key={p.path}
                type="button"
                className={on ? 'bp-place is-active' : 'bp-place'}
                data-path={p.path}
                data-nav-default={!dir && i === 0 ? '' : undefined}
                aria-current={on ? 'true' : undefined}
                onClick={() => open(p.path)}
              >
                <Icon size={20} />
                <span className="bp-place__text">
                  <span>{p.label}</span>
                  {p.kind === 'drive' && p.free !== undefined && <small>{bytes(p.free)} libres</small>}
                  {used !== null && (
                    <span className="bp-place__bar">
                      <span style={{ width: `${Math.round(used * 100)}%` }} />
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </nav>

        <section className="bp-files__main">
          <div className="bp-files__bar">
            <button type="button" className="btn btn--small" disabled={!dir} onClick={() => void up()}>
              <ArrowUp size={16} />
              Subir
            </button>
            <div className="bp-files__crumbs mono" title={dir ?? undefined}>
              {dir ? crumbs.map((c, i) => <span key={`${i}-${c}`}>{c}</span>) : <span>Elige por dónde empezar</span>}
            </div>
            {loading && <LoaderCircle size={18} className="spin" />}
          </div>

          <div className="bp-files__list" ref={listRef} data-nav-center="y">
            {!dir && (
              <div className="bp-files__empty">
                Empieza por una de las carpetas o unidades de la izquierda.
                {!folderMode && exts.length > 0 && ' Lo normal es que tu copia del juego esté en Descargas o en la carpeta donde guardas tus juegos.'}
              </div>
            )}
            {dir && listing?.error && <div className="bp-files__empty is-bad">{listing.error}</div>}
            {dir && listing && !listing.error && !entries.length && (
              <div className="bp-files__empty">{folderMode ? 'No hay más carpetas dentro.' : hidden ? 'Aquí no hay archivos de ese tipo.' : 'Esta carpeta está vacía.'}</div>
            )}
            {dir &&
              entries.map((e) => (
                <Entry key={e.path} entry={e} folderMode={folderMode} onOpen={() => (e.dir ? open(e.path) : choose(e.path))} />
              ))}
            {dir && listing?.truncated && <div className="bp-files__empty">Hay más elementos de los que se enseñan. Busca dentro de una subcarpeta.</div>}
          </div>

          <footer className="bp-files__foot">
            <span className="bp-files__count">
              {dir && listing && !listing.error
                ? `${entries.length} ${entries.length === 1 ? 'elemento' : 'elementos'}${hidden > 0 ? ` · ${hidden} ${folderMode ? (hidden === 1 ? 'archivo oculto' : 'archivos ocultos') : hidden === 1 ? 'de otro tipo oculto' : 'de otro tipo ocultos'}` : ''}`
                : ''}
            </span>
            {!folderMode && exts.length > 0 && dir && (
              <button type="button" className="btn btn--small btn--ghost" onClick={() => setShowAll((v) => !v)}>
                <Hint b="y" />
                {showAll ? `Solo .${exts.join(', .')}` : 'Ver todos los archivos'}
              </button>
            )}
            {folderMode && (
              <button type="button" className="btn btn--primary" disabled={!dir || !!listing?.error} onClick={() => dir && choose(dir)}>
                <FolderCheck size={20} />
                {dir ? `Elegir «${baseName(dir)}»` : 'Elegir esta carpeta'}
              </button>
            )}
          </footer>
        </section>
      </div>
    </div>
  )
}

function Entry({ entry: e, folderMode, onOpen }: { entry: FsEntry; folderMode: boolean; onOpen: () => void }) {
  const Icon = e.dir ? Folder : ARCHIVES.has(ext(e.name)) ? FileArchive : File
  return (
    <button type="button" className={e.dir ? 'bp-entry is-dir' : 'bp-entry'} data-path={e.path} onClick={onOpen} aria-label={e.dir ? `Carpeta ${e.name}` : e.name}>
      <Icon size={20} />
      <span className="bp-entry__name">{e.name}</span>
      <span className="bp-entry__meta">
        {!e.dir && e.size !== undefined && <span className="mono">{bytes(e.size)}</span>}
        {e.modified && !folderMode && <span>{dateTime(e.modified)}</span>}
      </span>
    </button>
  )
}
