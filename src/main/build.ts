import { open, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { BuildInfo, BuildStep } from '@shared/types'

/**
 * Sigue lo que imprime un paso de preparación (la «compilación» de un recomp) y
 * lo convierte en una barra de progreso con sentido: porcentaje, paso actual,
 * contador «N de M», pasos anteriores, tiempo que falta y últimas líneas.
 *
 * Entiende el protocolo de RecompLauncher (`progress 0.4 Texto`,
 * `wrong-input <id> <motivo>`) y, si el programa no lo usa, lo que imprimen las
 * herramientas de compilación habituales: ninja (`[12/340]`), CMake (`[ 45%]`),
 * porcentajes sueltos y contadores «12 of 340».
 *
 * No depende de Electron: se puede probar con Node.
 */

const ANSI = /\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07]*\x07|[\x00-\x08\x0b-\x1f\x7f]/g
const RL_PROGRESS = /^progress\s+([0-9]*\.?[0-9]+)\s*(.*)$/i
/** «progress 7600 11604»: un contador suelto (dos enteros, sin texto), como el de los shaders de MKW. */
const RL_COUNT = /^progress\s+(\d+)\s+(\d+)\s*$/i
const RL_WRONG = /^wrong-input\s+(\S+)\s+(.*)$/i
const NINJA = /^\[(\d+)\/(\d+)\]\s*(.*)$/
const CMAKE = /^\[\s*(\d{1,3})%\]\s*(.*)$/
const PERCENT = /(?:^|[^\d.,])(\d{1,3}(?:[.,]\d+)?)\s?%/
const COUNT = /(\d+)\s*(?:of|de|\/)\s*(\d+)(?!\s*%)(?!\d)/i

type Source = NonNullable<BuildInfo['source']>
const RANK: Record<Source, number> = { launcher: 4, ninja: 3, cmake: 3, percent: 2, count: 1 }

export function stripAnsi(s: string): string {
  return s.replace(ANSI, '')
}

// Lo que no es UTF-8 suele venir en la página de códigos de la consola (850 en Europa
// occidental: PowerShell, .NET) o en la de Windows (1252: Python, programas en C).
const CP850 = [
  'ÇüéâäàåçêëèïîìÄÅ',
  'ÉæÆôöòûùÿÖÜø£Ø×ƒ',
  'áíóúñÑªº¿®¬½¼¡«»',
  '░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐',
  '└┴┬├─┼ãÃ╚╔╩╦╠═╬¤',
  'ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀',
  'ÓßÔÒõÕµþÞÚÛÙýÝ¯´',
  '­±‗¾¶§÷¸°¨·¹³²■ '
].join('')
const CP1252_80 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ'
const UTF8 = new TextDecoder('utf-8', { fatal: true })

/** Texto de una línea de salida, venga en UTF-8, en la página de la consola (850) o en la de Windows (1252). */
export function decodeLine(bytes: Uint8Array): string {
  try {
    return UTF8.decode(bytes)
  } catch {
    /* no es UTF-8 */
  }
  // En 850 las minúsculas con tilde y la ñ están entre 0x80 y 0xA5; en 1252, de 0xC0 en adelante.
  let oem = 0
  let ansi = 0
  for (const b of bytes) {
    if (b >= 0x80 && b <= 0xa5) oem++
    else if (b >= 0xc0) ansi++
  }
  let out = ''
  for (const b of bytes) {
    if (b < 0x80) out += String.fromCharCode(b)
    else if (oem > ansi) out += CP850[b - 0x80]
    else out += b < 0xa0 ? CP1252_80[b - 0x80] : String.fromCharCode(b)
  }
  return out
}

function parseCount(text: string): { done: number; total: number } | undefined {
  const m = COUNT.exec(text)
  if (!m) return undefined
  const done = Number(m[1])
  const total = Number(m[2])
  if (!(total > 0) || done > total || total > 10_000_000) return undefined
  return { done, total }
}

/** Mismo paso aunque cambien los números («Shaders: 3 of 27» y «Shaders: 4 of 27»). */
const stepKey = (text: string): string => text.replace(/\d+(?:[.,]\d+)?/g, '#').replace(/\s+/g, ' ').trim().toLowerCase()

export interface BuildSnapshot {
  progress: number | null
  detail?: string
  build: Omit<BuildInfo, 'phase' | 'logFile' | 'waitingFor'>
}

