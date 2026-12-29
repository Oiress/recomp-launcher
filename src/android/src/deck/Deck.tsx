// El modo Deck: la app para el mando, en la tele o en una consola Android, como big picture en el PC: se
// parece al menú HOME de la Switch con el tema negro básico. Arriba, en el centro y en todas las pantallas,
// la barra de secciones (LB y RB); debajo, la portada con la fila de carátulas en el centro de la pantalla
// y el fondo del juego elegido detrás, Descubrir, Ajustes o la ficha de un juego, con su menú a la
// izquierda; y abajo, una leyenda con los botones de tu mando. Tiene sonidos y un teclado en pantalla.
// También se maneja con el mando de la tele (cruceta, OK y atrás) y con el dedo.
//
// MainActivity convierte los botones del mando en teclas: A = Intro, B = Escape, X = F2, Y = F3,
// LB/RB = RePág/AvPág, LT/RT = F7/F8, pulsar el stick derecho = F6, Start = F10 y Select = F9. Cada pieza
// declara qué hace cada botón donde está el foco (useBindings, como en big picture); lo que nadie declara
// hace lo de siempre. Dónde está el foco lo cuida focus.ts.
import '../styles/deck.css'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { App as CapApp } from '@capacitor/app'
import type { AndroidEntry } from '@shared/android'
import { consoleTitle } from '@renderer/bigpicture/catalogList'
import { bindingLabel, findBinding, type Action } from '@renderer/bigpicture/keys'
import { setSoundsEnabled, sound, type Sound } from '@renderer/bigpicture/sounds'
import { Icon, Toast } from '../components/ui'
import { entryById, useApp } from '../lib/app'
import { goBack } from '../lib/back'
import { isNative } from '../lib/native'
import { TABS, type Tab } from '../lib/nav'
import { focusEl, move, topLayer, type Dir } from '../lib/spatial'
import { usePlayer } from '../views/Cloud'
import { AddRepo } from '../views/Discover'
import { Settings } from '../views/Settings'
import { getBrowse, openedIn, setBrowse } from './browse'
import { DeckDiscover } from './Discover'
import { useKeeper } from './focus'
import { DeckGame } from './GamePage'
import { Glyph, Hint, type GlyphName } from './Glyph'
import { DeckHome } from './Home'
import { DeckKeyboard, writeIn, type Writing } from './Keyboard'
import { DeckMenu } from './Menu'
import { DeckCtx, familyOf } from './pad'
import { TopBar } from './TopBar'

const ARROWS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
/** La tecla que manda MainActivity por cada botón. */
const KEYS: Record<string, Action> = {
  Enter: 'a',
  Escape: 'b',
  F2: 'x',
  F3: 'y',
  PageUp: 'lb',
  PageDown: 'rb',
  F6: 'rs',
  F7: 'lt',
  F8: 'rt',
  F10: 'start'
}
const SOUND: Record<Action, Sound> = {
  a: 'select',
  b: 'back',
  x: 'select',
  y: 'select',
  lb: 'move',
  rb: 'move',
  lt: 'move',
  rt: 'move',
  rs: 'select',
  start: 'open'
}

type Field = HTMLInputElement | HTMLTextAreaElement

function isField(el: Element | null): el is Field {
  if (el instanceof HTMLTextAreaElement) return true
  return el instanceof HTMLInputElement && !['checkbox', 'radio', 'range', 'button', 'submit', 'file', 'color'].includes(el.type)
}

function isControl(el: Element | null): boolean {
  return !!el && (el instanceof HTMLButtonElement || el instanceof HTMLAnchorElement || el instanceof HTMLSelectElement || isField(el))
}

/**
 * Lo que hace un botón con el foco en `el`. En la barra de arriba, o sin foco (con el dedo), valen también los
 * botones de la pantalla que hay debajo (`data-bp-keys`), menos Ⓐ y Ⓑ.
 */
