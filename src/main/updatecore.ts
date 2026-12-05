/**
 * Piezas sin Electron de la actualización del propio launcher (se prueban con Node):
 * qué fichero de la release se descarga, cómo se vuelve a abrir con los mismos argumentos,
 * el script que instala la versión nueva y cómo se lee lo que dejó escrito.
 */

export interface UpdateAsset {
  id: number
  name: string
  size: number
  url: string
  browser_download_url: string
  /** «sha256:…», si GitHub lo publica. */
  digest?: string | null
}

/** El zip de Windows que sube `npm run release` (RecompLauncher-<versión>-win-x64.zip). */
export function pickLauncherAsset(assets: UpdateAsset[]): UpdateAsset | undefined {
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

/**
 * Instala la versión nueva: espera a que se cierre el launcher (todos sus procesos), copia encima la
 * versión descargada (robocopy /E /IS: todo, aunque parezca igual, y sin borrar nada) y lo vuelve a abrir con los mismos
 * argumentos. Lo que pasó queda en `-Result` para que el launcher lo cuente al abrirse.
 * Se guarda con BOM: PowerShell 5 lee sin BOM como ANSI y estropearía las tildes.
 */
export const APPLY_SCRIPT = String.raw`# Instala una versión nueva de Recomp Launcher. Lo escribe el propio launcher al actualizarse.
param(
  [Parameter(Mandatory = $true)][string]$From,
  [Parameter(Mandatory = $true)][string]$To,
  [Parameter(Mandatory = $true)][string]$Exe,
  [Parameter(Mandatory = $true)][string]$Version,
  [Parameter(Mandatory = $true)][string]$Result,
  [string]$ArgsB64 = ''
)
$ErrorActionPreference = 'Continue'
$name = [IO.Path]::GetFileNameWithoutExtension($Exe)
function Test-Running {
  @(Get-Process -Name $name -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $Exe }).Count -gt 0
}
$deadline = (Get-Date).AddSeconds(90)
while ((Test-Running) -and ((Get-Date) -lt $deadline)) { Start-Sleep -Milliseconds 300 }
if (Test-Running) {
  Set-Content -LiteralPath $Result -Encoding UTF8 -Value "error|$Version|el launcher no se cerró a tiempo"
} else {
  # /IS /IT: copiar también lo que parezca igual (mismo tamaño y fecha); /E sin /PURGE: no se borra nada.
  & robocopy.exe $From $To /E /IS /IT /R:10 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
  $code = $LASTEXITCODE
  if ($code -lt 8) {
    Set-Content -LiteralPath $Result -Encoding UTF8 -Value "ok|$Version|$code"
  } else {
    Set-Content -LiteralPath $Result -Encoding UTF8 -Value "error|$Version|robocopy terminó con el código $code"
  }
}
$argLine = ''
if ($ArgsB64) { $argLine = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($ArgsB64)) }
if ($argLine) {
  Start-Process -FilePath $Exe -ArgumentList $argLine -WorkingDirectory $To
} else {
  Start-Process -FilePath $Exe -WorkingDirectory $To
}
`
