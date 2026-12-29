// Cómo se escriben los tamaños y las fechas. Las páginas se pintan al publicarlas y el navegador las repasa al abrirlas:
// tienen que decir lo mismo en los dos sitios, así que aquí no se pregunta la hora ni el idioma del sistema.

const MB = 1024 ** 2
const GB = 1024 ** 3
const comma = (n: number, digits: number): string => n.toFixed(digits).replace('.', ',')

/** «153 MB», «1,3 MB», «2,15 GB». */
export function size(n: number): string {
  if (n >= GB) return `${comma(n / GB, 2)} GB`
  if (n >= MB) return `${comma(n / MB, n >= 100 * MB ? 0 : 1)} MB`
  return `${Math.max(1, Math.round(n / 1024))} KB`
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']

/** «29 dic 2026». */
export function day(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

/** «1 juego», «45 juegos». */
export const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

/** Una lista en una frase: «Windows, Linux y Android». */
export function list(items: string[]): string {
  if (items.length < 2) return items.join('')
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`
}

/** El primer trozo de un texto que cabe en `max`, sin partir una frase si se puede: para lo que enseñan los buscadores. */
export function brief(s: string, max = 158): string {
  if (s.length <= max) return s
  const cut = s.slice(0, max)
  const stop = cut.lastIndexOf('. ')
  if (stop > max * 0.5) return cut.slice(0, stop + 1)
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`
}
