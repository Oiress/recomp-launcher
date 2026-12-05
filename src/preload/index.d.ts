import type { LauncherEvent } from '../shared/types'

declare global {
  interface Window {
    rl: {
      call<T>(channel: string, ...args: unknown[]): Promise<T>
      onEvent(cb: (evt: LauncherEvent) => void): () => void
    }
  }
}

export {}