function bindingAt(el: HTMLElement | null, action: Action, layer: HTMLElement | null) {
  const own = findBinding(el ?? layer, action, layer)
  if (own || layer || action === 'a' || action === 'b' || (el && !el.closest('.dk-top'))) return own
  const page = [...document.querySelectorAll<HTMLElement>('.deck [data-bp-keys]')].find((p) => !p.closest('[inert]'))
  return page ? findBinding(page, action, page) : null
}

/** El contenedor con scroll de un elemento. */
function scroller(el: HTMLElement): HTMLElement | null {
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY
    if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n
    // Con un diálogo abierto, lo de detrás no se mueve.
    if (n.hasAttribute('data-layer')) return null
  }
  return null
}

/** Un bloque de texto más alto que la pantalla se lee a trozos: la cruceta avanza dentro antes de salir de él. */
function readOn(el: HTMLElement, dir: Dir): boolean {
  if (dir !== 'up' && dir !== 'down') return false
  const box = scroller(el)
  if (!box) return false
  const r = el.getBoundingClientRect()
  const v = box.getBoundingClientRect()
  if (r.height < v.height * 0.7) return false
  const step = Math.round(box.clientHeight * 0.6)
  if (dir === 'down' && r.bottom > v.bottom + 8) {
    box.scrollBy({ top: Math.min(step, r.bottom - v.bottom + 24), behavior: 'smooth' })
    return true
  }
  if (dir === 'up' && r.top < v.top - 8) {
    box.scrollBy({ top: -Math.min(step, v.top - r.top + 24), behavior: 'smooth' })
    return true
  }
  return false
}

/** Debajo del último botón puede quedar algo por leer: la cruceta sigue bajando hasta el final. */
function readRest(el: HTMLElement, dir: Dir): boolean {
  const box = dir === 'down' ? scroller(el) : null
  const left = box ? box.scrollHeight - box.clientHeight - box.scrollTop : 0
  if (!box || left < 4) return false
  // Si la pantalla aún está bajando hasta ese botón, primero que llegue.
  if (el.getBoundingClientRect().bottom <= box.getBoundingClientRect().bottom)
    box.scrollBy({ top: Math.min(left, Math.round(box.clientHeight * 0.6)), behavior: 'smooth' })
  return true
}

/** Al chocar con el borde, lo enfocado da un golpecito hacia ese lado (deck.css). */
function bump(el: HTMLElement, dir: Dir): void {
  const cls = `dk-bump-${dir}`
  el.classList.remove(cls)
  void el.offsetWidth
  el.classList.add(cls)
  window.setTimeout(() => el.classList.remove(cls), 300)
}

