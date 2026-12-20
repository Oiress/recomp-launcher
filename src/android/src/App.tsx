// La app Android: Biblioteca, Descubrir y Ajustes, con la ficha de cada juego encima. Con un mando (o en
// una tele) va en modo Deck (deck/Deck.tsx); si no, la interfaz táctil de aquí. Las dos comparten la
// sección y el juego abiertos: al conectar o quitar el mando se sigue donde estabas.
//
// La interfaz táctil también se maneja con el teclado y con el mando (MainActivity convierte los botones en
// teclas): cruceta = moverse, A = elegir, B = atrás, LB/RB = pestañas, Y = buscar, X = buscar versiones
// nuevas, Start = Ajustes y Select = Biblioteca.
import { useCallback, useEffect, useRef, useState } from 'react'
import { App as CapApp } from '@capacitor/app'
import { Icon, Toast } from './components/ui'
import { Deck } from './deck/Deck'
import { deckOn } from './deck/pad'
import { entryById, getState, toast, useApp } from './lib/app'
import { checkUpdates, init, refreshDevice, refreshPackages } from './lib/actions'
import { afterSession, backupAll } from './lib/cloud'
import { goBack } from './lib/back'
import { isNative } from './lib/native'
import { TABS, type Tab } from './lib/nav'
import { focusFirst, move, trackInput, type Dir } from './lib/spatial'
import { Discover } from './views/Discover'
import { GameSheet } from './views/Game'
import { Library } from './views/Library'
import { Settings } from './views/Settings'

const ARROWS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }

export function App() {
  const s = useApp()
  const [tab, setTab] = useState<Tab>('library')
  const [game, setGame] = useState<string | null>(null)

  useEffect(() => {
    void init()
    return trackInput()
  }, [])

  // Al volver a la app (después de jugar, de instalar o de tocar los ajustes de Android).
  useEffect(() => {
    if (!isNative) return
    const h = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive || !getState().ready) return
      void refreshPackages()
      void refreshDevice()
      void checkUpdates()
      // Si se abrió un juego, se sube su partida; luego, las de los demás que hayan cambiado (como mucho
      // cada 10 minutos). Ajustes → «Subir las partidas solas».
      void afterSession((id) => entryById(getState(), id)).finally(() => void backupAll())
    })
    return () => void h.then((x) => x.remove())
  }, [])

  // Hasta saber si hay mando, nada: así no se ve un momento la interfaz que no toca.
  if (!s.booted) return <div className="app app--boot" />
  if (deckOn(s)) return <Deck tab={tab} onTab={setTab} game={game} onGame={setGame} />
  return <TouchApp tab={tab} onTab={setTab} game={game} onGame={setGame} />
}

function TouchApp({ tab, onTab, game, onGame }: { tab: Tab; onTab: (t: Tab) => void; game: string | null; onGame: (id: string | null) => void }) {
  const s = useApp()
  const main = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)

  const switchTab = useCallback(
    (t: Tab) => {
      onTab(t)
      main.current?.scrollTo({ top: 0 })
      // Con el mando, el foco entra en la sección nueva (no se queda en la barra).
      if (document.documentElement.dataset.input === 'keys')
        requestAnimationFrame(() => requestAnimationFrame(() => main.current && focusFirst(main.current)))
    },
    [onTab]
  )

  const back = useCallback(() => {
    if (goBack()) return
    if (tab !== 'library') return switchTab('library')
    if (isNative) void CapApp.minimizeApp()
  }, [tab, switchTab])

  useEffect(() => {
    if (!isNative) return
    const h = CapApp.addListener('backButton', back)
    return () => void h.then((x) => x.remove())
  }, [back])

  // Una ficha pide ir a otra sección (por ejemplo, a Ajustes para iniciar sesión en la nube).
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')
      const dir = ARROWS[e.key]
      if (dir) {
        // En un campo de texto, izquierda y derecha mueven el cursor.
        if (typing && (dir === 'left' || dir === 'right')) return
        e.preventDefault()
        // Sin foco (al abrir, o si lo que lo tenía ha desaparecido): al contenido, no a la barra.
        const lost = !document.activeElement || document.activeElement === document.body
        if (lost && !document.querySelector('[data-layer]') && main.current && focusFirst(main.current)) return
        move(dir)
        return
      }
      const overlay = !!document.querySelector('[data-layer]')
      switch (e.key) {
        case 'Escape':
          e.preventDefault()
          if (typing) t!.blur()
          back()
          break
        case 'PageUp':
        case 'PageDown': {
          if (overlay) return
          e.preventDefault()
          const i = TABS.findIndex((x) => x.id === tab)
          const next = TABS[(i + (e.key === 'PageDown' ? 1 : TABS.length - 1)) % TABS.length]
          switchTab(next.id)
          break
        }
        case 'F3':
          e.preventDefault()
          if (overlay) return
          switchTab('discover')
          requestAnimationFrame(() => search.current?.focus())
          break
        case 'F2':
          e.preventDefault()
          toast('Buscando versiones nuevas…')
          void checkUpdates(true)
          break
        case 'F10':
          e.preventDefault()
          if (!overlay) switchTab('settings')
          break
        case 'F9':
          e.preventDefault()
          if (!overlay) switchTab('library')
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [back, tab, switchTab])

  const jobs = Object.keys(s.jobs).length
  return (
    <div className={s.device?.tv ? 'app is-tv' : 'app'}>
      <header className="topbar">
        <div className="wordmark">
          <span className="wordmark__re">Recomp</span> Launcher
        </div>
        {jobs > 0 && (
          <span className="topbar__jobs" title="Instalaciones en marcha">
            <Icon name="download" size={16} /> {jobs}
          </span>
        )}
      </header>

      <nav className="tabs" role="tablist" aria-label="Secciones">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'tab is-on' : 'tab'}
            onClick={() => switchTab(t.id)}
          >
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      <main className="main" ref={main} inert={game ? true : undefined}>
        {tab === 'library' && <Library onOpen={onGame} onDiscover={() => switchTab('discover')} />}
        {tab === 'discover' && <Discover onOpen={onGame} searchRef={search} />}
        {tab === 'settings' && <Settings />}
      </main>

      {game && <GameSheet id={game} onClose={() => onGame(null)} />}

      <footer className="legend" aria-hidden="true">
        <span>
          <b>A</b> Elegir
        </span>
        <span>
          <b>B</b> Atrás
        </span>
        <span>
          <b>LB</b>
          <b>RB</b> Secciones
        </span>
        <span>
          <b>Y</b> Buscar
        </span>
        <span>
          <b>X</b> Versiones nuevas
        </span>
      </footer>

      {s.toast && <Toast text={s.toast.text} id={s.toast.id} />}
    </div>
  )
}
