// App Android del launcher: compila la interfaz (src/android), la copia al proyecto nativo (android/)
// y hace el APK con Gradle.
//
//   npm run android                       APK de pruebas (debug), en android/app/build/outputs/apk/debug
//   npm run android -- install            y lo instala en el móvil conectado por adb (USB o wifi)
//   npm run android -- install --abrir    y además lo abre
//   npm run android -- devices            los móviles que ve adb
//   npm run android -- release            APK firmado para publicar: release/publish/RecompLauncher-<v>-android.apk
//   npm run android -- clave              crea la clave de firma (te pide la contraseña; solo una vez)
//
// No toca las variables de entorno del sistema: JAVA_HOME y ANDROID_HOME se ponen solo para los
// programas que lanza. Si no están puestas, se buscan el JDK 21 y el SDK en su sitio de siempre.
//
// La clave de firma es tuya y vive fuera del repositorio (~/.recomp-launcher/android-release.jks).
// Su contraseña se guarda cifrada con DPAPI (solo tu usuario de Windows la puede leer) y se pasa a
// Gradle en el entorno, nunca en un fichero en claro ni en la línea de órdenes.
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const androidDir = join(root, 'android')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const win = process.platform === 'win32'
const exe = (name) => (win ? `${name}.exe` : name)
const args = process.argv.slice(2)
const command = args.find((a) => !a.startsWith('-')) ?? 'debug'
const flag = (name) => args.includes(`--${name}`)
const option = (name) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : undefined
}

const appId = 'io.github.oiress.recomplauncher'
const keyDir = join(homedir(), '.recomp-launcher')
const keystore = process.env.RL_ANDROID_KEYSTORE || join(keyDir, 'android-release.jks')
const keyPassFile = join(keyDir, 'android-release.pass')

const fail = (msg) => {
  console.error(`\n✗ ${msg}`)
  process.exit(1)
}

function findJdk() {
  const ok = (p) => p && existsSync(join(p, 'bin', exe('java')))
  if (ok(process.env.JAVA_HOME)) return process.env.JAVA_HOME
  const local = process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local')
  const places = [join(local, 'Programs', 'OpenJDK'), 'C:\\Program Files\\Microsoft', 'C:\\Program Files\\Eclipse Adoptium']
  for (const base of places) {
    if (!existsSync(base)) continue
    const found = readdirSync(base)
      .filter((d) => /^jdk-21/.test(d))
      .sort()
      .reverse()
      .map((d) => join(base, d))
      .find(ok)
    if (found) return found
  }
  const studio = 'C:\\Program Files\\Android\\Android Studio\\jbr'
  if (ok(studio)) return studio
  fail('No encuentro el JDK 21. Instálalo (winget install Microsoft.OpenJDK.21) o pon JAVA_HOME.')
}

function findSdk() {
  const local = process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local')
  const places = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, join(local, 'Android', 'Sdk')]
  const found = places.find((p) => p && existsSync(join(p, 'platform-tools')))
  if (!found) fail('No encuentro el SDK de Android. Instálalo o pon ANDROID_HOME.')
  return found
}

const jdk = findJdk()
const sdk = findSdk()
const adb = join(sdk, 'platform-tools', exe('adb'))
const env = { ...process.env, JAVA_HOME: jdk, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk }
env.PATH = `${join(jdk, 'bin')}${win ? ';' : ':'}${env.PATH ?? env.Path ?? ''}`

function run(cmd, cmdArgs, opts = {}) {
  const r = spawnSync(cmd, cmdArgs, { cwd: root, stdio: 'inherit', env, ...opts })
  if (r.error) fail(`No puedo ejecutar ${cmd}: ${r.error.message}`)
  if (r.status !== 0) fail(`Falló: ${[cmd, ...cmdArgs].join(' ')}`)
  return r
}

const node = (script, scriptArgs) => run(process.execPath, [join(root, 'node_modules', ...script), ...scriptArgs])

function gradle(...tasks) {
  // Con .\ delante: cmd puede no buscar en la carpeta actual (NoDefaultCurrentDirectoryInExePath).
  if (win) run('cmd.exe', ['/d', '/s', '/c', `.\\gradlew.bat ${tasks.join(' ')}`], { cwd: androidDir })
  else run('./gradlew', tasks, { cwd: androidDir })
}

/** La interfaz (Vite) y su copia al proyecto nativo (Capacitor). */
function web() {
  console.log('\n▸ Interfaz')
  node(['vite', 'bin', 'vite.js'], ['build', '-c', 'vite.android.config.mts'])
  console.log('\n▸ Proyecto Android')
  node(['@capacitor', 'cli', 'bin', 'capacitor'], ['sync', 'android'])
}

function devices() {
  const r = spawnSync(adb, ['devices', '-l'], { encoding: 'utf8', env })
  if (r.status !== 0) fail('adb no contesta.')
  return r.stdout
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [serial, state] = l.split(/\s+/)
      const model = /model:(\S+)/.exec(l)?.[1]
      return { serial, state, model }
    })
}

/** El móvil donde instalar: --device <serie>, o el único conectado y autorizado. */
function pickDevice() {
  const list = devices()
  const wanted = option('device')
  if (wanted) {
    const d = list.find((x) => x.serial === wanted)
    if (!d) fail(`adb no ve ${wanted}.`)
    return d.serial
  }
  const ready = list.filter((d) => d.state === 'device')
  if (list.some((d) => d.state === 'unauthorized'))
    console.log('  Hay un móvil sin autorizar: acepta en su pantalla el aviso de «¿Permitir depuración USB?».')
  if (ready.length === 0) fail('No hay ningún móvil listo. Conéctalo por USB con la depuración USB activada (o empareja el wifi con adb pair).')
  if (ready.length > 1) fail(`Hay varios: elige uno con --device <serie> (${ready.map((d) => d.serial).join(', ')}).`)
  return ready[0].serial
}

