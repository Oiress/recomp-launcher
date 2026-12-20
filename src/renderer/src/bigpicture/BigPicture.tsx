import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import {
  ArrowLeft,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  CalendarDays,
  CircleArrowUp,
  CircleStop,
  Download,
  FolderInput,
  FolderOpen,
  Gamepad2,
  Keyboard as KeyboardIcon,
  LayoutList,
  ListTree,
  LoaderCircle,
  Play,
  Power,
  Sparkles,
  Trash2,
  Trophy,
  UserRound,
  Wifi,
  WifiOff,
  X
} from 'lucide-react'
import { completedStats } from '@shared/completed'
import { forgeName, repoLabel } from '@shared/forge'
import type { CatalogEntry, CompletedGame, GameView } from '@shared/types'
import { sectionsFor, Toasts } from '../components/Chrome'
import { completedDate, statsLine } from '../components/Completed'
import { launcherUpdateLabel } from '../components/LauncherUpdate'
import { api, setPicker } from '../lib/api'
import { artUrl } from '../lib/art'
import { onCelebrate } from '../lib/celebrate'
import { useApp, type SheetTab, type ViewId } from '../lib/context'
import { bytes } from '../lib/format'
import { ConsolePill } from '../components/ui'
import { needsSetup, useGameActions } from '../lib/gameActions'
import { usePadCount, type PadButton, type PadFamily, type PadPress } from '../lib/gamepad'
import type { Toast } from '../lib/useLauncher'
import { CloudView } from '../views/Cloud'
import type { ShelfFilter } from '../views/Library'
import { RemoteView } from '../views/Remote'
import { SettingsView } from '../views/Settings'
import { BpContext, BpInputContext, type BpApi, type BpInput, type BrowserRequest, type KeyboardRequest, type MenuItem, type MenuRequest } from './context'
import { BpDiscover } from './Discover'
import { FileBrowser } from './FileBrowser'
import { GamePage, gameTabs } from './GamePage'
import { Glyph, type GlyphName, type InputKind } from './Glyph'
import { Guide, type ToastEntry } from './Guide'
import { GameArt, Home, type HomeLink } from './Home'
import { Keyboard, type KeyboardHandle } from './Keyboard'
import { bindingLabel, findBinding, type Action } from './keys'
import { Menu } from './Menu'
import { FocusManager, focusEl, isNavigable, isTextField, type Dir } from './nav'
import { setSoundsEnabled, sound, type Sound } from './sounds'
import { fileManager } from '../lib/os'
import '../styles/bigpicture.css'

/** Lo que App le pasa al mando y al teclado cuando se está en big picture. */
export interface BigPictureInput {
  pad: (b: PadButton, info: PadPress) => void
  key: (ev: KeyboardEvent) => void
  scroll: (dx: number, dy: number) => void
}

/** Lo que App le pide desde fuera (la ficha de un juego, al abrirla desde cualquier sitio). */
export interface BigPictureNav {
  openGame: (id: string, tab?: SheetTab) => void
  closeGame: () => void
}

type Overlay =
  | { id: number; kind: 'keyboard'; req: KeyboardRequest; resolve: (v: string | null) => void }
  | { id: number; kind: 'browser'; req: BrowserRequest; resolve: (v: string | null) => void }
  | { id: number; kind: 'menu'; req: MenuRequest; resolve: (v: string | null) => void }
  | { id: number; kind: 'guide'; resolve: (v: string | null) => void }

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
type OverlayInit = DistributiveOmit<Overlay, 'id' | 'resolve'>

interface GamePageState {
  id: string
  tab: SheetTab
  focusTab: boolean
}

interface LegendItem {
  glyphs: GlyphName[]
  label: string
  /** Con el teclado, la tecla de cada botón cuando no es la de siempre (null: con el teclado no sale). */
  keys?: (string | null | undefined)[]
}

interface LegendHandle {
  refresh: () => void
}

const DIRS = new Set<string>(['up', 'down', 'left', 'right'])

/** El teclado físico en big picture: las mismas acciones que el mando. */
const KEYMAP: Record<string, Action | Dir | 'guide' | 'tab'> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'a',
  ' ': 'a',
  // Esc, como el botón Vista del mando: abre y cierra la guía. Atrás (B) es Retroceso.
  Escape: 'guide',
  Backspace: 'b',
  x: 'x',
  y: 'y',
  m: 'start',
  ContextMenu: 'start',
  g: 'guide',
  q: 'lb',
  e: 'rb',
  PageUp: 'lt',
  PageDown: 'rt',
  Tab: 'tab'
}

const ACTION_SOUND: Record<Action, Sound> = {
  a: 'select',
  b: 'back',
  x: 'select',
  y: 'select',
  start: 'open',
  lb: 'move',
  rb: 'move',
  lt: 'move',
  rt: 'move'
}

function nextFrame(): Promise<void> {
  return new Promise((r) => requestAnimationFrame(() => r()))
}

/** Qué se está escribiendo en un campo: su etiqueta, la de su fila o su texto de ayuda. */
function fieldLabel(el: HTMLElement): string {
  const aria = el.getAttribute('aria-label')
  if (aria) return aria
  const id = el.id
  const lab = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent : null
  if (lab?.trim()) return lab.trim()
  const row = el.closest('.row, .input-row, dd, .field, form')
  const rowLabel = row?.querySelector('.row__label, .input-row__label')?.textContent ?? row?.previousElementSibling?.textContent
  if (rowLabel?.trim() && rowLabel.trim().length < 60) return rowLabel.trim()
  return (el as HTMLInputElement).placeholder || 'Escribe'
}

/** Nombre de un botón que solo tiene icono (lo que antes solo se veía al pasar el ratón). */
function iconOnlyName(el: HTMLElement): string | null {
  if ((el.textContent ?? '').trim()) return null
  return el.getAttribute('aria-label') || el.getAttribute('title') || null
}

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
}

