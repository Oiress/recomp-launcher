// La nube de partidas en la app: el apartado de Ajustes (iniciar sesión con GitHub, el repositorio y el
// permiso de archivos), el de la ficha de cada juego que comparte partida con el PC, y la pregunta de
// antes de jugar cuando la nube tiene una partida más reciente.
import { useEffect, useRef, useState, type ReactElement } from 'react'
import type { AndroidEntry } from '@shared/android'
import { versionGap, versionGapText } from '@shared/savesync'
import { bytes, dateTime } from '@renderer/lib/format'
import { Dialog, Icon, Spinner } from '../components/ui'
import { getState, setState, toast, useApp, type CloudSnapshot, type SyncInfo } from '../lib/app'
import { play, refreshDevice, setSettings } from '../lib/actions'
import {
  checkRepo,
  checkSync,
  cloudAvailable,
  installUrl,
  listCloud,
  localBackups,
  logout,
  noteSession,
  restoreBackup,
  restoreSaves,
  startLogin,
  uploadSaves,
  waitLogin,
  type DeviceLogin,
  type LocalBackup
} from '../lib/cloud'
import { errorText, openUrl, RecompNative } from '../lib/native'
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
            La misma nube que el launcher de PC: un repositorio privado de tu GitHub. En los juegos que la comparten ({shared} del catálogo),
            sigues en el móvil la partida que dejaste en el PC, y al revés.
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
            hint="Si tu PC subió una partida más reciente, te pregunta cuál usar."
            on={s.settings.cloudCheck}
            onChange={(v) => setSettings({ cloudCheck: v })}
          />
          <Toggle
            label="Subir la partida al volver del juego"
            hint="Como el launcher de PC al cerrar el juego."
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
        partidas de los juegos que las comparten con el PC.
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

