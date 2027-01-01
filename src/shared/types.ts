// Tipos compartidos entre el proceso principal (Electron) y la interfaz (React).

/** Imágenes de un juego. Pueden ser URLs http(s) o rutas locales absolutas. */
export interface CatalogArt {
  /** Carátula vertical (2:3). */
  cover?: string
  /** Fondo panorámico (16:9). */
  hero?: string
  /** Logo con transparencia. */
  logo?: string
  /** Icono cuadrado. */
  icon?: string
  /** Color de acento en hexadecimal (#rrggbb). */
  accent?: string
}

/** Una recompilación del catálogo (la curada del repo o una añadida por ti). */
export interface CatalogEntry {
  id: string
  /** Nombre del juego tal y como se muestra. */
  name: string
  /** Nombre del proyecto de recompilación (p. ej. "Recompia"). */
  project?: string
  /** Repositorio, "owner/name": de GitHub, o del servidor de `host`. */
  repo: string
  /** Servidor Gitea o Forgejo del repositorio (p. ej. "git.magicbean.dev"), si no está en GitHub. */
  host?: string
  /** Consola original: switch, switch2, n64, x360, ps2, gc, wiiu... */
  console: string
  description?: string
  /** Qué juego base necesitas (nunca se descarga desde el launcher). */
  requires?: string
  tags?: string[]
  art?: CatalogArt
  /** Expresión regular para elegir el fichero de Windows de cada release. */
  asset?: string
  /** Fichero para procesadores sin AVX2 (si la recomp publica los dos); se usa solo si falta AVX2. */
  assetNoAvx2?: string
  /** Programas a probar (en orden) si la release no trae recomplauncher.json. */
  exe?: string[]
  /** Dónde guarda las partidas, si la release no trae recomplauncher.json. */
  saves?: string[]
  links?: { label: string; url: string }[]
  /** Acepta versiones preliminares (pre-releases). */
  prerelease?: boolean
  /**
   * Expresión regular para las etiquetas de las releases de este juego: las demás no se miran. Hace falta
   * cuando un repositorio publica dos juegos (`^ph-v` y `^st-v`) o una nocturna que no se quiere (`^v\d`):
   * si `asset` no encaja con ningún fichero de una release, el launcher elige uno por su cuenta.
   */
  releaseTag?: string
  /**
   * Clave pública (SPKI en base64) con la que el proyecto firma el SHA256SUMS de sus releases (SHA256SUMS.sig).
   * Con ella, solo se instala lo que ese SHA256SUMS firmado nombra con su SHA-256.
   */
  sumsKey?: string
  /**
   * Lo que el catálogo añade o corrige al recomplauncher.json del juego (sale de su informe
   * en catalog/inspecciones). Si el juego no trae manifiesto, hace de manifiesto.
   */
  manifest?: RecompManifest
  /**
   * Aviso de antivirus de su repositorio (lista `antivirus` del catálogo curado). Lo pone el launcher al
   * leer el catálogo, también en Descubrir y al añadir un repositorio; no se guarda con la entrada.
   */
  antivirus?: AntivirusFlag
  /**
   * Lo que cambia en Linux (sale del apartado «Linux» de su informe en catalog/inspecciones). Sin él, el launcher de
   * Linux instala la versión para Linux que encuentre en la release y, si no hay, la de Windows con Proton.
   */
  linux?: LinuxSpec
  /**
   * Trofeos de PlayStation que guarda el propio juego con el almacén de trofeos de AnyPS5 (AstroHybrid): dónde están
   * la lista y lo conseguido. Sale del apartado «Logros» de su informe en catalog/inspecciones.
   */
  trophies?: TrophySpec
  /**
   * Logros que guarda el propio juego (Phantom Tracks, Dusklight…) o, si no tiene, los que pone el launcher leyendo tu
   * partida: dónde está lo conseguido y dónde la lista. Sale del apartado «Logros» de su informe en catalog/inspecciones.
   */
  achievements?: AchievementSpec
  /** De dónde viene la entrada. */
  source?: 'builtin' | 'user'
  addedAt?: string
}

/** Una recomp de la lista entera de Descubrir. */
export interface DiscoverEntry extends CatalogEntry {
  /** Está en el catálogo curado y no en el público: no se sabe cuánto se descarga. */
  unlisted?: boolean
  downloads?: number
  /** El día de su primera versión («2024-05-10»), si se sabe. */
  since?: string
  version?: string
  /** El tamaño de la descarga, ya escrito («28 MB»). */
  size?: string
}

/** Dónde están los trofeos de un juego que los guarda con el almacén de AnyPS5. Solo se leen. */
export interface TrophySpec {
  /**
   * Dónde buscar la lista, por orden: el paquete UCP de `sce_sys/trophy2` de la copia del jugador, con {install} e
   * {input:id}. Si la ruta pasa por un paquete `.pkg`, lo que va detrás de su `sce_sys/` se busca en los metadatos
   * del paquete, que es donde lo guarda un paquete de PS5.
   */
  lists: string[]
  /** La carpeta de lo conseguido, con `<usuario>_<etiqueta>.txt` y su `.stats.txt` (los progresivos). */
  progress: string
  /** La etiqueta del servicio de trofeos: el final de esos `.txt`. Sin ella, 0. */
  label?: number
}

/** Los logros de un juego: los que guarda por su cuenta o, si no tiene, los del launcher. Solo se leen. */
export interface AchievementSpec {
  /** Una lista por juego: un proyecto puede traer varios. */
  sets: AchievementSet[]
  /** Lo que conviene saber de ellos (de qué juego son, con qué copia van). Se enseña en la ficha. */
  note?: string
}