export function BigPicture(props: {
  games: GameView[]
  visible: GameView[]
  installedCount: number
  selected: GameView | null
  onSelect: (id: string) => void
  filter: ShelfFilter
  setFilter: (f: ShelfFilter) => void
  view: ViewId
  setView: (v: ViewId) => void
  dialog: ReactNode
  onCloseDialog: () => void
  toasts: Toast[]
  onDismissToast: (id: number) => void
  refreshing: boolean
  onRefresh: () => void
  fullscreen: boolean
  onFullscreen: (on: boolean) => void
  onExit: () => void
  inputRef: MutableRefObject<BigPictureInput | null>
  navRef: MutableRefObject<BigPictureNav | null>
}) {
  const { view, setView, games, onSelect } = props
  const { state, tasks, play, install, openSetup, openAdopt, openLauncherUpdate, openCompleted, confirm, run } = useApp()
  const sections = sectionsFor(state.platform?.os)
  const actions = useGameActions()
  const padCount = usePadCount()
  const rootRef = useRef<HTMLDivElement>(null)
  const fmRef = useRef<FocusManager | null>(null)
  const legendRef = useRef<LegendHandle | null>(null)
  const oskRef = useRef<KeyboardHandle | null>(null)
  const [overlays, setOverlays] = useState<Overlay[]>([])
  const overlaysRef = useRef<Overlay[]>([])
  const [game, setGame] = useState<GamePageState | null>(null)
  const gameRef = useRef(game)
  gameRef.current = game
  const [history, setHistory] = useState<ToastEntry[]>([])
  const [input, setInputState] = useState<BpInput>({ family: 'xbox', input: 'pad' })
  const inputNow = useRef(input)
  /** El próximo cambio de página lleva el foco a la página nueva (no cuando se recorre la fila de secciones). */
  const navFocus = useRef(true)
  /** A dónde vuelve el foco al cerrar la ficha. */
  const returnEl = useRef<HTMLElement | null>(null)
  const seq = useRef(1)
  /** Al volver a la portada, a qué botón redondo vuelve el foco (el de la pantalla de la que vienes). */
  const returnSel = useRef<string | null>(null)
  const filterRef = useRef(props.filter)
  filterRef.current = props.filter
  /** La vista de la fila antes de entrar en Completados: al salir, se vuelve a ella. */
  const lastShelf = useRef<ShelfFilter>(props.filter === 'completed' ? 'all' : props.filter)
  if (props.filter !== 'completed') lastShelf.current = props.filter
  const gameView = game ? games.find((g) => g.entry.id === game.id) : undefined
  /** El elegido en «Completados», para el fondo. */
  const [doneEntry, setDoneEntry] = useState<CatalogEntry | undefined>()

  /* ------------------------------ capas ------------------------------ */

  const push = useCallback(
    (o: OverlayInit) =>
      new Promise<string | null>((resolve) => {
        const full = { ...o, id: seq.current++, resolve } as Overlay
        overlaysRef.current = [...overlaysRef.current, full]
        setOverlays(overlaysRef.current)
      }),
    []
  )

  const closeOverlay = useCallback((id: number, value: string | null) => {
    const o = overlaysRef.current.find((x) => x.id === id)
    if (!o) return
    overlaysRef.current = overlaysRef.current.filter((x) => x.id !== id)
    setOverlays(overlaysRef.current)
    o.resolve(value)
  }, [])

  const keyboard = useCallback((req: KeyboardRequest) => push({ kind: 'keyboard', req }), [push])
  const browse = useCallback((req: BrowserRequest) => push({ kind: 'browser', req }), [push])
  const menu = useCallback((req: MenuRequest) => push({ kind: 'menu', req }), [push])

  const toggleGuide = useCallback(() => {
    const open = overlaysRef.current.find((o) => o.kind === 'guide')
    if (open) {
      closeOverlay(open.id, null)
      sound('back')
    } else {
      // Con el teclado en pantalla abierto, la guía espera: primero se acepta o se cancela.
      if (overlaysRef.current.some((o) => o.kind === 'keyboard')) return sound('bump')
      void push({ kind: 'guide' })
      sound('open')
    }
  }, [closeOverlay, push])

  // Todo lo que pida un archivo o una carpeta usa el explorador con mando mientras dure big picture.
  useEffect(() => {
    setPicker({
      file: (title, extensions) => browse({ mode: 'file', title, extensions }),
      folder: (title, start) => browse({ mode: 'folder', title, start })
    })
    return () => {
      setPicker(null)
      for (const o of overlaysRef.current) o.resolve(null)
      overlaysRef.current = []
    }
  }, [browse])

  /* ------------------------------ foco ------------------------------ */

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const fm = new FocusManager(root, () => legendRef.current?.refresh())
    fmRef.current = fm
    return () => {
      fm.destroy()
      fmRef.current = null
    }
  }, [])

  useEffect(() => {
    setSoundsEnabled(state.settings.bigPicture.sounds)
  }, [state.settings.bigPicture.sounds])

  // Al marcar un juego como completado, además del confeti, su sonido.
  useEffect(() => onCelebrate(() => sound('complete')), [])

  const onDone = view === 'library' && props.filter === 'completed'
  const pageKey = game ? `game:${game.id}` : onDone ? 'view:completed' : `view:${view}`
  useLayoutEffect(() => {
    const fm = fmRef.current
    if (!navFocus.current) {
      navFocus.current = true
      return
    }
    if (!fm || !fm.layer().classList.contains('bp-main')) return
    const back = returnEl.current
    if (!game && back) {
      returnEl.current = null
      if (back.isConnected && isNavigable(back)) return focusEl(back)
    }
    const sel = returnSel.current
    if (!game && sel) {
      returnSel.current = null
      const el = rootRef.current?.querySelector<HTMLElement>(sel)
      if (el && isNavigable(el)) return focusEl(el)
    }
    fm.focusDefault()
    // Solo al cambiar de página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey])

  /* ---------------------------- navegación ---------------------------- */

  const goSection = useCallback(
    (v: ViewId, focus = true) => {
      if (!gameRef.current && v === view) return
      navFocus.current = focus
      returnEl.current = null
      setGame(null)
      setView(v)
    },
    [view, setView]
  )

  const openGame = useCallback(
    (id: string, tab?: SheetTab) => {
      const fm = fmRef.current
      if (!gameRef.current && fm?.layer().classList.contains('bp-main')) returnEl.current = fm.focused()
      navFocus.current = true
      setGame({ id, tab: tab ?? 'saves', focusTab: !!tab })
      onSelect(id)
    },
    [onSelect]
  )

  const closeGame = useCallback(() => {
    if (!gameRef.current) return
    navFocus.current = true
    setGame(null)
  }, [])

  // Completados es una pantalla de la biblioteca: al irte a otra sección, la biblioteca vuelve a la fila.
  const { setFilter } = props
  useEffect(() => {
    if (view !== 'library' && filterRef.current === 'completed') setFilter(lastShelf.current)
  }, [view, setFilter])

  /** De Completados a la portada, con el foco en su botón redondo. */
  const leaveDone = useCallback(() => {
    returnSel.current = '.bp-hb[data-go="completed"]'
    setFilter(lastShelf.current)
  }, [setFilter])

  // El juego ya no está (lo has quitado): de vuelta a la sección.
  useEffect(() => {
    if (game && !gameView) closeGame()
  }, [game, gameView, closeGame])

  useEffect(() => {
    props.navRef.current = { openGame, closeGame }
    return () => {
      props.navRef.current = null
    }
  }, [props.navRef, openGame, closeGame])

  /* ------------------------- acciones de un juego ------------------------- */

  const onPrimary = useCallback(
    (g: GameView) => {
      const id = g.entry.id
      const t = tasks[id]
      if (t) {
        if (t.kind === 'prepare') openSetup(id)
        return
      }
      if (g.running) return
      if (needsSetup(g)) openSetup(id)
      else if (g.status === 'installed' || g.status === 'update-available') void play(id)
      // Sin instalar: A abre su ficha (Instalar está ahí, con lo que pesa y lo que pide). Nada se descarga sin querer.
      else if (g.status === 'not-installed') openGame(id)
    },
    [tasks, openSetup, play, openGame]
  )

  const onMenu = useCallback(
    async (g: GameView) => {
      const id = g.entry.id
      const inst = g.installed
      const t = tasks[id]
      const items: MenuItem[] = []
      if (t) {
        if (t.kind === 'prepare') items.push({ id: 'progress', label: 'Ver el progreso', icon: <ListTree size={20} /> })
        if (t.cancellable) items.push({ id: 'cancel', label: `Cancelar: ${t.label}`, icon: <X size={20} /> })
      } else if (g.running) {
        items.push({ id: 'force', label: 'Forzar cierre', hint: 'Solo si se ha quedado colgado', icon: <CircleStop size={20} />, danger: true })
      } else {
        if (needsSetup(g)) items.push({ id: 'setup', label: 'Preparar', hint: 'Con tu copia del juego', icon: <Sparkles size={20} /> })
        else if (g.status === 'installed' || g.status === 'update-available') items.push({ id: 'play', label: 'Jugar', icon: <Play size={20} /> })
        if (g.status === 'update-available') items.push({ id: 'update', label: `Actualizar a ${g.latest?.version ?? 'la nueva'}`, icon: <CircleArrowUp size={20} /> })
        if (!inst && g.latest?.asset) items.push({ id: 'install', label: 'Instalar', hint: `Descarga de ${bytes(g.latest.asset.size)} desde ${forgeName(g.entry)}`, icon: <Download size={20} /> })
        if (!inst) items.push({ id: 'adopt', label: 'Ya lo tengo en otra carpeta', icon: <FolderInput size={20} /> })
      }
      if (g.completed) items.push({ id: 'done-date', label: 'Completado: cambiar el día', hint: `Lo terminaste el ${completedDate(g.completed.at)}`, icon: <CalendarDays size={20} /> })
      else items.push({ id: 'mark', label: 'Marcar como completado', hint: 'Con el día de hoy; luego lo puedes cambiar', icon: <Trophy size={20} /> })
      items.push({ id: 'page', label: 'Ficha del juego', icon: <LayoutList size={20} /> })
      for (const tab of gameTabs(g)) items.push({ id: `tab:${tab.id}`, label: tab.label, hint: tab.hint, icon: <tab.Icon size={20} /> })
      if (inst) items.push({ id: 'folder', label: 'Abrir la carpeta del juego', hint: `Se abre en ${fileManager()}`, icon: <FolderOpen size={20} /> })
      if (g.completed) items.push({ id: 'unmark', label: 'Quitar de completados', icon: <Trophy size={20} />, danger: true })
      if (inst) items.push({ id: 'uninstall', label: 'Desinstalar', icon: <Trash2 size={20} />, danger: true, disabled: !!t || g.running })
      else items.push({ id: 'remove', label: 'Quitar de la biblioteca', icon: <Trash2 size={20} />, danger: true })

      const pick = await menu({ title: g.entry.name, subtitle: inst ? `Versión ${inst.version ?? '?'}` : 'Sin instalar', items })
      if (!pick) return
      if (pick.startsWith('tab:')) return openGame(id, pick.slice(4) as SheetTab)
      switch (pick) {
        case 'progress':
        case 'setup':
          return openSetup(id)
        case 'cancel':
          return void actions.cancelTask(g)
        case 'force':
          return void actions.forceClose(g)
        case 'play':
          return void play(id)
        case 'update':
        case 'install':
          return void install(id)
        case 'adopt':
          return openAdopt(id)
        case 'page':
          return openGame(id)
        case 'folder':
          return void run(() => api.openFolder(id, 'install'))
        case 'uninstall':
          return void actions.uninstall(g)
        case 'remove':
          return void actions.removeFromLibrary(g)
        case 'mark':
          return void actions.markCompleted(g)
        case 'done-date':
          return openCompleted(id)
        case 'unmark':
          return void actions.unmarkCompleted({ id, name: g.entry.name })
      }
    },
    [tasks, menu, openGame, openSetup, openAdopt, openCompleted, actions, play, install, run]
  )

  /** Las opciones de un completado (también de uno que ya no está en tu biblioteca). */
  const onDoneMenu = useCallback(
    async (c: CompletedGame) => {
      const g = games.find((x) => x.entry.id === c.id)
      const items: MenuItem[] = []
      if (g) items.push({ id: 'page', label: 'Ficha del juego', icon: <LayoutList size={20} /> })
      items.push({ id: 'date', label: 'Cambiar el día', hint: `Lo terminaste el ${completedDate(c.at)}`, icon: <CalendarDays size={20} /> })
      items.push({ id: 'unmark', label: 'Quitar de completados', icon: <Trophy size={20} />, danger: true })
      const pick = await menu({ title: g?.entry.name ?? c.name, subtitle: g ? 'Completado' : 'Completado · ya no está en tu biblioteca', items })
      if (pick === 'page') openGame(c.id)
      else if (pick === 'date') openCompleted(c.id)
      else if (pick === 'unmark') void actions.unmarkCompleted({ id: c.id, name: g?.entry.name ?? c.name })
    },
    [games, menu, openGame, openCompleted, actions]
  )

  const quit = useCallback(async () => {
    const open = state.games.find((g) => g.running)
    const busy = Object.keys(tasks).length > 0
    const c = await confirm({
      title: '¿Cerrar el launcher?',
      body: open
        ? `${open.entry.name} sigue abierto. Si cierras el launcher ahora, no podrá apuntar esta partida ni hacer la copia de tus partidas al cerrarlo.`
        : busy
          ? 'Hay tareas en marcha (descargas o preparaciones) que se cortarán.'
          : 'Podrás volver a abrirlo cuando quieras.',
      confirmLabel: 'Cerrar el launcher',
      danger: true
    })
    if (c.ok) void api.quit()
  }, [state.games, tasks, confirm])

  /* --------------------------- campos de texto --------------------------- */

  const openKeyboardFor = useCallback(
    async (el: HTMLInputElement | HTMLTextAreaElement, seed?: string) => {
      const type = el instanceof HTMLInputElement ? el.type : 'text'
      const mode = el.inputMode
      const kind: KeyboardRequest['kind'] =
        type === 'password' ? 'password' : type === 'url' ? 'url' : type === 'number' || mode === 'numeric' ? 'number' : mode === 'decimal' ? 'decimal' : /github|enlace|repositorio|url/i.test(`${el.placeholder} ${el.getAttribute('aria-label') ?? ''}`) ? 'url' : 'text'
      const v = await keyboard({
        title: fieldLabel(el),
        value: el.value + (seed ?? ''),
        placeholder: el.placeholder,
        kind,
        maxLength: el.maxLength > 0 ? el.maxLength : undefined
      })
      if (v === null || !el.isConnected) return
      // El teclado ya se cerró y el foco ha vuelto al campo: se pone el valor como si se hubiera escrito.
      await nextFrame()
      if (document.activeElement !== el) el.focus({ preventScroll: true })
      setNativeValue(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      // Con el valor ya en su estado, Intro: los campos que guardan al pulsarlo (o al perder el foco) lo guardan.
      await nextFrame()
      if (!el.isConnected) return
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }))
      const form = el.form
      if (form?.isConnected) {
        const fields = [...form.querySelectorAll<HTMLInputElement>('input')].filter(isTextField)
        if (fields.every((f) => f.value.trim() !== '')) form.requestSubmit()
      }
    },
    [keyboard]
  )

  const openSelect = useCallback(
    async (el: HTMLSelectElement) => {
      const items: MenuItem[] = [...el.options].map((o) => ({ id: o.value, label: o.text, disabled: o.disabled, checked: o.selected }))
      const v = await menu({ title: fieldLabel(el), items, current: el.value })
      if (v === null || !el.isConnected) return
      setNativeValue(el, v)
      el.dispatchEvent(new Event('change', { bubbles: true }))
    },
    [menu]
  )

  /* ------------------------------ mando ------------------------------ */

  const setInput = (kind: InputKind, family?: PadFamily) => {
    const cur = inputNow.current
    const next = { input: kind, family: family ?? cur.family }
    if (next.input === cur.input && next.family === cur.family) return
    inputNow.current = next
    setInputState(next)
  }

  const bump = (el: HTMLElement | null, dir: Dir) => {
    if (!el) return
    const cls = `bp-bump-${dir}`
    el.classList.remove('bp-bump-up', 'bp-bump-down', 'bp-bump-left', 'bp-bump-right')
    void el.offsetWidth
    el.classList.add(cls)
    window.setTimeout(() => el.classList.remove(cls), 260)
  }

  const navigate = (dir: Dir) => {
    const fm = fmRef.current
    if (!fm) return
    const r = fm.move(dir)
    if (r === 'edge') {
      sound('bump')
      bump(fm.focused(), dir)
    } else sound('move')
  }

  const activate = (el: HTMLElement) => {
    if (isTextField(el)) {
      sound('open')
      return void openKeyboardFor(el)
    }
    if (el instanceof HTMLSelectElement) {
      sound('open')
      return void openSelect(el)
    }
    if (el.hasAttribute('data-nav-value')) {
      const inner = el.querySelector('input')
      if (inner && isTextField(inner)) {
        sound('open')
        return void openKeyboardFor(inner)
      }
      // En un selector ‹ opción ›, A pasa a la siguiente.
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
      return sound('move')
    }
    sound('select')
    el.click()
  }

  const back = () => {
    const fm = fmRef.current
    if (!fm) return
    const layer = fm.layer()
    const ov = layer.dataset.overlay
    if (ov) {
      closeOverlay(Number(ov), null)
      return sound('back')
    }
    if (layer.classList.contains('modal')) {
      props.onCloseDialog()
      return sound('back')
    }
    if (gameRef.current) {
      closeGame()
      return sound('back')
    }
    if (view === 'library' && filterRef.current === 'completed') {
      leaveDone()
      return sound('back')
    }
    if (view !== 'library') {
      // Como al cerrar una aplicación de la Switch: de vuelta a la portada, en su botón redondo.
      returnSel.current = `.bp-hb[data-go="${view}"]`
      goSection('library')
      return sound('back')
    }
    sound('bump')
  }

  /** Los botones de la leyenda también se pulsan con el ratón (como en la pantalla táctil de la Switch). */
  const pressGlyph = (g: GlyphName) => {
    if (g === 'select') return toggleGuide()
    if (g === 'dpad' || g === 'dpad-h' || g === 'rstick') return
    act(g)
    refreshLegendSoon()
  }

  const cycleSection = (d: number) => {
    const fm = fmRef.current
    if (!fm || !fm.layer().classList.contains('bp-main') || gameRef.current) return sound('bump')
    const ids = sections.map((s) => s.id)
    const next = ids[(ids.indexOf(view) + d + ids.length) % ids.length]
    sound('move')
    goSection(next)
  }

  const act = (action: Action) => {
    const fm = fmRef.current
    if (!fm) return
    const layer = fm.layer()
    const el = fm.focused()
    const target = el ?? layer
    const found = findBinding(target, action, layer)
    if (found) {
      if (!found.binding) return sound('bump')
      const r = found.binding.run(target)
      if (r !== false) {
        const s = found.binding.sound === undefined ? ACTION_SOUND[action] : found.binding.sound
        if (s) sound(s)
        return
      }
    }
    switch (action) {
      case 'a':
        if (el) activate(el)
        return
      case 'b':
        return back()
      case 'lb':
      case 'rb':
        return cycleSection(action === 'lb' ? -1 : 1)
      case 'lt':
      case 'rt': {
        const r = fm.page(action === 'lt' ? -1 : 1)
        return sound(r === 'edge' ? 'bump' : 'move')
      }
      default:
        return sound('bump')
    }
  }

  const refreshLegendSoon = () => requestAnimationFrame(() => legendRef.current?.refresh())

  const onPad = (b: PadButton, info: PadPress) => {
    setInput('pad', info.family)
    if (b === 'home' || b === 'select') return toggleGuide()
    if (b === 'ls' || b === 'rs') return
    if (DIRS.has(b)) navigate(b as Dir)
    else act(b as Action)
    refreshLegendSoon()
  }

  const onKey = (ev: KeyboardEvent) => {
    // Lo que big picture dispara a propósito (el Intro tras escribir en un campo) no vuelve a entrar aquí.
    if (!ev.isTrusted) return
    const top = overlaysRef.current[overlaysRef.current.length - 1]
    if (top?.kind === 'keyboard') {
      setInput('keyboard')
      oskRef.current?.key(ev)
      return
    }
    if (ev.key === 'F11') {
      ev.preventDefault()
      return props.onFullscreen(!props.fullscreen)
    }
    if (ev.altKey || ev.metaKey) return
    const t = ev.target as HTMLElement | null
    // Una letra sobre un campo de texto: abre el teclado con ella ya escrita.
    if (t && isTextField(t) && ev.key.length === 1 && !ev.ctrlKey) {
      ev.preventDefault()
      setInput('keyboard')
      return void openKeyboardFor(t, ev.key)
    }
    // Intro sobre un campo, como la A: el teclado en pantalla. Hay campos que se quitan el foco al
    // pulsar Intro (guardan al perderlo) antes de que la tecla llegue aquí: se usa el propio campo.
    if (t && isTextField(t) && ev.key === 'Enter' && !ev.ctrlKey && !ev.shiftKey) {
      ev.preventDefault()
      if (ev.repeat) return
      setInput('keyboard')
      sound('open')
      return void openKeyboardFor(t)
    }
    const cmd = KEYMAP[ev.key] ?? KEYMAP[ev.key.toLowerCase()]
    if (!cmd || ev.ctrlKey) return
    ev.preventDefault()
    if (ev.repeat && !DIRS.has(cmd)) return
    setInput('keyboard')
    if (cmd === 'tab') {
      fmRef.current?.step(ev.shiftKey ? -1 : 1)
      sound('move')
    } else if (cmd === 'guide') toggleGuide()
    else if (DIRS.has(cmd)) navigate(cmd as Dir)
    else act(cmd as Action)
    refreshLegendSoon()
  }

  const live = useRef({ onPad, onKey })
  live.current = { onPad, onKey }
  useEffect(() => {
    props.inputRef.current = {
      pad: (b, info) => live.current.onPad(b, info),
      key: (ev) => live.current.onKey(ev),
      scroll: (dx, dy) => fmRef.current?.scroll(dx, dy)
    }
    return () => {
      props.inputRef.current = null
    }
  }, [props.inputRef])

  // El ratón: aparece el puntero y el foco deja de pintarse fuerte. Mover el mando lo vuelve a esconder.
  // Se compara en píxeles de la pantalla: al entrar en big picture cambia el zoom y, con él, la escala de
  // screenX, así que un puntero quieto parecería haberse movido.
  useEffect(() => {
    let lx = -1
    let ly = -1
    const onMove = (e: MouseEvent) => {
      const k = window.devicePixelRatio || 1
      const x = e.screenX * k
      const y = e.screenY * k
      if (lx >= 0 && Math.abs(x - lx) + Math.abs(y - ly) > 6) setInput('mouse')
      lx = x
      ly = y
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  /* ------------------------------ avisos ------------------------------ */

  const seen = useRef(new Set<number>())
  useEffect(() => {
    const fresh = props.toasts.filter((t) => !seen.current.has(t.id))
    if (!fresh.length) return
    for (const t of fresh) seen.current.add(t.id)
    setHistory((h) => [...h, ...fresh.map((t) => ({ ...t, at: Date.now() }))].slice(-30))
    if (fresh.some((t) => t.level === 'error')) sound('error')
  }, [props.toasts])

  /* ------------------------------ leyenda ------------------------------ */

  const legendItems = (): LegendItem[] => {
    const fm = fmRef.current
    if (!fm) return []
    const layer = fm.layer()
    const el = fm.focused()
    const target = el ?? layer
    const fallback = (a: Action): string | null => {
      switch (a) {
        case 'a': {
          if (!el) return null
          if (isTextField(el)) return 'Escribir'
          if (el instanceof HTMLSelectElement) return 'Elegir'
          if (el.hasAttribute('data-nav-value')) return el.querySelector('input') ? 'Escribir' : 'Siguiente'
          if (el.getAttribute('role') === 'switch') return el.getAttribute('aria-checked') === 'true' ? 'Desactivar' : 'Activar'
          if (el.getAttribute('role') === 'tab' && el.getAttribute('aria-selected') === 'true') return null
          return iconOnlyName(el) ?? 'Aceptar'
        }
        case 'b':
          if (layer.dataset.overlay) return 'Cerrar'
          if (layer.classList.contains('modal')) return 'Cancelar'
          if (gameRef.current) return 'Atrás'
          return view !== 'library' || filterRef.current === 'completed' ? 'Inicio' : null
        case 'lb':
        case 'rb':
          // En la portada no se enseña (como en la Switch, la portada solo dice lo de A): funciona igual.
          if (view === 'library' && filterRef.current !== 'completed') return null
          return layer.classList.contains('bp-main') && !gameRef.current ? 'Sección' : null
        default:
          return null
      }
    }
    /** Lo que pone la leyenda para un botón y, si no es la de siempre, su tecla. */
    const pick = (a: Action): [string | null, string | null | undefined] => {
      const f = findBinding(target, a, layer)
      if (f) {
        if (!f.binding) return [null, undefined]
        const l = bindingLabel(f.binding, target)
        if (l !== null || f.binding.hidden) return [l, f.binding.key]
      }
      return [fallback(a), undefined]
    }
    const item = (glyphs: GlyphName[], label: string, keys: (string | null | undefined)[]): LegendItem =>
      keys.some((k) => k !== undefined) ? { glyphs, label, keys } : { glyphs, label }
    const out: LegendItem[] = []
    if (el?.hasAttribute('data-nav-value')) out.push({ glyphs: ['dpad-h'], label: 'Cambiar' })
    for (const a of ['a', 'b', 'x', 'y', 'start'] as const) {
      const [l, k] = pick(a)
      if (l) out.push(item([a], l, [k]))
    }
    for (const [l, r] of [
      ['lb', 'rb'],
      ['lt', 'rt']
    ] as const) {
      const [ll, lk] = pick(l)
      const [rl, rk] = pick(r)
      if (ll && ll === rl) out.push(item([l, r], ll, [lk, rk]))
      else {
        if (ll) out.push(item([l], ll, [lk]))
        if (rl) out.push(item([r], rl, [rk]))
      }
    }
    return out
  }
  const legendRefFn = useRef(legendItems)
  legendRefFn.current = legendItems

  /* ------------------------------ api ------------------------------ */

  const bpApi = useMemo<BpApi>(() => ({ keyboard, browse, menu, openGame, closeGame, toggleGuide }), [keyboard, browse, menu, openGame, closeGame, toggleGuide])

  /* ------------------------------ render ------------------------------ */

  /** Los botones redondos de la portada, en el orden de la Switch: tienda, álbum… y apagar al final. */
  const links: HomeLink[] = []
  for (const s of sections) {
    if (s.id === 'library') continue
    links.push({ id: s.id, label: s.label, Icon: s.Icon, tone: s.id, run: () => goSection(s.id) })
    if (s.id === 'discover') links.push({ id: 'completed', label: 'Completados', Icon: Trophy, tone: 'done', run: () => props.setFilter('completed') })
  }
  links.push({ id: 'exit', label: 'Salir de big picture', Icon: Power, tone: 'exit', run: props.onExit })

  const renderSection = () => {
    switch (view) {
      case 'library':
        return (
          <Home
            games={props.visible}
            all={games}
            total={games.length}
            selected={props.selected}
            onSelect={onSelect}
            filter={props.filter}
            setFilter={props.setFilter}
            onPrimary={onPrimary}
            onMenu={(g) => void onMenu(g)}
            onDoneMenu={(c) => void onDoneMenu(c)}
            onLeaveDone={leaveDone}
            onPick={setDoneEntry}
            links={links}
          />
        )
      case 'discover':
        return <BpDiscover />
      case 'cloud':
        return (
          <div className="bp-page">
            <CloudView />
          </div>
        )
      case 'remote':
        return (
          <div className="bp-page">
            <RemoteView />
          </div>
        )
      case 'settings':
        return (
          <div className="bp-page">
            <SettingsView />
          </div>
        )
    }
  }

  const renderOverlay = (o: Overlay) => {
    const close = (v: string | null) => closeOverlay(o.id, v)
    switch (o.kind) {
      case 'keyboard':
        return <Keyboard req={o.req} onClose={close} handle={oskRef} />
      case 'browser':
        return <FileBrowser req={o.req} onClose={close} />
      case 'menu':
        return <Menu req={o.req} onClose={close} />
      case 'guide':
        return (
          <Guide
            onClose={() => close(null)}
            history={history}
            onClearHistory={() => setHistory([])}
            refreshing={props.refreshing}
            onRefresh={props.onRefresh}
            fullscreen={props.fullscreen}
            onFullscreen={props.onFullscreen}
            onExit={props.onExit}
            onQuit={() => void quit()}
          />
        )
    }
  }

  const running = state.games.find((g) => g.running)
  const taskCount = Object.keys(tasks).length
  const lu = state.launcherUpdate
  const gh = state.github
  const home = !game && view === 'library' && !onDone
  const sec = sections.find((s) => s.id === view)
  const glyphInput = input.input === 'mouse' ? 'pad' : input.input

  /** Arriba a la izquierda: en la portada, tu cuenta (como los usuarios de la Switch); en lo demás, dónde estás. */
  const head = () => {
    if (home) {
      return (
        <span className="bp-top__me">
          <button type="button" className="bp-account" onClick={() => goSection('cloud')} aria-label={gh.connected ? `Cuenta de GitHub: ${gh.login}` : 'Conectar GitHub'}>
            {gh.connected && gh.avatarUrl ? <img src={artUrl(gh.avatarUrl)} alt="" draggable={false} /> : <UserRound size={28} />}
            {!gh.connected && <span className="bp-account__warn" />}
          </button>
          {props.filter === 'installed' && (
            <span className="bp-top__filter">
              <Glyph b="y" family={input.family} input={glyphInput} />
              Solo instalados · {props.installedCount}
            </span>
          )}
        </span>
      )
    }
    let body: ReactNode = null
    if (gameView) {
      const e = gameView.entry
      body = (
        <>
          <span className="bp-head__art">
            <GameArt entry={e} />
          </span>
          <span className="bp-head__text">
            <h1 className="bp-head__title">{e.name}</h1>
            <span className="bp-head__sub">
              <ConsolePill id={e.console} />
              <span className="mono">{repoLabel(e)}</span>
            </span>
          </span>
        </>
      )
    } else if (onDone) {
      const stats = completedStats(state.completed, (id) => games.find((g) => g.entry.id === id)?.extras?.achievements)
      body = (
        <>
          <span className="bp-head__icon bp-head__icon--done">
            <Trophy size={22} strokeWidth={2.3} />
          </span>
          <span className="bp-head__text">
            <h1 className="bp-head__title">Completados</h1>
            {state.completed.length > 0 && <span className="bp-head__sub">{statsLine(stats).join(' · ')}</span>}
          </span>
        </>
      )
    } else if (sec) {
      body = (
        <>
          <span className={`bp-head__icon bp-head__icon--${sec.id}`}>
            <sec.Icon size={22} strokeWidth={2.3} />
          </span>
          <span className="bp-head__text">
            <h1 className="bp-head__title">{sec.label}</h1>
          </span>
        </>
      )
    }
    return (
      <span className="bp-head">
        <button type="button" className="bp-head__back" data-nav-skip="" aria-label="Atrás" onClick={back}>
          <ArrowLeft size={22} />
        </button>
        {body}
      </span>
    )
  }

  return (
    <BpContext.Provider value={bpApi}>
      <BpInputContext.Provider value={input}>
        <div
          className="bp"
          ref={rootRef}
          data-input={input.input}
          data-home={home ? '' : undefined}
          onClick={(e) => {
            const t = e.target as HTMLElement
            if (isTextField(t)) void openKeyboardFor(t)
          }}
          onMouseDown={(e) => {
            if (e.target instanceof HTMLSelectElement) {
              e.preventDefault()
              void openSelect(e.target)
            }
          }}
        >
          {/* Detrás de todo, el fondo del juego elegido: el de la fila o el de «Completados»; en su ficha, más apagado. */}
          <Backdrop entry={game ? gameView?.entry : view === 'library' ? (onDone ? doneEntry : props.selected?.entry) : undefined} dim={!!game || onDone} />
          <div className="bp-main">
            <header className={home ? 'bp-top is-home' : 'bp-top'}>
              {head()}
              <div className="bp-top__status">
                {running && (
                  <button type="button" className="bp-chip bp-chip--live" onClick={toggleGuide}>
                    <span className="playing__dot" />
                    {running.entry.name}
                  </button>
                )}
                {taskCount > 0 && (
                  <button type="button" className="bp-chip" onClick={toggleGuide}>
                    <LoaderCircle size={15} className="spin" />
                    {taskCount === 1 ? '1 tarea' : `${taskCount} tareas`}
                  </button>
                )}
                {lu && (
                  <button type="button" className="bp-chip bp-chip--update" onClick={openLauncherUpdate}>
                    <CircleArrowUp size={15} />
                    {launcherUpdateLabel(lu)}
                  </button>
                )}
                {/* En la portada, tu cuenta ya va arriba a la izquierda, como los usuarios de la Switch. */}
                {!home && (
                  <button type="button" className="bp-chip" onClick={() => goSection('cloud')} aria-label={gh.connected ? `Cuenta de GitHub: ${gh.login}` : 'Conectar GitHub'}>
                    {gh.connected && gh.avatarUrl ? <img className="chip__avatar" src={artUrl(gh.avatarUrl)} alt="" /> : <span className={gh.connected ? 'chip__dot chip__dot--ok' : 'chip__dot chip__dot--warn'} />}
                    {gh.connected ? gh.login : 'GitHub'}
                  </button>
                )}
                <Net />
                <Battery />
                <Clock />
              </div>
            </header>

            <div className="bp-stage">
              {/* Bajo la ficha, la sección sigue montada (conserva su estado y su scroll) pero sin foco ni clics. */}
              <div className={game ? 'bp-section is-hidden' : 'bp-section'} key={view} inert={!!game} data-nav-main="">
                {renderSection()}
              </div>
              {game && gameView && (
                <GamePage
                  key={gameView.entry.id}
                  game={gameView}
                  tab={game.tab}
                  focusTab={game.focusTab}
                  onTab={(tab) => setGame((g) => (g ? { ...g, tab } : g))}
                  onBack={closeGame}
                  onMenu={() => void onMenu(gameView)}
                />
              )}
            </div>
          </div>

          {props.dialog}

          {overlays.map((o) => (
            <div
              key={o.id}
              className={`bp-layer bp-layer--${o.kind}`}
              data-overlay={o.id}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) closeOverlay(o.id, null)
              }}
            >
              {renderOverlay(o)}
            </div>
          ))}

          <Legend handle={legendRef} compute={legendRefFn} input={input} pads={padCount} onPress={pressGlyph} />
          <div className="bp-toasts">
            <Toasts toasts={props.toasts} onDismiss={props.onDismissToast} />
          </div>
        </div>
      </BpInputContext.Provider>
    </BpContext.Provider>
  )
}