export interface TrackerOptions {
  /** Traduce el texto de un paso (o lo devuelve igual). */
  translate?: (text: string) => string
  /** Líneas que significan «ese fichero no vale» aunque no digan wrong-input. */
  wrongInput?: { re: RegExp; input: string; reason: string }[]
  /** Tramo de la barra en el que el avance sigue el tiempo: solo ahí se estima lo que queda, hasta su final. */
  etaSpan?: [number, number]
}

export class BuildTracker {
  readonly startedAt: number
  private readonly opts: TrackerOptions
  /** El contador del paso salió de un registro (no de la salida): la salida manda. */
  private countFromLog = false
  private progress: number | null = null
  private source?: Source
  private steps: (BuildStep & { key: string })[] = []
  private count?: { done: number; total: number }
  private tail: string[] = []
  private lastLine?: string
  private lastLineAt = 0
  private samples: { t: number; p: number }[] = []
  /** Última vez que llegó una línea de avance (aunque repitiera el mismo valor). */
  private progressAt = 0
  private eta?: number
  private lastSeconds?: number

  /** El paso dijo que el juego ya estaba construido («progress 1 Already built»). */
  alreadyBuilt = false
  /** El paso rechazó un fichero elegido. */
  wrongInput?: { id: string; reason: string }
  /** Últimas 10 líneas que no son de progreso, para explicar un fallo. */
  readonly lastLines: string[] = []

  constructor(startedAt = Date.now(), lastSeconds?: number, opts: TrackerOptions = {}) {
    this.startedAt = startedAt
    this.opts = opts
    this.lastSeconds = lastSeconds && lastSeconds > 0 ? lastSeconds : undefined
  }

  /** Procesa una línea ya sin colores. Devuelve false si estaba vacía. */
  line(raw: string, now = Date.now()): boolean {
    const text = stripAnsi(raw).trim()
    if (!text) return false

    const rc = RL_COUNT.exec(text)
    if (rc) {
      const done = Number(rc[1])
      const total = Number(rc[2])
      if (total > 0 && done <= total) {
        this.count = { done, total }
        this.countFromLog = false
      }
      return true
    }
    const rl = RL_PROGRESS.exec(text)
    if (rl) {
      const p = Math.max(0, Math.min(1, Number(rl[1]) || 0))
      const original = rl[2].trim()
      if (/already built/i.test(original)) this.alreadyBuilt = true
      this.setProgress(p, 'launcher', now)
      if (original) this.setStep(this.opts.translate?.(original) ?? original, now)
      return true
    }
    const wrong = RL_WRONG.exec(text)
    if (wrong) {
      // El motivo se enseña junto al fichero, así que también pasa por los `texts` del manifiesto. Entre las últimas
      // líneas va sin la orden («wrong-input nup …»): casi siempre el programa lo repite después como línea normal.
      const reason = wrong[2].trim()
      this.wrongInput = { id: wrong[1], reason: this.opts.translate?.(reason) || reason }
      this.remember(reason)
      return true
    }
    const rule = this.opts.wrongInput?.find((r) => r.re.test(text))
    if (rule) this.wrongInput = { id: rule.input, reason: rule.reason }

    // La línea que se ve debajo de la barra va traducida con los `texts` del manifiesto, como los pasos. El registro
    // (`tail`) y las últimas líneas se quedan como las escribió el programa: las de un fallo se traducen al final.
    // Una que los `texts` dejan vacía (el JSON que imprime un programa al acabar) solo va al registro.
    const shown = this.opts.translate?.(text) ?? text
    this.remember(text, !!shown)
    if (shown) {
      this.lastLine = shown.length > 200 ? `${shown.slice(0, 199)}…` : shown
      this.lastLineAt = now
    }

    const ninja = NINJA.exec(text)
    if (ninja) {
      const done = Number(ninja[1])
      const total = Number(ninja[2])
      if (total > 0 && done <= total) {
        this.setProgress(done / total, 'ninja', now)
        if (this.source === 'ninja') this.count = { done, total }
      }
      return true
    }
    const cmake = CMAKE.exec(text)
    if (cmake) {
      this.setProgress(Number(cmake[1]) / 100, 'cmake', now)
      return true
    }
    const pct = PERCENT.exec(text)
    if (pct) {
      const v = Number(pct[1].replace(',', '.'))
      if (v >= 0 && v <= 100) this.setProgress(v / 100, 'percent', now)
      return true
    }
    const count = parseCount(text)
    if (count) {
      this.setProgress(count.done / count.total, 'count', now)
      if (this.source === 'count') this.count = count
    }
    return true
  }

