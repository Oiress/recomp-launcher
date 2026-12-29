import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { repoLabel } from '@shared/forge'
import type { GameView, SyncVerdict } from '@shared/types'
import { BigPicture, type BigPictureInput, type BigPictureNav } from './bigpicture/BigPicture'
import { antivirusConfirm, antivirusSeen, markAntivirusSeen } from './components/Antivirus'
import { Ambient, Toasts, TopBar } from './components/Chrome'
import { Celebration, CompletedDialog } from './components/Completed'
import { AddDialog, AdoptDialog, CloudChoiceDialog, ConfirmDialog, PickExeDialog, SetupDialog } from './components/Dialogs'
import { LauncherUpdateDialog } from './components/LauncherUpdate'
import { cssVars } from './components/ui'
import { api } from './lib/api'
import { useAccent } from './lib/art'
import {
  AppContext,
  type AppCtx,
  type BigPictureSource,
  type ConfirmOptions,
  type ConfirmResult,
  type UiMode,
  type ViewId
} from './lib/context'
import { needsSetup } from './lib/gameActions'
import { useGamepad, type PadButton, type PadPress } from './lib/gamepad'
import { sortGames, type ListFilter } from './lib/libraryList'
import { useRemoteSession } from './lib/useRemote'
import { useAction, useLauncher } from './lib/useLauncher'
import { CloudView } from './views/Cloud'
import { DiscoverView } from './views/Discover'
import { LibraryView, type OpenTab, type ShelfFilter } from './views/Library'
import { RemoteView } from './views/Remote'
import { SettingsView } from './views/Settings'

type Dialog =
  | { kind: 'setup'; id: string }
  | { kind: 'adopt'; id: string }
  | { kind: 'cloud'; id: string; verdict: SyncVerdict; action?: string }
  | { kind: 'pick-exe'; id: string; candidates: string[] }
  | { kind: 'add'; initial?: string }
  | { kind: 'launcher-update' }
  | { kind: 'completed'; id: string }
  | { kind: 'confirm'; opts: ConfirmOptions; resolve: (r: ConfirmResult) => void }

const VIEWS: ViewId[] = ['library', 'discover', 'cloud', 'remote', 'settings']
const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
/** La cruceta del mando, en el escritorio, hace lo mismo que estas teclas. */
const ARROWS: Partial<Record<PadButton, string>> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }

const rowsOfList = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.side__list .grow')]
/** El foco, al juego abierto en la lista (o al primero, si el filtro lo esconde). */
const focusRow = (): void => {
  const rows = rowsOfList()
  ;(rows.find((r) => r.tabIndex === 0) ?? rows[0])?.focus()
}

