import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { repoLabel } from '@shared/forge'
import type { GameView, SyncVerdict } from '@shared/types'
import { BigPicture, type BigPictureInput, type BigPictureNav } from './bigpicture/BigPicture'
import { antivirusConfirm, antivirusSeen, markAntivirusSeen } from './components/Antivirus'
import { Ambient, Dock, Toasts, TopBar } from './components/Chrome'
import { Celebration, CompletedDialog } from './components/Completed'
import { AddDialog, AdoptDialog, CloudChoiceDialog, ConfirmDialog, PickExeDialog, SetupDialog } from './components/Dialogs'
import { LauncherUpdateDialog } from './components/LauncherUpdate'
import { GameSheet } from './components/GameSheet'
import { cssVars } from './components/ui'
import { api } from './lib/api'
import { useAccent } from './lib/art'
import {
  AppContext,
  type AppCtx,
  type BigPictureSource,
  type ConfirmOptions,
  type ConfirmResult,
  type SheetTab,
  type UiMode,
  type ViewId
} from './lib/context'
import { needsSetup } from './lib/gameActions'
import { useGamepad, type PadButton, type PadPress } from './lib/gamepad'
import { useRemoteSession } from './lib/useRemote'
import { useAction, useLauncher } from './lib/useLauncher'
import { CloudView } from './views/Cloud'
import { DiscoverView } from './views/Discover'
import { LibraryView, type ShelfFilter } from './views/Library'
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

function lastActivity(g: GameView): string {
  return g.installed?.lastPlayed ?? g.installed?.installedAt ?? ''
}

