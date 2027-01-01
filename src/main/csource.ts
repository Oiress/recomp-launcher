/**
 * Lo justo para leer una lista de logros en el código de un juego (C, C++ o Rust): los textos entre comillas y las
 * tablas `{1, "id", "Nombre"}`. No entiende el código: solo busca filas.
 *
 * Sin dependencias: se puede probar con Node.
 */

export interface CValue {
  kind: 'text' | 'number' | 'name'
  text: string
}

/** Un texto entre comillas, o varios seguidos («"dos " "trozos"»), como trozo de una expresión regular. */
export const LITERAL = String.raw`"(?:[^"\\\n]|\\[\s\S])*"(?:\s*"(?:[^"\\\n]|\\[\s\S])*")*`

/** El texto de un literal de C, sin las comillas. `\xNN` y `\NNN` son bytes de UTF-8. */
export function cText(raw: string): string {
  const bytes = (s: string): string => Buffer.from(s, 'utf8').toString('latin1')
  const simple: Record<string, string> = { n: '\n', t: '\t', r: '\r' }
  const out = bytes(raw).replace(
    /\\(?:x([0-9a-fA-F]{1,2})|u([0-9a-fA-F]{4})|U([0-9a-fA-F]{8})|([0-7]{1,3})|([\s\S]))/g,
    (_m, hex?: string, u4?: string, u8?: string, oct?: string, one?: string) => {
      if (hex) return String.fromCharCode(parseInt(hex, 16))
      if (oct) return String.fromCharCode(parseInt(oct, 8) & 0xff)
      const code = u4 ?? u8
      if (code) return parseInt(code, 16) <= 0x10ffff ? bytes(String.fromCodePoint(parseInt(code, 16))) : ''
      return simple[one ?? ''] ?? one ?? ''
    }
  )
  return Buffer.from(out, 'latin1').toString('utf8')
}

/** El texto de uno o varios literales seguidos, con sus comillas («"dos " "trozos"» → «dos trozos»). */
export function literalText(raw: string): string {
  return [...raw.matchAll(/"((?:[^"\\\n]|\\[\s\S])*)"/g)].map((m) => cText(m[1])).join('')
}

/** El mismo fichero sin sus comentarios (`//` y `/* … *\/`). Lo que va entre comillas no se toca. */
export function withoutComments(source: string): string {
  return source.replace(/"(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\.)'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => (m.startsWith('/') ? ' ' : m))
}

/**
 * Las filas `{1, "id", "Nombre", C::Story, 0}` de un fichero de C o C++: lo que va entre llaves con solo textos,
 * números y nombres, separados por comas. Lo demás (el código, las llaves con otras dentro) no cuenta.
 */
export function cRows(source: string): CValue[][] {
  const token =
    /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(?<text>"(?:[^"\\\n]|\\[\s\S])*")|'(?:[^'\\\n]|\\.)+'|(?<number>[-+]?\d[\w.']*)|(?<name>[A-Za-z_]\w*(?:::[A-Za-z_]\w*)*)|(?<mark>[\s\S])/g
  const rows: CValue[][] = []
  let row: CValue[] | null = null
  /** Lo último de la fila: el principio o una coma (toca un valor), un valor, o un texto (el siguiente se le une). */
  let last: 'comma' | 'value' | 'text' = 'comma'
  for (const m of source.matchAll(token)) {
    const { text, number, name, mark } = m.groups ?? {}
    if (text === undefined && number === undefined && name === undefined && mark === undefined) {
      // Espacios y comentarios no cuentan; un carácter ('a') no es de una fila de logros.
      if (m[0].startsWith("'")) row = null
      continue
    }
    if (mark === '{') {
      row = []
      last = 'comma'
      continue
    }
    if (!row) continue
    if (mark === '}') {
      if (row.length) rows.push(row)
      row = null
    } else if (mark === ',') {
      if (last === 'comma') row = null
      else last = 'comma'
    } else if (mark !== undefined) {
      row = null
    } else if (text !== undefined && last === 'text') {
      // "dos " "trozos": en C son un solo texto.
      row[row.length - 1].text += cText(text.slice(1, -1))
    } else if (last !== 'comma') {
      row = null
    } else {
      row.push(text !== undefined ? { kind: 'text', text: cText(text.slice(1, -1)) } : { kind: number !== undefined ? 'number' : 'name', text: number ?? name ?? '' })
      last = text !== undefined ? 'text' : 'value'
    }
  }
  return rows
}
