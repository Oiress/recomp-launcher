// La nube de partidas en la app: el apartado de Ajustes (iniciar sesión con GitHub, el repositorio, el
// permiso de archivos y el acceso a Android/data), «Tu partida» en la ficha de cada juego (si está a salvo
// en tu GitHub y si la comparte con el PC), y la pregunta de antes de jugar cuando GitHub tiene una
// partida más reciente.
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import type { AndroidEntry } from '@shared/android'
import { versionGap, versionGapText } from '@shared/savesync'
import { bytes, dateTime } from '@renderer/lib/format'
import { Dialog, Icon, Spinner, type IconName } from '../components/ui'
import { allEntries, getState, isInstalled, toast, useApp, type CloudSnapshot, type State, type SyncInfo } from '../lib/app'
import { play, refreshDevice, setSettings } from '../lib/actions'
import {
  backupAll,
  beforeSharing,
  checkRepo,
  checkSync,
  cloudAvailable,
  ensurePrivileged,
  fromThisDevice,
  groupsOf,
  installUrl,
  leaveCopy,
  listCloud,
  localBackups,
  logout,
  needsPrivileged,
  noteSession,
  pcGroup,
  restoreBackup,
  restoreSaves,
  startLogin,
  unreachableSaves,
  uploadSaves,
  waitLogin,
  type DeviceLogin,
  type LocalBackup,
  type SaveGroup
} from '../lib/cloud'
import { errorText, openUrl, RecompNative, type PairingStep } from '../lib/native'
import { navigate } from '../lib/nav'
import { placeText, Section } from './Game'
import { Card, Toggle } from './Settings'

function goToSettings(): void {
  navigate('settings')
}

async function askStorage(): Promise<boolean> {
  try {
    const { granted } = await RecompNative.requestStorageAccess()
    await refreshDevice()
    if (!granted) toast('Sin ese permiso, el launcher no puede leer las partidas de los juegos.')
    return granted
  } catch (e) {
    toast(errorText(e))
    return false
  }
}

/* -------------------------------- Ajustes -------------------------------- */

