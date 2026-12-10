import { Download, ExternalLink, RotateCw } from 'lucide-react'
import type { LauncherUpdate } from '@shared/types'
import { api } from '../lib/api'
import { useApp } from '../lib/context'
import { ago, bytes } from '../lib/format'
import { Markdown } from '../lib/markdown'
import { Modal, ProgressPill } from './ui'

/** Lo que dice el botón de arriba según cómo va la versión nueva. */
export function launcherUpdateLabel(u: LauncherUpdate): string {
  if (u.state === 'downloading') {
    const pct = u.total ? Math.round(((u.bytes ?? 0) / u.total) * 100) : null
    return pct != null ? `Descargando la ${u.version} · ${pct}%` : `Descargando la ${u.version}`
  }
  if (u.state === 'ready') return 'Reiniciar para actualizar'
  return `Launcher ${u.version}`
}

/** La versión nueva del launcher: sus novedades, descargarla y reiniciar para instalarla. */
export function LauncherUpdateDialog({ update: u, onClose }: { update: LauncherUpdate; onClose: () => void }) {
  const { run } = useApp()
  const downloading = u.state === 'downloading'
  const when = u.publishedAt ? ago(u.publishedAt) : ''
  const facts = [when ? `se publicó ${/^\d/.test(when) ? `el ${when}` : when}` : '', u.size ? `ocupa ${bytes(u.size)}` : ''].filter(Boolean)
  return (
    <Modal onClose={onClose} wide labelledBy="launcher-update-title">
      <h2 className="modal__title" id="launcher-update-title">
        Recomp Launcher {u.version}
      </h2>
      <p className="modal__lead">
        Tienes la {u.current}.{facts.length ? ` Esta ${facts.join(' y ')}.` : ''}
      </p>
      {u.failedBefore && (
        <div className="input-row is-wrong modal__progress">
          <div className="input-row__label">La última vez no arrancó</div>
          <div className="input-row__help">
            Se instaló en este PC y no llegó a abrirse, así que el launcher volvió solo a la versión que tenías. Por eso no se te ofrece sola. Si
            la instalas otra vez y vuelve a pasar, hará lo mismo.
          </div>
        </div>
      )}

      {u.notes?.trim() ? (
        <Markdown className="launcher-update__notes" text={u.notes} open={(url) => void run(() => api.openUrl(url))} />
      ) : (
        <p className="hint">Esta versión no trae notas.</p>
      )}

      {downloading && (
        <div className="modal__progress">
          <ProgressPill
            task={{
              gameId: 'launcher',
              kind: 'update',
              label: `Descargando la ${u.version}`,
              progress: u.total ? (u.bytes ?? 0) / u.total : null,
              bytes: u.bytes,
              total: u.total,
              speed: u.speed
            }}
          />
          <p className="hint">Puedes cerrar esta ventana: la descarga sigue y el botón de arriba enseña cómo va.</p>
        </div>
      )}
      {u.state === 'ready' && (
        <p className="hint">
          Descargada y comprobada. Al reiniciar, el launcher se cierra, se instala la {u.version} y se vuelve a abrir solo. Tus juegos, partidas y
          ajustes no se tocan.
        </p>
      )}
      {u.state === 'error' && (
        <div className="input-row is-wrong modal__progress">
          <div className="input-row__label">No se pudo descargar</div>
          {u.error && <div className="input-row__help">{u.error}</div>}
        </div>
      )}
      {!u.canInstall && (
        <p className="hint">Esta copia del launcher no se actualiza sola (es la portable o la de desarrollo): descarga la versión nueva desde GitHub.</p>
      )}

      <div className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={() => void run(() => api.launcherOpenRelease())}>
          <ExternalLink size={16} />
          Ver en GitHub
        </button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          {downloading ? 'Seguir en segundo plano' : 'Ahora no'}
        </button>
        {u.canInstall && (u.state === 'available' || u.state === 'error') && (
          <button type="button" className="btn btn--primary btn--modal" onClick={() => void run(() => api.launcherDownload())} autoFocus>
            <Download size={18} />
            {u.state === 'error' ? 'Reintentar' : `Descargar la ${u.version}`}
          </button>
        )}
        {u.state === 'ready' && (
          <button type="button" className="btn btn--primary btn--modal" onClick={() => void run(() => api.launcherInstall())} autoFocus>
            <RotateCw size={18} />
            Reiniciar y actualizar
          </button>
        )}
      </div>
    </Modal>
  )
}
