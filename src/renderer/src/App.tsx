import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { GameView, SyncVerdict } from '@shared/types'
import { Ambient, Dock, Toasts, TopBar } from './components/Chrome'
import { AddDialog, AdoptDialog, CloudChoiceDialog, ConfirmDialog, PickExeDialog, SetupDialog } from './components/Dialogs'
import { LauncherUpdateDialog } from './components/LauncherUpdate'
import { GameSheet } from './components/GameSheet'
import { cssVars } from './components/ui'
import { api } from './lib/api'
import { artUrl, extractAccent } from './lib/art'
import { AppContext, type AppCtx, type ConfirmOptions, type ConfirmResult, type SheetTab, type ViewId } from './lib/context'
import { useGamepad, type PadButton } from './lib/gamepad'
import { useAction, useLauncher } from './lib/useLauncher'
import { CloudView } from './views/Cloud'
import { DiscoverView } from './views/Discover'
import { LibraryView, type ShelfFilter } from './views/Library'
import { SettingsView } from './views/Settings'

type Dialog =
  | { kind: 'setup'; id: string }
  | { kind: 'adopt'; id: string }
  | { kind: 'cloud'; id: string; verdict: SyncVerdict; action?: string }
  | { kind: 'pick-exe'; id: string; candidates: string[] }
  | { kind: 'add'; initial?: string }
  | { kind: 'launcher-update' }
  | { kind: 'confirm'; opts: ConfirmOptions; resolve: (r: ConfirmResult) => void }

const VIEWS: ViewId[] = ['library', 'discover', 'cloud', 'settings']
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
  const [filter, setFilter] = useState<ShelfFilter>(() => (localStorage.getItem('rl:filter') === 'installed' ? 'installed' : 'all'))
  const [sheet, setSheet] = useState<{ id: string; tab: SheetTab } | null>(null)
  const [dialog, setDialogState] = useState<Dialog | null>(null)
  const [accent, setAccent] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const dialogSeq = useRef(0)
  const dialogRef = useRef<Dialog | null>(null)
  dialogRef.current = dialog

  const games = useMemo(() => sortGames(state?.games ?? []), [state])
  const visible = useMemo(() => (filter === 'installed' ? games.filter((g) => g.installed) : games), [games, filter])
  const installedCount = useMemo(() => games.filter((g) => g.installed).length, [games])
  const selected = visible.find((g) => g.entry.id === selectedId) ?? visible[0] ?? null

  /* ------------------------------ acento ------------------------------ */

  const selId = selected?.entry.id
  const fixedAccent = selected?.entry.art?.accent
  const coverUrl = selected?.entry.art?.cover
  useEffect(() => {
    if (fixedAccent) {
      setAccent(fixedAccent)
      return
    }
    const src = artUrl(coverUrl)
    if (!src) {
      setAccent(null)
      return
    }
    let alive = true
    void extractAccent(src).then((c) => {
      if (alive) setAccent(c)
    })
    return () => {
      alive = false
    }
  }, [selId, fixedAccent, coverUrl])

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

  const install = useCallback(
    async (id: string) => {
      await run(() => api.install(id))
    },
    [run]
  )

  const confirm = useCallback(
    (opts: ConfirmOptions) => new Promise<ConfirmResult>((resolve) => setDialog({ kind: 'confirm', opts, resolve })),
    [setDialog]
  )

  const goTo = useCallback(
    (v: ViewId, sel?: string) => {
      setSheet(null)
      setView(v)
      if (!sel) return
      const needle = sel.toLowerCase()
      const g = (state?.games ?? []).find((x) => x.entry.id === sel || x.entry.repo.toLowerCase() === needle)
      select(g?.entry.id ?? sel)
      if (filter === 'installed' && !g?.installed) changeFilter('all')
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
            openSheet: (id, tab = 'saves') => setSheet({ id, tab }),
            openAdd: (initial) => setDialog({ kind: 'add', initial }),
            openLauncherUpdate: () => setDialog({ kind: 'launcher-update' }),
            confirm,
            goTo
          }
        : null,
    [state, tasks, notify, run, reload, play, install, setDialog, confirm, goTo]
  )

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
    if (g.status === 'needs-setup') setDialog({ kind: 'setup', id })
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
    setView((v) => VIEWS[(VIEWS.indexOf(v) + d + VIEWS.length) % VIEWS.length])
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
    if (typing || dialog || sheet || view !== 'library') return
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
    const inLibrary = !overlay && view === 'library'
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

  const live = useRef({ onKey, onPad })
  live.current = { onKey, onPad }
  useEffect(() => {
    const h = (e: KeyboardEvent) => live.current.onKey(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  useGamepad((b) => live.current.onPad(b))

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
        />
        <main className="view" key={view}>
          {view === 'library' && (
            <LibraryView
              games={visible}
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
          {view === 'settings' && <SettingsView />}
        </main>
        <Dock
          view={view}
          onChange={(v) => {
            setSheet(null)
            setView(v)
          }}
        />
        {sheet && sheetGame && (
          <GameSheet game={sheetGame} tab={sheet.tab} onTab={(tab) => setSheet({ id: sheet.id, tab })} onClose={() => setSheet(null)} />
        )}
        <Fragment key={dialogSeq.current}>{renderDialog()}</Fragment>
        <Toasts toasts={toasts} onDismiss={dismissToast} />
      </div>
    </AppContext.Provider>
  )
}