export interface AchievementSet {
  /** Para distinguir sus logros de los de otra lista del mismo juego. Una vez publicado, no se cambia. */
  id?: string
  /** El juego del que son. */
  label?: string
  /** La carpeta donde el juego guarda sus cosas: una de las `folders` de su manifiesto, o dónde está, como en ellas. */
  folder: string | RLPathEntry[]
  /**
   * Dentro de esa carpeta, el fichero de lo conseguido: su ruta, si es de texto con una línea «<id>=<segundos desde
   * 1970>» por logro, o cómo se lee. Los launchers hasta la 0.7.9 solo saben leer lo primero, y se saltan lo demás.
   */
  unlocked: string | AchievementProgress
  /** Dentro de esa carpeta, los iconos que tenga el jugador: `<número>.png`. El launcher no los descarga. */
  icons?: string
  /**
   * La lista. Casi siempre solo está en el código del juego: el launcher la lee de su repositorio, de la etiqueta de la
   * versión instalada. Aquí solo va dónde está, nunca sus textos: son del proyecto, con su licencia.
   */
  list: AchievementList
  /** Los nombres y las descripciones en español: en el mismo orden que la lista, o un diccionario. */
  texts?: AchievementRows | AchievementMatch
  /** El commit donde se comprobó: de ahí se leen si en la versión instalada no están. */
  ref?: string
  /** Cómo se llama en español cada grupo de la lista. */
  groups?: Record<string, string>
  /**
   * Los que el juego no enseña hasta que consigues uno de ellos, para no destripar la historia: sus ids, o los de un tramo
   * («10-25»).
   */
  hidden?: string[]
  /** Solo si el paquete de RSDK del jugador trae este fichero: Sonic 1 y Sonic 2 comparten todo lo demás. */
  only?: { pack: string; has: string }
}

/** Cómo guarda el juego lo conseguido. */
export interface AchievementProgress {
  /** Dentro de la carpeta. Con `save`, puede llevar «*» y «?» en cualquier tramo, y ser varios. */
  file: string | string[]
  /**
   * lines: texto, una línea por logro con su id y los segundos desde 1970, separados por «=», espacio o tabulador.
   * json: un objeto con una clave por logro. Su valor es cuándo (segundos o milisegundos) o un objeto (`at`, `done`,
   * `progress`).
   * rsdk: el UData.bin de los Sonic con RSDK v3 o v4: 64 enteros de 32 bits, uno por logro y en el orden de la lista.
   * x360: el ACH-DATA de Unleashed Recompiled.
   * save: la partida. Los logros los pone el launcher con lo que lee de ella (src/main/savefacts.ts).
   */
  format: 'lines' | 'json' | 'rsdk' | 'x360' | 'save'
  /** json: la clave donde está ese objeto, si no es el fichero entero. */
  in?: string
  /** json: en cada logro, la clave que dice cuándo se consiguió. */
  at?: string
  /** json: en cada logro, la clave que dice si está conseguido. */
  done?: string
  /** json: en cada logro, la clave que dice cuánto llevas. */
  progress?: string
  /** save: quién sabe leer esa partida. */
  reader?: string
}

/** De dónde sale la lista. */
export type AchievementList = AchievementRows | AchievementMatch | AchievementTiers | AchievementMedals | AchievementXdbf | AchievementItems

/** Una tabla del código (C o C++) del juego: una fila por logro, como `{1, "id", "Nombre", "Descripción"}`. */
export interface AchievementRows {
  /** El fichero, desde la raíz del repositorio. */
  file: string
  /** Qué es cada valor de la fila, en orden. «-»: uno que no hace falta. */
  fields: ('number' | 'id' | 'name' | 'detail' | 'points' | 'group' | '-')[]
}

/** Lo que casa con una expresión regular en el código del juego: cada vez, un logro. */
export interface AchievementMatch {
  /** El fichero, desde la raíz del repositorio. */
  file: string
  /**
   * La expresión. Sus grupos con nombre son los datos del logro: `id`, `number` (desde 1), `index` (desde 0), `name`,
   * `detail`, `points`, `group`, `goal` (la meta, si se cuenta) y `arg` o `arg2` (lo que va en el «%s» de sus textos).
   * «{id}», «{name}», «{detail}» y «{_}» son un texto entre comillas, como en C. En `texts`, con «{from}» y «{to}» es un
   * diccionario.
   */
  match: string
  /** Solo lo que va entre estos dos textos del fichero. */
  from?: string
  to?: string
  /** Lo que va en el «%s» de sus textos, según `arg`: el nombre de un objeto o de un sitio, que el juego saca de tu copia. */
  words?: Record<string, string>
}

/** Las metas de The Legend of Zelda: Tears of the Kingdom: una lista fija y otra por tramos, que el jugador puede cambiar. */
export interface AchievementTiers {
  reader: 'totk'
  /** El fichero del código con la lista. */
  file: string
  /** El de sus textos. */
  texts: string
  /** En la carpeta del juego, las metas del jugador. */
  goals: string
}

/** Los de AgeOfCalamityRecomp: sus metas en un fichero del código, y los textos repartidos entre otros tres. */
export interface AchievementMedals {
  reader: 'aoc'
  /** El fichero con la tabla de metas: el id de cada logro, su medalla y hasta dónde hay que llegar. */
  file: string
  /** El que dice, en el mismo orden, qué descripción lleva cada uno. */
  looks: string
  /** El que pone nombre a cada texto. */
  ids: string
  /** El de los textos, con todos los idiomas. */
  texts: string
}

