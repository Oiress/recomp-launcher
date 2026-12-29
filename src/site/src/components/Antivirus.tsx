import { ExternalLink, ShieldAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AntivirusFlag } from '@shared/types'
import type { Download } from '../data/types'
import { day } from '../lib/text'

/** El aviso de una recomp que algún antivirus ha marcado, con las palabras del launcher. */
export function AntivirusNotice({ flag, id }: { flag: AntivirusFlag; id?: string }) {
  return (
    <div className="aviso" id={id} role="note">
      <ShieldAlert size={22} strokeWidth={2.2} aria-hidden />
      <div>
        <p>
          <b>Aviso de antivirus.</b> {flag.reason}
        </p>
        <p className="aviso__pie">
          Es un aviso, no un bloqueo: decides tú si la instalas.
          {flag.url && (
            <a href={flag.url}>
              Ver el aviso <ExternalLink size={14} aria-hidden />
            </a>
          )}
          <span>{day(flag.date)}</span>
        </p>
      </div>
    </div>
  )
}

export interface Ask {
  download: Download
  flag: AntivirusFlag
}

/**
 * La pregunta antes de descargar una recomp con aviso, como en el launcher antes de instalarla. Sin JavaScript no sale:
 * el botón lleva entonces al aviso, que está en la propia página.
 */
export function AntivirusDialog({ ask, onClose }: { ask: Ask | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!ask || !el || el.open) return
    el.showModal()
    el.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [ask])
  return (
    <dialog className="dlg" ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} aria-labelledby={ask ? 'av-title' : undefined} data-layer={ask ? '' : undefined}>
      {ask && (
        <div className="dlg__in">
          <h2 id="av-title">
            <ShieldAlert size={24} strokeWidth={2.2} aria-hidden />
            Un antivirus ha marcado esta recompilación
          </h2>
          <p>{ask.flag.reason}</p>
          {ask.flag.url && (
            <p>
              <a href={ask.flag.url} target="_blank" rel="noreferrer">
                Ver el aviso <ExternalLink size={14} aria-hidden />
              </a>
            </p>
          )}
          <div className="dlg__pie">
            <button className="btn btn--glass" type="button" onClick={() => ref.current?.close()} data-autofocus>
              Cancelar
            </button>
            <a className="btn btn--warn" href={ask.download.url} onClick={() => ref.current?.close()}>
              Descargar igualmente
            </a>
          </div>
        </div>
      )}
    </dialog>
  )
}

export function useAsk(): { ask: Ask | null; open: (a: Ask) => void; close: () => void } {
  const [ask, setAsk] = useState<Ask | null>(null)
  return { ask, open: setAsk, close: useCallback(() => setAsk(null), []) }
}