export function App() {
  const { state, tasks, toasts, notify, dismissToast, reload, loadError } = useLauncher()
  const run = useAction(notify)
  const [view, setView] = useState<ViewId>('library')
  const [selectedId, setSelectedId] = useState<string | null>(() => localStorage.getItem('rl:selected'))
  const [filter, setFilter] = useState<ShelfFilter>(() => {
    const f = localStorage.getItem('rl:filter')
    return f === 'installed' || f === 'completed' ? f : 'all'
  })
  /** El filtro de la lista del escritorio: sigue siendo el mismo mientras miras los completados. */
  const [listFilter, setListFilter] = useState<ListFilter>(filter === 'completed' ? 'all' : filter)
  /** La sección abierta en la ficha del escritorio. Al cambiar de juego vuelve a la primera. */
  const [openTab, setOpenTab] = useState<OpenTab | null>(null)
  const jumpSeq = useRef(0)
  const [dialog, setDialogState] = useState<Dialog | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [mode, setMode] = useState<UiMode>('desktop')
  const modeRef = useRef<UiMode>('desktop')
  /** Quién abrió big picture: si fue el modo remoto, al acabar la sesión se sale; si fuiste tú, no. */
  const bpSource = useRef<BigPictureSource | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const bpInput = useRef<BigPictureInput | null>(null)
  const bpNav = useRef<BigPictureNav | null>(null)
  const dialogSeq = useRef(0)
  const dialogRef = useRef<Dialog | null>(null)
  dialogRef.current = dialog

  const games = useMemo(() => sortGames(state?.games ?? []), [state])
  const visible = useMemo(() => {
    if (filter === 'installed') return games.filter((g) => g.installed)
    // Del último que terminaste al primero, como en la sección.
    if (filter === 'completed') {
      const order = new Map((state?.completed ?? []).map((c, i) => [c.id, i]))
      return games.filter((g) => g.completed).sort((a, b) => (order.get(a.entry.id) ?? 0) - (order.get(b.entry.id) ?? 0))
    }
    return games
  }, [games, filter, state])
  // Big picture recorre lo que deja ver el filtro. En el escritorio, el juego abierto sigue abierto aunque el filtro
  // lo quite de la lista (al desinstalarlo con «Instalados», por ejemplo).
  const selected =
    (mode === 'desktop' ? games : visible).find((g) => g.entry.id === selectedId) ?? visible[0] ?? (mode === 'desktop' ? games[0] : undefined) ?? null

  /* ------------------------------ acento ------------------------------ */

  const gameAccent = useAccent(selected?.entry)
  // En «Completados» del escritorio no hay un juego elegido: la luz es dorada, la de los trofeos.
  const accent = mode === 'desktop' && view === 'library' && filter === 'completed' ? '#ffc857' : gameAccent

  /* ---------------------------- big picture ---------------------------- */

  const setBigPicture = useCallback((on: boolean, source: BigPictureSource = 'user') => {
    const cur = modeRef.current
    if (on) {
      if (cur === 'desktop') bpSource.current = source
      else if (source === 'user') bpSource.current = 'user'
      if (cur === 'bigpicture') return
      modeRef.current = 'bigpicture'
      setMode('bigpicture')
    } else {
      if (cur === 'desktop') return
      // La sesión remota que acaba no te saca si entraste tú.
      if (source === 'remote' && bpSource.current !== 'remote') return
      bpSource.current = null
      modeRef.current = 'desktop'
      setMode('desktop')
    }
  }, [])

  // Un aviso de antivirus de un juego que ya tienes se cuenta una vez (y otra si el aviso cambia de fecha). Luego
  // sigue a la vista en su portada y en su ficha.
  useEffect(() => {
    for (const g of state?.games ?? []) {
      const flag = g.entry.antivirus
      if (!flag || !g.installed || antivirusSeen(g.entry.id, flag)) continue
      markAntivirusSeen(g.entry.id, flag)
      notify('error', `Aviso de antivirus en ${g.entry.name}, que tienes instalado. ${flag.reason}`)
    }
  }, [state, notify])

  // «Abrir el launcher en big picture»: en cuanto llegan los ajustes (antes que el modo remoto, que va después).
  const startChecked = useRef(false)
  useEffect(() => {
    if (!state || startChecked.current) return
    startChecked.current = true
    if (state.settings.bigPicture.startIn) setBigPicture(true, 'user')
  }, [state, setBigPicture])

  // La ventana sigue al modo: pantalla completa (si el ajuste lo pide) y el zoom para la tele.
  const loaded = !!state
  useEffect(() => {
    if (!loaded) return
    let alive = true
    api.bigPicture(mode === 'bigpicture').then(
      (r) => {
        if (alive) setFullscreen(r.fullscreen)
      },
      () => undefined
    )
    return () => {
      alive = false
    }
  }, [mode, loaded])

  const changeFullscreen = useCallback((on: boolean) => {
    void api.fullScreen(on).then(setFullscreen, () => undefined)
  }, [])

  /* ------------------------------ acciones ------------------------------ */

  const setDialog = useCallback((d: Dialog | null) => {
    if (d) dialogSeq.current++
    setDialogState(d)
  }, [])

  const closeDialog = useCallback(() => {
    const d = dialogRef.current
    if (d?.kind === 'confirm') d.resolve({ ok: false, checked: false })
    setDialog(null)
  }, [setDialog])

  const select = useCallback((id: string) => {
    setSelectedId(id)
    localStorage.setItem('rl:selected', id)
  }, [])

  const changeFilter = useCallback((f: ShelfFilter) => {
    setFilter(f)
    if (f !== 'completed') setListFilter(f)
    localStorage.setItem('rl:filter', f)
  }, [])

  /** Abre un juego en la biblioteca del escritorio (si estabas en los completados, sales de ellos). */
  const openGame = useCallback(
    (id: string) => {
      select(id)
      if (filter === 'completed') changeFilter(listFilter)
    },
    [select, filter, listFilter, changeFilter]
  )

  const play = useCallback(
    async (id: string, cloudChoice?: 'cloud' | 'local', action?: string) => {
      const r = await run(() => api.play(id, cloudChoice, action))
      if (!r || r.ok) return
      switch (r.reason) {
        case 'needs-setup':
          setDialog({ kind: 'setup', id })
          break
        case 'pick-exe':
          setDialog({ kind: 'pick-exe', id, candidates: r.candidates })
          break
        case 'cloud':
          setDialog({ kind: 'cloud', id, verdict: r.verdict, action })
          break
        case 'error':
          notify('error', r.message)
          break
      }
    },
    [run, notify, setDialog]
  )

  const confirm = useCallback(
    (opts: ConfirmOptions) => new Promise<ConfirmResult>((resolve) => setDialog({ kind: 'confirm', opts, resolve })),
    [setDialog]
  )

  // Todo «Instalar» pasa por aquí (escritorio y big picture). Si un antivirus marcó la recomp, se pregunta antes
  // (catalog/antivirus.md). Al actualizar no: el aviso ya está a la vista en su portada y en su ficha.
  const install = useCallback(
    async (id: string) => {
      const g = games.find((x) => x.entry.id === id)
      const flag = g?.entry.antivirus
      if (g && flag && !g.installed) {
        if (!(await confirm(antivirusConfirm(g.entry.name, flag))).ok) return
        // Aceptado aquí: no hace falta contarlo otra vez cuando acabe de instalarse.
        markAntivirusSeen(id, flag)
      }
      await run(() => api.install(id))
    },
    [run, confirm, games]
  )

  const goTo = useCallback(
    (v: ViewId, sel?: string) => {
      bpNav.current?.closeGame()
      setView(v)
      if (!sel) return
      const needle = sel.toLowerCase()
      // Desde Descubrir se llega por el repositorio, con su servidor delante si no está en GitHub: el mismo nombre en otro servidor es otro juego.
      const g = (state?.games ?? []).find((x) => x.entry.id === sel || repoLabel(x.entry).toLowerCase() === needle)
      select(g?.entry.id ?? sel)
      if (modeRef.current === 'bigpicture') {
        if ((filter === 'installed' && !g?.installed) || (filter === 'completed' && !g?.completed)) changeFilter('all')
      } else if (listFilter === 'installed' && !g?.installed) changeFilter('all')
      else if (filter === 'completed') changeFilter(listFilter)
    },
    [state, select, filter, listFilter, changeFilter]
  )

  const ctx = useMemo<AppCtx | null>(
    () =>
      state
        ? {
            state,
            tasks,
            notify,
            run,
            reload,
            play,
            install,
            openSetup: (id) => setDialog({ kind: 'setup', id }),
            openAdopt: (id) => setDialog({ kind: 'adopt', id }),
            // La ficha es la página del juego: en big picture, la suya; en el escritorio, en la biblioteca.
            openSheet: (id, tab) => {
              if (modeRef.current === 'bigpicture') return bpNav.current?.openGame(id, tab)
              goTo('library', id)
              if (tab) setOpenTab({ id, tab, jump: ++jumpSeq.current })
            },
            openAdd: (initial) => setDialog({ kind: 'add', initial }),
            openLauncherUpdate: () => setDialog({ kind: 'launcher-update' }),
            openCompleted: (id) => setDialog({ kind: 'completed', id }),
            confirm,
            goTo,
            mode,
            setBigPicture
          }
        : null,
    [state, tasks, notify, run, reload, play, install, setDialog, confirm, goTo, mode, setBigPicture]
  )

  // Jugar desde Android: al empezar una sesión en Moonlight se entra en big picture (y se abre el juego que pidió).
  useRemoteSession({ session: state?.remoteSession, setBigPicture, play })

  // El acceso directo de un juego: el launcher se abre (o sale al frente) y lanza el juego con el flujo normal
  // (nube, preparar, elegir ejecutable). Se recoge al cargar y con cada aviso.
  const launchHooks = useRef({ play, goTo, games, tasks, notify })
  launchHooks.current = { play, goTo, games, tasks, notify }
  useEffect(() => {
    if (!loaded) return
    const take = async () => {
      const id = await api.takeLaunch().catch(() => null)
      if (!id) return
      const h = launchHooks.current
      const g = h.games.find((x) => x.entry.id === id)
      if (!g) {
        h.notify('error', 'Ese acceso directo es de un juego que ya no está en tu biblioteca.')
        return
      }
      h.goTo('library', id)
      if (!g.installed) {
        h.notify('info', `${g.entry.name} ya no está instalado. Instálalo otra vez para usar su acceso directo.`)
        return
      }
      // Abierto o instalándose, actualizándose…: basta con enseñarlo (como «Jugar» en la biblioteca).
      if (!g.running && !h.tasks[id]) await h.play(id)
    }
    void take()
    return window.rl.onEvent((evt) => {
      if (evt.type === 'launch') void take()
    })
  }, [loaded])

  const refresh = async () => {
    setRefreshing(true)
    await run(() => api.refresh())
    setRefreshing(false)
  }

  /* --------------------------- teclado y mando --------------------------- */

  const primary = (g: GameView | null) => {
    if (!g) return
    const id = g.entry.id
    if (tasks[id] || g.running) return
    if (needsSetup(g)) setDialog({ kind: 'setup', id })
    else if (g.status === 'installed' || g.status === 'update-available') void play(id)
    else if (g.status === 'not-installed' && g.latest?.asset) void install(id)
  }

  /** El juego de encima o de debajo en la lista, tal como se ve (con su filtro y su búsqueda). */
  const move = (d: number) => {
    const rows = rowsOfList()
    const i = rows.findIndex((r) => r.dataset.id === (filter === 'completed' ? (document.activeElement as HTMLElement | null)?.dataset.id : selected?.entry.id))
    const next = rows[i < 0 ? 0 : Math.min(rows.length - 1, Math.max(0, i + d))]
    if (!next?.dataset.id) return
    openGame(next.dataset.id)
    next.focus({ preventScroll: true })
  }

  const back = (): boolean => {
    if (dialog) {
      closeDialog()
      return true
    }
    if (view !== 'library') {
      setView('library')
      return true
    }
    // De los completados, al juego que tenías abierto.
    if (filter === 'completed') {
      changeFilter(listFilter)
      return true
    }
    return false
  }

  const cycleView = (d: number) => {
    // Jugar desde Android solo está hecho para Windows.
    const views = state?.platform?.os === 'linux' ? VIEWS.filter((x) => x !== 'remote') : VIEWS
    setView((v) => views[(views.indexOf(v) + d + views.length) % views.length])
  }

  const moveFocus = (d: number) => {
    const root = document.querySelector<HTMLElement>('.modal') ?? document.activeElement?.closest<HTMLElement>('.gp') ?? document.querySelector<HTMLElement>('.view')
    if (!root) return
    const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
    if (!items.length) return
    const i = items.indexOf(document.activeElement as HTMLElement)
    const next = items[i < 0 ? 0 : Math.min(items.length - 1, Math.max(0, i + d))]
    next.focus()
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  const onKey = (ev: KeyboardEvent) => {
    // Ya la ha usado quien tiene el foco: unas pestañas, la cuadrícula de Descubrir, un selector…
    if (ev.defaultPrevented) return
    const t = ev.target instanceof HTMLElement ? ev.target : null
    const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
    if (ev.key === 'Escape') {
      if (back()) ev.preventDefault()
      // En la ficha, como B en el mando: a la lista. Desde un campo de texto no, que al salir de él se guarda.
      else if (!typing && t?.closest('.gp')) focusRow()
      return
    }
    if (ev.ctrlKey && !ev.altKey && ev.key.toLowerCase() === 'f') {
      const box = dialog ? null : document.querySelector<HTMLInputElement>('.view [data-search]')
      if (!box) return
      ev.preventDefault()
      box.focus()
      box.select()
      return
    }
    if (typing || dialog || view !== 'library' || ev.ctrlKey || ev.altKey || ev.metaKey) return
    const onRow = !!t?.classList.contains('grow')
    // Con los completados delante y sin el foco en la lista, las flechas son de su pared.
    const inList = onRow || (filter !== 'completed' && (!t || t === document.body))
    if (inList && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) {
      ev.preventDefault()
      move(ev.key === 'ArrowDown' ? 1 : -1)
    } else if (inList && ev.key === 'ArrowRight') {
      ev.preventDefault()
      document.querySelector<HTMLElement>('.gp__bar button:not([disabled]), .done button')?.focus()
    } else if (ev.key === 'ArrowLeft' && t?.closest('.gp__bar')) {
      ev.preventDefault()
      focusRow()
    } else if (inList && ev.key === 'Enter' && !ev.repeat) {
      ev.preventDefault()
      // La fila con el foco puede no ser la del juego abierto (si el filtro lo esconde): entonces, lo abre.
      const id = onRow ? t?.dataset.id : selected?.entry.id
      if (id && (id !== selected?.entry.id || filter === 'completed')) openGame(id)
      else primary(selected)
    }
  }

  const onPad = (b: PadButton) => {
    const el = document.activeElement instanceof HTMLElement ? document.activeElement : document.body
    const inGame = !dialog && !!el.closest('.gp')
    const tabs = [...document.querySelectorAll<HTMLElement>('.sheet__tabs [role="tab"]')]
    const tabAt = tabs.findIndex((x) => x.getAttribute('aria-selected') === 'true')
    switch (b) {
      case 'b':
        // De la ficha, a la lista; de ahí, atrás.
        if (inGame) focusRow()
        else back()
        break
      case 'lb':
      case 'rb': {
        const d = b === 'lb' ? -1 : 1
        if (dialog) break
        // Con el foco en la ficha, LB/RB pasan de sección; si no, de vista.
        if (!inGame) cycleView(d)
        else if (tabs.length) {
          const next = tabs[(tabAt + d + tabs.length) % tabs.length]
          next.click()
          next.focus({ preventScroll: true })
        }
        break
      }
      case 'up':
      case 'down':
      case 'left':
      case 'right': {
        // Como si pulsaras la flecha donde está el foco; si nadie la usa, al control siguiente o al anterior.
        const used = !el.dispatchEvent(new KeyboardEvent('keydown', { key: ARROWS[b], bubbles: true, cancelable: true }))
        if (!used) moveFocus(b === 'left' || b === 'up' ? -1 : 1)
        break
      }
      case 'a':
        if (!dialog && view === 'library' && (el === document.body || el.classList.contains('grow')))
          el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
        else if (el !== document.body) el.click()
        break
      case 'y':
        // De la lista a las secciones de la ficha, y al revés.
        if (dialog || view !== 'library') break
        if (inGame) focusRow()
        else tabs[tabAt]?.focus()
        break
      default:
        break
    }
  }

  // Un solo lector de mando y de teclado: en big picture manda big picture; en el escritorio, lo de siempre.
  // Los botones Vista y Guía llevan del escritorio a big picture.
  const routePad = (b: PadButton, info: PadPress) => {
    if (modeRef.current === 'bigpicture') return bpInput.current?.pad(b, info)
    if (b === 'select' || b === 'home') return setBigPicture(true, 'user')
    onPad(b)
  }
  const routeKey = (e: KeyboardEvent) => {
    if (modeRef.current === 'bigpicture') return bpInput.current?.key(e)
    onKey(e)
  }

  const live = useRef({ routeKey, routePad })
  live.current = { routeKey, routePad }
  useEffect(() => {
    const h = (e: KeyboardEvent) => live.current.routeKey(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  useGamepad((b, info) => live.current.routePad(b, info), {
    layout: state?.settings.bigPicture.buttons ?? 'auto',
    onScroll: (dx, dy) => {
      if (modeRef.current === 'bigpicture') bpInput.current?.scroll(dx, dy)
    }
  })

  /* ------------------------------- render ------------------------------- */

  if (!state || !ctx) {
    return (
      <div className="app">
        <Ambient />
        <div className="boot">{loadError ? `No he podido arrancar: ${loadError}` : 'Cargando tu biblioteca…'}</div>
      </div>
    )
  }

  const renderDialog = () => {
    if (!dialog) return null
    if (dialog.kind === 'confirm') {
      return (
        <ConfirmDialog
          opts={dialog.opts}
          onDone={(r) => {
            setDialog(null)
            dialog.resolve(r)
          }}
        />
      )
    }
    if (dialog.kind === 'add') return <AddDialog initial={dialog.initial} onClose={closeDialog} />
    if (dialog.kind === 'launcher-update') {
      return state?.launcherUpdate ? <LauncherUpdateDialog update={state.launcherUpdate} onClose={closeDialog} /> : null
    }
    // Un completado puede ser de un juego que ya no está en tu biblioteca.
    if (dialog.kind === 'completed') return <CompletedDialog id={dialog.id} onClose={closeDialog} />
    const g = games.find((x) => x.entry.id === dialog.id)
    if (!g) return null
    switch (dialog.kind) {
      case 'setup':
        return <SetupDialog game={g} onClose={closeDialog} />
      case 'adopt':
        return <AdoptDialog game={g} onClose={closeDialog} />
      case 'cloud':
        return <CloudChoiceDialog game={g} verdict={dialog.verdict} action={dialog.action} onClose={closeDialog} />
      case 'pick-exe':
        return <PickExeDialog game={g} candidates={dialog.candidates} onClose={closeDialog} />
    }
  }

  const dialogNode = <Fragment key={dialogSeq.current}>{renderDialog()}</Fragment>

  if (mode === 'bigpicture') {
    return (
      <AppContext.Provider value={ctx}>
        <div className="app app--bp" style={accent ? cssVars({ '--accent': accent }) : undefined}>
          <Ambient />
          <BigPicture
            games={games}
            visible={visible}
            selected={selected}
            onSelect={select}
            filter={filter}
            setFilter={changeFilter}
            view={view}
            setView={setView}
            dialog={dialogNode}
            onCloseDialog={closeDialog}
            toasts={toasts}
            onDismissToast={dismissToast}
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            fullscreen={fullscreen}
            onFullscreen={changeFullscreen}
            onExit={() => setBigPicture(false, 'user')}
            inputRef={bpInput}
            navRef={bpNav}
          />
          <Celebration />
        </div>
      </AppContext.Provider>
    )
  }

  return (
    <AppContext.Provider value={ctx}>
      <div className="app" style={accent ? cssVars({ '--accent': accent }) : undefined}>
        <Ambient />
        <TopBar
          state={state}
          view={view}
          onView={setView}
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          onAccount={() => goTo('cloud')}
          onLauncherUpdate={() => setDialog({ kind: 'launcher-update' })}
          onBigPicture={() => setBigPicture(true, 'user')}
        />
        <main className="view" key={view}>
          {view === 'library' && (
            <LibraryView
              games={games}
              selected={selected}
              onSelect={openGame}
              onActivate={primary}
              filter={filter}
              listFilter={listFilter}
              onListFilter={(f) => (filter === 'completed' ? setListFilter(f) : changeFilter(f))}
              onCompleted={() => changeFilter('completed')}
              tab={openTab}
              onTab={(id, tab) => setOpenTab({ id, tab })}
            />
          )}
          {view === 'discover' && <DiscoverView />}
          {view === 'cloud' && <CloudView />}
          {view === 'remote' && <RemoteView />}
          {view === 'settings' && <SettingsView />}
        </main>
        {dialogNode}
        <Toasts toasts={toasts} onDismiss={dismissToast} />
        <Celebration />
      </div>
    </AppContext.Provider>
  )
}