export function CloudCard() {
  const s = useApp()
  const c = s.cloud
  const [login, setLogin] = useState<DeviceLogin | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const stopped = useRef(false)

  useEffect(() => {
    stopped.current = false
    // Al abrir Ajustes, se vuelve a mirar el repositorio si hace rato.
    if (c.login && (!c.checkedAt || Date.now() - c.checkedAt > 10 * 60_000)) void checkRepo().catch(() => {})
    return () => {
      stopped.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!cloudAvailable()) {
    return (
      <Card icon="cloud" title="Partidas en la nube">
        <p>Esta versión aún no trae el inicio de sesión con GitHub para compartir tus partidas con el PC.</p>
      </Card>
    )
  }

  const begin = async () => {
    setError('')
    stopped.current = false
    try {
      const d = await startLogin()
      setLogin(d)
      void navigator.clipboard?.writeText(d.userCode).catch(() => {})
      await waitLogin(d, () => stopped.current)
      if (!stopped.current) toast('Sesión iniciada con GitHub.')
    } catch (e) {
      setError(errorText(e))
    } finally {
      setLogin(null)
    }
  }

  const recheck = async () => {
    setBusy(true)
    try {
      await checkRepo()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const shared = s.curated.filter((e) => e.crossSave).length

  return (
    <Card icon="cloud" title="Partidas en la nube">
      {!c.login && !login && (
        <>
          <p>
            La misma nube que el launcher de PC: un repositorio privado de tu GitHub. Guarda ahí las partidas de tus juegos, y en los que
            comparten partida con el PC ({shared} del catálogo), sigues en el móvil la que dejaste allí, y al revés.
          </p>
          <p className="fine">
            Inicias sesión en la web de GitHub con un código, sin escribir tu contraseña aquí. La app de GitHub del launcher solo puede tocar el
            repositorio al que le des acceso.
          </p>
          <div className="buttons">
            <button type="button" className="btn btn--primary" onClick={() => void begin()}>
              <Icon name="github" /> Iniciar sesión con GitHub
            </button>
          </div>
        </>
      )}

      {login && (
        <div className="cloud-login">
          <p>Abre GitHub y escribe este código:</p>
          <div className="cloud-login__code" aria-label={`Código ${login.userCode.split('').join(' ')}`}>
            {login.userCode}
          </div>
          <p className="fine">Te espero aquí. El código caduca en {Math.max(1, Math.round((login.expiresAt - Date.now()) / 60_000))} minutos.</p>
          <div className="buttons">
            <button type="button" className="btn btn--primary" data-autofocus onClick={() => openUrl(login.verificationUri)}>
              <Icon name="external" /> Abrir GitHub
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                stopped.current = true
                setLogin(null)
              }}
            >
              <Icon name="close" /> Cancelar
            </button>
          </div>
        </div>
      )}

      {c.login && (
        <>
          <p className="ok">
            <Icon name="check" size={18} />
            <span>
              Sesión iniciada como <b>@{c.login}</b>. Va cifrada en este móvil y solo se manda a GitHub.
            </span>
          </p>
          <RepoState onRecheck={() => void recheck()} busy={busy} />
          <StorageState granted={!!s.device?.storage} />
          <Toggle
            label="Mirar la nube antes de jugar"
            hint="Si en GitHub hay una partida más reciente (de tu PC, o de antes de reinstalar el juego), te pregunta cuál usar."
            on={s.settings.cloudCheck}
            onChange={(v) => setSettings({ cloudCheck: v })}
          />
          <Toggle
            label="Subir las partidas solas"
            hint="Al volver de un juego y al abrir la app: las de todos tus juegos que hayan cambiado."
            on={s.settings.cloudAuto}
            onChange={(v) => setSettings({ cloudAuto: v })}
          />
          <label className="fieldrow">
            <span>Nombre de este móvil en las copias</span>
            <input
              className="field"
              type="text"
              placeholder={s.device?.model ?? 'Android'}
              defaultValue={s.settings.deviceName ?? ''}
              maxLength={40}
              onBlur={(e) => setSettings({ deviceName: e.target.value.trim() || undefined })}
              autoComplete="off"
            />
          </label>
          <div className="buttons">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() =>
                void logout().then(() => toast('Sesión cerrada en este móvil. En GitHub la puedes quitar en Ajustes → Aplicaciones.'))
              }
            >
              <Icon name="close" /> Cerrar sesión
            </button>
          </div>
        </>
      )}
      {error && <p className="error">{error}</p>}
    </Card>
  )
}

function RepoState({ onRecheck, busy }: { onRecheck: () => void; busy: boolean }) {
  const c = useApp().cloud
  const again = (
    <button type="button" className="btn btn--ghost" onClick={onRecheck} disabled={busy}>
      {busy ? <Spinner /> : <Icon name="refresh" />} Volver a mirar
    </button>
  )
  if (c.status === 'ok')
    return (
      <p className="ok">
        <Icon name="check" size={18} />
        <span>
          Tus partidas van a <b>{c.repo}</b>, privado.
        </span>
      </p>
    )
  if (c.status === 'public')
    return (
      <>
        <p className="error">{c.repo} es público: hazlo privado en GitHub para guardar ahí tus partidas.</p>
        <div className="buttons">
          <button type="button" className="btn btn--ghost" onClick={() => openUrl(`https://github.com/${c.repo}/settings`)}>
            <Icon name="external" /> Abrirlo en GitHub
          </button>
          {again}
        </div>
      </>
    )
  if (c.status === 'no-repo')
    return (
      <>
        <p>
          La app de GitHub del launcher no llega a <b>{c.repo}</b>. Si aún no lo tienes, créalo desde el launcher del PC (Nube). Luego dale
          acceso a ese repositorio, y solo a ese.
        </p>
        <div className="buttons">
          <button type="button" className="btn btn--primary" onClick={() => openUrl(installUrl())}>
            <Icon name="external" /> Dar acceso en GitHub
          </button>
          {again}
        </div>
      </>
    )
  return (
    <>
      {c.message && <p className="error">{c.message}</p>}
      <div className="buttons">{again}</div>
    </>
  )
}

function StorageState({ granted }: { granted: boolean }) {
  if (granted)
    return (
      <p className="ok">
        <Icon name="check" size={18} /> Puede leer y escribir las partidas de los juegos.
      </p>
    )
  return (
    <>
      <p>
        Para leer y escribir las partidas de los juegos, Android pide «Acceso a todos los archivos». El launcher solo toca las carpetas de
        partidas que dice el catálogo.
      </p>
      <div className="buttons">
        <button type="button" className="btn btn--primary" onClick={() => void askStorage()}>
          <Icon name="folder" /> Dar permiso
        </button>
      </div>
    </>
  )
}

/* ------------------------------ en la ficha ------------------------------ */

function snapLine(x: CloudSnapshot): string {
  return `${x.device} · ${dateTime(x.createdAt)} · ${bytes(x.bytes)}${x.version ? ` · v${x.version}` : ''}`
}

/** El color de cada estado: verde (a salvo), ámbar (falta subir), azul (hay otra en GitHub), rojo (no hay copia), gris. */
export type Tone = 'ok' | 'warn' | 'cloud' | 'bad' | 'idle'

export interface Verdict {
  tone: Tone
  label: string
  sub: string
  busy?: boolean
  /** Otro icono que el de su color: «⚠ Sí» cuando comparte la partida, pero algo lo impide. */
  icon?: IconName
  /** Que se borre la del móvil no pierde nada: está en GitHub, o no hay ninguna. */
  safe?: boolean
}

export const UPLOADING: Verdict = { tone: 'idle', label: 'Subiendo…', sub: 'A tu GitHub privado', busy: true }
export const LOOKING: Verdict = { tone: 'idle', label: 'Mirando…', sub: 'Comparando con tu GitHub', busy: true }

function newest(list: (CloudSnapshot | undefined)[]): CloudSnapshot | undefined {
  return list.filter((x): x is CloudSnapshot => !!x).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0]
}

