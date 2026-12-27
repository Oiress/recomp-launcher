import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import {
  CircleAlert,
  CircleArrowUp,
  Cloud,
  CloudDownload,
  CloudUpload,
  Cpu,
  Disc3,
  Download,
  ExternalLink,
  FolderInput,
  FolderOpen,
  FolderSearch,
  History,
  LayoutGrid,
  MonitorDown,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Trophy,
  Wrench,
  X
} from 'lucide-react'
import { forgeName, repoLabel, repoUrl } from '@shared/forge'
import { versionGap, versionGapText } from '@shared/savesync'
import type { BackupInfo, CloudSnapshot, GameSettingRow, GameView, RLAction, RLInput, ShortcutPlace, SyncVerdict } from '@shared/types'
import { api, type SaveTargetInfo } from '../lib/api'
import { artUrl } from '../lib/art'
import { errMsg, useApp, type SheetTab } from '../lib/context'
import { needsSetup, useGameActions } from '../lib/gameActions'
import { ago, bytes, consoleInfo, dateTime, reasonLabel } from '../lib/format'
import { AntivirusNotice } from './Antivirus'
import { CompletedRow } from './Completed'
import { AchievementsTab } from './sheet/AchievementsTab'
import { ModsTab } from './sheet/ModsTab'
import { VersionsTab } from './sheet/VersionsTab'
import { Seg, Stepper, Toggle, VerdictLine } from './ui'

export function GameSheet({ game, tab, onTab, onClose }: { game: GameView; tab: SheetTab; onTab: (t: SheetTab) => void; onClose: () => void }) {
  const { openCompleted } = useApp()
  const actions = useGameActions()
  const e = game.entry
  const installed = !!game.installed
  const icon = artUrl(e.art?.icon ?? e.art?.cover)
  const ex = game.extras
  const tabs: { id: SheetTab; label: string }[] = installed
    ? [
        { id: 'saves', label: 'Partidas' },
        ...(ex?.achievements ? [{ id: 'achievements' as const, label: ex.achievements.kind === 'trophies' ? 'Trofeos' : 'Logros' }] : []),
        ...(ex?.mods ? [{ id: 'mods' as const, label: 'Mods' }] : []),
        { id: 'versions', label: 'Versiones' },
        { id: 'settings', label: 'Ajustes' },
        { id: 'manage', label: 'Gestionar' }
      ]
    : [
        { id: 'manage', label: 'Información' },
        { id: 'versions', label: 'Versiones' }
      ]
  const current: SheetTab = tabs.some((t) => t.id === tab) ? tab : tabs[0].id
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    body.current?.scrollTo({ top: 0 })
  }, [current])

  return (
    <>
      <div className="scrim" onMouseDown={onClose} />
      <aside className="sheet" aria-label={`Detalles de ${e.name}`}>
        <header className="sheet__head">
          {icon && <img className="sheet__icon" src={icon} alt="" />}
          <div className="sheet__title">
            <h2>{e.name}</h2>
            <p>
              {consoleInfo(e.console).name} · <span className="mono">{repoLabel(e)}</span>
            </p>
          </div>
          <button
            type="button"
            className={game.completed ? 'icon-btn is-done' : 'icon-btn'}
            aria-label={game.completed ? 'Completado: cambiar el día o quitarlo' : 'Marcar como completado'}
            title={game.completed ? 'Completado: cambiar el día o quitarlo' : 'Marcar como completado'}
            onClick={() => (game.completed ? openCompleted(e.id) : void actions.markCompleted(game))}
          >
            <Trophy size={18} />
          </button>
          <button type="button" className="icon-btn" aria-label="Cerrar" title="Cerrar" onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        <CompletedRow game={game} />
        {/* Encima de las pestañas: se ve en todas. */}
        {e.antivirus && (
          <div className="sheet__alert">
            <AntivirusNotice flag={e.antivirus} installed={installed} variant="flat" />
          </div>
        )}
        {tabs.length > 1 && (
          <div className="sheet__tabs">
            <Seg value={current} options={tabs} onChange={onTab} />
          </div>
        )}
        <div className="sheet__body" ref={body}>
          {current === 'saves' && <SavesTab game={game} />}
          {current === 'achievements' && <AchievementsTab game={game} onMods={() => onTab('mods')} />}
          {current === 'mods' && <ModsTab game={game} />}
          {current === 'versions' && <VersionsTab game={game} />}
          {current === 'settings' && <SettingsTab game={game} />}
          {current === 'manage' && <ManageTab game={game} onVersions={() => onTab('versions')} />}
        </div>
      </aside>
    </>
  )
}