/** La contraseña de la clave, descifrada en memoria (DPAPI) o del entorno. */
function keyPassword() {
  if (process.env.RL_ANDROID_KEYSTORE_PASSWORD) return process.env.RL_ANDROID_KEYSTORE_PASSWORD
  if (!win || !existsSync(keyPassFile)) return null
  const ps = `$s = Get-Content -LiteralPath $env:RL_PASS_FILE | ConvertTo-SecureString; $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s); [Console]::Out.Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($b)); [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b)`
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
    encoding: 'utf8',
    env: { ...process.env, RL_PASS_FILE: keyPassFile }
  })
  if (r.status !== 0 || !r.stdout) fail('No puedo leer la contraseña guardada de la clave de firma.')
  return r.stdout
}

switch (command) {
  case 'debug':
  case 'install': {
    web()
    console.log('\n▸ APK de pruebas')
    gradle('assembleDebug')
    const apk = join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
    console.log(`\n✓ ${apk} (${(statSync(apk).size / 1048576).toFixed(1)} MB)`)
    if (command === 'install') {
      const serial = pickDevice()
      console.log(`\n▸ Instalando en ${serial}`)
      run(adb, ['-s', serial, 'install', '-r', apk])
      if (flag('abrir')) run(adb, ['-s', serial, 'shell', 'am', 'start', '-n', `${appId}.debug/${appId}.MainActivity`])
      console.log('\n✓ Instalado')
    }
    break
  }
  case 'devices': {
    const list = devices()
    if (!list.length) console.log('adb no ve ningún móvil.')
    for (const d of list) console.log(`${d.serial}\t${d.state}${d.model ? `\t${d.model}` : ''}`)
    break
  }
  case 'release': {
    const password = keyPassword()
    if (!existsSync(keystore) || !password) fail('Falta la clave de firma: créala con «npm run android -- clave».')
    web()
    console.log('\n▸ APK firmado')
    env.RL_ANDROID_KEYSTORE = keystore
    env.RL_ANDROID_KEYSTORE_PASSWORD = password
    gradle('assembleRelease')
    const apk = join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
    if (!existsSync(apk)) fail('Gradle no ha dejado el APK firmado (¿falta la firma?).')
    const out = join(root, 'release', 'publish')
    mkdirSync(out, { recursive: true })
    const dest = join(out, `RecompLauncher-${pkg.version}-android.apk`)
    copyFileSync(apk, dest)
    console.log(`\n✓ ${dest} (${(statSync(dest).size / 1048576).toFixed(1)} MB)`)
    break
  }
  case 'clave': {
    if (!win) fail('Esto es solo para Windows (la contraseña se guarda con DPAPI).')
    if (existsSync(keystore)) fail(`Ya tienes una clave en ${keystore}. No la sobrescribo: si la pierdes, los móviles no aceptarán las actualizaciones.`)
    mkdirSync(keyDir, { recursive: true })
    // La contraseña la escribes tú, con tres intentos; keytool la recibe en el entorno y aquí solo
    // queda cifrada. El script va codificado (-EncodedCommand): si falla, no se imprime entero.
    const ps = [
      'for ($i = 0; $i -lt 3; $i++) {',
      "  $p = Read-Host 'Contraseña para la clave de firma (mínimo 6 caracteres)' -AsSecureString",
      "  $q = Read-Host 'Repítela' -AsSecureString",
      '  $a = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p))',
      '  $b = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($q))',
      "  if ($a -ne $b) { Write-Host 'No coinciden. Vuelve a escribirlas.'; continue }",
      "  if ($a.Length -lt 6) { Write-Host 'Es demasiado corta. Vuelve a escribirla.'; continue }",
      '  break',
      '}',
      'if ($a -ne $b -or $a.Length -lt 6) { exit 1 }',
      '$env:RL_KS_PASS = $a',
      "& (Join-Path $env:JAVA_HOME 'bin\\keytool.exe') -genkeypair -keystore $env:RL_KEYSTORE -alias recomp-launcher -keyalg RSA -keysize 4096 -validity 36500 -dname 'CN=Recomp Launcher' -storepass:env RL_KS_PASS -keypass:env RL_KS_PASS",
      'if ($LASTEXITCODE -ne 0) { exit 2 }',
      '$p | ConvertFrom-SecureString | Set-Content -LiteralPath $env:RL_PASS_FILE',
      'Remove-Item Env:RL_KS_PASS'
    ].join('\n')
    const r = spawnSync('powershell.exe', ['-NoProfile', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')], {
      cwd: root,
      stdio: 'inherit',
      env: { ...env, RL_KEYSTORE: keystore, RL_PASS_FILE: keyPassFile }
    })
    if (r.status === 1) fail('No se ha creado la clave: las contraseñas no coincidían o eran cortas. Vuelve a probar con «npm run android -- clave».')
    if (r.status !== 0 || !existsSync(keystore) || !existsSync(keyPassFile)) fail('No se ha creado la clave: mira el error de arriba.')
    console.log(`\n✓ Clave creada en ${keystore}. Haz una copia de seguridad de esa carpeta: sin ella no se puede actualizar la app publicada.`)
    break
  }
  default:
    fail(`No sé hacer «${command}». Mira las opciones al principio de scripts/android.mjs.`)
}
