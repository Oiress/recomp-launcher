/**
 * Sonidos de big picture, sintetizados al momento (sin ficheros): un toque al moverse,
 * otro al elegir, otro al volver y un golpe sordo al llegar al borde. Bajitos y cortos,
 * como en las consolas: dicen lo que ha pasado cuando no estás mirando el foco.
 */

export type Sound = 'move' | 'select' | 'back' | 'bump' | 'open' | 'key' | 'error' | 'complete'

let ctx: AudioContext | null = null
let enabled = true

export function setSoundsEnabled(on: boolean): void {
  enabled = on
}

function blip(ac: AudioContext, freq: number, to: number, dur: number, gain: number, type: OscillatorType, delay = 0): void {
  const t = ac.currentTime + delay
  const o = ac.createOscillator()
  const g = ac.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ac.destination)
  o.start(t)
  o.stop(t + dur + 0.03)
}

export function sound(kind: Sound): void {
  if (!enabled) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    switch (kind) {
      case 'move':
        blip(ctx, 1500, 1200, 0.045, 0.03, 'sine')
        break
      case 'key':
        blip(ctx, 2000, 1750, 0.03, 0.022, 'sine')
        break
      case 'select':
        blip(ctx, 740, 1110, 0.09, 0.045, 'triangle')
        break
      case 'back':
        blip(ctx, 780, 500, 0.09, 0.04, 'triangle')
        break
      case 'open':
        blip(ctx, 880, 880, 0.06, 0.03, 'triangle')
        blip(ctx, 1320, 1320, 0.08, 0.03, 'triangle', 0.06)
        break
      case 'bump':
        blip(ctx, 180, 120, 0.08, 0.06, 'sine')
        break
      case 'error':
        blip(ctx, 320, 210, 0.15, 0.035, 'square')
        break
      // Al completar un juego: un arpegio que sube, como al conseguir un trofeo.
      case 'complete':
        blip(ctx, 523, 523, 0.12, 0.04, 'triangle')
        blip(ctx, 659, 659, 0.12, 0.04, 'triangle', 0.09)
        blip(ctx, 784, 784, 0.12, 0.04, 'triangle', 0.18)
        blip(ctx, 1047, 1047, 0.34, 0.045, 'triangle', 0.27)
        break
    }
  } catch {
    /* sin salida de audio: nada */
  }
}