export function Deck({ tab, onTab, game, onGame }: { tab: Tab; onTab: (t: Tab) => void; game: string | null; onGame: (id: string | null) => void }) {
  const s = useApp()
  const root = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const keeper = useKeeper(root)
  const [menu, setMenu] = useState(false)
  /** El teclado en pantalla y, si escribe en un campo, cuál. */
  const [osk, setOsk] = useState<{ writing: Writing; field?: Field } | null>(null)
  /** Añadir un repositorio, desde Descubrir. */
  const [adding, setAdding] = useState(false)
  /** El juego elegido en la portada: su fondo va detrás. */
  const [homeSel, setHomeSel] = useState<string | null>(null)
  const player = usePlayer()
  const family = familyOf(s.pads)
  // Sin mando, en la tele: el mando a distancia solo tiene cruceta, OK y atrás.
  const remote = !s.pads.length && !!s.device?.tv

  useEffect(() => setSoundsEnabled(s.settings.deckSounds), [s.settings.deckSounds])

  // Con el mando, el foco se ve desde el principio.
  useLayoutEffect(() => {
    const html = document.documentElement
    html.dataset.deck = ''
    html.dataset.input = 'keys'
    return () => {
      delete html.dataset.deck
    }
  }, [])

  // El foco entra en lo que se abre; al cerrar la ficha de un juego, vuelve a donde estaba.
  const was = useRef<{ tab?: Tab; game?: string | null }>({})
  useLayoutEffect(() => {
    const before = was.current
    was.current = { tab, game }
    if (before.tab !== tab) main.current?.scrollTo({ top: 0 })
    keeper.enter(before.tab === tab && !!before.game && !game)
  }, [keeper, tab, game])

  // Los campos de texto se escriben con el teclado en pantalla: que no salga el de Android.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const mark = () =>
      el.querySelectorAll<Field>('input, textarea').forEach((f) => {
        if (isField(f) && f.inputMode !== 'none') f.inputMode = 'none'
      })
    mark()
    const mo = new MutationObserver(mark)
    mo.observe(el, { childList: true, subtree: true })
    return () => mo.disconnect()
  }, [])

  /** Ir a una sección: si había una ficha abierta, se cierra. A la que ya está, el foco vuelve a ella. */
  const switchTab = useCallback(
    (t: Tab) => {
      if (t === tab && !game) return keeper.enter(true)
      onGame(null)
      onTab(t)
    },
    [keeper, tab, game, onGame, onTab]
  )

  const openGame = useCallback(
    (id: string) => {
      sound('open')
      onGame(id)
    },
    [onGame]
  )

  /** Buscar: dentro de la consola que tengas abierta y, si no, en «Todos los juegos» de Descubrir. */
  const openSearch = useCallback(() => {
    const b = getBrowse()
    const here = tab === 'discover' && !game ? openedIn(b) : null
    const value = here ? b.findIn : tab === 'discover' && b.tab === 'all' ? b.find : ''
    setOsk({
      writing: {
        value,
        placeholder: here ? `Buscar en ${consoleTitle(here)}` : 'Juego, proyecto o consola',
        ok: 'Buscar',
        onDone: (text) => {
          if (text === null) return
          const q = text.trim()
          setBrowse(here ? { findIn: q } : { tab: 'all', find: q })
          if (tab !== 'discover' || game) switchTab('discover')
        }
      }
    })
  }, [tab, game, switchTab])

  /** Atrás: lo último que se abrió; si no hay nada, a la portada, y en ella, de la barra a los juegos. Si no, false. */
  const back = useCallback((): boolean => {
    if (goBack()) return true
    if (tab !== 'library') {
      switchTab('library')
      return true
    }
    if (document.documentElement.dataset.input !== 'keys' || !document.activeElement?.closest('.dk-top')) return false
    keeper.enter(true)
    return true
  }, [keeper, tab, switchTab])

  useEffect(() => {
    if (!isNative) return
    const h = CapApp.addListener('backButton', () => {
      if (back()) sound('back')
      else void CapApp.minimizeApp()
    })
    return () => void h.then((x) => x.remove())
  }, [back])

  // Una pantalla pide ir a otra sección (por ejemplo, a Ajustes para iniciar sesión en la nube).
  useEffect(() => {
    const go = (e: Event) => {
      const t = (e as CustomEvent<string>).detail
      if (t === 'library' || t === 'discover' || t === 'settings') switchTab(t)
    }
    window.addEventListener('rl-nav', go)
    return () => window.removeEventListener('rl-nav', go)
  }, [switchTab])

  // Lo que cambia en cada render, para el manejador de teclas (que se pone una vez).
  const live = useRef({ tab, game, back, switchTab, openSearch })
  live.current = { tab, game, back, switchTab, openSearch }

  useEffect(() => {
    const fallback = (action: Action, e: KeyboardEvent, focused: HTMLElement | null, inLayer: boolean, quiet: boolean) => {
      const L = live.current
      switch (action) {
        case 'a':
          if (isField(focused)) {
            e.preventDefault()
            sound('open')
            setOsk({ writing: writeIn(focused), field: focused })
          } else if (focused && isControl(focused) && !quiet) sound('select') // Intro pulsa el botón (lo normal).
          return
        case 'b':
          e.preventDefault()
          if (L.back()) sound('back')
          else if (isNative) void CapApp.minimizeApp()
          return
        case 'lb':
        case 'rb': {
          e.preventDefault()
          if (inLayer) return
          const i = TABS.findIndex((t) => t.id === L.tab)
          sound('move')
          L.switchTab(TABS[(i + (action === 'rb' ? 1 : TABS.length - 1)) % TABS.length].id)
          return
        }
        case 'y':
          e.preventDefault()
          if (inLayer) return
          sound('open')
          L.openSearch()
          return
        case 'start':
          e.preventDefault()
          if (inLayer) return
          sound('open')
          setMenu(true)
          return
        default:
          e.preventDefault()
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      const layer = topLayer()
      const inLayer = layer !== document.body
      const active = document.activeElement as HTMLElement | null
      const focused = active && active !== document.body && layer.contains(active) && !active.closest('[inert]') ? active : null
      const dir = ARROWS[e.key]
      if (dir) {
        e.preventDefault()
        // Tras tocar la pantalla no hay nada enfocado: la primera tecla lo pone donde estaba.
        if (!focused) {
          if (keeper.recover()) sound('move')
          return
        }
        // De la barra se baja a donde estabas, no a lo que quede debajo.
        if (dir === 'down' && focused.closest('.dk-top')) {
          keeper.enter(true)
          sound('move')
          return
        }
        if (readOn(focused, dir)) return
        if (move(dir)) {
          sound('move')
          // Al subir a la barra, la pantalla vuelve al principio: se ve lo que hay encima del primer botón.
          if (dir === 'up' && document.activeElement?.closest('.dk-top')) scroller(focused)?.scrollTo({ top: 0, behavior: 'smooth' })
        } else if (!readRest(focused, dir)) {
          sound('bump')
          bump(focused, dir)
        }
        return
      }
      if (e.key === 'F9') {
        e.preventDefault()
        if (!inLayer && (live.current.tab !== 'library' || live.current.game)) {
          sound('move')
          live.current.switchTab('library')
        }
        return
      }
      const action = KEYS[e.key]
      if (!action) return
      // Mantener pulsado solo repite al cambiar de sección o de pestaña. Con un mando de verdad lo decide
      // MainActivity: en la WebView, `repeat` va siempre a false.
      if (e.repeat && action !== 'lb' && action !== 'rb') {
        e.preventDefault()
        return
      }
      // Tras tocar la pantalla, el foco puede quedarse detrás de un diálogo: el primer botón del mando
      // lo lleva dentro, y no pulsa lo de detrás. B sigue cerrándolo. Fuera de él, Ⓐ hace lo mismo.
      if (!focused && (inLayer ? action !== 'b' : action === 'a')) {
        e.preventDefault()
        if (keeper.recover()) sound('move')
        return
      }
      const found = bindingAt(focused, action, inLayer ? layer : null)
      if (found) {
        const b = found.binding
        if (!b || b.run(focused ?? found.owner) !== false) {
          e.preventDefault()
          const snd = b && (b.sound === undefined ? SOUND[action] : b.sound)
          if (snd) sound(snd)
          return
        }
      }
      fallback(action, e, focused, inLayer, found?.binding?.sound === null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [keeper])

  const closeOsk = (text: string | null) => {
    if (!osk) return
    setOsk(null)
    osk.writing.onDone?.(text)
    const { field } = osk
    if (field)
      requestAnimationFrame(() => {
        if (document.contains(field)) focusEl(field)
      })
  }

  // Detrás de todo, el fondo del juego: en la ficha, el suyo; en la portada, el del elegido. Las demás
  // pantallas, en gris.
  const backdrop = game ? entryById(s, game) : tab === 'library' && homeSel ? entryById(s, homeSel) : undefined
  return (
    <DeckCtx.Provider value={true}>
      <div className={remote ? 'deck is-remote' : 'deck'} ref={root} data-game={game ? '' : undefined}>
        <Backdrop entry={backdrop} dim={!!game} />
        <TopBar
          tab={tab}
          family={family}
          remote={remote}
          inGame={!!game}
          covered={menu}
          jobs={Object.keys(s.jobs).length}
          onTab={switchTab}
          onBack={() => {
            if (back()) sound('back')
          }}
          onMenu={() => setMenu(true)}
        />

        <main className="dk-main" ref={main} data-nav-main="" inert={game || menu ? true : undefined}>
          {tab === 'library' && <DeckHome onOpen={openGame} onDiscover={() => switchTab('discover')} player={player} onSelected={setHomeSel} />}
          {tab === 'discover' && <DeckDiscover family={family} remote={remote} onOpen={openGame} onAdd={() => setAdding(true)} />}
          {tab === 'settings' && (
            <div className="dk-settings">
              <Settings />
            </div>
          )}
        </main>

        {game && <DeckGame key={game} id={game} covered={menu} onClose={() => onGame(null)} />}
        {menu && (
          <DeckMenu
            discover={tab === 'discover' && !game}
            onClose={() => setMenu(false)}
            onSearch={() => {
              setMenu(false)
              openSearch()
            }}
            onAdd={() => {
              setMenu(false)
              setAdding(true)
            }}
          />
        )}
        {adding && (
          <AddRepo
            onClose={() => setAdding(false)}
            onAdded={(id) => {
              setAdding(false)
              openGame(id)
            }}
          />
        )}
        {player.dialog}
        {osk && <DeckKeyboard writing={osk.writing} onClose={closeOsk} />}

        <Legend family={family} remote={remote} atHome={tab === 'library' && !game} pads={s.pads.length} />
        {s.toast && <Toast text={s.toast.text} id={s.toast.id} />}
      </div>
    </DeckCtx.Provider>
  )
}

/** Una imagen del catálogo, si es https (como en Art). */
function artSrc(url?: string): string | undefined {
  return url && /^https:\/\//i.test(url) ? url : undefined
}

/**
 * El fondo del juego elegido, como en big picture: su imagen de fondo o, si no tiene, su carátula muy
 * difuminada. Al cambiar de juego, el nuevo aparece encima del anterior (sin pasar por el gris). Espera a
 * que te pares en uno: al recorrer la fila deprisa no cambia a cada paso. Encima, el gris (deck.css).
 */
function Backdrop({ entry, dim }: { entry?: AndroidEntry; dim: boolean }) {
  const hero = artSrc(entry?.art?.hero)
  const src = hero ?? artSrc(entry?.art?.cover)
  const blur = !hero
  const [layers, setLayers] = useState<{ id: number; src: string; blur: boolean; ready: boolean }[]>([])
  const showing = useRef(false)
  const lastId = useRef(0)
  showing.current = layers.length > 0
  useEffect(() => {
    if (!src) {
      setLayers([])
      return
    }
    // Como mucho dos: el que se ve y el nuevo, que aparece encima. Cada capa lleva su número, no su imagen: al
    // volver al juego de antes, la capa que tenía ya había cargado y no volvería a avisar, así que no se vería.
    const put = () => {
      const id = ++lastId.current
      setLayers((ls) => {
        if (ls[ls.length - 1]?.src === src) return ls
        const under = ls.filter((l) => l.ready).slice(-1)
        // El otro no había llegado a cargar: basta con quitarlo.
        return under[0]?.src === src ? under : [...under, { id, src, blur, ready: false }]
      })
    }
    if (!showing.current) return put()
    const t = window.setTimeout(put, 140)
    return () => window.clearTimeout(t)
  }, [src, blur])
  const loaded = (id: number) => setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ready: true } : l)))
  // Cuando el nuevo ya se ve, el de debajo sobra.
  useEffect(() => {
    if (layers.length < 2 || !layers[layers.length - 1].ready) return
    const t = window.setTimeout(() => setLayers((ls) => ls.slice(-1)), 700)
    return () => window.clearTimeout(t)
  }, [layers])
  return (
    <div className={dim ? 'dk-backdrop is-dim' : 'dk-backdrop'} aria-hidden="true">
      {layers.map((l) => (
        <div key={l.id} className={`dk-backdrop__img${l.blur ? ' is-blur' : ''}${l.ready ? ' is-ready' : ''}`}>
          <img
            src={l.src}
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={() => loaded(l.id)}
            onError={() => loaded(l.id)}
          />
        </div>
      ))}
    </div>
  )
}

