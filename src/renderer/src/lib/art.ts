import { useEffect, useState } from 'react'
import type { CatalogEntry } from '@shared/types'

/** URL de una imagen servida (y cacheada) por el proceso principal. */
export function artUrl(u?: string): string | undefined {
  if (!u) return undefined
  return `rl-art://img/?u=${encodeURIComponent(u)}`
}

const accents = new Map<string, string | null>()

function hsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return [h * 60, s, l]
}

/**
 * Color de acento sacado de la carátula: el tono vivo más frecuente,
 * ajustado para que se lea bien sobre el fondo oscuro.
 */
export function extractAccent(src: string): Promise<string | null> {
  if (accents.has(src)) return Promise.resolve(accents.get(src) ?? null)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = 32
        c.height = 32
        const ctx = c.getContext('2d', { willReadFrequently: true })
        if (!ctx) return resolve(null)
        ctx.drawImage(img, 0, 0, 32, 32)
        const data = ctx.getImageData(0, 0, 32, 32).data
        const buckets = new Map<number, { w: number; s: number; l: number; h: number }>()
        for (let i = 0; i < data.length; i += 4) {
          const [h, s, l] = hsl(data[i], data[i + 1], data[i + 2])
          if (s < 0.28 || l < 0.18 || l > 0.85) continue
          const key = Math.round(h / 20)
          const w = s * (1 - Math.abs(l - 0.55))
          const b = buckets.get(key) ?? { w: 0, s: 0, l: 0, h: 0 }
          b.w += w
          b.s += s * w
          b.l += l * w
          b.h += h * w
          buckets.set(key, b)
        }
        let best: { w: number; s: number; l: number; h: number } | undefined
        for (const b of buckets.values()) if (!best || b.w > best.w) best = b
        if (!best || best.w < 0.5) {
          accents.set(src, null)
          return resolve(null)
        }
        const h = Math.round(best.h / best.w)
        const s = Math.round(Math.min(0.95, Math.max(0.6, best.s / best.w)) * 100)
        const color = `hsl(${h} ${s}% 64%)`
        accents.set(src, color)
        resolve(color)
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/** El acento de un juego: el que fija el catálogo o, si no, el que sale de su carátula. */
export function useAccent(entry: CatalogEntry | null | undefined): string | null {
  const fixed = entry?.art?.accent
  const cover = entry?.art?.cover
  const [accent, setAccent] = useState<string | null>(fixed ?? null)
  useEffect(() => {
    if (fixed) {
      setAccent(fixed)
      return
    }
    const src = artUrl(cover)
    if (!src) {
      setAccent(null)
      return
    }
    let alive = true
    void extractAccent(src).then((c) => {
      if (alive) setAccent(c)
    })
    return () => {
      alive = false
    }
  }, [fixed, cover])
  return accent
}
