// El instalador de las versiones nuevas del launcher en Linux (LINUX_APPLY_SCRIPT, en src/main/updatecore.ts),
// con launchers falsos: scripts de sh con nombre de AppImage que hacen lo que toca en cada caso. Solo en Linux:
//   node --import ./tests/ts-resolve.mjs tests/linux/instalador.mjs
// Solo cierra los procesos que arranca la propia prueba.
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

if (process.platform !== 'linux') {
  console.log('Esta prueba es solo para Linux.')
  process.exit(0)
}
const u = await import(new URL('../../src/main/updatecore.ts', import.meta.url).href)

let ok = 0
let bad = 0
const check = (cond, what, detail = '') => {
  if (cond) ok++
  else bad++
  console.log(`${cond ? 'OK   ' : 'FALLA'} ${what}${detail ? ` — ${detail}` : ''}`)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const alive = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
const q = (s) => `'${s.replace(/'/g, `'\\''`)}'`

const ROOT = mkdtempSync(join(tmpdir(), 'rl-instalador-'))
const LAUNCHED = join(ROOT, 'lanzados.log')
const PIDS = join(ROOT, 'pids')
mkdirSync(PIDS)
const started = new Set()
const pidOf = (name) => {
  const f = join(PIDS, `${name}.pid`)
  if (!existsSync(f)) return undefined
  const pid = Number(readFileSync(f, 'utf8').trim())
  started.add(pid)
  return pid
}
const launched = () => (existsSync(LAUNCHED) ? readFileSync(LAUNCHED, 'utf8').trim().split('\n').filter(Boolean) : [])

/** Un launcher falso: `body` es lo que hace después de apuntarse. */
function fake(file, name, body) {
  writeFileSync(
    file,
    `#!/bin/sh\necho "${name} $*" >> ${q(LAUNCHED)}\necho $$ > ${q(join(PIDS, `${name}.pid`))}\n${body}\n`
  )
  chmodSync(file, 0o755)
}
// La de antes: se queda abierta, como un launcher.
const oldBody = 'exec sleep 60'
// La buena: guarda el resultado que ve (el launcher lo lee antes de avisar) y avisa de que ha arrancado.
const goodBody = `sig="$RL_UPDATE_SIGNAL"
[ -n "$sig" ] && cp "$(dirname "$sig")/resultado.txt" ${q(join(ROOT, 'resultado-visto.txt'))} 2>/dev/null
sleep 1
[ -n "$sig" ] && printf '0.9.9' > "$sig"
exec sleep 60`

/** Prepara un caso: la instalación (la de antes), la descarga (la nueva) y la carpeta de las actualizaciones. */
function setup(name, newBody) {
  const dir = join(ROOT, name)
  const apps = join(dir, 'Mis Aplicaciones')
  const work = join(dir, 'perfil', 'updates')
  mkdirSync(apps, { recursive: true })
  mkdirSync(join(work, 'descarga'), { recursive: true })
  const to = join(apps, 'RecompLauncher.AppImage')
  const from = join(work, 'descarga', 'RecompLauncher-0.9.9-linux-x86_64.AppImage')
  fake(to, `vieja-${name}`, oldBody)
  fake(from, `nueva-${name}`, newBody)
  return { dir, apps, work, to, from, before: readFileSync(to), fresh: readFileSync(from), result: join(work, 'resultado.txt'), log: join(dir, 'perfil', 'logs', 'actualizacion.log') }
}
function run(c, { pid, extra = [], args = ['--user-data-dir=/tmp/perfil con espacios', '--rl-x'] } = {}) {
  writeFileSync(join(c.work, 'instalar.sh'), u.LINUX_APPLY_SCRIPT)
  const t0 = Date.now()
  let code = 0
  try {
    execFileSync('/bin/sh', [join(c.work, 'instalar.sh'), '--from', c.from, '--to', c.to, '--pid', String(pid ?? ''), '--version', '0.9.9', '--result', c.result, '--work', c.work, '--log', c.log, ...extra, '--', ...args], { stdio: 'ignore', timeout: 120000 })
  } catch (err) {
    code = err.status ?? -1
  }
  return { code, ms: Date.now() - t0 }
}
const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8').trim() : null)
const sameBytes = (f, buf) => existsSync(f) && Buffer.compare(readFileSync(f), buf) === 0