/**
 * Abajo, tras la raya, como en la Switch: a la izquierda el mando y a la derecha lo que hace cada
 * botón donde está el foco.
 */
function Legend({ family, remote, atHome, pads }: { family: ReturnType<typeof familyOf>; remote: boolean; atHome: boolean; pads: number }) {
  const [, setTick] = useState(0)
  // La leyenda sigue al foco (y se repasa tras cada botón: lo que hace puede cambiar sin moverlo).
  useEffect(() => {
    const bump = () => setTick((n) => n + 1)
    const later = () => requestAnimationFrame(bump)
    window.addEventListener('keyup', later)
    const t = window.setInterval(bump, 1500)
    document.addEventListener('focusin', bump)
    document.addEventListener('focusout', bump)
    return () => {
      document.removeEventListener('focusin', bump)
      document.removeEventListener('focusout', bump)
      window.removeEventListener('keyup', later)
      window.clearInterval(t)
    }
  }, [])

  const layer = topLayer()
  const inLayer = layer !== document.body
  const active = document.activeElement as HTMLElement | null
  const focused = active && active !== document.body && layer.contains(active) ? active : null
  const label = (action: Action): string | null => {
    const found = bindingAt(focused, action, inLayer ? layer : null)
    if (found) return found.binding ? bindingLabel(found.binding, focused ?? found.owner) : null
    // LB y RB, si cambian de sección, ya están en la barra.
    switch (action) {
      case 'a':
        return isField(focused) ? 'Escribir' : isControl(focused) ? 'Elegir' : null
      case 'b':
        return inLayer || !atHome || focused?.closest('.dk-top') ? 'Atrás' : null
      case 'y':
        return inLayer ? null : 'Buscar'
      case 'start':
        return inLayer ? null : 'Menú'
      default:
        return null
    }
  }
  const items: { glyphs: GlyphName[]; text: string }[] = []
  const a = label('a')
  const b = label('b')
  if (remote) {
    return (
      <footer className="dk-legend" aria-hidden="true">
        <span className="dk-legend__items">
          {a && (
            <span className="dk-hint">
              <span className="dk-glyph dk-glyph--key">OK</span>
              <span>{a}</span>
            </span>
          )}
          {b && (
            <span className="dk-hint">
              <span className="dk-glyph dk-glyph--key">
                <Icon name="back" size={14} />
              </span>
              <span>{b}</span>
            </span>
          )}
        </span>
      </footer>
    )
  }
  const rs = label('rs')
  const x = label('x')
  const y = label('y')
  const lb = label('lb')
  const start = label('start')
  if (lb) items.push({ glyphs: ['lb', 'rb'], text: lb })
  if (start) items.push({ glyphs: ['start'], text: start })
  if (y) items.push({ glyphs: ['y'], text: y })
  if (rs) items.push({ glyphs: ['rs'], text: rs })
  // Con el móvil de pie no cabe todo en una fila: arriba va lo de la pantalla y abajo lo que hace el foco.
  // El corte solo se ve de pie (deck.css).
  const split = items.length
  if (x) items.push({ glyphs: ['x'], text: x })
  if (b) items.push({ glyphs: ['b'], text: b })
  if (a) items.push({ glyphs: ['a'], text: a })
  const hints = items.map((it) =>
    it.glyphs.length > 1 ? (
      <span className="dk-hint" key={it.glyphs.join()}>
        {it.glyphs.map((g) => (
          <Glyph key={g} b={g} family={family} />
        ))}
        <span>{it.text}</span>
      </span>
    ) : (
      <Hint key={it.glyphs[0]} b={it.glyphs[0]} family={family}>
        {it.text}
      </Hint>
    )
  )
  if (split > 0 && split < hints.length) hints.splice(split, 0, <span className="dk-legend__break" key="break" />)
  return (
    <footer className="dk-legend" aria-hidden="true">
      <span className={pads ? 'dk-legend__pad' : 'dk-legend__pad is-off'}>
        <Icon name="gamepad" size={26} />
        {pads > 1 && <small>×{pads}</small>}
      </span>
      <span className="dk-legend__items">{hints}</span>
    </footer>
  )
}
