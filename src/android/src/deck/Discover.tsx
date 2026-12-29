// Descubrir en el modo Deck, como en big picture: «Todos los juegos» y «Por consola» (la lista de consolas;
// Ⓐ abre una y Ⓑ vuelve a la lista). LT y RT cambian de una a otra, y pulsar el stick derecho, entre
// cuadrícula y lista. Ⓨ busca y Ⓧ añade un repositorio; los filtros por tipo, en el menú de Start. Delante van
// los juegos del catálogo del launcher. La estantería y sus cuentas son las de big picture.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { AndroidEntry } from '@shared/android'
import { consoleInfo } from '@shared/consoles'
import { consolesOf, consoleTitle, projectOf } from '@renderer/bigpicture/catalogList'
import { useBindings } from '@renderer/bigpicture/keys'
import { Shelf, type ShelfCell } from '@renderer/bigpicture/Shelf'
import type { ShelfSpec } from '@renderer/bigpicture/shelfMath'
import { ConsoleIcon } from '@renderer/components/ConsoleIcon'
import type { PadFamily } from '@renderer/lib/gamepad'
import { Art, Icon, Spinner } from '../components/ui'
import { allEntries, isInstalled, useApp } from '../lib/app'
import { setSettings } from '../lib/actions'
import { useBack } from '../lib/back'
import { compatible, matches } from '../views/Discover'
import { DECK_FILTERS, openedIn, setBrowse, useBrowse, type Browse } from './browse'
import { Glyph } from './Glyph'

/** En qué elemento estabas de cada lista: al volver a ella, sigues ahí. */
const lastAt = new Map<string, number>()

