// Publica una versión del launcher en GitHub: compila, empaqueta el zip de Windows (y el APK de
// Android, si tienes la clave de firma) y crea la release con las notas de su apartado en CHANGELOG.md.
// El launcher (en Windows y en Android) busca esa release al abrir y se actualiza.
//
//   npm run release                  compila y publica la versión de package.json
//   npm run release -- --solo-zip    solo compila el zip (para probarlo), sin publicar nada
//   npm run release -- --sin-android publica sin la app Android
//
// Se compila en release/publish, no en release/win-unpacked: la app que tengas abierta no se toca.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { missingDependencies } from './packdeps.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const version = pkg.version
const tag = `v${version}`
const zipName = `RecompLauncher-${version}-win-x64.zip`
const outDir = join(root, 'release', 'publish')
const zipOnly = process.argv.includes('--solo-zip')

const fail = (msg) => {
  console.error(`\n✗ ${msg}`)
  process.exit(1)
}
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

function findGh() {
  const candidates = ['gh', join(process.env.LOCALAPPDATA ?? '', 'Programs', 'GitHubCLI', 'bin', 'gh.exe'), 'C:\\Program Files\\GitHub CLI\\gh.exe']
  return candidates.find((c) => spawnSync(c, ['--version'], { encoding: 'utf8' }).status === 0)
}

/** El apartado «## <versión>» de CHANGELOG.md, sin el título. */
function notesFor(v) {
  const file = join(root, 'CHANGELOG.md')
  if (!existsSync(file)) return null
  const lines = readFileSync(file, 'utf8').split(/\r?\n/)
  const head = new RegExp(`^##\\s+v?${v.replace(/\./g, '\\.')}\\s*$`)
  const start = lines.findIndex((l) => head.test(l))
  if (start < 0) return null
  let end = lines.findIndex((l, i) => i > start && /^##\s/.test(l))
  if (end < 0) end = lines.length
  return lines.slice(start + 1, end).join('\n').trim() || null
}

/** owner/repo de origin (https o ssh). */
function originRepo() {
  const url = git('remote', 'get-url', 'origin')
  const m = /github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/.exec(url)
  if (!m) fail(`origin no es un repositorio de GitHub: ${url}`)
  return m[1]
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', shell: true })
  if (r.status !== 0) fail(`Falló: ${cmd} ${args.join(' ')}`)
}

// 1. Antes de compilar: que se pueda publicar.
const notes = notesFor(version)
let gh
let repo
let head
if (!zipOnly) {
  if (!notes) fail(`CHANGELOG.md no tiene el apartado «## ${version}» con las novedades.`)
  if (git('status', '--porcelain')) fail('Hay cambios sin guardar: haz commit antes de publicar.')
  try {
    git('fetch', '--quiet', 'origin')
  } catch {
    fail('No puedo hablar con GitHub (git fetch falló).')
  }
  head = git('rev-parse', 'HEAD')
  let upstream = ''
  try {
    upstream = git('rev-parse', '@{u}')
  } catch {
    fail('La rama actual no sigue a ninguna de GitHub: súbela antes de publicar.')
  }
  if (head !== upstream) fail('El commit actual no está subido a GitHub (o hay cambios allí que no tienes): haz push o pull antes de publicar.')
  gh = findGh()
  if (!gh) fail('Hace falta GitHub CLI (gh) con tu sesión iniciada.')
  repo = originRepo()
  if (spawnSync(gh, ['release', 'view', tag, '--repo', repo], { encoding: 'utf8' }).status === 0) {
    fail(`La release ${tag} ya existe en ${repo}. Sube la versión en package.json antes de publicar otra.`)
  }
}

// 2. Compilar y empaquetar el zip.
console.log(`\n· Compilando Recomp Launcher ${version}…`)
rmSync(outDir, { recursive: true, force: true })
run('npx', ['electron-vite', 'build'])
run('npx', ['electron-builder', '--win', 'zip', '--publish', 'never', '--config.directories.output=release/publish'])
const zip = join(outDir, zipName)
if (!existsSync(zip)) fail(`No encuentro ${zipName} en release/publish.`)
// Que el paquete lleve todas las dependencias de producción: sin una, el launcher no arranca ni puede
// actualizarse solo (ver packdeps.mjs).
const missing = missingDependencies(root, join(outDir, 'win-unpacked', 'resources', 'app.asar'))
if (missing.length) {
  fail(`Al paquete le faltan dependencias: ${missing.join(', ')}. ¿Es node_modules un enlace (junction)? Compila con una copia de verdad.`)
}
const sha = createHash('sha256').update(readFileSync(zip)).digest('hex')
const mb = (statSync(zip).size / 1024 / 1024).toFixed(1)
console.log(`\n✓ ${zipName} (${mb} MB)\n  SHA-256 ${sha}\n  ${zip}`)
if (zipOnly) process.exit(0)

// 2b. La app Android (RecompLauncher-<versión>-android.apk), firmada con tu clave. Sin clave, la release
// sale solo con el zip: la clave no se crea sola (npm run android -- clave).
const apkName = `RecompLauncher-${version}-android.apk`
const apk = join(outDir, apkName)
const keystore = process.env.RL_ANDROID_KEYSTORE || join(homedir(), '.recomp-launcher', 'android-release.jks')
const assets = [zip]
if (process.argv.includes('--sin-android')) console.log('\n· Sin la app Android (--sin-android).')
else if (!existsSync(keystore)) console.log('\n· Sin la app Android: no hay clave de firma (créala con «npm run android -- clave»).')
else {
  console.log('\n· Compilando la app Android…')
  run('node', ['scripts/android.mjs', 'release'])
  if (!existsSync(apk)) fail(`No encuentro ${apkName} en release/publish.`)
  assets.push(apk)
}

// 3. Publicar la release con el zip y las notas.
const tmp = mkdtempSync(join(tmpdir(), 'rl-release-'))
const notesFile = join(tmp, 'notas.md')
writeFileSync(notesFile, notes)
console.log(`\n· Publicando ${tag} en ${repo}…`)
const r = spawnSync(gh, ['release', 'create', tag, ...assets, '--repo', repo, '--target', head, '--title', `Recomp Launcher ${version}`, '--notes-file', notesFile], {
  cwd: root,
  encoding: 'utf8'
})
rmSync(tmp, { recursive: true, force: true })
if (r.status !== 0) fail(`gh release create falló:\n${r.stderr || r.stdout}`)
console.log(`\n✓ Publicada: ${r.stdout.trim()}`)