  private remember(text: string, shown = true): void {
    this.tail.push(text.length > 300 ? `${text.slice(0, 299)}…` : text)
    if (this.tail.length > 200) this.tail.shift()
    if (!shown) return
    this.lastLines.push(text)
    if (this.lastLines.length > 10) this.lastLines.shift()
  }

  private setProgress(p: number, source: Source, now: number): void {
    // Una fuente peor no pisa a una mejor (un «45%» suelto no pisa a ninja ni al protocolo).
    if (this.source && RANK[source] < RANK[this.source]) return
    // El protocolo da el total de la preparación: si un paso se repite, la barra no retrocede.
    if (source === 'launcher' && this.source === 'launcher' && this.progress != null && p < this.progress) return
    if (this.source !== source) this.samples = []
    this.source = source
    this.progress = p
    this.progressAt = now
    const last = this.samples[this.samples.length - 1]
    if (!last || last.p !== p) this.samples.push({ t: now, p })
    if (this.samples.length > 400) this.samples.splice(0, this.samples.length - 400)
  }

  private setStep(text: string, now: number): void {
    const key = stepKey(text)
    const last = this.steps[this.steps.length - 1]
    const parsed = parseCount(text)
    if (last && last.key === key) {
      // El mismo paso repetido (TotK lo repite cada segundo): el contador que ya había sigue.
      last.text = text
      if (parsed) {
        this.count = parsed
        this.countFromLog = false
      }
      return
    }
    this.steps.push({ text, at: now, key })
    if (this.steps.length > 40) this.steps.shift()
    this.count = parsed
    this.countFromLog = false
  }

  /**
   * Contador leído de un registro de la compilación (cuando la salida no lo da). Un registro que
   * no se ha tocado desde que empezó el paso actual es de un paso anterior: no cuenta.
   */
  externalCount(done: number, total: number, writtenAt?: number): void {
    if (!(total > 0) || done > total) return
    const step = this.steps[this.steps.length - 1]
    if (writtenAt !== undefined && step && writtenAt < step.at - 2000) {
      if (this.countFromLog) this.count = undefined
      return
    }
    if (this.count && !this.countFromLog) return
    this.count = { done, total }
    this.countFromLog = true
  }

  /** El último texto de paso (para explicar un fallo cuando el paso solo habla por «progress»). */
  get lastStepText(): string | undefined {
    return this.steps[this.steps.length - 1]?.text
  }

  /** Segundos que faltan, solo cuando el avance es reciente y constante. */
  private estimate(now: number): number | undefined {
    const p = this.progress
    if (p == null || p < 0.02 || p >= 0.995 || this.samples.length < 3) return undefined
    // Fuera del tramo que sigue el tiempo no se estima, y las muestras de antes (otro ritmo) no cuentan.
    const [from, to] = this.opts.etaSpan ?? [0, 1]
    if (p < from || p >= to - 0.005) return undefined
    if (now - this.progressAt > 150_000) return undefined // parado: mejor no inventar
    const last = this.samples[this.samples.length - 1]
    // La primera muestra del tramo dice cuándo acabó el anterior, no el ritmo de este.
    const entry = from > 0 ? this.samples.find((s) => s.p >= from) : undefined
    let first = this.samples.find((s) => s.t >= now - 240_000 && s.p >= from && s !== entry)
    let minDp = 0.01
    if (!first || last.p - first.p <= minDp) {
      // Un paso lento (horas de shaders) sube menos de un 1 % en 4 minutos: se mira hasta 20 minutos
      // atrás, pero solo dentro del paso actual (el anterior iba a otro ritmo) y entre saltos enteros
      // de la barra: la muestra con la que empezó el paso dice cuándo acabó el anterior.
      const stepAt = this.steps[this.steps.length - 1]?.at ?? 0
      first = this.samples.find((s) => s.t >= now - 1_200_000 && s.t > stepAt && s.p >= from && s !== entry) ?? first
      minDp = 0.0099
    }
    if (!first) return undefined
    const dp = last.p - first.p
    const dt = (last.t - first.t) / 1000
    if (dp <= minDp || dt < 12) return undefined
    const raw = Math.max(0, ((to - p) / dp) * dt - (now - last.t) / 1000)
    this.eta = this.eta === undefined ? raw : this.eta * 0.7 + raw * 0.3
    return Math.round(this.eta)
  }