export function DeckDiscover({
  family,
  remote,
  onOpen,
  onAdd
}: {
  family: PadFamily
  /** El mando de la tele no tiene gatillos: la cruceta pasa por las dos secciones. */
  remote: boolean
  onOpen: (id: string) => void
  onAdd: () => void
}) {
  const s = useApp()
  const browse = useBrowse()
  const { tab, filter } = browse
  const view = s.settings.deckView ?? 'grid'
  const opened = openedIn(browse)
  const onConsoles = tab === 'consoles' && !opened
  const find = onConsoles ? '' : opened ? browse.findIn : browse.find
  const { k, games: gameSpec, consoles: consoleSpec } = useSpecs()
  /** El cambio de lista lo has hecho aquí: el foco entra en la nueva. */
  const grab = useRef(false)

  // Delante, los del catálogo del launcher y los que has añadido tú; los demás, por orden alfabético.
  const all = useMemo(() => {
    const list = allEntries(s)
    const rest = list.filter((e) => e.source === 'discover').sort((a, b) => a.name.localeCompare(b.name, 'es'))
    return [...list.filter((e) => e.source === 'builtin'), ...list.filter((e) => e.source !== 'builtin' && e.source !== 'discover'), ...rest]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.curated, s.user, s.discover, s.library])
  const list = useMemo(() => all.filter((e) => filter === 'all' || (filter === 'curated' ? e.source === 'builtin' : e.kind === filter)), [all, filter])
  const consoles = useMemo(() => consolesOf(list), [list])
  const games = useMemo(() => (onConsoles ? [] : list.filter((e) => (!opened || e.console === opened) && matches(e, find))), [list, onConsoles, opened, find])

  const go = (patch: Partial<Browse>) => {
    grab.current = true
    setBrowse(patch)
  }
  const flip = () => go({ tab: tab === 'all' ? 'consoles' : 'all' })
  const clear = () => go(opened ? { findIn: '' } : { find: '' })
  const leave = () => go({ console: null, findIn: '' })

  // Ⓑ deshace lo último: la búsqueda, la consola abierta y, si no hay nada, vuelve a la biblioteca.
  useBack(find ? clear : leave, !!(find || opened))
  const ref = useBindings<HTMLDivElement>({
    a: { label: (el) => (el.closest('.bp-cell') ? (onConsoles ? 'Abrir' : 'Ficha') : 'Elegir'), run: () => false, sound: onConsoles ? undefined : null },
    ...(find || opened ? { b: { label: find ? 'Quitar búsqueda' : 'Consolas', run: () => false } } : {}),
    x: { label: 'Añadir', run: onAdd, sound: 'open' },
    // Van junto a las dos secciones, arriba: en la leyenda sobran.
    lt: { hidden: true, run: flip },
    rt: { hidden: true, run: flip },
    rs: { label: view === 'grid' ? 'Lista' : 'Cuadrícula', run: () => setSettings({ deckView: view === 'grid' ? 'list' : 'grid' }) }
  })

  const consoleCell = (i: number): ShelfCell => {
    const c = consoles[i]
    return {
      className: view === 'grid' ? 'dk-con' : 'dk-con dk-line',
      label: `${c.name}, ${c.count === 1 ? '1 juego' : `${c.count} juegos`}`,
      onClick: () => {
        lastAt.delete(keyOf(c.id, '', filter))
        go({ console: c.id, findIn: '' })
      },
      body: (
        <>
          <span className="dk-con__art">
            <ConsoleIcon id={c.id} size={Math.round((view === 'grid' ? 74 : 36) * k)} />
          </span>
          <span className="dk-con__name">{c.name}</span>
          {view === 'list' && <span className="dk-con__n">{c.count}</span>}
        </>
      )
    }
  }

  const gameCell = (i: number): ShelfCell => {
    const e = games[i]
    const project = projectOf(e)
    const installed = isInstalled(s, e)
    const fits = installed || compatible(s, e)
    const c = consoleInfo(e.console)
    const base = {
      label: [e.name, project, c.name, installed && 'instalado', !fits && 'no va en tu móvil'].filter(Boolean).join(', '),
      onClick: () => onOpen(e.id)
    }
    const no = !fits && (
      <span className="dk-no">
        <Icon name="nophone" size={18} /> <span>No va en tu móvil</span>
      </span>
    )
    if (view === 'list')
      return {
        ...base,
        className: 'dk-gline dk-line',
        body: (
          <>
            <span className="dk-gline__art">
              <LateArt entry={e} />
            </span>
            <span className="dk-gline__text">
              <b>{e.name}</b>
              {project && <small>{project}</small>}
            </span>
            {no}
            {installed && <Icon name="check" size={22} className="dk-gline__ok" />}
            {!opened && (
              <span className="dk-gline__console">
                {e.console !== 'other' && <span>{c.short}</span>}
                <ConsoleIcon id={e.console} size={Math.max(24, Math.round(32 * k))} />
              </span>
            )}
          </>
        )
      }
    return {
      ...base,
      className: 'dk-gcard',
      body: (
        <>
          <span className="dk-gcard__art">
            <LateArt entry={e} />
            {!opened && (
              <span className="dk-stamp">
                <ConsoleIcon id={e.console} size={Math.max(20, Math.round(30 * k))} />
              </span>
            )}
          </span>
          {installed ? (
            <span className="dk-badge">
              <Icon name="check" size={15} />
            </span>
          ) : fits ? null : (
            <span className="dk-badge dk-badge--no">
              <Icon name="nophone" size={15} />
            </span>
          )}
          <span className="dk-tip dk-gcard__tip">
            <b>{e.name}</b>
            {no || (project && <small>{project}</small>)}
          </span>
        </>
      )
    }
  }

  const key = onConsoles ? `consolas|${filter}` : keyOf(opened, find, filter)
  const count = onConsoles ? consoles.length : games.length
  // La estantería lee `grab` al aparecer; después, un cambio que no hagas aquí ya no se lleva el foco.
  useEffect(() => {
    grab.current = false
  }, [key, count > 0])

  const filtered = filter === 'all' ? null : DECK_FILTERS.find((f) => f.id === filter)?.label
  return (
    <div className="dk-disc" ref={ref} style={{ '--k': k } as CSSProperties} data-bp-keys="">
      <header className={opened || find || filtered ? 'dk-disc__head has-more' : 'dk-disc__head'}>
        <span className="dk-disc__where" data-nav-skip="">
          {opened && (
            <button type="button" aria-label={`${consoleTitle(opened)}: volver a las consolas`} onClick={leave}>
              <ConsoleIcon id={opened} size={Math.max(24, Math.round(34 * k))} />
              <span>{consoleTitle(opened)}</span>
            </button>
          )}
        </span>
        <div className="dk-tabs" role="tablist" aria-label="Descubrir" data-nav-skip={remote ? undefined : ''} data-nav-wall="x" data-nav-entry="">
          {!remote && <Glyph b="lt" family={family} />}
          {(['all', 'consoles'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              className="dk-tab"
              aria-selected={tab === t}
              data-nav-active={tab === t ? '' : undefined}
              onClick={() => (t === tab ? opened && leave() : flip())}
            >
              {t === 'all' ? 'Todos los juegos' : 'Por consola'}
            </button>
          ))}
          {!remote && <Glyph b="rt" family={family} />}
        </div>
        {/* Lo que ahora mismo recorta la lista. Con el dedo, tocarlo lo quita. */}
        <span className="dk-disc__find" data-nav-skip="">
          {find && (
            <button type="button" aria-label="Quitar búsqueda" onClick={clear}>
              <Icon name="search" size={18} />
              <span>{find}</span>
            </button>
          )}
          {filtered && (
            <button type="button" aria-label="Quitar el filtro" onClick={() => go({ filter: 'all' })}>
              <Icon name="filter" size={18} />
              <span>{filtered}</span>
            </button>
          )}
        </span>
      </header>

      {count ? (
        <Shelf
          key={key}
          count={count}
          view={view}
          spec={onConsoles ? consoleSpec : gameSpec}
          label={onConsoles ? 'Consolas' : opened ? consoleTitle(opened) : 'Todos los juegos'}
          start={lastAt.get(key) ?? 0}
          grab={grab.current}
          onActive={(i) => lastAt.set(key, i)}
          cell={onConsoles ? consoleCell : gameCell}
        />
      ) : s.catalogLoading && !all.length ? (
        <div className="dk-disc__empty">
          <Spinner />
        </div>
      ) : (
        <div className="dk-disc__empty">
          <p>{find ? `Nada con «${find}»` : filtered ? 'Nada de este tipo' : 'No he podido cargar el catálogo'}</p>
          {find ? (
            <button type="button" className="btn" data-nav-default="" onClick={clear}>
              Quitar búsqueda
            </button>
          ) : (
            filtered && (
              <button type="button" className="btn" data-nav-default="" onClick={() => go({ filter: 'all' })}>
                Quitar el filtro
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}

const keyOf = (console: string | null, find: string, filter: string): string => `${console ?? ''}|${find}|${filter}`

/**
 * Las medidas de las estanterías: las de big picture, que son para un lienzo de 720 px de alto, a la escala de
 * esta pantalla (`k`, también en el estilo). De pie manda el ancho: tres carátulas por fila en un móvil.
 */
function useSpecs(): { k: number; games: ShelfSpec; consoles: ShelfSpec } {
  const [[w, h], setSize] = useState(() => [window.innerWidth, window.innerHeight])
  useEffect(() => {
    const read = () => setSize([window.innerWidth, window.innerHeight])
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  return useMemo(() => {
    const tall = h > w
    const k = tall ? 0.7 : Math.min(1.25, Math.max(0.62, h / 720))
    const px = (n: number): number => Math.round(n * k)
    const gapX = tall ? 12 : px(20)
    // Encima de la primera fila tiene que caber el globo del nombre.
    const tip = Math.max(30, px(36)) + px(18)
    return {
      k,
      games: {
        grid: { min: tall ? Math.max(96, Math.round(w * 0.2)) : px(148), gapX, gapY: px(26), ratio: 4 / 3, under: 0, top: tip, bottom: px(30) },
        list: { row: Math.max(54, px(68)), top: 8, bottom: px(20) }
      },
      consoles: {
        grid: { min: tall ? Math.max(100, Math.round(w * 0.2)) : Math.max(118, px(148)), gapX, gapY: px(18), ratio: 0.74, under: Math.max(28, px(34)), top: px(16), bottom: px(24) },
        list: { row: Math.max(48, px(60)), top: 8, bottom: px(20) }
      }
    }
  }, [w, h])
}

const seen = new Set<string>()

/** La carátula, tras un respiro la primera vez: al pasar deprisa no se descargan las que ni llegas a ver. */
function LateArt({ entry }: { entry: AndroidEntry }) {
  const src = entry.art?.cover ?? entry.art?.hero
  const [ready, setReady] = useState(() => !src || seen.has(src))
  useEffect(() => {
    if (ready) return
    const t = window.setTimeout(() => {
      if (src) seen.add(src)
      setReady(true)
    }, 110)
    return () => window.clearTimeout(t)
  }, [ready, src])
  return ready ? <Art entry={entry} kind="cover" named eager /> : null
}