export const cloudReady = (s: State): boolean => cloudAvailable() && !!s.cloud.login && s.cloud.status === 'ok'

/** Si la partida del móvil está a salvo en tu GitHub (todas sus partes). */
export function githubVerdict(s: State, entry: AndroidEntry): Verdict {
  const groups = groupsOf(entry)
  if (!groups.length)
    return entry.saves?.length
      ? { tone: 'bad', label: 'No se puede', sub: 'Guarda en sus datos privados: Android no deja copiarlos' }
      : { tone: 'idle', label: 'No se sabe', sub: 'El catálogo no dice dónde guarda' }
  if (!cloudAvailable()) return { tone: 'idle', label: 'Aún no', sub: 'Esta versión no trae la nube' }
  if (!s.cloud.login) return { tone: 'bad', label: 'Sin copia', sub: 'Inicia sesión con GitHub en Ajustes' }
  if (s.cloud.status !== 'ok')
    return { tone: 'bad', label: 'Sin copia', sub: s.cloud.status === 'public' ? 'Tu repositorio de partidas es público' : 'Falta el acceso a tu repositorio' }
  const infos = groups.map((g) => s.sync[g.key])
  const busy = infos.find((i) => i?.busy)?.busy
  if (busy === 'upload') return UPLOADING
  if (busy === 'restore') return { tone: 'idle', label: 'Poniéndola…', sub: 'La de ahora se guarda antes', busy: true }
  if (infos.some((i) => !i || i.busy || i.kind === 'no-cloud')) return LOOKING
  const all = infos as SyncInfo[]
  if (all.some((i) => i.kind === 'no-access')) return { tone: 'bad', label: 'Sin copia', sub: 'Falta el acceso a Android/data' }
  if (all.some((i) => i.kind === 'no-storage')) return { tone: 'bad', label: 'Sin copia', sub: 'Falta el permiso de archivos' }
  const err = all.find((i) => i.kind === 'error')
  if (err) return { tone: 'bad', label: 'Sin comprobar', sub: err.message ?? 'No se ha podido mirar' }
  const latest = newest(all.map((i) => i.latest))
  if (all.some((i) => i.kind === 'local-newer' || i.kind === 'conflict'))
    return { tone: 'warn', label: 'Sin subir', sub: latest ? 'Ha cambiado desde la última copia' : 'Aún no tiene ninguna copia' }
  const none = all.every((i) => !i.local?.files)
  // Banjo o Unleashed: si no está donde llega el launcher, puede estar en sus datos privados.
  const unseen = none && unreachableSaves(entry).some((p) => p.startsWith('{internal}'))
  if (!latest) return { tone: 'idle', label: 'Sin partida', sub: unseen ? 'Si la hay, está en sus datos privados' : 'Aún no hay nada que guardar', safe: !unseen }
  if (none) return { tone: 'cloud', label: 'En GitHub', sub: 'El móvil no la tiene: puedes ponerla', safe: !unseen }
  return { tone: 'ok', label: 'A salvo', sub: `Última copia: ${dateTime(latest.createdAt)}`, safe: true }
}

/** Si comparte la partida con el launcher de PC, y cómo va. */
export function crossVerdict(s: State, entry: AndroidEntry): Verdict {
  const g = pcGroup(entry)
  if (!g) return { tone: 'idle', label: 'No', sub: entry.crossSave ? 'Su partida no se puede compartir' : 'Solo en este móvil' }
  if (!cloudAvailable()) return { tone: 'idle', label: 'Sí', sub: 'Llegará con la nube' }
  if (!cloudReady(s)) return { tone: 'idle', label: 'Sí', sub: 'Inicia sesión con GitHub para usarlo' }
  const i = s.sync[g.key]
  if (!i || i.busy || i.kind === 'no-cloud') return { tone: 'ok', label: 'Sí', sub: 'Con el launcher de PC', busy: true }
  switch (i.kind) {
    case 'in-sync':
      // La última copia es la del móvil: el PC aún no la ha puesto, pero ya puede.
      if (!i.latest) return { tone: 'ok', label: 'Sí', sub: 'Con el launcher de PC' }
      return { tone: 'ok', label: 'Sí', sub: fromThisDevice(i.latest) ? 'El PC ya puede usarla' : 'Al día con el PC' }
    case 'cloud-newer':
      return { tone: 'cloud', label: 'Sí', sub: `Hay una más nueva (${i.latest?.device ?? 'otro equipo'})` }
    case 'local-newer':
      return { tone: 'warn', label: 'Sí', sub: 'El PC aún no tiene la del móvil' }
    case 'conflict':
      return { tone: 'warn', label: 'Sí', sub: 'Ha cambiado aquí y en el PC' }
    case 'no-storage':
      return { tone: 'bad', label: 'Sí', sub: 'Falta el permiso de archivos', icon: 'alert' }
    case 'no-access':
      return { tone: 'bad', label: 'Sí', sub: 'Falta el acceso a Android/data', icon: 'alert' }
    default:
      return { tone: 'bad', label: 'Sí', sub: i.message ?? 'No se ha podido mirar', icon: 'alert' }
  }
}

