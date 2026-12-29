// La pregunta de antes de desinstalar un juego: qué pasa con sus partidas y si están a salvo en tu GitHub. Si
// falta la última, ofrece subirla antes. Luego confirmas en el diálogo de Android, como siempre. Es la misma
// en la ficha táctil y en la del modo Deck.
import { useEffect, useRef, useState, type ReactElement } from 'react'
import type { AndroidEntry } from '@shared/android'
import { Dialog, Icon } from '../components/ui'
import { uninstall } from '../lib/actions'
import { useApp } from '../lib/app'
import { checkSync, ensurePrivileged, groupsOf, needsPrivileged, uploadSaves } from '../lib/cloud'
import { errorText } from '../lib/native'
import { keepHint, savesOnUninstall } from '../lib/uninstall'
import { cloudReady, githubVerdict, LOOKING, Tile, UPLOADING } from './Cloud'

/** `ask` abre la pregunta, `dialog` es lo que hay que enseñar y `run` desinstala (abre el diálogo de Android). */
export function useUninstall(entry: AndroidEntry, run: () => unknown = () => uninstall(entry)): { ask: () => void; dialog: ReactElement | null } {
  const s = useApp()
  const [step, setStep] = useState<'check' | 'ask' | 'upload' | null>(null)
  const [error, setError] = useState('')
  // Cambia al abrir, al cerrar y al irse de la ficha: lo que estuviera en marcha ya no desinstala nada.
  const turn = useRef(0)
  useEffect(
    () => () => {
      turn.current++
    },
    []
  )

  const { fate, text } = savesOnUninstall(entry)
  const groups = fate === 'lost' || fate === 'maybe' ? groupsOf(entry) : []

  const close = () => {
    turn.current++
    setStep(null)
  }
  const go = () => {
    close()
    void run()
  }
  const compare = async () => {
    if (needsPrivileged(entry)) await ensurePrivileged()
    return Promise.all(groups.map((g) => checkSync(entry, g)))
  }
  const ask = () => {
    const mine = ++turn.current
    setError('')
    if (!groups.length || !cloudReady(s)) return setStep('ask')
    setStep('check')
    void compare().finally(() => {
      if (turn.current === mine) setStep('ask')
    })
  }
  /** Sube lo que falte y, solo si queda todo en GitHub, desinstala. */
  const uploadFirst = async () => {
    const mine = ++turn.current
    setError('')
    setStep('upload')
    try {
      for (const g of groups) {
        const kind = s.sync[g.key]?.kind
        if (kind === 'local-newer' || kind === 'conflict') await uploadSaves(entry, 'desinstalar', g)
      }
      const left = (await compare()).find((i) => i.kind !== 'in-sync' && i.kind !== 'cloud-newer')
      if (left) throw new Error(left.message ?? 'La partida ha cambiado mientras se subía. Cierra el juego y vuelve a probar.')
      if (turn.current === mine) go()
    } catch (e) {
      if (turn.current !== mine) return
      setError(errorText(e))
      setStep('ask')
    }
  }

  if (!step) return { ask, dialog: null }

  const gh = groups.length ? githubVerdict(s, entry) : undefined
  const uploading = step === 'upload'
  const wait = step === 'check' || !!gh?.busy
  const pending = uploading || (!wait && gh?.tone === 'warn')
  const risk = fate !== 'kept' && !wait && !pending && !gh?.safe
  const hint = risk ? keepHint(entry) : undefined

  const dialog = (
    <Dialog
      title={`¿Desinstalar ${entry.name}?`}
      onClose={close}
      actions={
        <>
          <button type="button" className="btn btn--ghost" onClick={close}>
            Cancelar
          </button>
          {pending ? (
            <>
              <button type="button" className="btn btn--danger" disabled={uploading} onClick={go}>
                Desinstalar sin subirla
              </button>
              <button type="button" className="btn btn--primary" aria-disabled={uploading} onClick={uploading ? undefined : () => void uploadFirst()}>
                Subir y desinstalar
              </button>
            </>
          ) : (
            <button
              type="button"
              className={risk ? 'btn btn--danger' : 'btn btn--primary'}
              data-autofocus={fate === 'kept' ? true : undefined}
              disabled={wait}
              onClick={go}
            >
              <Icon name="trash" /> Desinstalar
            </button>
          )}
        </>
      }
    >
      <p>
        {text}
        {fate === 'unknown' && ' Cópialas antes.'}
        {fate === 'lost' && !groups.length && ' El launcher no puede copiarlas.'}
      </p>
      {gh && <Tile icon="github" title="En GitHub" v={step === 'check' ? LOOKING : uploading ? UPLOADING : gh} />}
      {hint && (
        <div className="note note--warn">
          <Icon name="alert" />
          <p>{hint}</p>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </Dialog>
  )
  return { ask, dialog }
}
