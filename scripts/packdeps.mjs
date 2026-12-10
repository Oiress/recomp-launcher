// Las dependencias de producción que le faltan a un app.asar ya empaquetado. Sin una, el launcher no
// arranca («Cannot find module») y tampoco puede actualizarse solo. Así salió la 0.5.1: compilada con un
// node_modules enlazado (junction), electron-builder dejó fuera pend y buffer-crc32.
//
// Las de producción son las de package-lock.json que no son de desarrollo, también las de las dependencias.
// Las opcionales solo cuentan si están instaladas: las de otro sistema no lo están.
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(import.meta.url)

/** Las que faltan, por su nombre (una anidada, «padre › hija»). Vacío si no falta ninguna. */
export function missingDependencies(root, asarPath) {
  const { listPackage } = require('@electron/asar')
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'))
  const packed = new Set(listPackage(asarPath).map((f) => f.replace(/\\/g, '/').replace(/^\//, '')))
  const unpacked = `${asarPath}.unpacked`
  return Object.entries(lock.packages ?? {})
    .filter(([key, p]) => key.startsWith('node_modules/') && !p.dev && !p.devOptional && !p.extraneous)
    .filter(([key, p]) => !p.optional || existsSync(join(root, key)))
    .map(([key]) => key)
    .filter((key) => !packed.has(`${key}/package.json`) && !existsSync(join(unpacked, key, 'package.json')))
    .map((key) => key.replace(/^node_modules\//, '').replaceAll('/node_modules/', ' › '))
}
