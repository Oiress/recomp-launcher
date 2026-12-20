import type { RecompManifest } from '@shared/types'

/**
 * Une el manifiesto del juego con el del catálogo: lo del catálogo gana, campo a campo.
 *
 * En las listas con id (inputs, ajustes, acciones...), lo del catálogo con el mismo id corrige lo del
 * juego. Lo que el juego no tiene se añade solo si se sostiene por sí mismo: un input con sus formatos,
 * un ajuste con sus opciones, una acción que hace algo. Si el catálogo solo lo traduce o lo explica, se
 * deja fuera: si el juego cambia el nombre de un input, el launcher no debe pedir un fichero que no va
 * a ningún sitio.
 *
 * Con `add: false` solo corrige lo que ya está, sin añadir nada: para volver a aplicar un parche sin repetir lo que
 * añadió la primera vez.
 *
 * Sin Electron, para poder probarlo con Node.
 */
export function mergeManifest(file: RecompManifest | undefined, patch: RecompManifest | undefined, { add = true }: { add?: boolean } = {}): RecompManifest | undefined {
  if (!patch) return file
  const base: RecompManifest = file ?? {}
  const byId = <T extends { id?: string }>(a: T[] | undefined, b: T[] | undefined, standsAlone: (x: T) => boolean): T[] | undefined => {
    if (!b) return a
    const out = [...(a ?? [])]
    for (const x of b) {
      const i = x.id ? out.findIndex((y) => y.id === x.id) : -1
      if (i >= 0) out[i] = { ...out[i], ...x }
      else if (add && standsAlone(x)) out.push(x)
    }
    return out
  }
  const m: RecompManifest = { ...base, ...patch, fromFile: !!file?.fromFile }
  if (base.start || patch.start) m.start = { ...base.start, ...patch.start }
  if (base.prepare || patch.prepare) {
    m.prepare = { ...base.prepare, ...patch.prepare }
    if (base.prepare?.options || patch.prepare?.options) {
      m.prepare.options = byId(base.prepare?.options, patch.prepare?.options, (x) => Array.isArray(x.args))
    }
  }
  if (base.folders || patch.folders) m.folders = { ...base.folders, ...patch.folders }
  if (base.exit_codes || patch.exit_codes) m.exit_codes = { ...base.exit_codes, ...patch.exit_codes }
  m.inputs = byId(base.inputs, patch.inputs, (x) => !!x.formats?.length)
  m.config = byId(base.config, patch.config, (x) => !!(x.file && x.format))
  m.settings = byId(base.settings, patch.settings, (x) => !!(x.choices?.length || x.slider))
  m.actions = byId(base.actions, patch.actions, (x) => !!(x.open || x.clear || x.run))
  m.groups = byId(base.groups, patch.groups, () => true)
  return m
}
