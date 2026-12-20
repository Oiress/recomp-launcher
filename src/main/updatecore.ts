import { basename, isAbsolute } from 'node:path'

/**
 * Piezas sin Electron de la actualización del propio launcher (se prueban con Node):
 * qué fichero de la release se descarga, cómo se vuelve a abrir con los mismos argumentos,
 * el script que instala la versión nueva y cómo se lee lo que dejó escrito.
 */

/**
 * La variable con la que el instalador le dice a la versión nueva dónde avisar de que ha arrancado (ver
 * APPLY_SCRIPT). Es un contrato con las versiones que ya están instaladas: su instalador espera ese aviso y,
 * si no llega, vuelve a la versión anterior. No se cambia de nombre ni se deja de escribir.
 */
export const UPDATE_SIGNAL_ENV = 'RL_UPDATE_SIGNAL'
/** El aviso de arranque, dentro de la carpeta updates. */
export const SIGNAL_FILE = 'arrancado.txt'
/** Dónde guarda el instalador lo que la versión nueva sustituye, dentro de la carpeta updates. */
export const BACKUP_DIR = 'copia-anterior'

/** La ruta del aviso de arranque, si lo que llega (de la variable o de otra instancia) es una. */
export function signalPath(value: unknown): string | undefined {
  if (typeof value !== 'string' || !isAbsolute(value)) return undefined
  return basename(value).toLowerCase() === SIGNAL_FILE ? value : undefined
}

export interface UpdateAsset {
  id: number
  name: string
  size: number
  url: string
  browser_download_url: string
  /** «sha256:…», si GitHub lo publica. */
  digest?: string | null
}

/**
 * El fichero de la versión nueva para este sistema: en Windows, el zip que sube `npm run release`
 * (RecompLauncher-<versión>-win-x64.zip); en Linux, el AppImage que sube la tarea de Linux
 * (RecompLauncher-<versión>-linux-x86_64.AppImage).
 */
export function pickLauncherAsset(assets: UpdateAsset[], os: string = process.platform, arch: string = process.arch): UpdateAsset | undefined {
  if (os === 'linux') {
    const tag = arch === 'arm64' ? 'arm64|aarch64' : 'x86_64|x64|amd64'
    return assets.find((a) => new RegExp(`^RecompLauncher-.+-linux-(${tag})\\.AppImage$`, 'i').test(a.name))
  }
  return (
    assets.find((a) => /^RecompLauncher-.+-win-x64\.zip$/i.test(a.name)) ??
    assets.find((a) => /\.zip$/i.test(a.name) && /win/i.test(a.name) && !/portable|debug|symbols/i.test(a.name))
  )
}

/** El SHA-256 que publica GitHub para el fichero, si lo publica. */
export function assetSha256(asset: UpdateAsset): string | undefined {
  return /^sha256:([0-9a-f]{64})$/i.exec(asset.digest ?? '')?.[1]
}

