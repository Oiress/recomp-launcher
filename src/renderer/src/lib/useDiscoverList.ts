import { useCallback, useEffect, useState } from 'react'
import type { DiscoverEntry } from '@shared/types'
import { api } from './api'
import { errMsg } from './context'

let last: DiscoverEntry[] | null = null

/**
 * La lista de Descubrir. Mientras el launcher siga abierto, al volver sale la de antes sin esperar, y se pone al día
 * por detrás.
 */
export function useDiscoverList(): { list: DiscoverEntry[] | null; error: string | null; retry: () => void } {
  const [list, setList] = useState(last)
  const [error, setError] = useState<string | null>(null)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    let alive = true
    api.discoverAll().then(
      (l) => {
        last = l
        if (!alive) return
        setList(l)
        setError(null)
      },
      (err) => alive && setError(errMsg(err))
    )
    return () => {
      alive = false
    }
  }, [tries])
  const retry = useCallback(() => {
    setError(null)
    setTries((n) => n + 1)
  }, [])
  return { list, error, retry }
}
