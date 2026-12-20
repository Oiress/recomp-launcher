// El modo Deck: la app para el mando, en la tele o en una consola Android, como big picture en el PC: se
// parece al menú HOME de la Switch con el tema negro básico. La portada con la fila de carátulas de tus
// juegos, el fondo del elegido detrás, y los botones redondos de cada sección; las demás pantallas, con
// su cabecera, como las aplicaciones de la Switch. Secciones con LB/RB, la ficha con un menú a la
// izquierda, una leyenda con los botones de tu mando, sonidos y un teclado en pantalla. También se
// maneja con el mando de la tele (cruceta, OK y atrás) y con el dedo.
//
// MainActivity convierte los botones del mando en teclas: A = Intro, B = Escape, X = F2, Y = F3,
// LB/RB = RePág/AvPág, Start = F10 y Select = F9. Cada pieza declara qué hace cada botón donde está el
// foco (useBindings, como en big picture); lo que nadie declara hace lo de siempre.
import '../styles/deck.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { App as CapApp } from '@capacitor/app'
import type { AndroidEntry } from '@shared/android'
import { bindingLabel, findBinding, type Action } from '@renderer/bigpicture/keys'
import { setSoundsEnabled, sound, type Sound } from '@renderer/bigpicture/sounds'
import { Icon, Toast } from '../components/ui'
import { entryById, useApp } from '../lib/app'
import { goBack } from '../lib/back'
import { isNative } from '../lib/native'
import { TABS, type Tab } from '../lib/nav'
import { focusEl, focusFirst, move, topLayer, type Dir } from '../lib/spatial'
import { usePlayer } from '../views/Cloud'
import { Settings } from '../views/Settings'
import { DeckDiscover } from './Discover'
import { DeckGame } from './GamePage'
import { Glyph, Hint, type GlyphName } from './Glyph'
import { AppHead, Clock } from './Head'
import { DeckHome, type HomeLink } from './Home'
import { DeckKeyboard } from './Keyboard'
import { DeckMenu, leaveDeck } from './Menu'
import { DeckCtx, familyOf } from './pad'

const ARROWS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
/** La tecla que manda MainActivity por cada botón. */
const KEYS: Record<string, Action> = { Enter: 'a', Escape: 'b', F2: 'x', F3: 'y', PageUp: 'lb', PageDown: 'rb', F10: 'start' }
const SOUND: Partial<Record<Action, Sound>> = { a: 'select', b: 'back', x: 'select', y: 'select', lb: 'move', rb: 'move', start: 'open' }

type Field = HTMLInputElement | HTMLTextAreaElement

function isField(el: Element | null): el is Field {
  if (el instanceof HTMLTextAreaElement) return true
  return el instanceof HTMLInputElement && !['checkbox', 'radio', 'range', 'button', 'submit', 'file', 'color'].includes(el.type)
}

function isControl(el: Element | null): boolean {
  return !!el && (el instanceof HTMLButtonElement || el instanceof HTMLAnchorElement || el instanceof HTMLSelectElement || isField(el))
}