/** La lista de logros de Xbox 360 que va en el ejecutable del jugador, con sus textos y sus iconos. */
export interface AchievementXdbf {
  /** Dónde está ({install}/…), ya sin cifrar ni comprimir. */
  xdbf: string
}

/** Los logros que pone el launcher, leyendo tu partida: una de las listas `achievements` del catálogo. */
export interface AchievementItems {
  items: string
}

/** Un logro que pone el launcher. Estos textos sí son nuestros. */
export interface LauncherAchievement {
  id: string
  name: string
  detail: string
  points?: number
  group?: string
  /** Lo que tiene que decir la partida: cada dato, con su valor mínimo. */
  need: Record<string, number>
  /** El dato con la fecha en que se consiguió, si el juego la apunta. */
  at?: string
  /** Solo con estos lectores, si otros juegos con la misma lista no apuntan ese dato. */
  readers?: string[]
}

/** Cómo se juega un juego del catálogo en Linux. */
export interface LinuxSpec {
  /**
   * native: la versión para Linux de la release. proton: la de Windows, abierta con Proton (si la de Linux no
   * funciona, o la release no la trae). Sin `mode`: la de Linux si la hay; si no, Proton.
   */
  mode?: 'native' | 'proton'
  /** Expresión regular para el fichero de Linux x86_64 de cada release (AppImage, .tar.* o .zip). */
  asset?: string
  /** Programas a probar (en orden) en la versión para Linux, como `exe`. Un AppImage, un binario o un .sh. */
  exe?: string[]
  /**
   * Dónde guarda la versión para Linux cada entrada de las `saves` del juego de PC, por su posición: así una copia
   * del PC se restaura en su sitio en Linux, y al revés. Las que no salen aquí no se copian en Linux.
   */
  saves?: LinuxSaveMap[]
  /** Lo que el catálogo añade o corrige al manifiesto en la versión para Linux (prepare, folders, config…). */
  manifest?: RecompManifest
  /** Lo que conviene saber al jugarlo en Linux (se enseña en la ficha). */
  note?: string
}

/** Una entrada de las `saves` del PC y su sitio en la versión para Linux. */
export interface LinuxSaveMap {
  /** Posición de la entrada en las `saves` del juego de PC. */
  index: number
  /** La entrada del PC, para el informe y para comprobar que la posición sigue siendo esa. */
  spec?: string
  /**
   * Dónde está en Linux, con {config} (~/.config), {local} (~/.local/share), {home} o {install}. Para `glob`,
   * el último trozo es el patrón («*.json»).
   */
  path: string
  kind: 'dir' | 'file' | 'glob'
  /** Solo para `file`: cómo se llama en el PC, si en Linux tiene otro nombre. */
  pcName?: string
  /** Lo que no va en las copias, como `saves_exclude`. */
  exclude?: string[]
}

/**
 * Una recomp que algún antivirus ha marcado (catalog/antivirus.md). El launcher avisa en todas partes,
 * pero no la quita: instalarla o no lo decide el usuario.
 */
export interface AntivirusFlag {
  /** «owner/repo», o «servidor/owner/repo» si no está en GitHub. Sin distinguir mayúsculas. */
  repo: string
  name: string
  /** Qué antivirus, en qué versión y qué dice el proyecto, en una o dos frases: se enseña tal cual. */
  reason: string
  /** Dónde verlo: el issue, el pull request o el análisis de VirusTotal (https). */
  url?: string
  /** Cuándo se apuntó (AAAA-MM-DD). Un aviso con otra fecha se vuelve a contar a quien ya tiene el juego. */
  date: string
}

export interface CatalogFile {
  version: number
  updated: string
  recomps: CatalogEntry[]
  /**
   * Entradas que necesitan algo que las versiones ya publicadas del launcher no saben hacer (`releaseTag`, por ejemplo).
   * Cada grupo lleva la primera versión que lo sabe hacer. Las anteriores no leen esta lista: ni ven esas entradas ni
   * las instalan mal (`curatedRecomps`, en src/shared/catalog.ts).
   */
  fromLauncher?: { version: string; recomps: CatalogEntry[] }[]
  /** Recomps que algún antivirus ha marcado: se avisa de ellas, estén o no en `recomps`. */
  antivirus?: AntivirusFlag[]
  /**
   * Los logros que pone el launcher en los juegos que no tienen, por lista («oot», «mm»…): los nombran sus entradas en
   * `achievements.sets[].list.items`. Las versiones hasta la 0.7.9 no la leen.
   */
  achievements?: Record<string, LauncherAchievement[]>
}

/* ------------------------------------------------------------------ */
/* recomplauncher.json (formato abierto de RecompLauncher, subconjunto) */
/* ------------------------------------------------------------------ */

export interface RLInputFormat {
  type: 'file' | 'folder'
  extensions?: string[]
  requires?: string[]
}

export interface RLInput {
  id: string
  label?: string
  help?: string
  role?: string
  optional?: boolean
  formats?: RLInputFormat[]
  check?: Record<string, unknown>
  shared?: string
  /**
   * Extensión del launcher: la versión de cada build ID que se conoce del juego (el build ID o su
   * principio → «1.0.0»), para decir qué versión ha elegido el jugador cuando no es la que vale.
   */
  versions?: Record<string, string>
}

export interface RLProgram {
  program?: string[] | string
  args?: string[]
  env?: Record<string, string>
}