/**
 * Abajo, tras la raya, como en la Switch: a la izquierda el mando, a la derecha lo que hace cada
 * botón donde está el foco. Con el ratón, los botones de la leyenda también se pulsan.
 */
function Legend({
  handle,
  compute,
  input,
  pads,
  onPress
}: {
  handle: MutableRefObject<LegendHandle | null>
  compute: MutableRefObject<() => LegendItem[]>
  input: BpInput
  pads: number
  onPress: (g: GlyphName) => void
}) {
  const [items, setItems] = useState<LegendItem[]>([])
  const last = useRef('')
  useEffect(() => {
    const refresh = () => {
      const next = compute.current()
      const key = JSON.stringify(next)
      if (key === last.current) return
      last.current = key
      setItems(next)
    }
    handle.current = { refresh }
    refresh()
    return () => {
      handle.current = null
    }
  }, [handle, compute])
  const kind = input.input === 'mouse' ? 'pad' : input.input
  return (
    // Pulsar la leyenda no se lleva el foco de donde está.
    <footer className="bp-legend" aria-hidden="true" onMouseDown={(e) => e.preventDefault()}>
      <span className="bp-legend__pad" title={pads ? `${pads} ${pads === 1 ? 'mando' : 'mandos'}` : 'Sin mando: pulsa un botón del mando'}>
        {pads > 0 ? (
          <>
            <Gamepad2 size={24} />
            {pads > 1 && <small>×{pads}</small>}
          </>
        ) : kind === 'keyboard' ? (
          <KeyboardIcon size={24} />
        ) : (
          <Gamepad2 size={24} className="is-off" />
        )}
      </span>
      <span className="bp-legend__items">
        {items
          .filter((it) => kind !== 'keyboard' || !it.keys?.includes(null))
          .map((it) => (
            <span key={`${it.glyphs.join('+')}-${it.label}`} className="bp-legend__item" onClick={() => onPress(it.glyphs[0])}>
              {it.glyphs.map((g, i) => {
                const k = kind === 'keyboard' ? it.keys?.[i] : undefined
                return k ? (
                  <kbd key={g} className="bp-glyph bp-glyph--key">
                    {k}
                  </kbd>
                ) : (
                  <Glyph key={g} b={g} family={input.family} input={kind} />
                )
              })}
              <span>{it.label}</span>
            </span>
          ))}
      </span>
    </footer>
  )
}