/** El contenedor con scroll de un elemento. */
function scroller(el: HTMLElement): HTMLElement | null {
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY
    if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n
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
  const search = useRef<HTMLInputElement>(null)
  const [menu, setMenu] = useState(false)
  const [osk, setOsk] = useState<Field | null>(null)
  /** El juego elegido en la portada: su fondo va detrás. */
  const [homeSel, setHomeSel] = useState<string | null>(null)
  const player = usePlayer()
  const family = familyOf(s.pads)
  // Sin mando, en la tele: el mando a distancia solo tiene cruceta, OK y atrás.
  const remote = !s.pads.length && !!s.device?.tv

  useEffect(() => setSoundsEnabled(s.settings.deckSounds), [s.settings.deckSounds])

  // Con el mando, el foco se ve desde el principio.
  useEffect(() => {
    const html = document.documentElement
    html.dataset.deck = ''
    html.dataset.input = 'keys'
    if (!document.querySelector('[data-layer]'))
      requestAnimationFrame(() => {
        if (main.current) focusFirst(main.current)
      })
    return () => {
      delete html.dataset.deck
    }
  }, [])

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


  const switchTab = useCallback(
    (t: Tab) => {
      onTab(t)
      main.current?.scrollTo({ top: 0 })
      requestAnimationFrame(() => requestAnimationFrame(() => main.current && focusFirst(main.current)))
    },
    [onTab]
  )

  const openGame = useCallback(
    (id: string) => {
      sound('open')
      onGame(id)
    },
    [onGame]
  )

  const openSearch = useCallback(() => {
    if (tab !== 'discover') switchTab('discover')
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const f = search.current
        if (f && focusEl(f)) setOsk(f)
      })
    )
  }, [tab, switchTab])

  /** Atrás: lo último que se abrió; si no hay nada, a la portada. false si ya estabas en ella. */
  const back = useCallback((): boolean => {
    if (goBack()) return true
    if (tab !== 'library') {
      switchTab('library')
      return true
    }
    return false
  }, [tab, switchTab])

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
      if (t !== 'library' && t !== 'discover' && t !== 'settings') return
      onGame(null)
      switchTab(t)
    }
    window.addEventListener('rl-nav', go)
    return () => window.removeEventListener('rl-nav', go)
  }, [onGame, switchTab])

  // Lo que cambia en cada render, para el manejador de teclas (que se pone una vez).
  const live = useRef({ tab, back, switchTab, openSearch })
  live.current = { tab, back, switchTab, openSearch }

  useEffect(() => {
    const fallback = (action: Action, e: KeyboardEvent, focused: HTMLElement | null, inLayer: boolean) => {
      const L = live.current
      switch (action) {
        case 'a':
          if (isField(focused)) {
            e.preventDefault()
            sound('open')
            setOsk(focused)
          } else if (focused && isControl(focused)) sound('select') // Intro pulsa el botón (lo normal).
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
      const focused = active && active !== document.body && layer.contains(active) ? active : null
      const dir = ARROWS[e.key]
      if (dir) {
        e.preventDefault()
        if (!focused) {
          const box = inLayer ? layer : main.current
          if (box && focusFirst(box)) sound('move')
          return
        }
        if (readOn(focused, dir)) return
        if (move(dir)) sound('move')
        else {
          sound('bump')
          bump(focused, dir)
        }
        return
      }
      if (e.key === 'F9') {
        e.preventDefault()
        if (!inLayer && live.current.tab !== 'library') {
          sound('move')
          live.current.switchTab('library')
        }
        return
      }
      const action = KEYS[e.key]
      if (!action) return
      // Mantener pulsado solo repite al cambiar de sección o de pestaña.
      if (e.repeat && action !== 'lb' && action !== 'rb') {
        e.preventDefault()
        return
      }
      // Tras tocar la pantalla, el foco puede quedarse detrás de un diálogo: el primer botón del mando
      // lo lleva dentro, y no pulsa lo de detrás. B sigue cerrándolo.
      if (inLayer && !focused && action !== 'b') {
        e.preventDefault()
        if (focusFirst(layer)) sound('move')
        return
      }
      const from = focused ?? (inLayer ? layer : main.current)
      const found = findBinding(from, action, inLayer ? layer : null)
      if (found) {
        e.preventDefault()
        const b = found.binding
        if (!b) return
        if (b.run(focused ?? found.owner) !== false) {
          const snd = b.sound === undefined ? SOUND[action] : b.sound
          if (snd) sound(snd)
          return
        }
      }
      fallback(action, e, focused, inLayer)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const closeOsk = (target: Field) => {
    setOsk(null)
    requestAnimationFrame(() => {
      if (document.contains(target)) focusEl(target)
    })
  }

  const jobs = Object.keys(s.jobs).length
  const home = tab === 'library'
  const sec = TABS.find((t) => t.id === tab)
  /** Los botones redondos de la portada, como los de la Switch: cada sección y, al final, salir. */
  const links: HomeLink[] = [
    ...TABS.filter((t) => t.id !== 'library').map((t) => ({ id: t.id, label: t.label, icon: t.icon, run: () => switchTab(t.id) })),
    { id: 'touch', label: 'Usar la interfaz táctil', icon: 'phone', run: leaveDeck }
  ]
  // Detrás de todo, el fondo del juego: en la ficha, el suyo; en la portada, el del elegido. Las demás
  // pantallas, en gris.
  const backdrop = game ? entryById(s, game) : home && homeSel ? entryById(s, homeSel) : undefined
  return (
    <DeckCtx.Provider value={true}>
      <div className={remote ? 'deck is-remote' : 'deck'} ref={root} data-home={home ? '' : undefined} data-game={game ? '' : undefined}>
        <Backdrop entry={backdrop} dim={!!game} />
        {/* Arriba, fuera de la portada, la cabecera de la pantalla (como las aplicaciones de la Switch). */}
        <header className={home ? 'dk-top is-home' : 'dk-top'} inert={game || menu ? true : undefined}>
          {!home && sec && (
            <AppHead
              icon={sec.icon}
              tone={sec.id}
              title={sec.label}
              onBack={() => {
                if (back()) sound('back')
              }}
            />
          )}
          <div className="dk-top__right">
            {jobs > 0 && (
              <span className="dk-jobs" title="Instalaciones en marcha">
                <Icon name="download" size={16} /> {jobs}
              </span>
            )}
            <button type="button" className="dk-menubtn" aria-label="Menú" onClick={() => setMenu(true)}>
              {remote ? <Icon name="gamepad" size={18} /> : <Glyph b="start" family={family} />}
              <span className="dk-menubtn__label">Menú</span>
            </button>
            <Clock />
          </div>
        </header>

        <main className="dk-main" ref={main} inert={game || menu ? true : undefined}>
          {tab === 'library' && (
            <DeckHome onOpen={openGame} onDiscover={() => switchTab('discover')} links={links} player={player} onSelected={setHomeSel} />
          )}
          {tab === 'discover' && <DeckDiscover onOpen={openGame} searchRef={search} />}
          {tab === 'settings' && (
            <div className="dk-settings">
              <Settings />
            </div>
          )}
        </main>

        {game && <DeckGame id={game} onClose={() => onGame(null)} />}
        {menu && (
          <DeckMenu
            tab={tab}
            onClose={() => setMenu(false)}
            onTab={(t) => {
              setMenu(false)
              switchTab(t)
            }}
            onSearch={() => {
              setMenu(false)
              openSearch()
            }}
          />
        )}
        {player.dialog}
        {osk && <DeckKeyboard target={osk} onClose={() => closeOsk(osk)} />}

        <Legend family={family} remote={remote} tab={tab} pads={s.pads.length} />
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
  const [layers, setLayers] = useState<{ src: string; blur: boolean; ready: boolean }[]>([])
  const showing = useRef(false)
  showing.current = layers.length > 0
  useEffect(() => {
    if (!src) {
      setLayers([])
      return
    }
    // Como mucho dos: el que se ve y el nuevo, que aparece encima.
    const put = () => setLayers((ls) => (ls[ls.length - 1]?.src === src ? ls : [...ls.filter((l) => l.ready).slice(-1), { src, blur, ready: false }]))
    if (!showing.current) return put()
    const t = window.setTimeout(put, 140)
    return () => window.clearTimeout(t)
  }, [src, blur])
  const loaded = (s: string) => setLayers((ls) => ls.map((l) => (l.src === s ? { ...l, ready: true } : l)))
  // Cuando el nuevo ya se ve, el de debajo sobra.
  useEffect(() => {
    if (layers.length < 2 || !layers[layers.length - 1].ready) return
    const t = window.setTimeout(() => setLayers((ls) => ls.slice(-1)), 700)
    return () => window.clearTimeout(t)
  }, [layers])
  return (
    <div className={dim ? 'dk-backdrop is-dim' : 'dk-backdrop'} aria-hidden="true">
      {layers.map((l) => (
        <div key={l.src} className={`dk-backdrop__img${l.blur ? ' is-blur' : ''}${l.ready ? ' is-ready' : ''}`}>
          <img
            src={l.src}
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={() => loaded(l.src)}
            onError={() => loaded(l.src)}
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
function Legend({ family, remote, tab, pads }: { family: ReturnType<typeof familyOf>; remote: boolean; tab: Tab; pads: number }) {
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
  const from = focused ?? (inLayer ? layer : null)
  const label = (action: Action): string | null => {
    const found = from ? findBinding(from, action, inLayer ? layer : null) : null
    if (found) return found.binding ? bindingLabel(found.binding, focused ?? found.owner) : null
    switch (action) {
      case 'a':
        return isField(focused) ? 'Escribir' : isControl(focused) ? 'Elegir' : null
      case 'b':
        return inLayer || tab !== 'library' ? 'Atrás' : null
      case 'lb':
      case 'rb':
        return inLayer ? null : 'Secciones'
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
  const x = label('x')
  const y = label('y')
  const lb = label('lb')
  const rb = label('rb')
  const start = label('start')
  if (lb && lb === rb) items.push({ glyphs: ['lb', 'rb'], text: lb })
  else {
    if (lb) items.push({ glyphs: ['lb'], text: lb })
    if (rb) items.push({ glyphs: ['rb'], text: rb })
  }
  if (start) items.push({ glyphs: ['start'], text: start })
  if (y) items.push({ glyphs: ['y'], text: y })
  // Con el móvil de pie no cabe todo en una fila: arriba va lo de siempre (secciones, menú y buscar) y
  // abajo lo que hace el foco. El corte solo se ve de pie (deck.css).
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