/** Una casilla del paso de preparación (p. ej. descargar el SDK de DLSS). */
export interface RLPrepareOption {
  id: string
  label: string
  note?: string
  /** Solo para esta GPU: nvidia (una RTX) o amd. */
  gpu?: 'nvidia' | 'amd'
  os?: string[]
  args: string[]
  /** Con licencia, la casilla empieza sin marcar: marcarla es aceptarla. */
  license?: { name: string; url: string }
  default?: boolean
  required?: boolean
}

/** Una línea de salida que significa «ese fichero no vale», aunque no diga wrong-input. */
export interface RLWrongInputRule {
  /** Expresión regular sobre la línea. */
  match: string
  input: string
  reason: string
}

export interface RLPrepare extends RLProgram {
  label?: string
  done?: string[]
  keeps_copy?: boolean
  options?: RLPrepareOption[]
  /* --- extensiones del launcher (solo desde el catálogo) --- */
  /** Una versión nueva no obliga a preparar otra vez si siguen los ficheros de `done`. */
  keep_on_update?: boolean
  /** Espacio libre que hace falta (GB) en el disco del juego al preparar desde tu copia (al reconstruir sin ella, 1). */
  min_free_gb?: number
  /** Registros donde está el «[n/m]» de la compilación cuando el paso no lo imprime (admiten * en cada tramo). */
  progress_logs?: string[]
  /**
   * Tramo de la barra [de, a] en el que el avance sigue el tiempo: solo ahí se estima lo que queda,
   * hasta su final. Para pasos cuyos tramos no siguen el tiempo (Recompia: minutos de compilación
   * en el 23 % de la barra y horas de shaders en el 18 %, de 0,77 a 0,95).
   */
  eta_span?: [number, number]
  /** Líneas que señalan un fichero mal elegido. */
  wrong_input?: RLWrongInputRule[]
  /**
   * Traducción de los textos de los pasos: clave exacta o /expresión/, valor en español. Una línea que se traduce a
   * «» no se enseña (ni debajo de la barra ni entre las últimas líneas de un fallo), pero queda en el registro.
   */
  texts?: Record<string, string>
  /** Aviso que se enseña al terminar bien (p. ej. «el primer arranque prepara los shaders»). */
  after?: string
  /** Qué significa cada código de salida del paso (los del juego van en `exit_codes`). */
  exit_codes?: Record<string, string>
  /**
   * Lo que se borra antes de preparar con una copia distinta de la anterior (p. ej. NSMBU, que
   * si no reconstruye desde lo que ya extrajo). Solo rutas dentro de la carpeta del juego.
   */
  reset_on_change?: string[]
}

export interface RLPathEntry {
  path: string
  if?: string
}

export interface RLConfig {
  id?: string
  format: 'ini' | 'toml' | 'json'
  file: string | RLPathEntry[]
  ensure?: Record<string, string>
  always?: Record<string, string>
  new?: Record<string, string>
  game_path?: string
}

export interface RLChoice {
  label: string
  set?: Record<string, string>
  args?: string[]
}

export interface RLSetting {
  id: string
  label: string
  group?: string
  help?: string
  in?: string
  advanced?: boolean
  when?: Record<string, string>
  choices?: RLChoice[]
  slider?: { key: string; min: number; max: number; step: number; format?: string }
  defaults?: Record<string, string>
}

export interface RLAction {
  id: string
  label: string
  help?: string
  /** Abre una de las carpetas (`folders`). */
  open?: string
  /** Vacía una carpeta: nombre de la carpeta y subcarpeta («cache/shadercache»). El launcher pregunta antes. */
  clear?: string
  /**
   * Extensión del launcher: abre un programa del juego con su entorno de Jugar, como una sesión de
   * juego (p. ej. el gestor de mods de MKW). Sin `program`, el de `start`. Una variable vacía en
   * `env` se quita (la de `start` no se pasa).
   */
  run?: RLProgram
  /**
   * Extensión del launcher: qué significa cada código de salida del programa de `run` (sustituye a
   * los `exit_codes` del juego; el 0 se muestra como aviso bueno, «ok» no muestra nada).
   */
  exit_codes?: Record<string, string>
}

export interface RecompManifest {
  format?: number
  name?: string
  repo?: string
  inputs?: RLInput[]
  start?: RLProgram
  prepare?: RLPrepare
  saves?: string[]
  folders?: Record<string, RLPathEntry[] | string>
  config?: RLConfig[]
  groups?: { id: string; advanced?: boolean }[]
  settings?: RLSetting[]
  actions?: RLAction[]
  exit_codes?: Record<string, string>
  /* --- extensiones del launcher (solo desde el catálogo) --- */
  /** Más carpetas o ficheros de partidas, además de `saves`. */
  saves_add?: string[]
  /** Lo que no se copia de las partidas (patrones con * relativos a cada carpeta de `saves`). */
  saves_exclude?: string[]
  /** Lo puso el launcher: true si salió del recomplauncher.json del propio juego. */
  fromFile?: boolean
}

/* ------------------------------------------------------------------ */
/* Estado de la biblioteca                                              */
/* ------------------------------------------------------------------ */

/**
 * Un juego que has terminado: la sección «Completados» de la biblioteca (ver src/shared/completed.ts).
 * Se guarda aparte de lo instalado, así que sigue ahí aunque desinstales el juego o lo quites.
 */
export interface CompletedGame {
  id: string
  /** El día que lo terminaste («2026-12-03»). */
  at: string
  /** Para enseñarlo aunque ya no esté en tu biblioteca. */
  name: string
  console: string
  art?: CatalogArt
  repo?: string
  host?: string
  /** La versión que tenías instalada al marcarlo. */
  version?: string
  /** Lo que llevabas jugado al marcarlo, en segundos (lo que ha contado este PC). */
  playSeconds?: number
  /** Los logros que llevabas al marcarlo. */
  achievements?: { unlocked: number; total: number }
  /** Cuándo cambió este apunte (ISO): de dos PCs, gana el más reciente. */
  changed: string
  /** Lo quitaste de completados. Se guarda la marca para que la nube no lo devuelva. */
  removed?: boolean
}