interface BatteryInfo {
  level: number
  charging: boolean
  addEventListener: (type: string, fn: () => void) => void
  removeEventListener: (type: string, fn: () => void) => void
}

/**
 * La batería, como en la Switch, en portátiles y consolas portátiles (la Steam Deck, por ejemplo).
 * En un PC de sobremesa Chromium dice «cargando, al 100 %» y no se enseña.
 */
function Battery() {
  const [b, setB] = useState<{ level: number; charging: boolean } | null>(null)
  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryInfo> }
    if (!nav.getBattery) return
    let alive = true
    let bat: BatteryInfo | null = null
    const read = () => bat && alive && setB({ level: bat.level, charging: bat.charging })
    void nav.getBattery().then((x) => {
      bat = x
      read()
      for (const ev of ['levelchange', 'chargingchange']) x.addEventListener(ev, read)
    })
    return () => {
      alive = false
      for (const ev of ['levelchange', 'chargingchange']) bat?.removeEventListener(ev, read)
    }
  }, [])
  if (!b || (b.charging && b.level >= 0.995)) return null
  const pct = Math.round(b.level * 100)
  const Icon = b.charging ? BatteryCharging : pct <= 20 ? BatteryLow : pct <= 60 ? BatteryMedium : BatteryFull
  return (
    <span className={pct <= 20 && !b.charging ? 'bp-battery is-low' : 'bp-battery'} title={b.charging ? `Cargando: ${pct} %` : `Batería: ${pct} %`}>
      <Icon size={20} />
      {pct} %
    </span>
  )
}

