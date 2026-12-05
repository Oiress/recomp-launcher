import * as nodeFs from 'node:fs'
import { createRequire } from 'node:module'

/**
 * El fs de Node sin el asar de Electron. Dentro de Electron, el fs normal trata cualquier ruta que acabe
 * en «.asar» como un paquete que abrir: no deja escribir un app.asar («Invalid package»), lo ve como una
 * carpeta y no deja borrar la carpeta que lo contiene (lo deja abierto: EBUSY). Para ficheros de verdad
 * (descomprimir, mover, borrar) se usa original-fs, que es el fs de Node tal cual. Fuera de Electron (las
 * pruebas con Node) no existe, y vale el normal.
 */
export const rawFs: typeof nodeFs = process.versions.electron
  ? (createRequire(import.meta.url)('original-fs') as typeof nodeFs)
  : nodeFs