export const TONE_ICON: Record<Tone, IconName> = { ok: 'check', warn: 'alert', cloud: 'download', bad: 'close', idle: 'info' }

export function Tile({ icon, title, v }: { icon: IconName; title: string; v: Verdict }) {
  return (
    <div className={`savetile savetile--${v.tone}`}>
      <span className="savetile__icon">
        <Icon name={icon} size={20} />
      </span>
      <span className="savetile__text">
        <small>{title}</small>
        <b>
          {v.busy ? <Spinner /> : <Icon name={v.icon ?? TONE_ICON[v.tone]} size={16} />}
          <span className="savetile__label">{v.label}</span>
        </b>
        <span className="savetile__sub">{v.sub}</span>
      </span>
    </div>
  )
}

/** Lo que dice cada parte de la partida, en una línea. */
function partText(info: SyncInfo | undefined): { tone: Tone; text: string } {
  if (!info || info.busy || info.kind === 'no-cloud')
    return { tone: 'idle', text: info?.busy === 'upload' ? 'Subiendo…' : info?.busy === 'restore' ? 'Poniendo la partida…' : 'Mirando…' }
  const at = info.latest ? `${info.latest.device}, ${dateTime(info.latest.createdAt)}` : ''
  switch (info.kind) {
    case 'in-sync':
      return info.latest ? { tone: 'ok', text: `En GitHub y al día (${at}).` } : { tone: 'idle', text: 'Aún no hay partida, ni aquí ni en GitHub.' }
    case 'local-newer':
      return { tone: 'warn', text: info.latest ? `Ha cambiado desde la última copia (${at}).` : 'Aún no tiene ninguna copia en GitHub.' }
    case 'cloud-newer':
      return { tone: 'cloud', text: info.local?.files ? `Hay una más nueva en GitHub (${at}).` : `El móvil no la tiene, y en GitHub hay una (${at}).` }
    case 'conflict':
      return { tone: 'warn', text: `Ha cambiado aquí y en GitHub (${at}). Elige con cuál sigues: la otra no se pierde.` }
    case 'no-storage':
      return { tone: 'bad', text: 'Falta el permiso «Acceso a todos los archivos».' }
    case 'no-access':
      return { tone: 'bad', text: 'Está en Android/data: falta poner en marcha el acceso con la depuración inalámbrica.' }
    default:
      return { tone: 'bad', text: info.message ?? 'No se ha podido mirar.' }
  }
}

/**
 * «Tu partida»: si está a salvo en tu GitHub y si la comparte con el PC, bien a la vista, con lo que haga
 * falta para arreglarlo, subirla o volver a una copia. En la ficha táctil y en la pestaña del modo Deck.
 */