  snapshot(now = Date.now()): BuildSnapshot {
    const step = this.steps[this.steps.length - 1]
    const recentLine = this.lastLine && (!step || this.lastLineAt >= step.at) ? this.lastLine : undefined
    const detail = step ? step.text : recentLine
    return {
      progress: this.progress,
      detail: detail ?? (this.progress == null ? 'Empezando…' : undefined),
      build: {
        startedAt: this.startedAt,
        steps: this.steps.slice(-8).map(({ text, at }) => ({ text, at })),
        count: this.count,
        eta: this.estimate(now),
        lastSeconds: this.lastSeconds,
        lastLine: recentLine,
        tail: this.tail.slice(-60),
        source: this.source
      }
    }
  }
}

/* ------------------------------ textos y registros ------------------------------ */

const norm = (t: string): string => t.trim().replace(/[.…:]+$/, '').toLowerCase()

/**
 * Traductor de los textos de paso de un juego: claves exactas (sin importar mayúsculas ni los
 * puntos finales) o `/expresión/` con sustituciones ($1...).
 */
export function makeTranslator(texts?: Record<string, string>): ((text: string) => string) | undefined {
  if (!texts || !Object.keys(texts).length) return undefined
  const exact = new Map<string, string>()
  const patterns: [RegExp, string][] = []
  for (const [k, v] of Object.entries(texts)) {
    const m = /^\/(.+)\/([a-z]*)$/.exec(k)
    if (!m) {
      exact.set(norm(k), v)
      continue
    }
    try {
      patterns.push([new RegExp(m[1], m[2].includes('i') ? m[2] : `${m[2]}i`), v])
    } catch {
      /* expresión mal escrita: se ignora */
    }
  }
  return (text) => {
    const e = exact.get(norm(text))
    if (e !== undefined) return e
    for (const [re, v] of patterns) if (re.test(text)) return text.replace(re, v)
    return text
  }
}

const escapeRe = (t: string): string => t.replace(/[.+?^${}()|[\]\\]/g, '\\$&')

/** Ficheros que encajan con un patrón absoluto con * en algún tramo (p. ej. …/temp/dkb-*\/logs/compile.log). */
export async function globFiles(pattern: string): Promise<string[]> {
  const parts = pattern.replace(/\\/g, '/').split('/').filter((p, i) => p || i === 0)
  let bases = [/^[a-z]:$/i.test(parts[0]) ? `${parts[0]}/` : parts[0] || '/']
  for (const part of parts.slice(1)) {
    const next: string[] = []
    if (part.includes('*')) {
      const re = new RegExp(`^${part.split('*').map(escapeRe).join('.*')}$`, 'i')
      for (const b of bases) for (const n of await readdir(b).catch(() => [] as string[])) if (re.test(n)) next.push(join(b, n))
    } else for (const b of bases) next.push(join(b, part))
    bases = next.slice(0, 200)
    if (!bases.length) break
  }
  return bases
}

/** El último «[n/m]» del registro más reciente (escrito desde `since`) de los que encajan. */
export async function countFromLogs(patterns: string[], since: number): Promise<{ done: number; total: number; mtime: number } | undefined> {
  let newest: { file: string; mtime: number; size: number } | undefined
  for (const pat of patterns) {
    for (const file of await globFiles(pat)) {
      const st = await stat(file).catch(() => null)
      if (st?.isFile() && st.mtimeMs >= since - 5000 && (!newest || st.mtimeMs > newest.mtime)) newest = { file, mtime: st.mtimeMs, size: st.size }
    }
  }
  if (!newest) return undefined
  const fh = await open(newest.file, 'r').catch(() => null)
  if (!fh) return undefined
  try {
    const len = Math.min(newest.size, 32 * 1024)
    const buf = Buffer.alloc(len)
    await fh.read(buf, 0, len, newest.size - len)
    const text = buf.toString('utf8')
    let last: { done: number; total: number; mtime: number } | undefined
    for (const m of text.matchAll(/\[(\d+)\/(\d+)\]/g)) {
      const done = Number(m[1])
      const total = Number(m[2])
      if (total > 0 && done <= total) last = { done, total, mtime: newest.mtime }
    }
    return last
  } finally {
    await fh.close()
  }
}