/** La conexión, como la de la Switch junto a la hora; sin ella, además, se dice. */
function Net() {
  const [on, setOn] = useState(() => navigator.onLine)
  useEffect(() => {
    const up = () => setOn(true)
    const down = () => setOn(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  if (on)
    return (
      <span className="bp-net" title="Con conexión a internet">
        <Wifi size={21} strokeWidth={2.2} />
      </span>
    )
  return (
    <span className="bp-net is-off" title="Sin conexión a internet">
      <WifiOff size={20} />
      Sin conexión
    </span>
  )
}

/**
 * El fondo del juego elegido: su imagen de fondo o, si no tiene, su carátula difuminada. Al cambiar de
 * juego, el nuevo aparece encima del anterior (sin pasar por el gris). Espera a que te pares en uno: al
 * recorrer la fila deprisa no cambia a cada paso.
 */
function Backdrop({ entry, dim }: { entry?: CatalogEntry; dim: boolean }) {
  const hero = artUrl(entry?.art?.hero)
  const src = hero ?? artUrl(entry?.art?.cover)
  const blur = !hero
  const [layers, setLayers] = useState<{ src: string; blur: boolean; ready: boolean }[]>([])
  const showing = useRef(false)
  showing.current = layers.length > 0
  useEffect(() => {
    if (!src) {
      setLayers([])
      return
    }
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
    <div className={dim ? 'bp-backdrop is-dim' : 'bp-backdrop'} aria-hidden="true">
      {layers.map((l) => (
        <div key={l.src} className={`bp-backdrop__img${l.blur ? ' is-blur' : ''}${l.ready ? ' is-ready' : ''}`}>
          <img src={l.src} alt="" draggable={false} onLoad={() => loaded(l.src)} onError={() => loaded(l.src)} />
        </div>
      ))}
    </div>
  )
}

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000)
    return () => window.clearInterval(t)
  }, [])
  return <span className="bp-clock">{now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
}