/** Un argumento para la línea de órdenes de Windows (reglas de CommandLineToArgvW). */
export function quoteWinArg(arg: string): string {
  if (arg && !/[\s"]/.test(arg)) return arg
  let out = '"'
  let slashes = 0
  for (const ch of arg) {
    if (ch === '\\') {
      slashes++
      continue
    }
    if (ch === '"') {
      out += '\\'.repeat(slashes * 2 + 1) + '"'
    } else {
      out += '\\'.repeat(slashes) + ch
    }
    slashes = 0
  }
  return out + '\\'.repeat(slashes * 2) + '"'
}

export function commandLine(args: string[]): string {
  return args.map(quoteWinArg).join(' ')
}

/** Un texto entre comillas simples de PowerShell, que también cierra con las comillas tipográficas. */
const psLiteral = (s: string): string => `'${s.replace(/['‘’‚‛]/g, (q) => q + q)}'`

/**
 * El PowerShell que arranca el instalador por su cuenta y sale. Hace falta este paso intermedio porque:
 * - un PowerShell lanzado sin consola (spawn con detached) sale con 0 sin ejecutar nada;
 * - uno lanzado normal muere con el launcher, porque Node lo mete en un job que se cierra con él.
 * Lo que este arranca con Start-Process ya no va en ese job: tiene su propia consola, oculta, y sigue
 * aunque el launcher se cierre.
 */
export function starterScript(powershell: string, args: string[]): string {
  // Con -EncodedCommand, PowerShell escribe el progreso y los errores en CLIXML por stderr. Sin progreso, y
  // el error, si no arranca, se escribe tal cual en texto y se sale con 1.
  return [
    `$ProgressPreference = 'SilentlyContinue'`,
    `try { Start-Process -FilePath ${psLiteral(powershell)} -WindowStyle Hidden -ArgumentList ${psLiteral(commandLine(args))} -ErrorAction Stop }`,
    `catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }`
  ].join('\n')
}

/** Para -EncodedCommand: el script en UTF-16LE y base64, sin comillas que puedan romperse por el camino. */
export function encodePowerShell(script: string): string {
  return Buffer.from(script, 'utf16le').toString('base64')
}

export interface UpdateResult {
  ok: boolean
  version: string
  detail: string
}

/** Lo que escribe el script al terminar: «ok|0.2.0|1» o «error|0.2.0|motivo». */
export function parseUpdateResult(text: string): UpdateResult | undefined {
  const line = text.replace(/^﻿/, '').trim().split(/\r?\n/)[0] ?? ''
  const [state, version, ...rest] = line.split('|')
  if ((state !== 'ok' && state !== 'error') || !version) return undefined
  return { ok: state === 'ok', version: version.trim(), detail: rest.join('|').trim() }
}

/** El motivo con que empieza el resultado cuando la versión nueva no arrancó y se volvió a la anterior. */
export const NOT_STARTED = 'no arrancó'

/** ¿Se volvió a la versión anterior porque la nueva no arrancó? (No por otro fallo al instalar.) */
export function startFailed(r: UpdateResult | undefined): boolean {
  return !!r && !r.ok && r.detail.startsWith(NOT_STARTED)
}

/** La versión que se instaló y no arrancó, con el fichero que se instaló. */
export interface FailedUpdate {
  version: string
  assetId?: number
  sha256?: string
}

/** Lo leído de un fichero (launcher-update.json, updates\instalando.json), si tiene forma de serlo. */
export function asFailedUpdate(value: unknown): FailedUpdate | undefined {
  if (!value || typeof value !== 'object') return undefined
  const v = value as Record<string, unknown>
  if (typeof v.version !== 'string' || !v.version.trim()) return undefined
  return {
    version: v.version.trim(),
    ...(typeof v.assetId === 'number' && Number.isFinite(v.assetId) ? { assetId: v.assetId } : {}),
    ...(typeof v.sha256 === 'string' && /^[0-9a-f]{64}$/i.test(v.sha256) ? { sha256: v.sha256 } : {})
  }
}

/**
 * ¿Es la que no arrancó? La misma versión y el mismo fichero: si en la release se ha cambiado el zip por
 * otro (como se hizo con el de la 0.5.1), ya no lo es.
 */
export function sameFailedUpdate(failed: FailedUpdate | undefined, version: string, asset: UpdateAsset | undefined): boolean {
  if (!failed || failed.version !== version) return false
  const sha = asset ? assetSha256(asset) : undefined
  if (failed.sha256 && sha) return failed.sha256.toLowerCase() === sha.toLowerCase()
  if (failed.assetId !== undefined && asset) return failed.assetId === asset.id
  return true
}

/**
 * Instala la versión nueva y comprueba que arranca; si no, vuelve sola a la anterior. Los pasos, al principio
 * del script. Lo que pasó queda en `-Result` para que el launcher lo cuente al abrirse, y paso a paso en `-Log`.
 * Se guarda con BOM: PowerShell 5 lee sin BOM como ANSI y estropearía las tildes.
 * Va dentro de una plantilla de JavaScript: en el script no puede haber comillas invertidas ni «dólar y llave».
 */
export const APPLY_SCRIPT = String.raw`# Instala una versión nueva de Recomp Launcher. Lo escribe el propio launcher al actualizarse.
#  1. Espera a que se cierre el launcher (todos sus procesos).
#  2. Guarda en ${BACKUP_DIR} (dentro de -Work) los ficheros de la instalación que la versión nueva sustituye y
#     apunta los que añade. Sin esa copia no se instala nada.
#  3. Copia encima la versión nueva (robocopy /E /IS /IT: todo, aunque parezca igual, y sin borrar nada) y la
#     abre con los mismos argumentos.
#  4. Espera a que la versión nueva diga que ha arrancado: con la ventana abierta, escribe el fichero que le
#     pasa la variable ${UPDATE_SIGNAL_ENV}. No basta con ver el proceso: con un error al cargar, Electron
#     enseña su aviso y el proceso sigue vivo, sin ventana.
#  5. Si no lo dice a tiempo, o se cierra sin decirlo, cierra ese proceso (solo ese, con sus hijos), deja la
#     instalación como estaba y abre la versión anterior.
# Va oculto y sin nadie delante: nada depende de la consola.
param(
  [Parameter(Mandatory = $true)][string]$From,
  [Parameter(Mandatory = $true)][string]$To,
  [Parameter(Mandatory = $true)][string]$Exe,
  [Parameter(Mandatory = $true)][string]$Version,
  [Parameter(Mandatory = $true)][string]$Result,
  [Parameter(Mandatory = $true)][string]$Work,
  [string]$ArgsB64 = '',
  [string]$Log = '',
  [int]$CloseTimeout = 90,
  [int]$StartTimeout = 60,
  [int]$OthersTimeout = 600
)
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
$Backup = Join-Path $Work '${BACKUP_DIR}'
$Signal = Join-Path $Work '${SIGNAL_FILE}'
$name = [IO.Path]::GetFileNameWithoutExtension($Exe)
$argLine = ''
if ($ArgsB64) { $argLine = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($ArgsB64)) }
$added = New-Object 'System.Collections.Generic.List[string]'
$addedDirs = New-Object 'System.Collections.Generic.List[string]'

function Write-Log([string]$Text) {
  if (-not $Log) { return }
  try {
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($Log))
    $line = '{0:yyyy-MM-dd HH:mm:ss.fff} {1}' -f (Get-Date), $Text
    [IO.File]::AppendAllText($Log, $line + [Environment]::NewLine, (New-Object Text.UTF8Encoding $true))
  } catch { }
}

function Set-Result([string]$Text) {
  try { Set-Content -LiteralPath $Result -Encoding UTF8 -Value $Text -ErrorAction Stop }
  catch { Write-Log "no se pudo escribir el resultado: $($_.Exception.Message)" }
  Write-Log "resultado: $Text"
}

# Los procesos del launcher de esta carpeta (el principal y sus hijos: GPU, ventanas...).
function Get-Launchers {
  @(Get-Process -Name $name -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $Exe })
}

function Wait-Closed([int]$Seconds) {
  $until = (Get-Date).AddSeconds($Seconds)
  while ((Get-Launchers).Count -gt 0 -and (Get-Date) -lt $until) { Start-Sleep -Milliseconds 300 }
  (Get-Launchers).Count -eq 0
}

# Abre el launcher con los mismos argumentos. Solo la versión nueva recibe la variable: la anterior no tiene
# que avisar de nada.
function Start-Launcher([string]$SignalFile = '') {
  if ($SignalFile) { [Environment]::SetEnvironmentVariable('${UPDATE_SIGNAL_ENV}', $SignalFile) }
  else { [Environment]::SetEnvironmentVariable('${UPDATE_SIGNAL_ENV}', $null) }
  $opts = @{ FilePath = $Exe; WorkingDirectory = $To; PassThru = $true; ErrorAction = 'Stop' }
  if ($argLine) { $opts.ArgumentList = $argLine }
  try {
    $p = Start-Process @opts
    Write-Log "abierto: proceso $($p.Id)"
    $p
  } catch {
    Write-Log "no se pudo abrir: $($_.Exception.Message)"
    $null
  }
}

# Lo que la versión nueva va a sustituir, a la copia; lo que añade, apuntado para quitarlo si hay que volver.
function Save-Current {
  if ([IO.Directory]::Exists($Backup)) { [IO.Directory]::Delete($Backup, $true) }
  [void][IO.Directory]::CreateDirectory($Backup)
  $root = [IO.Path]::GetFullPath($From).TrimEnd('\')
  foreach ($dir in [IO.Directory]::EnumerateDirectories($root, '*', [IO.SearchOption]::AllDirectories)) {
    $rel = $dir.Substring($root.Length + 1)
    if (-not [IO.Directory]::Exists((Join-Path $To $rel))) { $addedDirs.Add($rel) }
  }
  $count = 0
  $bytes = 0
  foreach ($file in [IO.Directory]::EnumerateFiles($root, '*', [IO.SearchOption]::AllDirectories)) {
    $rel = $file.Substring($root.Length + 1)
    $old = Join-Path $To $rel
    if ([IO.File]::Exists($old)) {
      $copy = Join-Path $Backup $rel
      [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($copy))
      [IO.File]::Copy($old, $copy, $true)
      $count++
      $bytes += (New-Object IO.FileInfo $old).Length
    } else {
      $added.Add($rel)
    }
  }
  Write-Log ('guardados {0} ficheros ({1:N0} MB); la versión nueva añade {2}' -f $count, ($bytes / 1MB), $added.Count)
}

# La instalación, como estaba: lo guardado vuelve a su sitio y lo que añadió la versión nueva se quita.
function Restore-Previous {
  $ok = $true
  & robocopy.exe $Backup $To /E /IS /IT /R:10 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) {
    $ok = $false
    Write-Log "robocopy, al volver a la anterior, terminó con el código $LASTEXITCODE"
  }
  foreach ($rel in $added) {
    $file = Join-Path $To $rel
    try { if ([IO.File]::Exists($file)) { [IO.File]::Delete($file) } }
    catch { $ok = $false; Write-Log "no se pudo quitar $($rel): $($_.Exception.Message)" }
  }
  foreach ($rel in @($addedDirs | Sort-Object -Property Length -Descending)) {
    $dir = Join-Path $To $rel
    try { if ([IO.Directory]::Exists($dir)) { [IO.Directory]::Delete($dir) } }
    catch { Write-Log "se queda la carpeta $($rel): $($_.Exception.Message)" }
  }
  Write-Log "vuelta a la versión anterior: $(if ($ok) { 'completa' } else { 'incompleta' })"
  $ok
}

# La versión nueva ya ha arrancado y ha leído el resultado: lo descargado, la copia y este script sobran.
function Remove-Work {
  $dir = [IO.Path]::GetFullPath($Work).TrimEnd('\')
  $inside = [IO.Path]::GetFullPath($Result).StartsWith($dir + '\', [StringComparison]::OrdinalIgnoreCase)
  if ([IO.Path]::GetFileName($dir) -ne 'updates' -or -not $inside) {
    Write-Log "no se borra $($dir): no es la carpeta de las actualizaciones"
    return
  }
  try { [IO.Directory]::Delete($dir, $true); Write-Log 'borrada la carpeta de las actualizaciones' }
  catch { Write-Log "no se pudo borrar $($dir): $($_.Exception.Message)" }
}

if ($Log) { Remove-Item -LiteralPath $Log -Force -ErrorAction SilentlyContinue }
Write-Log "instalar la $Version en $To"

# 1. Que se cierre el launcher.
if (-not (Wait-Closed $CloseTimeout)) {
  Set-Result "error|$Version|el launcher no se cerró a tiempo"
  [void](Start-Launcher)
  exit
}

# 2. La copia de lo que hay.
try {
  Save-Current
} catch {
  # El error de .NET, no el «Excepción al llamar a "Copy"...» con que PowerShell lo envuelve.
  $err = $_.Exception
  if ($err.InnerException) { $err = $err.InnerException }
  $why = ($err.Message -replace '\s+', ' ').Trim().TrimEnd('.')
  Write-Log "no se pudo guardar la versión que hay: $why"
  Set-Result "error|$Version|no se pudo guardar antes la versión que tienes: $why"
  [void](Start-Launcher)
  exit
}

# 3. La versión nueva, encima.
& robocopy.exe $From $To /E /IS /IT /R:10 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
$code = $LASTEXITCODE
Write-Log "copiada la versión nueva: robocopy $code"
if ($code -ge 8) {
  $why = "robocopy terminó con el código $code"
  if (-not (Restore-Previous)) { $why += ', y no se pudo dejar todo como estaba' }
  Set-Result "error|$Version|$why"
  [void](Start-Launcher)
  exit
}
Set-Result "ok|$Version|$code"

# 4. Abrirla y esperar a que diga que ha arrancado.
try { [IO.File]::Delete($Signal) } catch { }
$proc = Start-Launcher $Signal
$started = $false
if ($proc) {
  $deadline = (Get-Date).AddSeconds($StartTimeout)
  while ($true) {
    if ([IO.File]::Exists($Signal)) { $started = $true; break }
    if ((Get-Date) -ge $deadline) { break }
    # Se ha cerrado sin decirlo y no queda otro abierto que pueda decirlo por él: no hay que esperar más.
    if ($proc.HasExited -and (Get-Launchers).Count -eq 0) {
      Start-Sleep -Milliseconds 500
      $started = [IO.File]::Exists($Signal)
      break
    }
    Start-Sleep -Milliseconds 250
  }
}
if ($started) {
  $who = ''
  try { $who = [IO.File]::ReadAllText($Signal).Trim() } catch { }
  Write-Log "ha arrancado la $who"
  Remove-Work
  exit
}

# 5. No ha arrancado: se cierra ese proceso, solo ese y sus hijos, y se vuelve a la versión anterior.
if (-not $proc) { Write-Log 'no ha arrancado: no se pudo abrir' }
elseif ($proc.HasExited) { Write-Log "no ha arrancado: se cerró sin decirlo (salida $($proc.ExitCode))" }
else { Write-Log "no ha arrancado: no lo dijo en $StartTimeout s" }
if ($proc -and -not $proc.HasExited) {
  & taskkill.exe /PID $proc.Id /T /F | Out-Null
  [void]$proc.WaitForExit(15000)
}
# Si queda otro abierto desde esta carpeta, no lo abrió el instalador: no se cierra. Con él abierto no se puede
# volver a la anterior, así que se le espera.
if (-not (Wait-Closed $OthersTimeout)) {
  Write-Log "sigue abierto otro launcher de $($To): se queda la $Version"
  exit
}
$why = '${NOT_STARTED}'
if (-not (Restore-Previous)) { $why += ', y no se pudo dejar todo como estaba' }
Set-Result "error|$Version|$why"
[void](Start-Launcher)
`

/**
 * Lo mismo en Linux, para el AppImage: un sh que va aparte (setsid) y sin nadie delante.
 *  1. Espera a que se cierre el launcher (su proceso, --pid).
 *  2. Guarda en ${BACKUP_DIR} (dentro de --work) el AppImage que hay. Sin esa copia no se instala nada.
 *  3. Pone el nuevo en su sitio (con otro nombre al lado y un mv: o queda el viejo o el nuevo, nunca medio) y lo
 *     abre con los mismos argumentos y ${UPDATE_SIGNAL_ENV}.
 *  4. Si no dice a tiempo que ha arrancado, o se cierra sin decirlo, cierra ese proceso (con lo que lanzó), vuelve a
 *     poner el AppImage de antes y lo abre.
 * Otro launcher abierto desde el mismo AppImage no estorba: sigue con el fichero de antes hasta que se cierra.
 */
export const LINUX_APPLY_SCRIPT = String.raw`#!/bin/sh
# Instala una versión nueva de Recomp Launcher (AppImage). Lo escribe el propio launcher al actualizarse.
FROM= TO= PID= VERSION= RESULT= WORK= LOG=
CLOSE_TIMEOUT=90 START_TIMEOUT=60
while [ $# -gt 0 ]; do
  case "$1" in
    --from) FROM=$2; shift 2 ;;
    --to) TO=$2; shift 2 ;;
    --pid) PID=$2; shift 2 ;;
    --version) VERSION=$2; shift 2 ;;
    --result) RESULT=$2; shift 2 ;;
    --work) WORK=$2; shift 2 ;;
    --log) LOG=$2; shift 2 ;;
    --close-timeout) CLOSE_TIMEOUT=$2; shift 2 ;;
    --start-timeout) START_TIMEOUT=$2; shift 2 ;;
    --) shift; break ;;
    *) shift ;;
  esac
done
[ -n "$FROM" ] && [ -n "$TO" ] && [ -n "$VERSION" ] && [ -n "$RESULT" ] && [ -n "$WORK" ] || exit 2
BACKUP="$WORK/${BACKUP_DIR}/$(basename "$TO")"
SIGNAL="$WORK/${SIGNAL_FILE}"

log() { [ -n "$LOG" ] && printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >> "$LOG"; }
result() { printf '%s\n' "$1" > "$RESULT.tmp" && mv -f "$RESULT.tmp" "$RESULT"; }
# Abre el launcher aparte, con los argumentos de antes; deja su pid en STARTED.
start_launcher() {
  if command -v setsid >/dev/null 2>&1; then setsid "$TO" "$@" >/dev/null 2>&1 &
  else nohup "$TO" "$@" >/dev/null 2>&1 &
  fi
  STARTED=$!
}
alive() { [ -n "$1" ] && kill -0 "$1" 2>/dev/null; }

[ -n "$LOG" ] && mkdir -p "$(dirname "$LOG")" && : > "$LOG"
log "instalar la $VERSION en $TO"

# 1. Que se cierre el launcher.
waited=0
while alive "$PID"; do
  if [ "$waited" -ge $((CLOSE_TIMEOUT * 4)) ]; then
    log 'el launcher no se cerró a tiempo'
    result "error|$VERSION|el launcher no se cerró a tiempo"
    exit 1
  fi
  sleep 0.25; waited=$((waited + 1))
done

# 2. La copia de lo que hay.
mkdir -p "$(dirname "$BACKUP")" && cp -p "$TO" "$BACKUP.part" && mv -f "$BACKUP.part" "$BACKUP"
if [ $? -ne 0 ] || [ ! -s "$BACKUP" ]; then
  log 'no se pudo guardar la versión que hay'
  result "error|$VERSION|no se pudo guardar antes la versión que tienes"
  start_launcher "$@"
  exit 1
fi
log "guardada la versión que hay en $BACKUP"

# 3. La versión nueva, en su sitio.
NEW="$TO.rl-nueva"
if ! { cp "$FROM" "$NEW" && chmod 755 "$NEW" && mv -f "$NEW" "$TO"; }; then
  rm -f "$NEW"
  log 'no se pudo poner la versión nueva'
  result "error|$VERSION|no se pudo poner la versión nueva en $(dirname "$TO")"
  start_launcher "$@"
  exit 1
fi
log 'puesta la versión nueva'
result "ok|$VERSION|0"

# 4. Abrirla y esperar a que diga que ha arrancado.
rm -f "$SIGNAL"
RL_UPDATE_SIGNAL="$SIGNAL"
export RL_UPDATE_SIGNAL
start_launcher "$@"
unset RL_UPDATE_SIGNAL
NEWPID=$STARTED
started=0 ticks=0
while [ "$ticks" -lt $((START_TIMEOUT * 4)) ]; do
  if [ -f "$SIGNAL" ]; then started=1; break; fi
  # Se ha cerrado sin decirlo: un poco más, por si se lo pasó a otro launcher abierto, que lo dice por él.
  if ! alive "$NEWPID"; then
    sleep 3
    [ -f "$SIGNAL" ] && started=1
    break
  fi
  sleep 0.25; ticks=$((ticks + 1))
done
if [ "$started" = 1 ]; then
  log "ha arrancado la $(cat "$SIGNAL" 2>/dev/null)"
  # Ya ha leído el resultado (lo lee antes de avisar): fuera la carpeta de las actualizaciones, con la copia.
  case "$WORK" in
    */updates) case "$RESULT" in "$WORK"/*) rm -rf "$WORK" && log 'borrada la carpeta de las actualizaciones' ;; esac ;;
    *) log "no se borra $WORK: no es la carpeta de las actualizaciones" ;;
  esac
  exit 0
fi

# 5. No ha arrancado: se cierra ese proceso (y lo que lanzó) y se vuelve a la versión anterior.
if alive "$NEWPID"; then
  log "no ha arrancado: no lo dijo en $START_TIMEOUT s"
  kill -KILL -"$NEWPID" 2>/dev/null || kill -KILL "$NEWPID" 2>/dev/null
  sleep 1
else
  log 'no ha arrancado: se cerró sin decirlo'
fi
why='${NOT_STARTED}'
if cp -p "$BACKUP" "$TO.rl-anterior" && mv -f "$TO.rl-anterior" "$TO"; then
  log 'vuelta a la versión anterior'
else
  why="$why, y no se pudo dejar todo como estaba"
  log 'no se pudo volver a poner la versión anterior'
fi
result "error|$VERSION|$why"
start_launcher "$@"
`

/** Cierra lo heredado (todo menos 0, 1 y 2) y sigue con el instalador en sh: «$0» es el script, y «$@», sus argumentos. */
const CLOSE_INHERITED = 'for f in /proc/$$/fd/*; do n=${f##*/}; [ "$n" -gt 2 ] 2>/dev/null && eval "exec $n>&-"; done; exec /bin/sh "$0" "$@"'

/**
 * Cómo se lanza en Linux el instalador (LINUX_APPLY_SCRIPT): `args` son el script y sus argumentos.
 * Chromium no marca sus descriptores para que se cierren al lanzar otro programa, y el instalador los heredaría todos
 * (y el launcher nuevo, que abre él): el que mantiene montado el AppImage viejo, que seguiría montado mientras viva el
 * nuevo, y los sockets del launcher (el puerto de depuración, por ejemplo, ya no se podría abrir). Con bash se cierran
 * antes de empezar; el sh de Debian no sabe cerrar los de más de un dígito, así que sin bash (raro) va tal cual.
 */
export function linuxInstallerCommand(args: string[], bash?: string): { command: string; args: string[] } {
  return bash ? { command: bash, args: ['-c', CLOSE_INHERITED, ...args] } : { command: '/bin/sh', args }
}
