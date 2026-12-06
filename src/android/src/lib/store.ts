// Lo que se guarda en el móvil.
// - Preferences (SharedPreferences): la biblioteca, los ajustes y los juegos añadidos a mano. Entra en
//   la copia de seguridad de Android.
// - localStorage: cachés que se pueden volver a pedir (catálogos y releases de GitHub).
// El token de GitHub no va aquí: va cifrado con el Keystore (RecompNative.secretSet).
import { Preferences } from '@capacitor/preferences'

export async function loadJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const { value } = await Preferences.get({ key })
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

export async function saveJson(key: string, value: unknown): Promise<void> {
  await Preferences.set({ key, value: JSON.stringify(value) })
}

export interface Cached<T> {
  etag?: string
  /** Cuándo se pidió o se comprobó por última vez (ms). */
  at: number
  data: T
}

const PREFIX = 'rl-cache:'

export function cacheGet<T>(key: string): Cached<T> | null {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as Cached<T>) : null
  } catch {
    return null
  }
}

export function cachePut<T>(key: string, value: Cached<T>): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Sin sitio: se vacían las cachés (se vuelven a pedir) y se intenta otra vez.
    cacheClear()
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value))
    } catch {
      /* da igual: solo es una caché */
    }
  }
}

export function cacheClear(): void {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k)
}
