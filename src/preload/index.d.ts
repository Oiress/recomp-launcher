import type { LauncherEvent } from '../shared/types'

declare global {
  interface Window {
    rl: {
      call<T>(channel: string, ...args: unknown[]): Promise<T>
      platform: string
      onEvent(cb: (evt: LauncherEvent) => void): () => void
    }
  }
}

export {}