/** Instalados primero (lo último jugado delante); después el resto por nombre. */
function sortGames(games: GameView[]): GameView[] {
  return [...games].sort((a, b) => {
    const ia = a.installed ? 0 : 1
    const ib = b.installed ? 0 : 1
    if (ia !== ib) return ia - ib
    if (a.installed && b.installed) {
      const la = lastActivity(a)
      const lb = lastActivity(b)
      if (la !== lb) return lb.localeCompare(la)
    }
    return a.entry.name.localeCompare(b.entry.name, 'es')
  })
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
  const [sheet, setSheet] = useState<{ id: string; tab: SheetTab } | null>(null)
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
  const installedCount = useMemo(() => games.filter((g) => g.installed).length, [games])
  const selected = visible.find((g) => g.entry.id === selectedId) ?? visible[0] ?? null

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
      setSheet(null)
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
    localStorage.setItem('rl:filter', f)
  }, [])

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
      setSheet(null)
      bpNav.current?.closeGame()
      setView(v)
      if (!sel) return
      const needle = sel.toLowerCase()
      // Desde Descubrir se llega por el repositorio, con su servidor delante si no está en GitHub: el mismo nombre en otro servidor es otro juego.
      const g = (state?.games ?? []).find((x) => x.entry.id === sel || repoLabel(x.entry).toLowerCase() === needle)
      select(g?.entry.id ?? sel)
      if ((filter === 'installed' && !g?.installed) || (filter === 'completed' && !g?.completed)) changeFilter('all')
    },
    [state, select, filter, changeFilter]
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
            // En big picture, la ficha es su página del juego.
            openSheet: (id, tab) => {
              if (modeRef.current === 'bigpicture') bpNav.current?.openGame(id, tab)
              else setSheet({ id, tab: tab ?? 'saves' })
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

  const move = (d: number) => {
    if (!visible.length) return
    const idx = Math.max(0, visible.findIndex((g) => g.entry.id === selected?.entry.id))
    const next = visible[Math.min(visible.length - 1, Math.max(0, idx + d))]
    if (!next) return
    select(next.entry.id)
    document.querySelector<HTMLElement>(`.tile[data-id="${CSS.escape(next.entry.id)}"]`)?.focus({ preventScroll: true })
  }

  const back = (): boolean => {
    if (dialog) {
      closeDialog()
      return true
    }
    if (sheet) {
      setSheet(null)
      return true
    }
    if (view !== 'library') {
      setView('library')
      return true
    }
    return false
  }

  const cycleView = (d: number) => {
    setSheet(null)
    // Jugar desde Android solo está hecho para Windows.
    const views = state?.platform?.os === 'linux' ? VIEWS.filter((x) => x !== 'remote') : VIEWS
    setView((v) => views[(views.indexOf(v) + d + views.length) % views.length])
  }

  const moveFocus = (d: number) => {
    const root =
      document.querySelector<HTMLElement>('.modal') ?? document.querySelector<HTMLElement>('.sheet') ?? document.querySelector<HTMLElement>('.view')
    if (!root) return
    const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
    if (!items.length) return
    const i = items.indexOf(document.activeElement as HTMLElement)
    const next = items[i < 0 ? 0 : Math.min(items.length - 1, Math.max(0, i + d))]
    next.focus()
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  const onKey = (ev: KeyboardEvent) => {
    const t = ev.target as HTMLElement | null
    const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
    if (ev.key === 'Escape') {
      if (back()) ev.preventDefault()
      return
    }
    // En «Completados», las flechas mueven el foco por la pared, como en el resto de la app.
    if (typing || dialog || sheet || view !== 'library' || filter === 'completed') return
    if (ev.key === 'ArrowRight') {
      ev.preventDefault()
      move(1)
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault()
      move(-1)
    } else if (ev.key === 'Enter' && (t === document.body || (t?.classList.contains('tile') && !t.classList.contains('tile--add')))) {
      ev.preventDefault()
      primary(selected)
    }
  }

  const onPad = (b: PadButton) => {
    const overlay = !!dialog || !!sheet
    const inLibrary = !overlay && view === 'library' && filter !== 'completed'
    switch (b) {
      case 'b':
        back()
        break
      case 'lb':
      case 'rb':
        if (!overlay) cycleView(b === 'lb' ? -1 : 1)
        else if (sheet && !dialog) {
          // En la ficha del juego, LB/RB pasan de pestaña.
          const btns = [...document.querySelectorAll<HTMLElement>('.sheet__tabs .seg button')]
          const i = btns.findIndex((x) => x.classList.contains('is-on'))
          if (btns.length) btns[(i + (b === 'lb' ? -1 : 1) + btns.length) % btns.length].click()
        }
        break
      case 'left':
      case 'right':
        if (inLibrary) move(b === 'left' ? -1 : 1)
        else moveFocus(b === 'left' ? -1 : 1)
        break
      case 'up':
        if (inLibrary) document.querySelector<HTMLElement>('.hero__actions button:not([disabled])')?.focus()
        else moveFocus(-1)
        break
      case 'down':
        if (inLibrary && selected) document.querySelector<HTMLElement>(`.tile[data-id="${CSS.escape(selected.entry.id)}"]`)?.focus({ preventScroll: true })
        else moveFocus(1)
        break
      case 'a': {
        const el = document.activeElement as HTMLElement | null
        const focused = el && el !== document.body ? el : null
        if (inLibrary && (!focused || focused.classList.contains('tile'))) primary(selected)
        else focused?.click()
        break
      }
      case 'y':
        if (!dialog && view === 'library' && selected) setSheet((s) => (s ? null : { id: selected.entry.id, tab: 'saves' }))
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

  const sheetGame = sheet ? games.find((g) => g.entry.id === sheet.id) : undefined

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
            installedCount={installedCount}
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
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          onAccount={() => goTo('cloud')}
          onLauncherUpdate={() => setDialog({ kind: 'launcher-update' })}
          onBigPicture={() => setBigPicture(true, 'user')}
        />
        <main className="view" key={view}>
          {view === 'library' && (
            <LibraryView
              games={visible}
              all={games}
              total={games.length}
              installedCount={installedCount}
              selected={selected}
              onSelect={select}
              onActivate={primary}
              filter={filter}
              setFilter={changeFilter}
            />
          )}
          {view === 'discover' && <DiscoverView />}
          {view === 'cloud' && <CloudView />}
          {view === 'remote' && <RemoteView />}
          {view === 'settings' && <SettingsView />}
        </main>
        <Dock
          view={view}
          os={state.platform?.os}
          onChange={(v) => {
            setSheet(null)
            setView(v)
          }}
        />
        {sheet && sheetGame && (
          <GameSheet game={sheetGame} tab={sheet.tab} onTab={(tab) => setSheet({ id: sheet.id, tab })} onClose={() => setSheet(null)} />
        )}
        {dialogNode}
        <Toasts toasts={toasts} onDismiss={dismissToast} />
        <Celebration />
      </div>
    </AppContext.Provider>
  )
}