/** Un logro que has conseguido, tal como se apuntó (src/shared/earned.ts). */
export interface EarnedItem {
  name: string
  detail: string
  /** Cuándo (ISO): lo que dice el juego o, si no lo dice, de cuándo es la partida en la que apareció. */
  at?: string
  points?: number
  group?: string
  game?: string
  grade?: TrophyGrade
}

/** Los logros que has conseguido en un juego. Siguen ahí aunque borres la partida o desinstales el juego. */
export interface EarnedGame {
  id: string
  name: string
  console: string
  kind?: AchievementsKind
  /** De dónde salen («Logros de Dusklight»). */
  source: string
  /** Cuántos tiene el juego en total. */
  total: number
  /** Cuándo cambió este apunte (ISO): de dos PCs, los textos son los del más reciente. */
  changed: string
  /** Por perfil del juego («», si no tiene) y por id. */
  profiles: Record<string, Record<string, EarnedItem>>
}

export interface CloudSyncState {
  /** Huella de las partidas la última vez que local y nube coincidieron. */
  fingerprint?: string
  at?: string
  asset?: string
}

export interface InstalledGame {
  id: string
  installDir: string
  /** Versión instalada (sin la "v" inicial). */
  version?: string
  /** Etiqueta de la release instalada. */
  tag?: string
  /** Cuándo se publicó esa release (para comparar una nocturna con una estable). */
  releasedAt?: string
  assetName?: string
  installedAt?: string
  /** Carpeta que ya existía y se ha incorporado tal cual. */
  adopted?: boolean
  /** Ficheros/carpetas que elegiste para el paso de preparación. */
  inputs?: Record<string, string>
  /** Etiqueta para la que la preparación terminó bien. */
  preparedTag?: string
  /** Lo que tardó la última preparación larga (una compilación de verdad), en segundos. */
  lastBuildSeconds?: number
  playSeconds?: number
  sessions?: number
  lastPlayed?: string
  exeOverride?: string
  launchArgs?: string
  /** Carpetas de partidas elegidas a mano (si el juego no lo dice). */
  savesOverride?: string[]
  lastBackupFingerprint?: string
  cloud?: CloudSyncState
  /** Elecciones para ajustes que van por línea de comandos ("in": "args"). */
  argSettings?: Record<string, number>
  /** Casillas de la preparación que marcaste (ids de `prepare.options`). */
  prepareOptions?: string[]
  /**
   * Solo en Linux: si está instalada la versión para Linux («native») o la de Windows, que se abre con Proton
   * («proton»). Lo decide el fichero que se instaló.
   */
  variant?: 'native' | 'proton'
}

export interface ReleaseAsset {
  id: number
  name: string
  size: number
  url: string
  digest?: string
}

export interface ReleaseInfo {
  tag: string
  version: string
  name: string
  publishedAt: string
  prerelease: boolean
  htmlUrl: string
  body?: string
  asset?: ReleaseAsset
  /**
   * Solo en Linux: si `asset` es la versión para Linux («native») o la de Windows, que se abre con Proton
   * («proton»).
   */
  variant?: 'native' | 'proton'
  /** El SHA256SUMS de la release y su firma (.sig), si los trae. */
  sums?: { url: string; sig?: string }
}

export type GameStatus =
  | 'not-installed'
  | 'installed'
  | 'update-available'
  | 'needs-setup'
  | 'running'
  | 'busy'

export interface TaskState {
  gameId: string
  kind: 'install' | 'update' | 'prepare' | 'backup' | 'restore' | 'cloud' | 'adopt' | 'mods'
  label: string
  /** 0..1, o null si no se sabe. */
  progress: number | null
  detail?: string
  bytes?: number
  total?: number
  speed?: number
  cancellable?: boolean
  /** Detalle de la preparación (compilación) en curso. */
  build?: BuildInfo
}

export interface BuildStep {
  text: string
  /** Cuándo empezó (ms). */
  at: number
}

export interface BuildInfo {
  startedAt: number
  /** `running`: el programa de preparación trabaja; `handoff`: terminó y esperamos a lo que dejó en marcha. */
  phase: 'running' | 'handoff'
  /** Pasos que anunció el programa, del primero al actual. */
  steps: BuildStep[]
  /** Contador dentro del paso actual («27 de 27»). */
  count?: { done: number; total: number }
  /** Segundos que faltan, si el avance permite estimarlo. */
  eta?: number
  /** Lo que tardó la última compilación que terminó bien (s). */
  lastSeconds?: number
  /** Última línea que imprimió (si es más nueva que el paso actual). */
  lastLine?: string
  /** Últimas líneas que imprimió. */
  tail: string[]
  /** De dónde sale el porcentaje. */
  source?: 'launcher' | 'ninja' | 'cmake' | 'percent' | 'count'
  /** Programas que siguen trabajando cuando ya solo esperamos. */
  waitingFor?: string[]
  /** Registro completo de esta preparación. */
  logFile?: string
}