try {
  /* ---------------------------------------------------------------- */
  console.log('\n— Lo que hereda el instalador —')
  {
    // Un descriptor abierto y heredable, como los de Chromium: el instalador (y el launcher que abre) no lo tienen.
    const marker = join(ROOT, 'heredado.txt')
    const script = join(ROOT, 'descriptores.sh')
    writeFileSync(script, '#!/bin/sh\nfor f in /proc/$$/fd/*; do readlink "$f"; done > "$1"\nprintf \'%s\\n\' "args=$2" >> "$1"\n')
    const fd = openSync(marker, 'w')
    const runWith = (cmd, out) => {
      spawnSync(cmd.command, cmd.args, { stdio: ['ignore', 'ignore', 'ignore', fd], timeout: 15000 })
      return read(out) ?? ''
    }
    const bash = ['/bin/bash', '/usr/bin/bash'].find((p) => existsSync(p))
    check(!!bash, 'hay bash', bash)
    const withBash = runWith(u.linuxInstallerCommand([script, join(ROOT, 'con-bash.txt'), 'dos palabras'], bash), join(ROOT, 'con-bash.txt'))
    const plain = runWith(u.linuxInstallerCommand([script, join(ROOT, 'sin-bash.txt'), 'dos palabras']), join(ROOT, 'sin-bash.txt'))
    closeSync(fd)
    check(plain.includes(marker), 'sin cerrar nada, el script lo hereda (la prueba lo ve)', plain.split('\n').join(' '))
    check(withBash && !withBash.includes(marker), 'con bash, se cierra antes de empezar', withBash.split('\n').join(' '))
    check(withBash.includes('args=dos palabras'), 'y le llegan sus argumentos tal cual')
  }

  /* ---------------------------------------------------------------- */
  console.log('\n— La buena —')
  {
    const c = setup('buena', goodBody)
    const closing = execFileSync('/bin/sh', ['-c', 'sleep 2 >/dev/null 2>&1 & echo $!'], { encoding: 'utf8' }).trim()
    const r = run(c, { pid: Number(closing) })
    check(r.code === 0, 'termina bien', `código ${r.code}`)
    check(r.ms >= 1500, 'espera a que se cierre el launcher', `${r.ms} ms`)
    check(sameBytes(c.to, c.fresh), 'la versión nueva está en su sitio, byte a byte')
    check(execFileSync('/bin/sh', ['-c', `[ -x ${q(c.to)} ] && echo x || echo no`], { encoding: 'utf8' }).trim() === 'x', 'y se puede ejecutar')
    check(read(join(ROOT, 'resultado-visto.txt')) === 'ok|0.9.9|0', 'la nueva ve «ok» en el resultado antes de avisar', read(join(ROOT, 'resultado-visto.txt')))
    check(!existsSync(c.work), 'borra la carpeta de las actualizaciones, con la copia')
    const l = launched().find((x) => x.startsWith('nueva-buena'))
    check(l === 'nueva-buena --user-data-dir=/tmp/perfil con espacios --rl-x', 'abre la nueva con los mismos argumentos', l)
    check(!launched().some((x) => x.startsWith('vieja-buena')), 'no vuelve a abrir la de antes')
    check(/ha arrancado la 0\.9\.9/.test(read(c.log) ?? ''), 'lo apunta en actualizacion.log', read(c.log)?.split('\n').pop())
    check(!existsSync(`${c.to}.rl-nueva`) && !existsSync(`${c.to}.rl-anterior`), 'sin ficheros a medias')
    const p = pidOf('nueva-buena')
    check(p && alive(p), 'la nueva sigue abierta (no la cierra al acabar)')
  }

  /* ---------------------------------------------------------------- */
  console.log('\n— La que se queda colgada —')
  {
    const c = setup('colgada', `sleep 300 &\necho $! > ${q(join(PIDS, 'colgada-hijo.pid'))}\nwait`)
    const r = run(c, { extra: ['--start-timeout', '3'] })
    check(r.code === 0, 'el script acaba', `código ${r.code}`)
    check(r.ms >= 3000 && r.ms < 30000, 'espera el plazo para arrancar', `${r.ms} ms`)
    const p = pidOf('nueva-colgada')
    const child = pidOf('colgada-hijo')
    await sleep(500)
    check(p && !alive(p), 'cierra la que no arrancó')
    check(child && !alive(child), 'y lo que esa lanzó')
    check(sameBytes(c.to, c.before), 'deja la de antes byte a byte')
    check(read(c.result) === `error|0.9.9|${u.NOT_STARTED}`, 'resultado «no arrancó»', read(c.result))
    await sleep(500)
    const l = launched().find((x) => x.startsWith('vieja-colgada'))
    check(l === 'vieja-colgada --user-data-dir=/tmp/perfil con espacios --rl-x', 'vuelve a abrir la de antes con los mismos argumentos', l)
    check(existsSync(c.work), 'deja la carpeta de las actualizaciones (el launcher lee el resultado)')
    check(/no ha arrancado: no lo dijo en 3 s/.test(read(c.log) ?? '') && /vuelta a la versión anterior/.test(read(c.log) ?? ''), 'lo apunta en actualizacion.log')
  }

  /* ---------------------------------------------------------------- */
  console.log('\n— La que se cierra sola —')
  {
    const c = setup('cierra', 'exit 3')
    const r = run(c, { extra: ['--start-timeout', '60'] })
    check(r.ms < 20000, 'vuelve atrás sin esperar el plazo', `${r.ms} ms`)
    check(sameBytes(c.to, c.before), 'deja la de antes byte a byte')
    check(read(c.result) === `error|0.9.9|${u.NOT_STARTED}`, 'resultado «no arrancó»', read(c.result))
    await sleep(500)
    check(launched().some((x) => x.startsWith('vieja-cierra')), 'vuelve a abrir la de antes')
    check(/se cerró sin decirlo/.test(read(c.log) ?? ''), 'lo apunta en actualizacion.log')
  }

  /* ---------------------------------------------------------------- */
  console.log('\n— La que pasa el encargo a otro launcher abierto, que avisa por ella —')
  {
    const sig = join(ROOT, 'encargo', 'perfil', 'updates', 'arrancado.txt')
    const c = setup('encargo', `nohup /bin/sh -c ${q(`sleep 1; printf 0.9.9 > ${q(sig)}`)} >/dev/null 2>&1 &\nexit 0`)
    const r = run(c)
    check(r.code === 0, 'cuenta como arrancada', `código ${r.code}`)
    check(sameBytes(c.to, c.fresh), 'se queda la nueva')
    check(!launched().some((x) => x.startsWith('vieja-encargo')), 'no vuelve a abrir la de antes')
  }

  /* ---------------------------------------------------------------- */
  console.log('\n— El launcher no se cierra —')
  {
    const c = setup('abierto', goodBody)
    const stuck = Number(execFileSync('/bin/sh', ['-c', 'sleep 120 >/dev/null 2>&1 & echo $!'], { encoding: 'utf8' }).trim())
    started.add(stuck)
    const r = run(c, { pid: stuck, extra: ['--close-timeout', '1'] })
    check(r.code === 1, 'no instala', `código ${r.code}`)
    check(sameBytes(c.to, c.before), 'no toca nada')
    check(read(c.result) === 'error|0.9.9|el launcher no se cerró a tiempo', 'y lo dice', read(c.result))
    check(!launched().some((x) => /^(vieja|nueva)-abierto/.test(x)), 'no abre ninguno (el de antes sigue abierto)')
  }

  /* ---------------------------------------------------------------- */
  console.log('\n— La carpeta del launcher no se puede escribir —')
  if (process.getuid?.() === 0) console.log('(como root se puede escribir en todo: me salto este caso)')
  else {
    const c = setup('sin-permiso', goodBody)
    chmodSync(c.apps, 0o555)
    const r = run(c)
    chmodSync(c.apps, 0o755)
    check(r.code === 1, 'no instala', `código ${r.code}`)
    check(sameBytes(c.to, c.before), 'deja la de antes')
    check(/^error\|0\.9\.9\|no se pudo poner la versión nueva/.test(read(c.result) ?? ''), 'y lo dice', read(c.result))
    await sleep(500)
    check(launched().some((x) => x.startsWith('vieja-sin-permiso')), 'vuelve a abrir la de antes')
  }
} finally {
  for (const f of ['nueva-buena', 'vieja-colgada', 'vieja-cierra', 'nueva-encargo', 'vieja-sin-permiso', 'nueva-colgada', 'colgada-hijo']) pidOf(f)
  for (const pid of started) if (alive(pid)) process.kill(pid, 'SIGKILL')
  rmSync(ROOT, { recursive: true, force: true })
}
console.log(`\n${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