/* -------------------------------- partidas -------------------------------- */

export function SavesTab({ game }: { game: GameView }) {
  const { state, tasks, run, confirm, goTo, notify } = useApp()
  const id = game.entry.id
  const inst = game.installed
  const [targets, setTargets] = useState<SaveTargetInfo[] | null>(null)
  const [backups, setBackups] = useState<BackupInfo[] | null>(null)
  const [cloud, setCloud] = useState<CloudSnapshot[] | null>(null)
  const [cloudError, setCloudError] = useState<string | null>(null)
  const [verdict, setVerdict] = useState<SyncVerdict | null>(null)
  const busy = !!tasks[id] || game.running
  const cloudOn = state.cloud.enabled
  const stamp = [inst?.lastBackupFingerprint, inst?.cloud?.fingerprint, inst?.cloud?.at, inst?.lastPlayed, (inst?.savesOverride ?? []).join(';')].join('|')

  const load = useCallback(() => {
    api.saveInfo(id).then(setTargets, () => setTargets([]))
    api.listBackups(id).then(setBackups, () => setBackups([]))
    if (cloudOn) {
      api.cloudList(id).then(
        (list) => {
          setCloud(list)
          setCloudError(null)
        },
        (err) => {
          setCloud([])
          setCloudError(errMsg(err))
        }
      )
      api.cloudVerdict(id).then(setVerdict, () => setVerdict(null))
    }
  }, [id, cloudOn])

  useEffect(() => {
    load()
  }, [load, stamp])

  // Cuando termina una tarea de este juego (copia, subida, restauración), recarga.
  const wasBusy = useRef(busy)
  useEffect(() => {
    if (wasBusy.current && !busy) load()
    wasBusy.current = busy
  }, [busy, load])

  if (!inst) return null
  const hasSaves = !!targets?.length
  // Si la copia es de otra versión del juego, se avisa antes de restaurarla.
  const gapNote = (v?: string): string => {
    const g = versionGap(v, inst.version)
    return g ? ` ${versionGapText(g)}` : ''
  }

  const backupNow = async () => {
    const r = await run(() => api.backupNow(id))
    if (r === null) notify('info', 'Tus partidas no han cambiado desde la última copia.')
    else if (r) notify('success', 'Copia creada.')
    load()
  }
  const restoreLocal = async (b: BackupInfo) => {
    const c = await confirm({
      title: 'Restaurar esta copia',
      body: `Volverás a tus partidas del ${dateTime(b.createdAt)}. Tu estado actual se guarda antes como copia, así que podrás deshacerlo.${gapNote(b.version)}`,
      confirmLabel: 'Restaurar'
    })
    if (c.ok) await run(() => api.restoreBackup(id, b.file))
    load()
  }
  const deleteLocal = async (b: BackupInfo) => {
    const c = await confirm({
      title: '¿Borrar esta copia?',
      body: `La copia del ${dateTime(b.createdAt)} se borrará de este PC y no se podrá recuperar.`,
      confirmLabel: 'Borrar copia',
      danger: true
    })
    if (c.ok) await run(() => api.deleteBackup(id, b.file))
    load()
  }
  const pushCloud = async () => {
    await run(() => api.cloudPush(id))
    load()
  }
  const restoreCloud = async (s: CloudSnapshot) => {
    const c = await confirm({
      title: 'Usar esta partida de la nube',
      body: `Se descargará la copia subida desde ${s.device} el ${dateTime(s.createdAt)}. Tu estado actual se guarda antes como copia.${gapNote(s.version)}`,
      confirmLabel: 'Descargar y usar'
    })
    if (c.ok) await run(() => api.cloudRestore(id, s))
    load()
  }
  const chooseFolder = async () => {
    const p = await run(() => api.pickFolder('Carpeta donde el juego guarda las partidas', inst.installDir))
    if (p) await run(() => api.setSavesOverride(id, [p]))
  }

  return (
    <>
      <section className="section">
        <h3 className="section__title">
          Dónde se guardan
          {hasSaves && (
            <button type="button" className="btn btn--small" onClick={() => void run(() => api.openFolder(id, 'saves'))}>
              <FolderOpen size={15} />
              Abrir
            </button>
          )}
        </h3>
        {targets === null ? (
          <div className="empty">Buscando…</div>
        ) : hasSaves ? (
          <div className="card">
            {targets.map((t) => (
              <div className="row" key={t.spec}>
                <div className="row__main">
                  <div className="path">{t.path}</div>
                </div>
              </div>
            ))}
            <div className="row">
              <div className="row__main">
                <div className="row__sub">
                  {inst.savesOverride ? 'Carpeta elegida por ti.' : game.manifest?.hasManifest ? 'Lo indica la propia recomp.' : 'Lo indica el catálogo.'}
                </div>
              </div>
              <div className="row__actions">
                {inst.savesOverride && (
                  <button type="button" className="btn btn--small btn--ghost" onClick={() => void run(() => api.setSavesOverride(id, null))}>
                    Usar la automática
                  </button>
                )}
                <button type="button" className="btn btn--small btn--ghost" onClick={() => void chooseFolder()}>
                  Cambiar
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="empty">
            Esta recomp no dice dónde guarda las partidas.
            <div className="btn-row btn-row--center">
              <button type="button" className="btn btn--small" onClick={() => void chooseFolder()}>
                <FolderSearch size={15} />
                Elegir carpeta
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="section">
        <h3 className="section__title">
          Copias en este PC
          <button type="button" className="btn btn--small" disabled={busy || !hasSaves} onClick={() => void backupNow()}>
            <Save size={15} />
            Copiar ahora
          </button>
        </h3>
        {backups === null ? (
          <div className="empty">Cargando…</div>
        ) : backups.length ? (
          <div className="card">
            {backups.map((b) => (
              <div className="row" key={b.file}>
                <div className="row__main">
                  <div className="row__label">{reasonLabel(b.reason)}</div>
                  <div className="row__sub">
                    {dateTime(b.createdAt)} · {bytes(b.bytes)} · {b.files} archivos{b.version ? ` · v${b.version}` : ''}
                  </div>
                </div>
                <div className="row__actions">
                  <button type="button" className="btn btn--small" disabled={busy} onClick={() => void restoreLocal(b)}>
                    <RotateCcw size={14} />
                    Restaurar
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--small"
                    aria-label="Borrar copia"
                    title="Borrar copia"
                    disabled={busy}
                    onClick={() => void deleteLocal(b)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">Aún no hay copias. Se crea una cada vez que cierras el juego.</div>
        )}
        <p className="hint">
          Se guardan las {state.settings.keepBackups} más recientes.{' '}
          <button type="button" className="link" onClick={() => void run(() => api.openFolder(id, 'backups'))}>
            Abrir carpeta de copias
          </button>
        </p>
      </section>

      <section className="section">
        <h3 className="section__title">
          En tu GitHub
          {cloudOn && (
            <button type="button" className="btn btn--small" disabled={busy || !hasSaves} onClick={() => void pushCloud()}>
              <CloudUpload size={15} />
              Subir ahora
            </button>
          )}
        </h3>
        {!cloudOn ? (
          <div className="card card--accent">
            <div className="status-line status-line--info">
              <Cloud size={18} />
              Guarda tus partidas en un repositorio privado de tu GitHub y llévatelas a otro PC.
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn--small" onClick={() => goTo('cloud')}>
                Configurar la nube
              </button>
            </div>
          </div>
        ) : (
          <>
            {verdict && <VerdictLine verdict={verdict} />}
            {cloudError && (
              <div className="status-line status-line--bad">
                <CircleAlert size={17} />
                {cloudError}
              </div>
            )}
            {cloud === null ? (
              <div className="empty">Consultando GitHub…</div>
            ) : cloud.length ? (
              <div className="card card--spaced">
                {cloud.map((s) => (
                  <div className="row" key={s.assetId}>
                    <div className="row__main">
                      <div className="row__label">{s.device}</div>
                      <div className="row__sub">
                        {dateTime(s.createdAt)} · {bytes(s.bytes)}
                        {s.version ? ` · v${s.version}` : ''}
                      </div>
                    </div>
                    <div className="row__actions">
                      <button type="button" className="btn btn--small" disabled={busy} onClick={() => void restoreCloud(s)}>
                        <CloudDownload size={14} />
                        Usar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              !cloudError && <div className="empty card--spaced">Todavía no has subido partidas de este juego.</div>
            )}
          </>
        )}
      </section>
    </>
  )
}

/* --------------------------------- ajustes --------------------------------- */

export function SettingsTab({ game }: { game: GameView }) {
  const { run, notify } = useApp()
  const id = game.entry.id
  const inst = game.installed
  const [rows, setRows] = useState<GameSettingRow[] | null>(null)
  const [advanced, setAdvanced] = useState(false)
  const [args, setArgs] = useState(inst?.launchArgs ?? '')

  const load = useCallback(() => {
    api.gameSettings(id).then(setRows, (err) => {
      setRows([])
      notify('error', errMsg(err))
    })
  }, [id, notify])

  useEffect(() => {
    load()
  }, [load])

  if (!inst) return null

  const change = async (row: GameSettingRow, choice: number) => {
    setRows((rs) => rs?.map((r) => (r.id === row.id ? { ...r, current: choice, raw: undefined } : r)) ?? rs)
    await run(() => api.setGameSetting(id, row.id, choice))
    load()
  }
  const pickExe = async () => {
    const p = await run(() => api.pickFile('Programa del juego', ['exe', 'bat', 'cmd']))
    if (p) await run(() => api.setExe(id, p))
  }
  const saveArgs = () => {
    const v = args.trim()
    if (v !== (inst.launchArgs ?? '')) void run(() => api.setLaunchArgs(id, v), 'Argumentos guardados.')
  }

  const hasAdvanced = !!rows?.some((r) => r.advanced)
  const shown = (rows ?? []).filter((r) => advanced || !r.advanced)
  let lastGroup: string | undefined

  return (
    <>
      <section className="section">
        <h3 className="section__title">
          Ajustes del juego
          {hasAdvanced && (
            <span className="adv">
              Avanzados
              <Toggle on={advanced} onChange={setAdvanced} label="Mostrar ajustes avanzados" />
            </span>
          )}
        </h3>
        {rows === null ? (
          <div className="empty">Cargando…</div>
        ) : !rows.length ? (
          <div className="empty">Esta recomp no trae ajustes que el launcher pueda cambiar. Puedes configurarla desde el propio juego.</div>
        ) : (
          <div className="card">
            {shown.map((r) => {
              const header = r.group && r.group !== lastGroup ? groupLabel(r.group) : null
              lastGroup = r.group
              return (
                <Fragment key={r.id}>
                  {header && <div className="setting-group">{header}</div>}
                  <div className={r.disabled ? 'row is-disabled' : 'row'}>
                    <div className="row__main">
                      <div className="row__label">{r.label}</div>
                      {r.help && <div className="row__sub">{r.help}</div>}
                      {r.current < 0 && r.raw && (
                        <div className="row__sub">
                          Valor actual: <span className="mono">{r.raw}</span>
                        </div>
                      )}
                    </div>
                    <Stepper choices={r.choices} index={r.current} disabled={r.disabled || game.running} onChange={(i) => void change(r, i)} label={r.label} />
                  </div>
                </Fragment>
              )
            })}
          </div>
        )}
        {game.running && <p className="hint">Cierra el juego para cambiar sus ajustes.</p>}
      </section>

      <section className="section">
        <h3 className="section__title">Arranque</h3>
        <div className="card">
          <div className="row">
            <div className="row__main">
              <div className="row__label">Programa</div>
              <div className="row__sub path">{inst.exeOverride ?? 'Automático'}</div>
            </div>
            <div className="row__actions">
              {inst.exeOverride && (
                <button type="button" className="btn btn--small btn--ghost" onClick={() => void run(() => api.setExe(id, null))}>
                  Automático
                </button>
              )}
              <button type="button" className="btn btn--small" onClick={() => void pickExe()}>
                Elegir…
              </button>
            </div>
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Argumentos extra</div>
              <div className="row__sub">Se añaden al final al abrir el juego.</div>
              <input
                className="input input--mono input--block"
                value={args}
                placeholder="Ninguno"
                spellCheck={false}
                onChange={(ev) => setArgs(ev.target.value)}
                onBlur={saveArgs}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter') ev.currentTarget.blur()
                }}
              />
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

/* -------------------------------- gestionar -------------------------------- */

const FOLDER_LABELS: Record<string, string> = {
  saves: 'Partidas',
  save: 'Partidas',
  mods: 'Mods',
  logs: 'Registros',
  log: 'Registros',
  screenshots: 'Capturas',
  config: 'Configuración',
  shaders: 'Shaders',
  cache: 'Caché',
  data: 'Datos',
  game: 'Datos del juego',
  build: 'Compilación',
  dlc: 'DLC',
  states: 'Estados de guardado',
  profiles: 'Perfiles',
  user: 'Datos de usuario',
  toolchain: 'Compilador'
}

/** Los grupos de ajustes suelen venir en inglés en el manifiesto del juego. */
const GROUP_LABELS: Record<string, string> = {
  display: 'Pantalla',
  graphics: 'Gráficos',
  video: 'Vídeo',
  audio: 'Sonido',
  sound: 'Sonido',
  controls: 'Controles',
  input: 'Controles',
  online: 'En línea',
  content: 'Contenido',
  general: 'General',
  language: 'Idioma',
  performance: 'Rendimiento',
  'frame rate': 'Fotogramas',
  framerate: 'Fotogramas',
  advanced: 'Avanzado',
  debug: 'Depuración',
  gameplay: 'Juego'
}

function groupLabel(g: string): string {
  return GROUP_LABELS[g.toLowerCase()] ?? g
}

function folderLabel(f: string): string {
  return FOLDER_LABELS[f.toLowerCase()] ?? f.charAt(0).toUpperCase() + f.slice(1)
}

export function ManageTab({ game, onVersions }: { game: GameView; onVersions: () => void }) {
  const { state, run, notify, confirm, install, openSetup, openAdopt, play, tasks } = useApp()
  const actions = useGameActions()
  const e = game.entry
  const inst = game.installed
  const latest = game.latest
  // En Linux: la versión para Linux del juego, o la de Windows con Proton.
  const linux = state.platform.os === 'linux'
  const variant = inst ? (inst.variant ?? 'native') : latest?.variant
  const menuName = linux ? 'el menú de aplicaciones' : 'el menú Inicio'
  const [needs, setNeeds] = useState<RLInput[] | undefined>(game.manifest?.inputs ?? game.previewInputs)
  const busy = !!tasks[e.id] || game.running

  useEffect(() => {
    if (inst || game.previewInputs) return
    let alive = true
    api.previewInputs(e.id).then(
      (r) => {
        if (alive) setNeeds(r)
      },
      () => undefined
    )
    return () => {
      alive = false
    }
  }, [e.id, inst, game.previewInputs])

  const reinstall = async () => {
    const c = await confirm({
      title: 'Volver a descargar',
      body: `Se descargará otra vez la versión ${latest?.version ?? ''} y se sobrescribirán los archivos del programa. Antes se hace una copia de tus partidas.`,
      confirmLabel: 'Descargar'
    })
    if (c.ok) await install(e.id)
  }
  const uninstall = () => actions.uninstall(game)
  const remove = () => actions.removeFromLibrary(game)
  const makeShortcut = async (where: ShortcutPlace) => {
    const r = await run(() => api.createShortcut(e.id, where))
    if (r) notify('success', `Acceso directo de ${e.name} ${r.replaced ? 'actualizado' : 'creado'} en ${where === 'desktop' ? 'el escritorio' : menuName}.`)
  }

  // Solo con paso de preparación: un manifiesto puede pedir ficheros sin él, y entonces no hay nada que preparar.
  const canPrepare = !!inst && !!game.manifest?.hasPrepare
  // Herramientas del propio juego: programas que abre (gestor de mods, configuración…) y carpetas que vacía.
  const tools = (game.manifest?.actions ?? []).filter((a) => a.run || a.clear)
  const clearFolder = async (a: RLAction) => {
    const path = await run(() => api.clearTarget(e.id, a.id))
    if (!path) return
    const c = await confirm({
      title: `${a.label}?`,
      body: `Se borrará lo que hay dentro de ${path}. El juego lo vuelve a crear cuando le hace falta.`,
      confirmLabel: 'Vaciar',
      danger: true
    })
    if (c.ok) await run(() => api.clearFolder(e.id, a.id), 'Carpeta vaciada.')
  }

  return (
    <>
      {e.description && <p className="sheet__desc">{e.description}</p>}
      {e.requires && (
        <div className="needs needs--flat">
          <Disc3 size={18} />
          <div>
            {e.requires}
            <small>Usa tu propia copia del juego. El launcher nunca la descarga.</small>
          </div>
        </div>
      )}
      {linux && variant === 'proton' && !state.platform.proton && (
        <div className="needs needs--flat">
          <Cpu size={18} />
          <div>
            Este juego va con su versión de Windows, y para abrirla hace falta Proton.
            <small>Instálalo desde Steam (en la biblioteca, «Herramientas») o pon GE-Proton, y búscalo en Ajustes.</small>
          </div>
        </div>
      )}
      {linux && e.linux?.note && (
        <div className="needs needs--flat">
          <Cpu size={18} />
          <div>
            En Linux
            <small>{e.linux.note}</small>
          </div>
        </div>
      )}

      <section className="section">
        <h3 className="section__title">Versión</h3>
        <div className="card">
          {inst && (
            <div className="row">
              <div className="row__main">
                <div className="row__label">
                  Instalada <span className="mono">{inst.version ?? '?'}</span> {inst.adopted && <span className="tag">Incorporada</span>}{' '}
                  {linux && <span className="tag">{variant === 'proton' ? 'De Windows, con Proton' : 'Para Linux'}</span>}
                </div>
                <div className="row__sub">
                  {inst.installedAt ? `Desde ${dateTime(inst.installedAt)}` : 'Fecha desconocida'}
                  {inst.tag ? ` · ${inst.tag}` : ''}
                </div>
              </div>
            </div>
          )}
          <div className="row">
            <div className="row__main">
              <div className="row__label">Última en {forgeName(e)} {latest && <span className="mono">{latest.version}</span>}</div>
              <div className="row__sub">
                {latest
                  ? `${ago(latest.publishedAt)}${
                      latest.asset
                        ? ` · ${latest.asset.name} · ${bytes(latest.asset.size)}${linux && !inst ? (latest.variant === 'proton' ? ' · de Windows, con Proton' : ' · para Linux') : ''}`
                        : linux
                          ? ' · sin descarga para Linux ni Windows'
                          : ' · sin descarga para Windows'
                    }`
                  : game.releaseChecked
                    ? linux
                      ? 'No hay versiones publicadas para Linux ni para Windows.'
                      : 'No hay versiones publicadas para Windows.'
                    : 'Consultando…'}
              </div>
            </div>
            {latest && (
              <div className="row__actions">
                <button type="button" className="btn btn--small btn--ghost" onClick={() => void run(() => api.openUrl(latest.htmlUrl))}>
                  <ExternalLink size={14} />
                  Novedades
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="btn-row">
          {!inst && latest?.asset && (
            <button type="button" className="btn btn--small" disabled={busy} onClick={() => void install(e.id)}>
              <Download size={15} />
              Instalar
            </button>
          )}
          {!inst && (
            <button type="button" className="btn btn--small" disabled={busy} onClick={() => openAdopt(e.id)}>
              <FolderInput size={15} />
              Ya lo tengo en otra carpeta
            </button>
          )}
          {inst && game.status === 'update-available' && (
            <button type="button" className="btn btn--small btn--update" disabled={busy} onClick={() => void install(e.id)}>
              <CircleArrowUp size={15} />
              Actualizar a {latest?.version}
            </button>
          )}
          {inst && !inst.adopted && latest?.asset && game.status !== 'update-available' && (
            <button type="button" className="btn btn--small" disabled={busy} onClick={() => void reinstall()}>
              <RefreshCw size={15} />
              Volver a descargar
            </button>
          )}
          {canPrepare && (
            <button type="button" className="btn btn--small" disabled={busy} onClick={() => openSetup(e.id)}>
              <Sparkles size={15} />
              Preparar de nuevo
            </button>
          )}
          <button type="button" className="btn btn--small btn--ghost" onClick={onVersions}>
            <History size={15} />
            Todas las versiones
          </button>
        </div>
      </section>

      {inst && (
        <section className="section">
          <h3 className="section__title">Carpetas</h3>
          <div className="card">
            <div className="row">
              <div className="row__main">
                <div className="row__label">Juego</div>
                <div className="path">{inst.installDir}</div>
              </div>
              <button type="button" className="btn btn--small" onClick={() => void run(() => api.openFolder(e.id, 'install'))}>
                <FolderOpen size={14} />
                Abrir
              </button>
            </div>
            {game.manifest?.folders.map((f) => (
              <div className="row" key={f}>
                <div className="row__main">
                  <div className="row__label">{folderLabel(f)}</div>
                </div>
                <button type="button" className="btn btn--small" onClick={() => void run(() => api.openFolder(e.id, f))}>
                  <FolderOpen size={14} />
                  Abrir
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {inst && (
        <section className="section">
          <h3 className="section__title">Acceso directo</h3>
          <div className="card">
            <div className="row">
              <div className="row__main">
                <div className="row__label">Abrir el juego con doble clic</div>
                <div className="row__sub">Abre el launcher y el juego a la vez, así se guardan tus partidas al salir.</div>
              </div>
              <div className="row__actions">
                <button type="button" className="btn btn--small" onClick={() => void makeShortcut('desktop')}>
                  <MonitorDown size={14} />
                  En el escritorio
                </button>
                <button type="button" className="btn btn--small" onClick={() => void makeShortcut('start')}>
                  <LayoutGrid size={14} />
                  {linux ? 'En el menú de aplicaciones' : 'En el menú Inicio'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {inst && tools.length > 0 && (
        <section className="section">
          <h3 className="section__title">Herramientas del juego</h3>
          <div className="card">
            {tools.map((a) => (
              <div className="row" key={a.id}>
                <div className="row__main">
                  <div className="row__label">{a.label}</div>
                  {a.help && <div className="row__sub">{a.help}</div>}
                </div>
                {a.run ? (
                  <button type="button" className="btn btn--small" disabled={busy || needsSetup(game)} onClick={() => void play(e.id, undefined, a.id)}>
                    <Wrench size={14} />
                    Abrir
                  </button>
                ) : (
                  <button type="button" className="btn btn--small" disabled={busy} onClick={() => void clearFolder(a)}>
                    <Trash2 size={14} />
                    Vaciar
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {!inst && needs && needs.length > 0 && (
        <section className="section">
          <h3 className="section__title">Qué te pedirá al prepararlo</h3>
          <div className="card">
            {needs.map((n) => (
              <div className="row" key={n.id}>
                <div className="row__main">
                  <div className="row__label">
                    {n.label ?? n.id} {n.optional && <span className="tag">Opcional</span>}
                  </div>
                  {n.help && <div className="row__sub">{n.help}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <h3 className="section__title">Enlaces</h3>
        <div className="btn-row btn-row--flush">
          <button type="button" className="btn btn--small" onClick={() => void run(() => api.openUrl(repoUrl(e)))}>
            <ExternalLink size={14} />
            Proyecto en {forgeName(e)}
          </button>
          {e.links?.map((l) => (
            <button key={l.url} type="button" className="btn btn--small" onClick={() => void run(() => api.openUrl(l.url))}>
              <ExternalLink size={14} />
              {l.label}
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <h3 className="section__title">Quitar</h3>
        <div className="btn-row btn-row--flush">
          {inst ? (
            <button type="button" className="btn btn--small btn--danger" disabled={busy} onClick={() => void uninstall()}>
              <Trash2 size={15} />
              Desinstalar
            </button>
          ) : (
            <button type="button" className="btn btn--small btn--danger" onClick={() => void remove()}>
              <Trash2 size={15} />
              Quitar de la biblioteca
            </button>
          )}
        </div>
      </section>
    </>
  )
}