export interface ManifestSummary {
  hasManifest: boolean
  inputs: RLInput[]
  /** Valores ya conocidos para inputs compartidos entre juegos (p. ej. tus prod.keys). */
  sharedValues?: Record<string, string>
  /** Casillas de la preparación que se ven en este PC. */
  prepareOptions?: RLPrepareOption[]
  /** La preparación puede reconstruir sin tu copia (la guardó la primera vez). */
  rebuildsWithoutCopy?: boolean
  /**
   * El manifiesto tiene paso de preparación. Puede pedir ficheros (`inputs`) sin tenerlo: Egg of Time
   * y Uprising piden la ROM para pasarla al arrancar, y sin `prepare` se la pide el propio juego.
   */
  hasPrepare: boolean
  prepareLabel?: string
  needsPrepare: boolean
  saves: string[]
  folders: string[]
  actions: RLAction[]
  hasSettings: boolean
}

export interface GameView {
  entry: CatalogEntry
  installed?: InstalledGame
  latest?: ReleaseInfo
  /** Ya se consultaron sus releases (aunque no haya ninguna para Windows). */
  releaseChecked: boolean
  status: GameStatus
  manifest?: ManifestSummary
  running: boolean
  /** Inputs del recomplauncher.json del repo (antes de instalar). */
  previewInputs?: RLInput[]
  /** Logros y mods, si la recomp los tiene. */
  extras?: GameExtras
  /** Lo has terminado (la sección «Completados»). */
  completed?: CompletedGame
}

export interface GameExtras {
  /**
   * ready=false: la recomp admite logros, pero aún no hay ninguno registrado (falta el mod o jugar con él) o, si
   * lleva `kind`, aún no se tiene su lista.
   */
  achievements?: { unlocked: number; total: number; ready: boolean; kind?: AchievementsKind }
  /** pending: mods con código que aún no has permitido. */
  mods?: { system: 'modtopia'; installed: number; enabled: number; pending: number; updates: number }
}

/* ------------------------------------------------------------------ */
/* Logros                                                               */
/* ------------------------------------------------------------------ */

/**
 * «trophies»: trofeos de PlayStation, con su grado. «own»: los que guarda el propio juego. «save»: los que pone el
 * launcher, leyendo tu partida. Sin él, los de un mod.
 */
export type AchievementsKind = 'trophies' | 'own' | 'save'

export interface Achievement {
  id: string
  name: string
  description: string
  unlocked: boolean
  /** Cuándo lo conseguiste (ISO). */
  unlockedAt?: string
  progress?: number
  total?: number
  /** Porcentaje de jugadores que lo tienen, si el servicio lo comparte. */
  rarity?: number
  /** Icono como data: URL. */
  icon?: string
  /** Trofeos: su grado. */
  grade?: TrophyGrade
  /** Lo que vale, si el juego les da puntos. */
  points?: number
  /** Su grupo en el juego («Jefes», «Minijuegos»). */
  group?: string
  /** De qué juego es, si el proyecto trae varios con logros. */
  game?: string
}

export type TrophyGrade = 'platinum' | 'gold' | 'silver' | 'bronze'

export interface AchievementsView {
  /** De dónde salen (p. ej. «Community Achievements»). */
  source: string
  kind?: AchievementsKind
  /** Lo que conviene saber de la lista; sin ella (`total` 0), por qué no está. */
  notice?: string
  /** Lo que conviene saber siempre: de qué juego son, con qué copia van. */
  note?: string
  /** Perfil del juego cuyos logros se muestran. */
  profile?: string
  profiles: string[]
  /** Última vez que el juego los guardó. */
  updatedAt?: string
  unlocked: number
  total: number
  items: Achievement[]
}

/* ------------------------------------------------------------------ */
/* Mods                                                                 */
/* ------------------------------------------------------------------ */

export type ModSettingValue = string | number | boolean

export interface ModSetting {
  key: string
  type: 'bool' | 'number' | 'choice' | 'text' | 'key'
  label: string
  min?: number
  max?: number
  step?: number
  choices?: string[]
  /** Solo tiene efecto al volver a abrir el juego. */
  restart?: boolean
  value: ModSettingValue
  default: ModSettingValue
}

export interface InstalledMod {
  id: string
  name: string
  version: string
  description?: string
  authors: string[]
  license?: string
  /** gameplay, visual o local. */
  affects?: string
  /** Servidores a los que se conecta. */
  network: string[]
  /** Paquete (.pkmod), carpeta con mod.toml o solo archivos (LayeredFS). */
  kind: 'package' | 'folder' | 'data'
  /** Nombre del fichero o carpeta dentro de mods/. */
  file: string
  size?: number
  sha256?: string
  /** Trae código que se ejecuta en el PC. */
  hasCode: boolean
  /** Su código está permitido (o no trae código). */
  allowed: boolean
  enabled: boolean
  /** Versiones del juego para las que está hecho. */
  games: string[]
  settings: ModSetting[]
  /** Versión más nueva en el catálogo de mods. */
  update?: string
  page?: string
}

export interface ModsView {
  system: 'modtopia'
  /** Versión del juego para la que está preparado. */
  gameVersion?: string
  profiles: string[]
  profile?: string
  mods: InstalledMod[]
  /** El fichero de orden e interruptores está roto: no se puede cambiar nada. */
  problem?: string
}

export interface HubMod {
  key: string
  id: string
  name: string
  version: string
  description: string
  authors: string[]
  license?: string
  affects?: string
  games: string[]
  network: string[]
  /** native_code, replaces_functions, new_repo… */
  warnings: string[]
  size: number
  published?: string
  page?: string
  repo: string
  /** Versión que tienes instalada. */
  installed?: string
  /** Hay una versión más nueva que la tuya. */
  newer: boolean
  /** Hecho para tu versión del juego y para Windows. */
  fits: boolean
}

