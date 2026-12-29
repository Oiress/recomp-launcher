// Para probar con Node los .ts que importan sin extensión ('./updatecore') o con '@shared/…' y '@renderer/…':
//   node --import ./tests/ts-resolve.mjs <prueba>
// Node 24 ejecuta los .ts directamente; solo le falta saber qué fichero es cada import.
import { register } from 'node:module'

const folders = {
  '@shared/': new URL('../src/shared/', import.meta.url).href,
  '@renderer/': new URL('../src/renderer/src/', import.meta.url).href
}
register(
  'data:text/javascript,' +
    encodeURIComponent(`
const FOLDERS = ${JSON.stringify(folders)}
export async function resolve(spec, ctx, next) {
  try {
    return await next(spec, ctx)
  } catch (err) {
    const at = Object.keys(FOLDERS).find((f) => spec.startsWith(f))
    if (at) return next(FOLDERS[at] + spec.slice(at.length) + (/\\.[a-z]+$/.test(spec) ? '' : '.ts'), ctx)
    if (spec.startsWith('.') && !/\\.[a-z]+$/.test(spec)) return next(spec + '.ts', ctx)
    throw err
  }
}`)
)
