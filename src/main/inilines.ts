// Leer y cambiar una clave de un INI o un TOML línea a línea, respetando comentarios, orden y claves
// desconocidas. Sin Electron, para probarlo con Node.

function splitKey(key: string): { section: string; name: string } {
  const i = key.lastIndexOf('/')
  return i < 0 ? { section: '', name: key } : { section: key.slice(0, i), name: key.slice(i + 1) }
}

// Una sección puede llevar un comentario detrás: «[audio] ; volumes in percent» (PokePark).
const SECTION_RE = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/
const KV_RE = /^(\s*)([^=;#\s[][^=]*?)(\s*)=(\s*)(.*?)\s*$/

/**
 * En un INI, un «;» con un espacio delante empieza un comentario, como en inih: PokePark lo pone detrás de
 * casi cada valor («scale = 0 ; internal resolution…»). Al leer no cuenta, y al cambiar el valor se deja
 * donde estaba. `space` es lo que hay entre el «=» y el valor.
 */
function inlineComment(space: string, raw: string): { value: string; comment: string } {
  if (space && raw.startsWith(';')) return { value: '', comment: ` ${raw}` }
  const m = /^(.*?)(\s+;.*)$/.exec(raw)
  return m ? { value: m[1], comment: m[2] } : { value: raw, comment: '' }
}

/**
 * En un INI, una clave sin sección se busca en todo el fichero: muchos juegos (DKB, TotK, MKW)
 * leen el INI sin hacer caso de las secciones, gana la última línea y ellos mismos la reescriben
 * dentro de su sección. En TOML, sin sección es solo lo de antes de la primera sección.
 */
const anywhere = (format: 'ini' | 'toml', section: string): boolean => format === 'ini' && section === ''

export function lineGet(text: string, key: string, format: 'ini' | 'toml' = 'ini'): string | undefined {
  const { section, name } = splitKey(key)
  const any = anywhere(format, section)
  let current = ''
  let found: string | undefined
  for (const line of text.split(/\r?\n/)) {
    const s = SECTION_RE.exec(line)
    if (s) {
      current = s[1].trim()
      continue
    }
    const kv = KV_RE.exec(line)
    // La última línea activa es la que vale.
    if (kv && kv[2].trim() === name && (current === section || any)) found = format === 'ini' ? inlineComment(kv[4], kv[5]).value : kv[5]
  }
  return found
}

export function lineSet(text: string, key: string, value: string, format: 'ini' | 'toml'): string {
  const { section, name } = splitKey(key)
  const any = anywhere(format, section)
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const lines = text.length ? text.split(/\r?\n/) : []
  let current = ''
  let sectionEnd = -1
  let spaced = format === 'toml'
  let hits = 0
  for (let i = 0; i < lines.length; i++) {
    const s = SECTION_RE.exec(lines[i])
    if (s) {
      if (current === section && sectionEnd === -1 && section !== '') sectionEnd = i
      current = s[1].trim()
      continue
    }
    const kv = KV_RE.exec(lines[i])
    if (!kv) continue
    spaced = kv[3].length > 0 || kv[4].length > 0
    // Se cambian todas las líneas de la clave (si está repetida, la que gana también).
    if (kv[2].trim() === name && (current === section || any)) {
      const comment = format === 'ini' ? inlineComment(kv[4], kv[5]).comment : ''
      lines[i] = `${kv[1]}${kv[2]}${kv[3]}=${kv[4]}${value}${comment}`
      hits++
    }
  }
  if (hits) return lines.join(eol)
  const newLine = spaced ? `${name} = ${value}` : `${name}=${value}`
  if (section === '') {
    // Antes de la primera sección.
    const firstSection = lines.findIndex((l) => SECTION_RE.test(l))
    if (firstSection < 0) lines.push(newLine)
    else lines.splice(firstSection, 0, newLine)
  } else if (current === section && sectionEnd === -1) {
    // La sección es la última del fichero.
    while (lines.length && lines[lines.length - 1].trim() === '') lines.pop()
    lines.push(newLine)
  } else if (sectionEnd >= 0) {
    let at = sectionEnd
    while (at > 0 && lines[at - 1].trim() === '') at--
    lines.splice(at, 0, newLine)
  } else {
    while (lines.length && lines[lines.length - 1].trim() === '') lines.pop()
    if (lines.length) lines.push('')
    lines.push(`[${section}]`, newLine)
  }
  // El salto final del fichero ya viene como una última línea vacía: no se duplica.
  while (lines.length && lines[lines.length - 1] === '') lines.pop()
  return lines.join(eol) + (text.endsWith('\n') || !text ? eol : '')
}