export interface HubView {
  mods: HubMod[]
  /** Cuándo se generó la lista. */
  generated?: string
  /** No se pudo consultar: es la última lista guardada. */
  offline: boolean
  site: string
}

export interface GithubStatus {
  connected: boolean
  login?: string
  name?: string
  avatarUrl?: string
  source?: 'gh' | 'token'
  ghFound: boolean
  error?: string
}

export interface CloudInfo {
  enabled: boolean
  repo?: string
  repoExists?: boolean
  error?: string
}

/** Modo big picture: la interfaz para la tele y el mando. */
export interface BigPictureSettings {
  /** Abrir el launcher directamente en big picture. */
  startIn: boolean
  /** Pantalla completa mientras dura. */
  fullscreen: boolean
  /** Sonidos al moverse y elegir. */
  sounds: boolean
  /** Distribución de botones: según el mando que pulses o una fija. Con la de Nintendo, acepta la A (la de la derecha). */
  buttons: 'auto' | 'xbox' | 'playstation' | 'nintendo'
}

export interface Settings {
  libraryDir: string
  keepBackups: number
  includePrereleases: boolean
  useRecompLauncherMetadata: boolean
  deviceName: string
  /** Repositorio (owner/name) del launcher: de él salen el catálogo actualizado y las versiones nuevas. Vacío: DEFAULT_LAUNCHER_REPO. */
  launcherRepo?: string
  /** Al abrir (y cada 6 horas), mirar si hay una versión nueva del launcher. */
  checkLauncherUpdates: boolean
  /**
   * Al cerrar la ventana, seguir abierto junto al reloj: así guarda tus partidas cuando cierras el juego
   * (ver src/main/background.ts). Para salir del todo, «Salir» en el menú de su icono.
   */
  closeToTray: boolean
  /** Ya se avisó (una vez) de que, al cerrar la ventana, el launcher sigue junto al reloj. */
  trayHintShown?: boolean
  /** Jugar en Android: Sunshine en este PC y Moonlight en el móvil (ver src/main/remote.ts). */
  remote?: {
    /** Usuario y contraseña de Sunshine, cifrados con el almacén seguro del sistema. */
    sunshineAuth?: string
    /** El usuario, para enseñarlo (la contraseña no sale del proceso principal). */
    sunshineUser?: string
    /** Poner al día tus juegos en Moonlight al instalar o quitar uno. */
    syncGames?: boolean
    /** De qué imagen sale cada portada que el launcher ha dejado para Sunshine (clave: id del juego o «@launcher»). */
    covers?: Record<string, string>
  }
  cloud: {
    enabled: boolean
    repo?: string
    keep: number
    autoUpload: boolean
    checkBeforePlay: boolean
  }
  github: {
    /** Token personal cifrado con el almacén seguro del sistema (opcional). */
    tokenEncrypted?: string
  }
  /** Ficheros que valen para varios juegos (p. ej. `switch.prod-keys`): la ruta que elegiste la última vez. */
  sharedInputs?: Record<string, string>
  bigPicture: BigPictureSettings
  /** Solo en Linux: con qué Proton se abren los juegos que solo tienen versión de Windows. */
  proton?: {
    /** La carpeta del Proton elegido. Vacío: el primero de la lista (el estable más nuevo de Steam). */
    dir?: string
    /** Más carpetas donde buscar Proton (una con su script `proton`, o una con varios). */
    extraDirs?: string[]
  }
}

/** Un Proton instalado (src/main/platformcore.ts). */
export interface ProtonInfo {
  name: string
  dir: string
  kind: 'valve' | 'experimental' | 'ge' | 'other'
}

/** El sistema donde corre el launcher y, en Linux, los Proton que hay. */
export interface PlatformInfo {
  os: 'win32' | 'linux' | 'other'
  /** Solo en Linux. */
  protons?: ProtonInfo[]
  /** El que se usa: el elegido en Ajustes o, sin elegir, el primero. */
  proton?: ProtonInfo
}

/** La entrada del launcher en el inicio de Windows. */
export interface StartupStatus {
  /** Solo en Windows. */
  available: boolean
  on: boolean
  /** Está, pero desactivada en el Administrador de tareas (Aplicaciones de arranque). */
  disabledInWindows: boolean
}

/** Dónde va el acceso directo de un juego. */
export type ShortcutPlace = 'desktop' | 'start'

export interface ShortcutResult {
  path: string
  place: ShortcutPlace
  /** Ya había uno de este juego y se ha puesto al día. */
  replaced: boolean
}

export interface AppState {
  settings: Settings
  /** Windows o Linux (y en Linux, Proton). */
  platform: PlatformInfo
  /** Abrir el launcher al iniciar Windows (no es un ajuste guardado: lo dice Windows). */
  startup: StartupStatus
  games: GameView[]
  /** Los juegos que has terminado, del más reciente al más antiguo (también los que ya no tienes). */
  completed: CompletedGame[]
  tasks: Record<string, TaskState>
  github: GithubStatus
  cloud: CloudInfo
  version: string
  catalogUpdated?: string
  /** Sesión remota (Moonlight → Sunshine → este launcher) en curso. */
  remoteSession?: RemoteSession
  /** Versión nueva del propio launcher, si la hay. */
  launcherUpdate?: LauncherUpdate
}