export function CloudSaves({ entry }: { entry: AndroidEntry }) {
  const s = useApp()
  const cs = entry.crossSave!
  const info = s.sync[entry.id]
  const ready = s.cloud.status === 'ok'
  const [list, setList] = useState<CloudSnapshot[] | null>(null)
  const [backups, setBackups] = useState<LocalBackup[] | null>(null)
  const [confirm, setConfirm] = useState<{ snap?: CloudSnapshot; backup?: LocalBackup } | null>(null)

  useEffect(() => {
    if (ready) void checkSync(entry)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.id, ready, s.device?.storage])

  const upload = async () => {
    try {
      const up = await uploadSaves(entry)
      toast(up ? 'Partida subida a tu GitHub privado.' : 'No hay partida en el móvil que subir.')
      void checkSync(entry)
      if (list) setList(await listCloud(entry))
    } catch (e) {
      toast(errorText(e))
    }
  }

  const showList = async () => {
    try {
      const [l, b] = await Promise.all([listCloud(entry), localBackups(entry)])
      setList(l)
      setBackups(b)
    } catch (e) {
      toast(errorText(e))
    }
  }

  const doRestore = async (c: { snap?: CloudSnapshot; backup?: LocalBackup }) => {
    setConfirm(null)
    try {
      if (c.snap) await restoreSaves(entry, c.snap)
      else if (c.backup) await restoreBackup(entry, c.backup)
      toast('Partida puesta en el móvil. La de antes está guardada en el móvil.')
      if (list) void showList()
    } catch (e) {
      toast(errorText(e))
    }
  }

  return (
    <Section icon="cloud" title="Partida compartida con el PC">
      <p>
        Usa la nube del launcher de PC: lo que juegues aquí sigue allí, y al revés. Antes de poner otra partida encima, la de ahora se guarda en
        el móvil.
      </p>
      {cs.note && (
        <div className="note note--warn">
          <Icon name="alert" />
          <p>{cs.note}</p>
        </div>
      )}
      {!cloudAvailable() ? (
        <p className="fine">Esta versión aún no trae el inicio de sesión con GitHub.</p>
      ) : !s.cloud.login || !ready ? (
        <>
          <p className="fine">{s.cloud.login ? 'Falta darle a la app acceso a tu repositorio de partidas.' : 'Inicia sesión con GitHub para usarla.'}</p>
          <div className="buttons">
            <button type="button" className="btn btn--ghost" onClick={goToSettings}>
              <Icon name="gear" /> Ir a Ajustes
            </button>
          </div>
        </>
      ) : !s.device?.storage || info?.kind === 'no-storage' ? (
        <>
          <p className="fine">Falta el permiso «Acceso a todos los archivos» para leer la partida del juego.</p>
          <div className="buttons">
            <button type="button" className="btn btn--primary" onClick={() => void askStorage().then((ok) => (ok ? checkSync(entry) : null))}>
              <Icon name="folder" /> Dar permiso
            </button>
          </div>
        </>
      ) : (
        <>
          <SyncLine info={info} />
          <div className="buttons">
            {info?.kind === 'cloud-newer' || info?.kind === 'conflict' ? (
              <button type="button" className="btn btn--primary" disabled={!!info?.busy} onClick={() => info.latest && setConfirm({ snap: info.latest })}>
                <Icon name="download" /> Usar la de la nube
              </button>
            ) : null}
            <button
              type="button"
              className={info?.kind === 'local-newer' ? 'btn btn--primary' : 'btn btn--ghost'}
              disabled={!!info?.busy || !info?.local?.files}
              onClick={() => void upload()}
            >
              <Icon name="cloud" /> Subir la del móvil
            </button>
            <button type="button" className="btn btn--ghost" disabled={!!info?.busy} onClick={() => void checkSync(entry)}>
              <Icon name="refresh" /> Comprobar
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => void showList()}>
              <Icon name="box" /> Copias
            </button>
          </div>
        </>
      )}

      {list && (
        <div className="cloud-list">
          <h3>En la nube</h3>
          {list.length ? (
            <ul className="rows">
              {list.map((x) => (
                <li key={x.assetId}>
                  <button type="button" className="row" onClick={() => setConfirm({ snap: x })}>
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
            <p className="fine">Aún no hay copias de este juego en la nube.</p>
          )}
          <h3>En el móvil</h3>
          {backups?.length ? (
            <ul className="rows">
              {backups.map((b) => (
                <li key={b.path}>
                  <button type="button" className="row" onClick={() => setConfirm({ backup: b })}>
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
      )}

      <p className="fine">
        En el móvil:{' '}
        {cs.entries.map((m, i) => (
          <span key={m.index}>
            {i ? ', ' : ''}
            <code>{placeText(m.path)}</code>
          </span>
        ))}
      </p>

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
          <GapNote entry={entry} version={confirm.snap?.version} />
          <p className="fine">La partida de ahora se guarda antes en el móvil, por si quieres volver a ella. Cierra el juego antes, si lo tienes abierto.</p>
        </Dialog>
      )}
    </Section>
  )
}

function SyncLine({ info }: { info?: SyncInfo }) {
  if (!info || info.busy)
    return (
      <p className="sync">
        <Spinner /> {info?.busy === 'upload' ? 'Subiendo tu partida…' : info?.busy === 'restore' ? 'Poniendo la partida…' : 'Comprobando…'}
      </p>
    )
  const at = info.latest ? `${info.latest.device}, ${dateTime(info.latest.createdAt)}` : ''
  switch (info.kind) {
    case 'in-sync':
      return (
        <p className="ok">
          <Icon name="check" size={18} /> {info.latest ? `Al día con la nube (${at}).` : 'Aún no hay partida, ni aquí ni en la nube.'}
        </p>
      )
    case 'local-newer':
      return <p className="sync">La partida del móvil es más nueva que la de la nube.</p>
    case 'cloud-newer':
      return <p className="sync sync--cloud">Hay una partida más reciente en la nube ({at}).</p>
    case 'conflict':
      return (
        <p className="sync sync--cloud">
          La partida ha cambiado aquí y en la nube ({at}) desde la última vez. Elige con cuál sigues: la otra no se pierde.
        </p>
      )
    case 'error':
      return <p className="error">{info.message}</p>
    default:
      return null
  }
}

/** Si la copia es de otra versión que la instalada, el aviso (no si el port numera a su manera). */
function gapText(entry: AndroidEntry, version: string | undefined): string | null {
  if (entry.crossSave?.versions === 'own' || !entry.package) return null
  const g = versionGap(version, getState().packages[entry.package]?.versionName)
  return g ? versionGapText(g) : null
}

function GapNote({ entry, version }: { entry: AndroidEntry; version: string | undefined }) {
  const text = gapText(entry, version)
  return text ? (
    <div className="note note--warn">
      <Icon name="alert" />
      <p>{text}</p>
    </div>
  ) : null
}

/* ---------------------------- antes de jugar ---------------------------- */

/**
 * Jugar: si el juego comparte partida y la nube tiene una más reciente (de tu PC), primero pregunta.
 * Uno por pantalla: start(juego) y el diálogo que haya que enseñar.
 */
export function usePlayer(): { start: (entry: AndroidEntry) => void; checking: string | null; dialog: ReactElement | null } {
  const [ask, setAsk] = useState<{ entry: AndroidEntry; info: SyncInfo } | null>(null)
  const [checking, setChecking] = useState<string | null>(null)
  const launch = (entry: AndroidEntry) => {
    if (entry.crossSave) noteSession(entry.id)
    void play(entry)
  }
  const start = (entry: AndroidEntry) => {
    const st = getState()
    if (!entry.crossSave || !st.settings.cloudCheck || st.cloud.status !== 'ok' || !st.device?.storage) return launch(entry)
    setChecking(entry.id)
    void checkSync(entry)
      .then((v) => {
        if ((v.kind === 'cloud-newer' || v.kind === 'conflict') && v.latest) setAsk({ entry, info: v })
        else launch(entry)
      })
      .finally(() => setChecking(null))
  }
  const latest = ask?.info.latest
  const dialog =
    ask && latest ? (
      <Dialog
        title={ask.info.kind === 'conflict' ? 'Tu partida ha cambiado en dos sitios' : 'Hay una partida más reciente en la nube'}
        onClose={() => setAsk(null)}
        actions={
          <>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setAsk(null)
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
                setState({ toast: { text: 'Poniendo la partida de la nube…', id: Date.now() } })
                void restoreSaves(ask.entry, latest)
                  .then(() => launch(ask.entry))
                  .catch((e) => toast(errorText(e)))
              }}
            >
              <Icon name="download" /> Usar la de la nube
            </button>
          </>
        }
      >
        <p>
          {ask.info.kind === 'conflict'
            ? 'Has jugado aquí y en otro sitio desde la última vez. Elige con cuál sigues: la otra no se pierde.'
            : 'La subiste desde otro equipo. Si la usas, la partida del móvil se guarda antes como copia.'}
        </p>
        <p className="sync sync--cloud">{snapLine(latest)}</p>
        <GapNote entry={ask.entry} version={latest.version} />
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
