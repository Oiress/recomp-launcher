import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, CircleAlert, Download, ExternalLink, RefreshCw, RotateCcw } from 'lucide-react'
import { forgeName } from '@shared/forge'
import type { GameView, ReleaseInfo } from '@shared/types'
import { api } from '../../lib/api'
import { errMsg, useApp } from '../../lib/context'
import { ago, bytes, dateTime } from '../../lib/format'
import { markAntivirusSeen } from '../Antivirus'
import { Markdown } from '../../lib/markdown'
import { downloadsFor } from '../../lib/os'

/** Compara versiones tipo semver de forma tolerante (igual que el proceso principal). */
function cmp(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split(/[.+-]/)
  const pb = b.replace(/^v/i, '').split(/[.+-]/)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? '0'
    const y = pb[i] ?? '0'
    const nx = Number(x)
    const ny = Number(y)
    if (!Number.isNaN(nx) && !Number.isNaN(ny)) {
      if (nx !== ny) return nx - ny
    } else if (x !== y) return x < y ? -1 : 1
  }
  return 0
}

export function VersionsTab({ game }: { game: GameView }) {
  const { run, confirm, tasks } = useApp()
  const e = game.entry
  const site = forgeName(e)
  const inst = game.installed
  const [list, setList] = useState<ReleaseInfo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const busy = !!tasks[e.id] || game.running

  const load = useCallback(() => {
    setError(null)
    api.releases(e.id).then(
      (r) => {
        setList(r)
        setOpen((o) => o ?? r.find((x) => x.asset)?.tag ?? null)
      },
      (err) => {
        setList([])
        setError(errMsg(err))
      }
    )
  }, [e.id])

  useEffect(() => {
    load()
  }, [load])

  // Al terminar una instalación, la lista marca la versión nueva.
  const wasBusy = useRef(busy)
  useEffect(() => {
    if (wasBusy.current && !busy) load()
    wasBusy.current = busy
  }, [busy, load])

  const usable = (list ?? []).filter((r) => r.asset)
  const hidden = (list ?? []).length - usable.length
  const newest = usable.find((r) => !r.prerelease) ?? usable[0]
  const isInstalled = (r: ReleaseInfo): boolean => !!inst && (inst.tag === r.tag || (!!inst.version && cmp(inst.version, r.version) === 0))
  const needsSetupAfter = !!game.manifest?.hasPrepare

  const install = async (r: ReleaseInfo) => {
    const size = r.asset ? ` (${bytes(r.asset.size)})` : ''
    const keep = 'Tus partidas, ajustes y mods se quedan donde están, y antes se hace una copia de tus partidas.'
    // Si ya se preparó otra vez, se vuelve a preparar solo con la misma copia (ver prepareAfterUpdate).
    const setup = !needsSetupAfter
      ? ''
      : inst?.preparedTag
        ? ' Después se prepara solo con la copia del juego que elegiste la otra vez.'
        : ' Después tendrás que prepararlo con tu copia del juego.'
    let opts: { title: string; body: string; confirmLabel: string; danger?: boolean }
    if (!inst) {
      opts = { title: `Instalar la ${r.version}`, body: `Se descarga de ${site}${size} y se instala en tu biblioteca.`, confirmLabel: 'Instalar' }
    } else if (isInstalled(r)) {
      opts = { title: `Volver a descargar la ${r.version}`, body: `Se descarga otra vez${size} y se sobrescriben los archivos del programa. ${keep}`, confirmLabel: 'Descargar' }
    } else if (inst.version && cmp(r.version, inst.version) < 0) {
      opts = {
        title: `Volver a la ${r.version}`,
        body: `Se descarga de ${site}${size} y se instala encima de la ${inst.version}. ${keep} Ojo: una partida guardada con una versión más nueva puede no abrirse en una anterior; si pasa, restaura la copia desde Partidas.${setup}`,
        confirmLabel: `Volver a la ${r.version}`
      }
    } else {
      opts = { title: `Cambiar a la ${r.version}`, body: `Se descarga de ${site}${size} y se instala encima de la ${inst.version ?? 'que tienes'}. ${keep}${setup}`, confirmLabel: `Instalar la ${r.version}` }
    }
    // Con aviso de antivirus, el diálogo lo repite (catalog/antivirus.md). Instalar o no lo decides tú.
    const flag = e.antivirus
    if (flag) opts = { ...opts, body: `${opts.body} Aviso de antivirus: ${flag.reason}`, ...(inst ? {} : { confirmLabel: 'Instalar igualmente' }), danger: true }
    const c = await confirm(opts)
    if (!c.ok) return
    if (flag) markAntivirusSeen(e.id, flag)
    await run(() => api.installVersion(e.id, r.tag))
  }

  return (
    <>
      <section className="section">
        <h3 className="section__title">
          Versiones publicadas
          <button type="button" className="btn btn--small btn--ghost" onClick={load} title={`Volver a consultar ${site}`}>
            <RefreshCw size={14} />
            Actualizar
          </button>
        </h3>
        <div className="ver-now">
          <div>
            <span>Tienes</span>
            <b className="mono">{inst ? inst.version ?? '?' : '—'}</b>
          </div>
          <div>
            <span>Última</span>
            <b className="mono">{newest?.version ?? '…'}</b>
          </div>
          <p>
            Puedes instalar cualquier versión: más nueva o anterior. Se instala encima, así que no pierdes nada, y antes se copian tus partidas.
          </p>
        </div>
        {error && (
          <div className="status-line status-line--bad card--spaced">
            <CircleAlert size={17} />
            {error}
          </div>
        )}
        {list === null ? (
          <div className="empty card--spaced">Consultando {site}…</div>
        ) : !usable.length ? (
          !error && <div className="empty card--spaced">No hay versiones con descarga para {downloadsFor()}.</div>
        ) : (
          <ol className="versions">
            {usable.map((r) => {
              const here = isInstalled(r)
              const expanded = open === r.tag
              const older = !!inst?.version && !here && cmp(r.version, inst.version) < 0
              return (
                <li key={r.tag} className={`ver${here ? ' is-current' : ''}${expanded ? ' is-open' : ''}`}>
                  <div className="ver__head">
                    <span className="ver__num mono">{r.version}</span>
                    <div className="ver__meta">
                      <div className="ver__tags">
                        {r.tag === newest?.tag && <span className="tag tag--accent">Última</span>}
                        {here && <span className="tag tag--ok">Instalada</span>}
                        {r.prerelease && <span className="tag tag--warn">Preliminar</span>}
                        {r.name && r.name !== r.tag && r.name !== r.version && <span className="ver__name">{r.name}</span>}
                      </div>
                      <div className="row__sub" title={dateTime(r.publishedAt)}>
                        {ago(r.publishedAt)} · {r.asset?.name} · {bytes(r.asset?.size)}
                      </div>
                    </div>
                    <div className="row__actions">
                      <button
                        type="button"
                        className={here ? 'btn btn--small btn--ghost' : older ? 'btn btn--small' : 'btn btn--small btn--accent'}
                        disabled={busy}
                        onClick={() => void install(r)}
                      >
                        {here ? <RefreshCw size={14} /> : older ? <RotateCcw size={14} /> : <Download size={14} />}
                        {here ? 'Reinstalar' : older ? 'Volver a esta' : 'Instalar'}
                      </button>
                    </div>
                  </div>
                  <div className="ver__foot">
                    <button type="button" className="ver__toggle" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : r.tag)}>
                      <ChevronDown size={15} />
                      {r.body?.trim() ? 'Novedades' : 'Sin notas'}
                    </button>
                    <button type="button" className="ver__toggle" onClick={() => void run(() => api.openUrl(r.htmlUrl))}>
                      <ExternalLink size={13} />
                      {site}
                    </button>
                  </div>
                  {expanded && r.body?.trim() && <Markdown className="ver__notes" text={r.body} open={(url) => void run(() => api.openUrl(url))} />}
                </li>
              )
            })}
          </ol>
        )}
        {hidden > 0 && (
          <p className="hint">
            {hidden === 1 ? `Hay 1 publicación sin descarga para ${downloadsFor()}` : `Hay ${hidden} publicaciones sin descarga para ${downloadsFor()}`}: no se muestran.
          </p>
        )}
        {game.running && <p className="hint">Cierra el juego para cambiar de versión.</p>}
      </section>
    </>
  )
}