/** Una versión nueva del launcher (la última release de su repositorio en GitHub). */
export interface LauncherUpdate {
  /** La nueva, sin «v» («0.2.0»). */
  version: string
  /** La que tienes. */
  current: string
  tag: string
  name?: string
  /** Notas de la release (Markdown). */
  notes?: string
  url: string
  publishedAt?: string
  size?: number
  /** available: hay una nueva; downloading; ready: descargada y comprobada, se instala al reiniciar; error. */
  state: 'available' | 'downloading' | 'ready' | 'error'
  bytes?: number
  total?: number
  speed?: number
  error?: string
  /** Se puede instalar desde el launcher (empaquetado en su carpeta, no portable); si no, se abre GitHub. */
  canInstall: boolean
  /** Ya se instaló una vez y no arrancó (se volvió a la anterior): no se ofrece sola, solo si la buscas. */
  failedBefore?: boolean
}

export interface BackupInfo {
  file: string
  name: string
  createdAt: string
  reason: string
  bytes: number
  files: number
  fingerprint: string
  version?: string
}

export interface CloudSnapshot {
  assetId: number
  name: string
  createdAt: string
  device: string
  fingerprint: string
  bytes: number
  version?: string
}

export type SyncVerdict =
  | { kind: 'in-sync' }
  | { kind: 'no-cloud' }
  | { kind: 'local-newer' }
  | { kind: 'cloud-newer'; snapshot: CloudSnapshot }
  | { kind: 'conflict'; snapshot: CloudSnapshot }
  | { kind: 'error'; message: string }

export type PlayResult =
  | { ok: true }
  | { ok: false; reason: 'needs-setup' }
  | { ok: false; reason: 'pick-exe'; candidates: string[] }
  | { ok: false; reason: 'cloud'; verdict: SyncVerdict }
  | { ok: false; reason: 'error'; message: string }

export interface PrepareResult {
  ok: boolean
  /** La cancelaste tú. */
  cancelled?: boolean
  code?: number
  wrongInput?: { id: string; reason: string }
  lastLines?: string[]
  message?: string
  /** Registro completo de esa preparación. */
  logFile?: string
}

export interface GameSettingRow {
  id: string
  label: string
  group?: string
  help?: string
  advanced?: boolean
  disabled?: boolean
  choices: string[]
  current: number
  /** Valor actual cuando no coincide con ninguna opción. */
  raw?: string
}

export interface AddPreview {
  entry: CatalogEntry
  latest?: ReleaseInfo
  stars?: number
  fromRecompLauncher: boolean
  warning?: string
}

/* ------------------------------------------------------------------ */
/* Jugar en Android: Sunshine en el PC, Moonlight en el móvil           */
/* ------------------------------------------------------------------ */

/** Una sesión remota en curso: Moonlight (en Android) → Sunshine (en este PC) → el launcher. */
export interface RemoteSession {
  active: boolean
  /** Cuándo empezó (ms desde 1970). */
  since?: number
  /** El juego que se abrió desde Moonlight, si fue uno. */
  play?: string
}

/** Cómo está Sunshine: sin instalar, apagado, recién instalado (sin usuario), sin entrar o listo. */
export type SunshineState = 'missing' | 'offline' | 'needs-user' | 'needs-login' | 'ready'

export interface RemoteStatus {
  sunshine: {
    state: SunshineState
    version?: string
    /** El servicio de Windows «Sunshine Service». */
    service?: 'running' | 'stopped' | 'missing'
    /** Si tiene el controlador de mandos virtuales (sin él, el mando del Android no llega a los juegos). Sin dato: no lo dice. */
    gamepads?: boolean
    message?: string
  }
  /** El usuario de Sunshine guardado en el launcher. */
  user?: string
  /** Lo que mantiene a Sunshine dentro de tu red. */
  lan?: { ok: boolean; checks: { id: string; label: string; ok: boolean }[] }
  /** Las entradas del launcher en Sunshine. `stale`: no coinciden con tu biblioteca. */
  apps?: { launcher: boolean; games: number; stale: boolean }
  syncGames: boolean
  /** Juegos instalados (los que irían a Moonlight). */
  games: number
  clients?: { name: string; uuid: string }[]
  /** Moonlight esperando su PIN. `null`: este Sunshine es de antes de enseñarlos. */
  pending?: { id: string; name: string; address: string }[] | null
  host: { name: string; addresses: { name: string; address: string; wired: boolean }[] }
  session: RemoteSession
}

export type LauncherEvent =
  | { type: 'state' }
  | { type: 'task'; task: TaskState | null; gameId: string }
  | { type: 'toast'; level: 'info' | 'success' | 'error'; message: string }
  | { type: 'session-ended'; gameId: string; seconds: number }
  | { type: 'remote'; session: RemoteSession }
  | { type: 'launcher-update'; update: LauncherUpdate | null }
  /** Un acceso directo ha pedido un juego: la interfaz lo recoge con rl:takeLaunch. */
  | { type: 'launch' }

/* ------------------------------------------------------------------ */
/* Explorador de archivos (big picture: elegir con el mando)            */
/* ------------------------------------------------------------------ */

/** Un sitio por donde empezar a buscar: una unidad o una carpeta conocida. */
export interface FsPlace {
  label: string
  path: string
  kind: 'drive' | 'home' | 'desktop' | 'downloads' | 'documents' | 'library'
  /** Espacio libre (bytes), en las unidades. */
  free?: number
  total?: number
}

export interface FsEntry {
  name: string
  path: string
  dir: boolean
  size?: number
  /** Última modificación (ISO). */
  modified?: string
}

export interface FsListing {
  path: string
  /** La carpeta de arriba; sin ella, es la raíz de la unidad. */
  parent?: string
  entries: FsEntry[]
  /** No se pudo leer (sin permiso, ya no existe…), en llano. */
  error?: string
  /** Había más de las que se enseñan. */
  truncated?: boolean
}