export function SaveCard({ entry }: { entry: AndroidEntry }) {
  const s = useApp()
  const groups = useMemo(() => groupsOf(entry), [entry])
  const ready = cloudReady(s)
  const gh = githubVerdict(s, entry)
  const cross = crossVerdict(s, entry)
  const infos = groups.map((g) => s.sync[g.key])
  const busy = infos.some((i) => i?.busy)
  const data = needsPrivileged(entry)
  const [list, setList] = useState<{ group: SaveGroup; cloud: CloudSnapshot[]; local: LocalBackup[] }[] | null>(null)
  const [confirm, setConfirm] = useState<{ group: SaveGroup; snap?: CloudSnapshot; backup?: LocalBackup; picked?: boolean } | null>(null)

  const check = async () => {
    if (data) await ensurePrivileged()
    await Promise.all(groups.map((g) => checkSync(entry, g)))
  }

  useEffect(() => {
    if (ready && groups.length) void check()
    // Al abrir la ficha, y cuando cambia lo que deja leer la partida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.id, ready, s.device?.storage, s.privileged?.running])

  const showList = async () => {
    try {
      setList(await Promise.all(groups.map(async (group) => ({ group, cloud: await listCloud(entry, group), local: await localBackups(entry, group) }))))
    } catch (e) {
      toast(errorText(e))
    }
  }

  const upload = async () => {
    try {
      let n = 0
      for (const g of groups) if (await uploadSaves(entry, 'manual', g)) n++
      toast(n ? 'Partida subida a tu GitHub privado.' : 'No hay partida en el móvil que subir.')
      void check()
      if (list) void showList()
    } catch (e) {
      toast(errorText(e))
    }
  }

  const doRestore = async (c: NonNullable<typeof confirm>) => {
    setConfirm(null)
    try {
      if (c.snap) await restoreSaves(entry, c.snap, c.group, c.picked)
      else if (c.backup) await restoreBackup(entry, c.backup, c.group)
      toast('Partida puesta en el móvil. La de antes está guardada en el móvil.')
      if (list) void showList()
    } catch (e) {
      toast(errorText(e))
    }
  }

  const newer = groups.flatMap((g, i) => {
    const info = infos[i]
    return (info?.kind === 'cloud-newer' || info?.kind === 'conflict') && info.latest ? [{ group: g, snap: info.latest }] : []
  })
  const pending = infos.some((i) => i?.kind === 'local-newer' || i?.kind === 'conflict')
  const hasLocal = infos.some((i) => !!i?.local?.files)
  const noStorage = infos.some((i) => i?.kind === 'no-storage')
  const noAccess = infos.some((i) => i?.kind === 'no-access')
  const cannot = unreachableSaves(entry)
  const lost = (entry.saves ?? []).some((p) => p.includes('{internal}') || p.includes('{data}'))

  return (
    <Section icon="save" title="Tu partida" className={`savecard savecard--${gh.tone}`}>
      <div className="savecard__tiles">
        <Tile icon="github" title="En GitHub" v={gh} />
        <Tile icon="monitor" title="Cross-save con el PC" v={cross} />
      </div>

      {entry.crossSave?.note && (
        <div className="note note--warn">
          <Icon name="alert" />
          <p>{entry.crossSave.note}</p>
        </div>
      )}

      {groups.length > 0 && (
        <ul className="saveparts">
          {groups.map((g, i) => {
            const t = ready ? partText(infos[i]) : null
            return (
              <li key={g.key}>
                <b>{g.kind === 'pc' ? 'Compartida con el PC' : groups.length > 1 ? 'Solo del móvil' : 'Del móvil'}</b>
                {t && <span className={`saveparts__state saveparts__state--${t.tone}`}>{t.text}</span>}
                <span className="saveparts__paths">
                  {g.entries.map((m) => (
                    <code key={m.index}>{placeText(m.path, entry.package)}</code>
                  ))}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {cannot.length > 0 && (
        <p className="fine">
          {groups.length ? 'No se puede copiar' : 'Guarda en'}:{' '}
          {cannot.map((p, i) => (
            <span key={p}>
              {i ? ', ' : ''}
              <code>{placeText(p, entry.package)}</code>
            </span>
          ))}
          . {groups.length ? 'Android no deja a otras apps leer sus datos privados.' : 'Android no deja a otras apps leer esos datos: si el juego exporta la partida, guárdala tú.'}
        </p>
      )}

      {groups.length > 0 &&
        (!cloudAvailable() ? (
          <p className="fine">Esta versión aún no trae el inicio de sesión con GitHub.</p>
        ) : !ready ? (
          <>
            <p className="fine">
              {s.cloud.login ? 'Falta darle a la app acceso a tu repositorio de partidas.' : 'Inicia sesión con GitHub para guardar tus partidas en tu repositorio privado.'}
            </p>
            <div className="buttons">
              <button type="button" className="btn btn--primary" onClick={goToSettings}>
                <Icon name="gear" /> Ir a Ajustes
              </button>
            </div>
          </>
        ) : (
          <>
            {noAccess && <AccessFix onReady={() => void check()} />}
            {noStorage && (
              <div className="buttons">
                <button type="button" className="btn btn--primary" onClick={() => void askStorage().then((ok) => (ok ? check() : null))}>
                  <Icon name="folder" /> Dar permiso de archivos
                </button>
              </div>
            )}
            <div className="buttons">
              {newer.length > 0 && (
                <button type="button" className="btn btn--primary" disabled={busy} onClick={() => setConfirm(newer[0])}>
                  <Icon name="download" /> Usar la de GitHub
                </button>
              )}
              <button type="button" className={pending ? 'btn btn--primary' : 'btn btn--ghost'} disabled={busy || !hasLocal} onClick={() => void upload()}>
                <Icon name="cloud" /> Subir ahora
              </button>
              <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void check()}>
                <Icon name="refresh" /> Comprobar
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => void showList()}>
                <Icon name="box" /> Copias
              </button>
            </div>
          </>
        ))}

      {list && (
        <div className="cloud-list">
          {list.map(({ group, cloud, local }) => (
            <div key={group.key}>
              <h3>{list.length > 1 ? `${group.kind === 'pc' ? 'Compartida con el PC' : 'Solo del móvil'}: en GitHub` : 'En GitHub'}</h3>
              {cloud.length ? (
                <ul className="rows">
                  {cloud.map((x) => (
                    <li key={x.assetId}>
                      <button type="button" className="row" onClick={() => setConfirm({ group, snap: x, picked: true })}>
                        <span className="row__text">
                          <span className="row__name">{x.device}</span>
                          <span className="row__sub">{snapLine(x)}</span>
                        </span>
                        <Icon name="download" size={18} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="fine">Aún no hay copias en GitHub.</p>
              )}
              <h3>{list.length > 1 ? `${group.kind === 'pc' ? 'Compartida con el PC' : 'Solo del móvil'}: en el móvil` : 'En el móvil'}</h3>
              {local.length ? (
                <ul className="rows">
                  {local.map((b) => (
                    <li key={b.path}>
                      <button type="button" className="row" onClick={() => setConfirm({ group, backup: b })}>
                        <span className="row__text">
                          <span className="row__name">Antes de restaurar</span>
                          <span className="row__sub">
                            {dateTime(new Date(b.mtime).toISOString())} · {bytes(b.size)}
                          </span>
                        </span>
                        <Icon name="refresh" size={18} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="fine">Ninguna todavía: se guarda una cada vez que pones otra partida encima.</p>
              )}
            </div>
          ))}
        </div>
      )}

      {lost && <p className="fine">Lo que está en Android/data y en sus datos privados se borra al desinstalar el juego.</p>}

      {confirm && (
        <Dialog
          title={confirm.snap ? '¿Usar esta partida?' : '¿Volver a esta partida?'}
          onClose={() => setConfirm(null)}
          actions={
            <>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirm(null)}>
                Cancelar
              </button>
              <button type="button" className="btn btn--primary" data-autofocus onClick={() => void doRestore(confirm)}>
                Usarla
              </button>
            </>
          }
        >
          <p>{confirm.snap ? snapLine(confirm.snap) : confirm.backup ? `Copia del móvil del ${dateTime(new Date(confirm.backup.mtime).toISOString())}` : ''}</p>
          <GapNote entry={entry} group={confirm.group} version={confirm.snap?.version} />
          {(confirm.picked || confirm.backup) && beforeSharing(entry, confirm.group) && (
            <p>Si es de antes de compartir el juego con el PC, pone también la partida principal.</p>
          )}
          <p className="fine">La partida de ahora se guarda antes en el móvil, por si quieres volver a ella. Cierra el juego antes, si lo tienes abierto.</p>
        </Dialog>
      )}
    </Section>
  )
}

/** Si la copia es de otra versión que la instalada, el aviso (no si el port numera a su manera). */
function gapText(entry: AndroidEntry, group: SaveGroup, version: string | undefined): string | null {
  if ((group.kind === 'pc' && entry.crossSave?.versions === 'own') || !entry.package) return null
  const g = versionGap(version, getState().packages[entry.package]?.versionName)
  return g ? versionGapText(g) : null
}

function GapNote({ entry, group, version }: { entry: AndroidEntry; group: SaveGroup; version: string | undefined }) {
  const text = gapText(entry, group, version)
  return text ? (
    <div className="note note--warn">
      <Icon name="alert" />
      <p>{text}</p>
    </div>
  ) : null
}

/* ------------------------- el acceso a Android/data ------------------------- */

const STEP_TEXT: Record<PairingStep, string> = {
  searching: 'Esperando el código: en «Depuración inalámbrica», pulsa «Vincular dispositivo con código de vinculación».',
  found: 'Escribe el código de 6 cifras en el aviso del launcher.',
  pairing: 'Emparejando…',
  retry: 'El código no era ese. Vuelve a escribirlo en el aviso.',
  paired: 'Emparejado.',
  ready: 'Listo: el launcher ya llega a las partidas de Android/data.',
  timeout: 'Se acabó el tiempo. Vuelve a pulsar «Emparejar».',
  cancelled: 'Cancelado.'
}

async function pair(): Promise<void> {
  try {
    await RecompNative.privilegedPair()
    await ensurePrivileged(false)
  } catch (e) {
    toast(errorText(e))
  }
}

async function startAccess(): Promise<boolean> {
  try {
    await RecompNative.privilegedStart()
    await ensurePrivileged(false)
    return true
  } catch (e) {
    await ensurePrivileged(false)
    toast(errorText(e))
    return false
  }
}

function openDeveloper(): void {
  void RecompNative.openDeveloperSettings().then(
    (r) => {
      if (r.opened === 'device-info') toast('Pulsa siete veces «Número de compilación» para activar las opciones de desarrollador.')
    },
    (e: unknown) => toast(errorText(e))
  )
}

/** En la ficha: lo que falta para llegar a Android/data, con el botón que lo arregla. */
function AccessFix({ onReady }: { onReady: () => void }) {
  const st = useApp().privileged
  if (!st || !st.supported)
    return <p className="fine">Tu versión de Android no deja al launcher llegar a Android/data (hace falta Android 11 o más nuevo).</p>
  if (!st.paired)
    return (
      <div className="buttons">
        <button type="button" className="btn btn--primary" onClick={goToSettings}>
          <Icon name="key" /> Configurar el acceso
        </button>
      </div>
    )
  if (!st.wireless)
    return (
      <>
        <p className="fine">Enciende la depuración inalámbrica (opciones de desarrollador) y vuelve aquí.</p>
        <div className="buttons">
          <button type="button" className="btn btn--primary" onClick={openDeveloper}>
            <Icon name="gear" /> Abrir opciones de desarrollador
          </button>
        </div>
      </>
    )
  return (
    <div className="buttons">
      <button type="button" className="btn btn--primary" onClick={() => void startAccess().then((ok) => ok && onReady())}>
        <Icon name="play" /> Poner en marcha el acceso
      </button>
    </div>
  )
}

/** Ajustes: llegar a las partidas de Android/data con la depuración inalámbrica, como Shizuku pero sin instalar nada. */
export function AccessCard() {
  const s = useApp()
  const st = s.privileged
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void ensurePrivileged(false)
  }, [])

  if (!st?.needed) return null
  const games = allEntries(s).filter((e) => isInstalled(s, e) && needsPrivileged(e))
  const all = allEntries(s).filter(needsPrivileged).length
  const run = (f: () => Promise<unknown>) => {
    setBusy(true)
    void f().finally(() => setBusy(false))
  }
  const step = st.pairing && st.pairing !== 'ready' && st.pairing !== 'paired' ? st.pairing : null

  return (
    <Card icon="key" title="Partidas de Android/data">
      <p>
        {all} juegos del catálogo guardan la partida en Android/data, donde Android no deja entrar a otras apps. El launcher llega con la
        depuración inalámbrica: lo emparejas una vez con un código y un pequeño servicio copia solo sus carpetas de partidas.
      </p>
      {games.length > 0 && (
        <p className="fine">
          Instalados: {games.map((e) => e.name).join(', ')}.
        </p>
      )}
      {!st.supported ? (
        <p className="error">Tu versión de Android no lo deja: hace falta Android 11 o más nuevo.</p>
      ) : (
        <>
          <ul className="checks">
            <li className={st.paired ? 'is-ok' : ''}>
              <Icon name={st.paired ? 'check' : 'info'} size={18} /> {st.paired ? 'Emparejado con este móvil' : 'Sin emparejar'}
            </li>
            <li className={st.running ? 'is-ok' : ''}>
              <Icon name={st.running ? 'check' : 'info'} size={18} />{' '}
              {st.running ? 'En marcha hasta que reinicies el móvil' : st.paired ? 'Parado' : 'El servicio arranca al emparejar'}
            </li>
            <li className={st.wireless ? 'is-ok' : ''}>
              <Icon name={st.wireless ? 'check' : 'info'} size={18} />{' '}
              {st.wireless ? 'Depuración inalámbrica encendida' : st.developer ? 'Depuración inalámbrica apagada' : 'Opciones de desarrollador desactivadas'}
            </li>
          </ul>

          {step && <p className={step === 'retry' || step === 'timeout' ? 'error' : 'sync sync--cloud'}>{step === 'retry' && st.message ? st.message : STEP_TEXT[step]}</p>}

          {!st.paired && (
            <ol className="steps">
              {!st.developer && <li>Activa las opciones de desarrollador: en Información del teléfono, pulsa siete veces «Número de compilación».</li>}
              <li>En Opciones de desarrollador, enciende «Depuración inalámbrica» y entra en ella.</li>
              <li>Pulsa «Emparejar» aquí y luego «Vincular dispositivo con código de vinculación» allí.</li>
              <li>Escribe en el aviso del launcher el código de 6 cifras que enseña Android, sin cerrar esa ventana.</li>
            </ol>
          )}

          <div className="buttons">
            {!st.paired && (
              <button type="button" className="btn btn--primary" disabled={busy} onClick={() => run(pair)}>
                <Icon name="key" /> Emparejar
              </button>
            )}
            {st.paired && !st.running && (
              <button type="button" className="btn btn--primary" disabled={busy || !st.wireless} onClick={() => run(() => startAccess().then((ok) => (ok ? backupAll(true) : undefined)))}>
                {busy ? <Spinner /> : <Icon name="play" />} Poner en marcha
              </button>
            )}
            {(!st.wireless || !st.paired) && (
              <button type="button" className="btn btn--ghost" onClick={openDeveloper}>
                <Icon name="gear" /> Opciones de desarrollador
              </button>
            )}
            {!st.notifications && !st.paired && (
              <button type="button" className="btn btn--ghost" onClick={() => void RecompNative.openNotificationSettings()}>
                <Icon name="alert" /> Permitir avisos
              </button>
            )}
            {st.running && (
              <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => run(() => RecompNative.privilegedStop().then(() => ensurePrivileged(false)))}>
                <Icon name="close" /> Parar
              </button>
            )}
            {st.paired && (
              <button
                type="button"
                className="btn btn--ghost"
                disabled={busy}
                onClick={() => run(() => RecompNative.privilegedForget().then(() => ensurePrivileged(false)))}
              >
                <Icon name="trash" /> Olvidar el emparejamiento
              </button>
            )}
          </div>
          <p className="fine">
            El servicio se para al reiniciar el móvil o al actualizar el launcher. Entonces enciende la depuración inalámbrica y se pone en marcha
            solo al abrir el launcher (o pulsa «Poner en marcha»): no hace falta volver a emparejar. Nunca toca Android/obb ni nada fuera de las
            carpetas de partidas.
          </p>
        </>
      )}
    </Card>
  )
}

/* ---------------------------- antes de jugar ---------------------------- */

/**
 * Jugar: si GitHub tiene una partida más reciente del juego (de tu PC, o de antes de reinstalarlo),
 * primero pregunta. Uno por pantalla: start(juego) y el diálogo que haya que enseñar.
 */
export function usePlayer(): { start: (entry: AndroidEntry) => void; checking: string | null; dialog: ReactElement | null } {
  const [ask, setAsk] = useState<{ entry: AndroidEntry; items: { group: SaveGroup; info: SyncInfo }[]; here: boolean } | null>(null)
  const [checking, setChecking] = useState<string | null>(null)
  const launch = (entry: AndroidEntry) => {
    if (groupsOf(entry).length) noteSession(entry.id)
    void play(entry)
  }
  const start = (entry: AndroidEntry) => {
    const st = getState()
    const groups = groupsOf(entry)
    if (!groups.length || !st.settings.cloudCheck || !cloudReady(st)) return launch(entry)
    setChecking(entry.id)
    void (async () => {
      if (needsPrivileged(entry)) await ensurePrivileged()
      const all: { group: SaveGroup; info: SyncInfo }[] = []
      for (const group of groups) all.push({ group, info: await checkSync(entry, group) })
      const items = all.filter(({ info }) => (info.kind === 'cloud-newer' || info.kind === 'conflict') && info.latest)
      return { items, here: all.some(({ info }) => !!info.local?.files) }
    })()
      .then(({ items, here }) => (items.length ? setAsk({ entry, items, here }) : launch(entry)))
      .catch(() => launch(entry))
      .finally(() => setChecking(null))
  }
  const conflict = ask?.items.some((x) => x.info.kind === 'conflict')
  const empty = ask?.items.every((x) => !x.info.local?.files)
  // El móvil tiene partida, pero le falta una parte que está en GitHub (la del randomizer, por ejemplo).
  const apart = empty && ask?.here
  const dialog = ask ? (
    <Dialog
      title={
        conflict
          ? 'Tu partida ha cambiado en dos sitios'
          : apart
            ? 'Tienes más partidas en GitHub'
            : empty
              ? 'Tienes una partida en GitHub'
              : 'Hay una partida más reciente en GitHub'
      }
      onClose={() => setAsk(null)}
      actions={
        <>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              setAsk(null)
              if (apart) for (const x of ask.items) leaveCopy(x.group, x.info.latest!)
              launch(ask.entry)
            }}
          >
            Jugar con la del móvil
          </button>
          <button
            type="button"
            className="btn btn--primary"
            data-autofocus
            onClick={() => {
              setAsk(null)
              toast('Poniendo la partida de GitHub…')
              void (async () => {
                for (const x of ask.items) await restoreSaves(ask.entry, x.info.latest!, x.group)
              })()
                .then(() => launch(ask.entry))
                .catch((e) => toast(errorText(e)))
            }}
          >
            <Icon name="download" /> Usar la de GitHub
          </button>
        </>
      }
    >
      <p>
        {conflict
          ? 'Has jugado aquí y en otro sitio desde la última vez. Elige con cuál sigues: la otra no se pierde.'
          : apart
            ? 'En tu GitHub hay partidas de este juego que no están en el móvil. ¿Las pones antes de jugar? Las que ya tienes no se tocan.'
            : empty
              ? 'El móvil no tiene partida de este juego, y en tu GitHub hay una. ¿La pones antes de jugar?'
              : 'La subiste desde otro equipo. Si la usas, la partida del móvil se guarda antes como copia.'}
      </p>
      {ask.items.map((x) => (
        <div key={x.group.key}>
          <p className="sync sync--cloud">
            {ask.items.length > 1 || apart ? `${x.group.kind === 'pc' ? 'Compartida con el PC' : 'Solo del móvil'}: ` : ''}
            {snapLine(x.info.latest!)}
          </p>
          <GapNote entry={ask.entry} group={x.group} version={x.info.latest!.version} />
        </div>
      ))}
    </Dialog>
  ) : null
  return { start, checking, dialog }
}

export type Player = ReturnType<typeof usePlayer>

/** Lo mismo, para un solo juego (el botón Jugar de su ficha). */
export function usePlay(entry: AndroidEntry): { start: () => void; checking: boolean; dialog: ReactElement | null } {
  const p = usePlayer()
  return { start: () => p.start(entry), checking: p.checking === entry.id, dialog: p.dialog }
}
