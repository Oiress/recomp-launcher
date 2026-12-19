// Para probar con Node los .ts que importan sin extensión ('./updatecore') o con '@shared/…':
//   node --import ./tests/ts-resolve.mjs <prueba>
// Node 24 ejecuta los .ts directamente; solo le falta saber qué fichero es cada import.
import { register } from 'node:module'

const shared = new URL('../src/shared/', import.meta.url).href
register(
  'data:text/javascript,' +
    encodeURIComponent(`
const SHARED = ${JSON.stringify(shared)}
export async function resolve(spec, ctx, next) {
  try {
    return await next(spec, ctx)
  } catch (err) {
    if (spec.startsWith('@shared/')) return next(SHARED + spec.slice(8) + (/\\.[a-z]+$/.test(spec) ? '' : '.ts'), ctx)
    if (spec.startsWith('.') && !/\\.[a-z]+$/.test(spec)) return next(spec + '.ts', ctx)
    throw err
  }
}`)
)
