# Kid Icarus: Uprising · Uprising Recompiled

> **v0.4.0 «Together At Last» (2026-12-10), publicada al acabar la inspección.**
> - Trae el mismo `recomplauncher.json` que la v0.3.9 (comparados campo a campo) y el mismo zip de dos ficheros: `uprising-recompiled-windows-x64.zip`, 18,3 MiB, sha256 `b9d56a988789925a1d116f3e22332665b7e287bd2f84ccb7a5446d28369ea948`. La entrada solo cambia en la descripción y las etiquetas.
> - Lo nuevo es el multijugador en línea y en red local, de hasta 6 jugadores, también con Android y entre las copias de EE. UU. y Europa.
>   - Las salas privadas van por P2P cifrado (Iroh QUIC), o por los relés de Cloudflare con «Hide IP»; las públicas, por Cloudflare.
>   - Conectado a una sala, el juego bloquea los trucos y los estados de guardado.
> - Los estados de guardado de versiones anteriores no valen en esta: el juego avisa al cargarlos.
> - Sus notas dicen que el juego vuelve a conectar solo con la tubería de RecompLauncher para los logros. Este launcher no la abre (ver «Logros»).
> - VirusTotal aún no la tenía al mirarla (2026-12-10, «Item not found»), y no se ha subido. En la prueba aislada se instaló la v0.3.9, desde «Versiones».

- Repositorio: Angle-Brackets/UprisingRecompiled · Licencia: MIT (GitHub: NOASSERTION) · Inspeccionado: 2026-12-10
- Licencia, en detalle: `LICENSE` es el texto MIT con dos líneas de copyright, la del proyecto («Angle-Brackets & UprisingNX contributors») y la del runtime Zakuro («fearkov», también MIT) ([R] `LICENSE` L1–4). `zakuro/LICENSE` es el MIT de fearkov. GitHub no lo reconoce como MIT, seguramente por esa línea de más.
- Última release: v0.3.9 «Treasure Hunt» (2026-12-07) · Fichero de Windows: `uprising-recompiled-windows-x64.zip` (11,7 MiB, sha256 `b54b69e24f92f99a8fa4e46ff9337a27e27a6269bfe85c489bd50f49923bc1a2`) · `asset`: `^uprising-recompiled-windows-x64\.zip$`
- El zip lleva 2 ficheros, sin carpeta raíz: `uprising-recompiled.exe` (30,6 MiB) y `recomplauncher.json` (14 KB). Lo arma así la CI ([R] `.github/workflows/tag-build.yml` L400–404).
- Manifiesto (`recomplauncher.json`): sí, en el zip y en el repositorio, iguales en v0.3.9. Está desde la v0.3.1 (commit `3962441`, 2026-11-30) y ha cambiado cuatro veces. `main` no lo ha tocado desde la v0.3.9.
- Nombres de los ficheros de Windows:
  - v0.1.0 a v0.1.3 (2026-11-24 a 26): solo Switch (`UprisingNX-v<versión>.zip` y `uprising_nx.nro`).
  - v0.2.0 a v0.3.0 (2026-11-29 y 30): `uprising-recompiled-windows-x64.exe` suelto, sin manifiesto.
  - v0.3.1 a v0.3.7 (2026-11-30 a 12-05): el `.exe` suelto y `uprising-recompiled-windows-x64.zip`. Leídos por rangos, todos esos zips traen ya el exe y `recomplauncher.json`.
  - v0.3.8 y v0.3.9: solo el zip. El de Switch pasa a llamarse `UprisingNX-v<versión>-switch.zip` (CHANGELOG L51).
  - Dos preliminares que se rehacen: `snapshots` (un `.exe` de Windows de 2026-11-29 y el `versions.json` de Switch) y `beta-builds` (solo Linux ARM64).
- **Etiquetas.** Las versiones van como `v<x>.<y>.<z>`; `snapshots` y `beta-builds` son etiquetas fijas que se rehacen. La entrada lleva `releaseTag` para quedarse con la v0.3.9 y las siguientes (ver «Qué debe hacer el launcher»).
- `main` lleva 43 commits más que v0.3.9 (del 2 al 10 de diciembre): el juego en línea de la v0.4.0 «Together At Last». A 2026-12-10 no tiene release y su `VERSION` sigue en 0.3.9.
- Fuentes abreviadas: **[R]** UprisingRecompiled en `v0.3.9` (`87fac18`); **[M]** el mismo repositorio en `main` (`cbba487`, 2026-12-09); **[L]** este launcher (`e09b69e`, más el campo `releaseTag` del 2026-12-10, aún sin commit). En las rutas, `zk/` es `zakuro/crates/zakuro/src/`, `core/` es `zakuro/crates/zakuro-core/src/` y `kiu/` es `crates/kiu-common/src/`. «L…» son líneas.
- El id `uprisingrecompiled` es el mismo que usa el catálogo público de recomplauncher.com para este repositorio, y de ahí salen las imágenes (`art`). Ese catálogo tiene otro port del mismo juego, UprisingHack (`patricksmill/UprisingHack`), que no se mira aquí.

## Qué pone el jugador

- **Copia del juego.** Un volcado descifrado de la versión de EE. UU. (`0004000000030100`) o de la europea (`0004000000030200`, cinco idiomas) ([R] `README.md` L59 y L269; `kiu/hints.rs` L7–12).
- **Formatos.** `.3ds`, `.cci`, `.zcci`, `.cia` o `.cxi` (manifiesto L8–17; README L269). El selector del juego acepta además `.zcxi` y `.zcia` ([R] `zk/lib.rs` L1095), que el manifiesto no lista.
- **Cifrada no vale.** El README pide descifrarla antes en la propia 3DS con GodMode9 (L60).
- **La japonesa** (`0004000000030000`) no vale como juego base (README L61 y L269). Sus voces sí se pueden importar después, desde el juego (ver «Extras»).
- **Versión.** El proyecto conoce el código de la 1.0 de cada región por un hash de su `.text` (`kiu/hints.rs` L7–12).
  - Con ese hash acepta también Undub y ROM hacks que llevan otro id (`kiu/rom.rs` L97–136), y activa sus cambios en el código del juego (`kiu/aot_overrides.rs` L371–377).
  - No pide actualización ni DLC.
  - No da CRC ni SHA del fichero entero.
- **Lo que comprueba**, con el título que imprime cuando falla (`kiu/rom.rs` L20–80 y L97–136):
  - «ROM Required»: la ruta no es un fichero;
  - «Encrypted ROM Detected»: está cifrada;
  - «Unsupported ROM Version»: es de otro juego o es la japonesa;
  - «Incomplete / Truncated ROM»: le falta parte del RomFS;
  - «Could Not Open ROM»: no la puede leer.
- **Dónde queda.** Si se elige dentro del juego, la copia entera (unos 1,6 GB) a `<datos>\game\kid_icarus_uprising.<ext>` (`zk/lib.rs` L1093–1094 y L1190–1231). Si llega por la línea de órdenes (`--rom`, la ruta suelta o el `{input:game}` de RecompLauncher), la lee de donde está y no copia nada (L3364–3369).
- **Partidas de una 3DS o de un emulador.** Se importan desde el juego (Settings → System): `00.SAV` a `03.SAV` descifrados, de Checkpoint, JKSM, Citra o Azahar (`zk/saves.rs` L1–7; README L273).

## Preparación

- **El manifiesto del juego no tiene `prepare`.** RecompLauncher le pasa la ruta de la copia en `{input:game}` (README L95; manifiesto L19–28).
- **En este launcher, sin `prepare`, la copia no se elige nunca.**
  - Al jugar, un `{input:game}` sin valor se quita de los argumentos ([L] `launcher.ts` L256–261). El juego abre su pantalla de inicio y copia la ROM a `recompdata\game`.
  - El botón «Preparar» sale porque el manifiesto declara `inputs` ([L] `GameSheet.tsx` L575), pero falla con «Este recomp no tiene paso de preparación.» ([L] `launcher.ts` L333–334).
- **`--compile-only`**, nuevo en la v0.3.9 (CHANGELOG L22–23), sirve de paso de preparación ([R] `zk/cli.rs` L131–138; `zk/lib.rs` L338 y L3222–3264):
  - compila el código del juego a código nativo (la «caché AOT») sin abrir ventana, y sale;
  - lee la ROM de `--rom`, la valida y le aplica los mods de código que estén activos;
  - en la salida normal escribe `Kid Icarus: Uprising Recompiled: compiling AOT cache for <rom> -> <caché>` y luego `…: AOT cache ready (<caché>)`, o `…: AOT cache already up to date (<caché>)` si ya estaba;
  - en la de errores escribe el título del aviso de la ROM con sus párrafos, o `…: AOT compilation failed: <error>`, y sale con 1;
  - no escribe líneas `progress <0..1>`: la barra del launcher no tendrá porcentaje, solo el texto del paso;
  - no copia la ROM ni guarda su ruta.
- **Versiones viejas.** Con un argumento que no conoce, sale con 2 y `zakuro: unknown option '…'` (`zk/cli.rs` L186; `zk/lib.rs` L317). La v0.3.8 y las anteriores no tienen `--compile-only` ni `--rom` (`zk/cli.rs` en v0.3.8).
- **La caché.** Va a `<datos>\cache\aot_v8_x86_64_<id>_<hash>.aot` (`zk/lib.rs` L1374–1381; `FORMAT_VERSION` 8 en `zakuro/crates/zakuro-aot/src/runtime.rs` L29).
  - Si no puede leerla, la borra y la rehace (`zk/lib.rs` L1430–1468).
  - Cuando sube `FORMAT_VERSION`, la primera vez se recompila (CHANGELOG L75).
  - No he visto que borre las cachés de un `FORMAT_VERSION` anterior.
- **Tiempo y disco.** El README dice que compila «en segundos» (L19) unos 12 MB de código (L313). No se ha medido, ni lo que ocupa la caché.
- **Descargas.** Ninguna. Este juego usa su propio compilador. La descarga de Zig (unos 100 MB) es de otra ruta de Zakuro, la de juegos genéricos (`zk/lib.rs` L5949–5980; `zk/zig.rs`).
- **Si falta la caché al jugar** (por ejemplo, tras activar un mod de código), la compila el juego con su propia pantalla de progreso, «Compiling Native Code Cache...» (`zk/lib.rs` L1160–1176 y L1492–1530).
- **Primer arranque.** El juego elige resolución, filtrado e interpolación según la gráfica y el monitor (ver «Ajustes»). Un efecto que aparece por primera vez puede dar un tirón corto mientras guarda su shader (README L275).
- **Actualizaciones del juego.** Trae su propio actualizador (releases de GitHub, con curl o wget). Con `RECOMPLAUNCHER=1` no busca, no descarga y no instala nada (`zk/updater.rs` L22–35, L131–139, L148–150, L175–186 y L218).
- **Lo demás que cambia con `RECOMPLAUNCHER=1`:**
  - no copia la carpeta `.\user` de versiones viejas (`zk/lib.rs` L485 y L5444);
  - no lee el mando cuando su ventana no tiene el foco (`zk/sdl_pad.rs` L126–130);
  - en sus ajustes dice que el launcher lo mantiene al día (`zk/kiu_options.rs` L6575–6584).
- **Big picture.** Con `RECOMPLAUNCHER_MODE=bigpicture` se abre sin bordes y a pantalla completa, tenga el `window_mode` que tenga (`zk/lib.rs` L2513–2519).

## Partidas

- **Carpeta de datos.** Manda, por este orden: `--data`, `RECOMPLAUNCHER_DATA`, el modo portátil y `%APPDATA%\zakuro` ([R] `zk/storage.rs` L15–25, L153–168 y L265–266; README L85–95). Este launcher pone `RECOMPLAUNCHER_DATA` = `<juego>\recompdata`, que es también su `{data}` ([L] `launcher.ts` L66; `manifest.ts` L62).
- **Lo que hay en `<datos>`:**

  | Ruta | Qué es |
  | --- | --- |
  | `user\savedata\<id>\00.SAV` a `03.SAV` | La partida: `00.SAV` son las cabeceras, y `01` a `03`, las tres ranuras, de 66 296 bytes cada una ([R] `zk/saves.rs` L40–50; `zk/recomp_ach.rs` L22–23) |
  | `user\savedata\<id>.format` | Cabecera de 16 bytes del archivo de partida |
  | `user\extdata\…`, `user\sysdata\…` y `user\sdmc\…` | El resto de datos de la consola: monedas de juego (`gamecoin.dat`), Miis… (`core/services/host_archive.rs` L66–75; `core/services/fs.rs` L419) |
  | `states\<id>\<1-9>.state` | Estados de guardado (F5 y F8): la memoria de la consola comprimida con LZ4, solo para la versión de Zakuro que los hizo (`zk/lib.rs` L7900–7960; `core/state/mod.rs` L160–205 y L273) |
  | `achievements.json` | Logros (ver «Logros») |
  | `settings.toml` | Ajustes (ver «Ajustes») |
  | `save_backups\backup_<fecha>\` | La copia que hace el juego antes de importar una partida (`zk/saves.rs` L142–163) |
  | `mods\`, `voice_packs\`, `cache\`, `game\` y `updates\` | Mods, voces japonesas, cachés, la ROM copiada y el actualizador |
  | `zakuro.log` y `zakuro.previous.log` | El registro de esta sesión y el de la anterior (`zk/report.rs` L151–159) |

- **Por región.** La partida de EE. UU. y la europea van en carpetas distintas, por su id.
- **El manifiesto** guarda `{data}/user`, `{data}/states` y `{data}/achievements.json` (L39). Está bien:
  - `user` lleva también `extdata`, `sysdata` y `sdmc`, no solo la partida;
  - un estado de guardado puede ser grande, y el launcher salta los ficheros de más de 64 MiB ([L] `savesync.ts` L43; `saves.ts` L91–110). No se ha medido cuánto ocupa uno;
  - `cache` no entra.
- **Modo portátil.** Un `portable.txt` o una carpeta `portable\` junto al exe, o `--portable`, lo deja todo en `<exe>\portable\` (README L90–92; `zk/storage.rs` L15–17). Con el launcher no cuenta: `RECOMPLAUNCHER_DATA` va antes (`zk/storage.rs` L265–266 y su prueba de L1901–1925).
- **Actualizar y desinstalar.** Al actualizar, el launcher pone los ficheros nuevos encima y `recompdata` se queda ([L] `installer.ts` L128–129). Desinstalar borrando los ficheros se lleva `recompdata` con las partidas, pero antes se hace una copia (`installer.ts` L252).
- **Android.** Hay un port en beta, pero su APK solo está en la Discussion #37, no en las releases (README L99–105). Sin entrada en `catalog/android.json`, no hay partida compartida con el móvil.

## Ajustes

- **Fichero.** `<datos>\settings.toml`. El juego lo escribe entero con `toml::to_string_pretty`, del crate `toml` 1.1.6 ([R] `zk/settings.rs` L3170–3171; `Cargo.lock` L3872–3873).
  - Los textos van entre comillas: `top_shape = "wide16x9"`.
  - Los decimales salen con la forma más corta (`0.85`, `1.0`), porque el crate escribe así los `f32` (`toml_writer` 1.1.2, `src/value.rs` L98–112). Coinciden con los valores del manifiesto.
- **Al leerlo** (`zk/settings.rs` L3041–3125):
  - si falta `widescreen_default_migrated` y `top_shape` es `console` (5:3), lo pasa una vez a 16:9 (L3054–3061). Por eso el manifiesto pone esa clave con `ensure`: así no se pierde un 5:3 elegido a propósito;
  - `fullscreen` se recalcula desde `window_mode`;
  - un `hud_scale` suelto solo pasa a `[hud]` si no hay tabla `[hud]` (L3080);
  - recorta lo que se sale de rango (la mira, de 0,5 a 1,5);
  - si no lo entiende, lo aparta como `settings.toml.bad` y usa los valores por defecto (L3152).
- **Primer arranque.** Si no hay `settings.toml` o falta `kiu_defaults_applied`, el juego elige según la gráfica y el monitor (`zk/lib.rs` L415–440, L1849–1938 y L2411–2460):
  - gráfica dedicada con 8 GB o más: resolución igual al alto del monitor entre 240, de 4 a 9 (5 en un monitor de 1080 p), filtrado 16x e interpolación;
  - dedicada con 4 GB: resolución de 4 a 6;
  - dedicada con menos: de 2 a 4, con filtrado 8x;
  - integrada: de 2 a 3, o de 3 a 6 en las rápidas (780M, 880M, 890M, Arc…);
  - 16:10 si el monitor lo es.
  - Respeta las claves que ya estén en el fichero (L420–440 y L2440–2455), como las que escriba antes el launcher.
- **Los 21 ajustes del manifiesto** (L49–320) son claves que el juego tiene, con sus valores bien escritos. Los valores por defecto del juego están en `zk/settings.rs` L2863–2955:

  | id | Clave | Valores | Por defecto en el juego | Notas |
  | --- | --- | --- | --- | --- |
  | `top_shape` | `top_shape` | `wide16x9`, `wide16x10`, `wide21x9`, `match_display`, `console`, `classic4x3` | `wide16x9` (16:10 si el monitor lo es) | |
  | `hud_scale` | `hud_scale` y `[hud] hud_scale` | 0.75 a 1.25 | 1.0 | Solo el HUD de tierra: el de vuelo (`[hud.air]`) tiene el suyo (`zk/settings.rs` L1912–1935 y L2261–2330) |
  | `reticle_scale` | `reticle_scale` | 0.75 a 1.25 | 1.0 | El juego admite de 0.5 a 1.5 |
  | `resolution` | `resolution` | 1, 2, 3, 4, 6, 8, 12, 16 | según la gráfica (de 2 a 9) | En el juego es un deslizador de 1 a 16 (`zk/kiu_options.rs` L369). El 5, el 7 o el 9 que elige el primer arranque no cuadran con ninguna opción |
  | `fps_limit` | `fps_limit` | `fps30` a `fps240`, `uncapped` | `fps60` | |
  | `frame_interpolation` | `frame_interpolation` | true, false | según la gráfica | El manifiesto da `true` por defecto |
  | `window_mode` | `window_mode` y `fullscreen` | `windowed`, `borderless`, `fullscreen` | `windowed` | En big picture, sin bordes siempre |
  | `vsync` | `vsync` | true, false | true | |
  | `texture_packs` | `texture_packs` | true, false | true | |
  | `sprint_mode` | `sprint_mode` | `classic`, `hold_button`, `toggle_button` | `classic` | |
  | `pad_sprint_mode` | `pad_sprint_mode` | los mismos | `classic` | |
  | `pad_gyro` | `pad_gyro` | true, false | true | |
  | `button_prompts` | `button_prompts` | `auto`, `keyboard_mouse`, `xbox`, `play_station`, `nintendo`, `original3ds` | `auto` | |
  | `menu_mouse_hover` | `menu_mouse_hover` | false, true | false | |
  | `mute` | `mute` | false, true | false | «On» es con sonido |
  | `voice_volume` | `voice_volume` | 0.0 a 2.0 | 1.0 | En el juego, un deslizador de 0 % a 200 % |
  | `achievement_popups` | `achievement_popups` | `auto`, `always`, `off` | `auto` | Ver «Logros» |
  | `show_fps` | `show_fps` | false, true | false | |
  | `discord_presence` | `discord_presence` | false, true | false | |
  | `renderer` (avanzado) | `renderer` | `vulkan`, `opengl` | `vulkan` | Si Vulkan no arranca, el juego usa OpenGL por su cuenta (`zk/lib.rs` L2384–2396) |
  | `anisotropy` (avanzado) | `anisotropy` | 1, 2, 4, 8, 16 | según la gráfica (8 o 16) | |

- **Lo que el manifiesto no ofrece** (se cambia en el juego, Esc → Settings): las voces en japonés (`voice_language`), el idioma, el volumen general, el tamaño de la ventana (`scale`), el 3D estereoscópico, la pausa al perder el foco, el diseñador de HUD, los controles y el giroscopio por DSU.
- **`looks`** (`graphics_key: renderer`) y **`system`** (Windows 10, Vulkan 1.3…): este launcher no los usa (manifiesto L45–48 y L333–347). `$schema` tampoco.
- **Grupos.** «Graphics» y «Controls» salen en español; «Audio & Misc» no está en la lista de nombres del launcher ([L] `GameSheet.tsx` L513–535) y saldría en inglés.

## Mods

- **Carpeta.** `<datos>\mods\<id>\` ([R] `core/mods.rs` L10–21 y L26–113):
  - `mods.json`, la lista: id, nombre, activado, autor, versión, origen y qué trae cada uno;
  - `library\<mod>\`, un mod por carpeta, en orden de prioridad;
  - `textures\`, packs de texturas con la estructura de Citra (`load/textures/<id>`).
- **Tipos** (README L25 y L185–189):
  - sustituciones del RomFS;
  - código: `code.bin`, `code.ips` o `code.bps`, aplicados de menor a mayor prioridad (`core/mods.rs` L262–297). Cambian el hash del código, así que el juego recompila su caché al arrancar;
  - packs de texturas HD en PNG, los de Citra y Azahar, que se recargan en marcha.
- **Instalar.** Desde el juego (Esc → Settings → Mods): `.zip`, `.7z`, `.rar`, `.tar.*`, `.ips`, `.bps` o carpetas (`zk/mod_manager.rs` L1–5).
- **Comunidad: GameBanana**, juego 6144 (`zk/mod_manager.rs` L17–18):
  - la lista se pide a `https://gamebanana.com/apiv11/Game/6144/Subfeed` solo al abrir el catálogo de mods del juego (L2321–2326 y L2735–2747; `zk/lib.rs` L6343–6351);
  - un mod, a `…/apiv11/<tipo>/<id>/ProfilePage` (L2152–2154);
  - también acepta enlaces de releases de GitHub y de descarga directa (L2245–2249);
  - descarga con curl o wget (L167–200).
- **En el launcher.** El botón de la carpeta de mods sale del manifiesto (`folders.mods` = `{data}/mods`). Los mods se instalan, se ordenan y se activan en el juego. El launcher no instala ninguno.

## Logros

- **Del propio juego.** 77 logros en cuatro grupos (historia, 9.0, Treasure Hunt y colección), con su lista en el código ([R] `zk/achievements.rs` L1–35 y su prueba de L1256–1260). Se ven en el juego (Settings → Achievements), con avisos en pantalla. Llegaron en la v0.3.9 (CHANGELOG L8–11).
- **Fichero.** `<datos>\achievements.json` (L442–530):
  - `version`;
  - `unlocked`: por cada id, la fecha (`unlocked_at_unix`), si cuenta para la clasificación (`ranked`) y, si no, por qué (`casual_reason`);
  - `progress`: ídolos, paneles del Treasure Hunt, corazones, capítulos y la mejor puntuación de cada uno.
  - Los nombres y las descripciones no van en el fichero: solo están en el código del juego.
- **Clasificación.** Cargar un estado de guardado deja la sesión como casual (`zk/lib.rs` L7931–7960).
- **RecompLauncher.**
  - El juego se conecta a `RL_SESSION` (por TCP o una tubería con nombre) solo si esa variable existe ([R] `zk/recomp_ach.rs` L1–6, L127–131 y L242–290). Este launcher no la pone: ahí el cliente no hace nada.
  - Con `achievement_popups` en `auto`, el juego enseña sus avisos cuando no está conectado (`zk/settings.rs` L50–56). Con este launcher, siempre.
  - El juego también genera la lista de logros en el formato de RecompLauncher (`uprisingrecompiled.json`) para su web (`zk/achievements.rs` L358–437). Usar esa lista entra en la regla de los logros de RecompLauncher (ver CLAUDE.md).
- **El launcher los enseña:** lee `achievements.json`, y los nombres, las descripciones, los puntos (1300 en total) y el grupo de la lista del código (`zk/achievements.rs`, MIT), de su repositorio en la versión instalada, sin copiarlos aquí. Los 40 que el juego esconde, el launcher también, hasta que los consigues.
  - Nunca `RL_SESSION`, ni `uprisingrecompiled.json`.
  - Son los mismos que el juego manda a RecompLauncher. Enseñarlos lo decidió el usuario (2027-01-01; ver «Límites que no se cruzan», en `CLAUDE.md`).
  - Comprobado con la lista de verdad y un fichero hecho a mano (`tests/logros.mjs`), no jugando.

## Extras

- **Juego en línea: no lo tiene la v0.3.9.**
  - El README lo dice (L275).
  - En la pausa, el botón «Multiplayer» está desactivado, «under development» (`zk/menus.rs` L1000–1001, L1344–1345 y L1457–1458).
  - Zakuro trae salas por TCP (puerto 24873) para cualquier juego (`core/room.rs` L1–22; `zk/lib.rs` L7807–7835), pero en la v0.3.9 nada abre su ventana: ningún sitio pone `multiplayer_open` a verdadero (`zk/menus.rs` L357 y L1544–1647).
  - `local_wireless` (activado) es un enlace virtual sin red, para los combates contra bots de Together → Nearby (`core/room.rs` L491–503; `zk/lib.rs` L7794–7800; `zk/kiu_options.rs` L6814–6818).
- **Juego en línea de la v0.4.0** (en `main`, sin release a 2026-12-10). Hasta 6 jugadores, entre Windows, macOS, Linux y Android, y entre EE. UU. y Europa ([M] README L22 y L155–207). Todo empieza al abrir Multiplayer en la pausa; no hay un interruptor general. Con qué habla:
  - **Salas públicas:** `https://uprising-lobby.soupa.workers.dev`, en Cloudflare Workers (`wss://…/v1/rooms/<id>/ws`) ([M] `zk/ws_room.rs` L1–8 y L29).
    - La lista se pide al abrir la pestaña Public Rooms (`zk/kiu_multiplayer.rs` L1076–1080; `zk/lib.rs` L8769–8790).
    - Al crear una sala manda su nombre, su descripción, la región, el máximo de jugadores, la contraseña y tu apodo (`zk/ws_room.rs` L182–193).
    - Los demás jugadores no ven tu IP; el servidor sí, como cualquier servidor web (`zk/ws_room.rs` L3–6).
    - El servidor guarda la IP solo como un hash con sal que cambia, en memoria, para limitar peticiones. La lista de salas no guarda IPs ni contraseñas ([M] `services/public-lobby-worker/src/index.ts` L72–80; su `README.md` L7–10).
  - **Códigos de invitación:**
    - con «Hide IP» (activado por defecto, `p2p_hide_ip`), van por una sala oculta del mismo servidor de Cloudflare (`zk/settings.rs` L2849 y L2994; `zk/ws_room.rs` L30–40);
    - sin «Hide IP», conexión directa con Iroh (QUIC) y los relés públicos de n0 (`*.relay.n0.iroh.link`): la otra persona puede ver tu IP (`zk/p2p.rs` L1–2, L33–39, L169–180 y L452–466; README L186);
    - Iroh se compila con su `portmapper`, que solo se apaga en el modo «Hide IP» (`zakuro/crates/zakuro/Cargo.toml` L33; `zk/p2p.rs` L459–462).
  - **Red local:** sala por TCP en el 24873 y descubrimiento por UDP en el 24874, solo mientras la ventana Multiplayer está abierta (`zk/lan_discovery.rs` L1–14; `core/room.rs` L22; `zk/lib.rs` L9171–9180).
  - **Salas de Citra y Azahar** (experimental):
    - la lista sale de `http://88.198.47.46:5000`, por http y a una IP, y solo se pide al desplegar esa sección (`zk/lobby_directory.rs` L1–8; `zk/kiu_multiplayer.rs` L1850–1860; `zk/lib.rs` L8866–8877);
    - la conexión va directa a la IP del anfitrión, por UDP (puerto 24872), sin relé (README L205–207).
  - Los dos servidores se pueden cambiar en sus ajustes (`public_room_server_url` y `lobby_api_url`, `zk/settings.rs` L2846–2852).
- **Otras conexiones de la v0.3.9.** El actualizador, apagado con el launcher. GameBanana y GitHub, solo al usar el gestor de mods. Discord, solo con la app de este PC. El giroscopio por DSU, a `127.0.0.1:26760` por UDP (activado por defecto; `zk/settings.rs` L2937–2939 y L2991–2997; `zk/gyro.rs` L1733–1811). Los enlaces de los menús se abren en el navegador. No he encontrado más direcciones en el código.
- **Discord.** Muestra el capítulo o el menú en tu perfil. Viene apagado y solo habla con la app de Discord de este PC, por su tubería local (`zk/discord.rs` L1–3 y L11–13; `zk/settings.rs` L2909; README L191–193).
- **Voces japonesas.** Desde una ROM japonesa, una Undub o un zip de LayerFS, el juego saca solo las voces (unos 220 a 250 MB) a `<datos>\voice_packs\<id>\jp_undub\` y deja cambiar de idioma en Settings → Audio & Window (`zk/voice_pack.rs` L1–17; README L24).
- **Teclas.** Esc abre la pausa y los ajustes; F11, pantalla completa; F2, la pantalla de abajo; P, pausa o saltar escenas; F5 y F8, guardar y cargar estado (README L79–80; `zk/lib.rs` L7900–7960).

## Requisitos

- Windows 10 u 11 de 64 bits y una gráfica con Vulkan 1.3 y los controladores al día; OpenGL de reserva ([R] README L73 y L267; manifiesto L333–347).
- Procesador x86-64. La CI no fija extensiones del procesador, solo enlaza el runtime de C dentro del exe: no hace falta instalar Visual C++ ([R] `.github/workflows/tag-build.yml` L361–366). No hay versión para Windows ARM64.
- RAM y disco: el proyecto no los da. La ROM (unos 1,6 GB) se queda donde está si llega por `{input:game}`. Si no, se copia a `recompdata\game`.
- Mandos: XInput, SDL3 y HID, con giroscopio en DualSense, DualShock 4, Switch Pro, Joy-Con, Steam Deck y Wii Remote (README L23).

## Enlaces

- Discord: https://discord.gg/tuH9AXZ5bU (README L14; `zk/kiu_options.rs` L5002)
- Mods en GameBanana: https://gamebanana.com/games/6144 (`zk/kiu_options.rs` L5096)

## Issues abiertos que afectan a jugar (11 abiertos, ningún PR)

- **#71** (2026-12-10): en los capítulos 4 y 5, el sonido falla y las voces se quedan mudas hasta cerrar el juego. En Linux, en una Steam Deck. El autor no lo reproduce y ha pedido los registros.
- **#39** (2026-12-03): faltan elementos de algunas conversaciones que iban en la pantalla de abajo, como el sprite de un jefe. El autor los ha dejado fuera de momento. F2 enseña esa pantalla.
- **#67** (2026-12-08): moverse por los ajustes del juego con el mando es incómodo. El autor dice que lo arregla la próxima versión.
- **#66** es de la versión de Switch. Los demás piden cosas nuevas: volcar texturas (#72), giroscopio en los menús (#69), botones distintos en vuelo y a pie (#68), RetroAchievements (#65, el autor «lo mirará»), opciones de multijugador (#64), sonido (#55) y modos nuevos (#33).

## Antivirus

- **VirusTotal** (2026-12-10, buscado por el SHA-256 de GitHub, sin subir ni descargar nada): 0 de 67 antivirus marcan el zip de la v0.3.9; el último análisis era del día anterior. https://www.virustotal.com/gui/file/b54b69e24f92f99a8fa4e46ff9337a27e27a6269bfe85c489bd50f49923bc1a2
- **Issues.** Ningún issue, abierto o cerrado, habla de virus o antivirus. Se buscó virus, antivirus, defender, trojan, smartscreen, «smart app control», malware, virustotal, quarantine, «windows protected» y «false positive», también en los comentarios. «defender» solo sale en #64, donde es un término del juego. La Discussion #37 tampoco lo menciona.
- **No lleva aviso.**

## Qué debe hacer el launcher

1. **Añadir la entrada al catálogo** (`catalog/catalog.json`, en `recomps`):
   ```json
   {
     "id": "uprisingrecompiled",
     "name": "Kid Icarus: Uprising",
     "project": "Uprising Recompiled",
     "repo": "Angle-Brackets/UprisingRecompiled",
     "console": "3ds",
     "description": "Kid Icarus: Uprising de 3DS recompilado a código nativo de PC con Vulkan a partir de tu copia: una sola pantalla en panorámico o ultrapanorámico, hasta 16 veces la resolución y 240 fps, ratón, doble stick o giroscopio, y mods.",
     "requires": "Tu copia de Kid Icarus: Uprising de 3DS, la de EE. UU. (0004000000030100) o la europea (0004000000030200), descifrada, en .3ds, .cci, .zcci, .cia o .cxi. La japonesa no vale como juego base. El juego la lee de donde está: no la muevas. Windows 10 u 11 de 64 bits y una gráfica con Vulkan 1.3 (si no arranca, usa OpenGL).",
     "tags": ["Ultrapanorámico", "Hasta 240 fps", "Teclado y ratón", "Mods", "Logros"],
     "asset": "^uprising-recompiled-windows-x64\\.zip$",
     "releaseTag": "^v?(0\\.3\\.(9|\\d{2,})|0\\.([4-9]|\\d{2,})\\.|[1-9]\\d*\\.)",
     "links": [
       { "label": "Discord", "url": "https://discord.gg/tuH9AXZ5bU" },
       { "label": "Mods en GameBanana", "url": "https://gamebanana.com/games/6144" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-uprisingrecompiled-cover-8c98060a.jpg",
       "hero": "https://recomplauncher.com/media/pc-uprisingrecompiled-hero_web-25cc1661.jpg",
       "logo": "https://recomplauncher.com/media/pc-uprisingrecompiled-logo-692f3340.png",
       "icon": "https://recomplauncher.com/media/pc-uprisingrecompiled-icon-43dc1673.png"
     },
     "manifest": {
       "inputs": [
         {
           "id": "game",
           "label": "Tu copia de Kid Icarus: Uprising, la de EE. UU. (0004000000030100) o la europea (0004000000030200), descifrada: .3ds, .cci, .zcci, .cia o .cxi.",
           "help": "El juego la lee de donde está cada vez que juegas: no la muevas. Si la eligieras dentro del juego, la copiaría entera (unos 1,6 GB) a su carpeta de datos."
         }
       ],
       "prepare": {
         "program": ["uprising-recompiled.exe"],
         "args": ["--compile-only", "--rom", "{input:game}"],
         "label": "Comprobar tu copia y compilar el juego a código nativo (unos segundos)",
         "texts": {
           "/^Kid Icarus: Uprising Recompiled: compiling AOT cache for .*$/": "Compilando el juego a código nativo…",
           "/^Kid Icarus: Uprising Recompiled: AOT cache ready .*$/": "Código nativo listo",
           "/^Kid Icarus: Uprising Recompiled: AOT cache already up to date .*$/": "El código nativo ya estaba al día",
           "/^Kid Icarus: Uprising Recompiled: AOT compilation failed: (.*)$/": "No se ha podido compilar: $1"
         },
         "wrong_input": [
           { "match": "Encrypted ROM Detected", "input": "game", "reason": "Esa copia sigue cifrada: elige un volcado descifrado. El README del proyecto explica cómo descifrarlo en tu consola." },
           { "match": "Unsupported ROM Version", "input": "game", "reason": "Esa copia no es la de EE. UU. (0004000000030100) ni la europea (0004000000030200). La japonesa no vale como juego base." },
           { "match": "Incomplete / Truncated ROM", "input": "game", "reason": "Tu copia está incompleta o dañada: espera a que termine de copiarse, o vuelve a volcarla." },
           { "match": "Could Not Open ROM", "input": "game", "reason": "El juego no puede leer ese fichero: elige tu volcado descifrado (.3ds, .cci, .zcci, .cia o .cxi)." },
           { "match": "ROM Required", "input": "game", "reason": "No encuentro ese fichero: quizá lo moviste o lo borraste. Elígelo otra vez." }
         ],
         "exit_codes": {
           "1": "El juego no ha podido preparar su código nativo: el motivo está en las líneas de abajo y en zakuro.log (botón «Registros»).",
           "2": "Esta versión del juego no entiende la orden de preparación: --compile-only y --rom llegaron en la v0.3.9. Instala la v0.3.9 o una más nueva."
         },
         "after": "Listo. La primera vez que aparece un efecto nuevo puede dar un tirón corto mientras el juego guarda su shader."
       },
       "settings": [
         { "id": "top_shape", "label": "Relación de aspecto", "help": "La forma de la imagen 3D. El HUD, la mira y los retratos no se estiran." },
         { "id": "hud_scale", "label": "Tamaño del HUD (combate)", "help": "El tamaño del HUD de los combates en panorámico. Cambia el de tierra; el de vuelo tiene el suyo en el diseñador de HUD del juego." },
         { "id": "reticle_scale", "label": "Tamaño de la mira", "help": "El tamaño de la mira durante los combates." },
         {
           "id": "resolution",
           "label": "Resolución interna",
           "help": "Cuántas veces la resolución de la 3DS se dibuja el 3D. La primera vez el juego la elige según tu gráfica y tu monitor.",
           "choices": [
             { "label": "1x (240p, la de la consola)", "set": { "resolution": "1" } },
             { "label": "2x (480p)", "set": { "resolution": "2" } },
             { "label": "3x (720p)", "set": { "resolution": "3" } },
             { "label": "4x (960p)", "set": { "resolution": "4" } },
             { "label": "5x (1200p)", "set": { "resolution": "5" } },
             { "label": "6x (1440p)", "set": { "resolution": "6" } },
             { "label": "7x (1680p)", "set": { "resolution": "7" } },
             { "label": "8x (1920p)", "set": { "resolution": "8" } },
             { "label": "9x (2160p)", "set": { "resolution": "9" } },
             { "label": "12x (2880p)", "set": { "resolution": "12" } },
             { "label": "16x (3840p)", "set": { "resolution": "16" } }
           ]
         },
         { "id": "fps_limit", "label": "Límite de fps", "help": "Los fotogramas por segundo que se muestran. El juego sigue a su velocidad: la física y el sonido no cambian y el movimiento 3D se interpola." },
         { "id": "frame_interpolation", "label": "Interpolación de fotogramas", "help": "Suaviza el movimiento 3D entre los 30 fotogramas por segundo del juego, hasta tu límite de fps." },
         { "id": "window_mode", "label": "Modo de ventana", "help": "Ventana, ventana sin bordes (Alt+Tab al momento) o pantalla completa. En big picture se abre siempre sin bordes." },
         { "id": "vsync", "label": "Sincronización vertical", "help": "Ajusta los fotogramas al refresco de la pantalla. Quítala para el menor retraso al apuntar con el ratón o para fps sin límite." },
         { "id": "texture_packs", "label": "Packs de texturas HD", "help": "Carga los packs de texturas HD en PNG, los de Citra y Azahar, que gestionas en el juego (Settings → Mods)." },
         { "id": "sprint_mode", "label": "Correr y esquivar con teclado", "help": "Cómo se corre a pie con teclado y ratón: doble toque de WASD, mantener Mayús o pulsar Mayús para alternar." },
         { "id": "pad_sprint_mode", "label": "Correr y esquivar con mando", "help": "Cómo se corre a pie con mando: un golpe de stick, mantener un botón o pulsarlo para alternar." },
         { "id": "pad_gyro", "label": "Apuntar con el giroscopio", "help": "Con el giroscopio de DualSense, DualShock 4, Switch Pro, Joy-Con, Steam Deck o Wii Remote Plus." },
         { "id": "button_prompts", "label": "Botones en pantalla", "help": "Cambia los botones de 3DS de diálogos, tutoriales y menús por los del mando o el teclado que uses." },
         { "id": "menu_mouse_hover", "label": "Ratón en los menús", "help": "La selección de los menús del juego (pausa, capítulos, diálogos) sigue al puntero del ratón." },
         { "id": "mute", "label": "Sonido", "group": "Sonido y otros", "help": "Jugar con sonido o sin él." },
         { "id": "voice_volume", "label": "Volumen de las voces", "group": "Sonido y otros", "help": "El volumen de las voces de los personajes, aparte del resto del sonido. En el juego se ajusta de 0 % a 200 %." },
         { "id": "achievement_popups", "label": "Avisos de logros", "group": "Sonido y otros", "help": "Auto: el juego enseña sus avisos (este launcher no los recibe). Always: siempre. Off: nunca." },
         { "id": "show_fps", "label": "Contador de fps", "group": "Sonido y otros", "help": "Muestra los fotogramas por segundo en una esquina." },
         { "id": "discord_presence", "label": "Actividad en Discord", "group": "Sonido y otros", "help": "Enseña en tu perfil de Discord el capítulo o el menú en que estás. Solo habla con la app de Discord de este PC." },
         { "id": "renderer", "label": "API gráfica", "help": "Vulkan, por defecto. OpenGL, para gráficas en las que Vulkan no arranca; si Vulkan falla al abrir, el juego cambia solo." },
         { "id": "anisotropy", "label": "Filtrado anisotrópico", "help": "Más nitidez en las texturas que se ven de lado (con Vulkan). La primera vez el juego lo elige según tu gráfica." }
       ],
       "actions": [
         { "id": "saves", "label": "Partidas", "help": "Tus partidas de 3DS (la carpeta user, dentro de recompdata)." },
         { "id": "mods", "label": "Mods y texturas", "help": "Tus mods de RomFS y tus packs de texturas HD. Se instalan y se ordenan en el juego: Esc → Settings → Mods." },
         { "id": "logs", "label": "Registros", "help": "zakuro.log y zakuro.previous.log, para contar un fallo." }
       ],
       "exit_codes": {
         "1": "No se ha podido cargar tu copia o arrancar la parte gráfica. Abre «Registros» y mira zakuro.log.",
         "2": "El juego ha recibido argumentos que no entiende."
       }
     }
   }
   ```
   - **Sin `exe` ni `saves`:** los da el manifiesto del juego.
   - **`releaseTag`** deja solo la v0.3.9 y las siguientes. Se ha probado con las 19 etiquetas del repositorio y con v0.3.10, v0.4.0, v0.4.0-rc.1, v0.10.0, v1.0 y v1.0.0. Solo mira el principio de la etiqueta, para que una «v1.0» o una «v0.4.0-rc.1» no se queden fuera (revisión del 2026-12-10). Sin ella, el launcher miraría también:
     - `snapshots` y `beta-builds`, que se rehacen. «Versiones» ya enseña `snapshots` con su `.exe` suelto de 2026-11-29 ([L] `releases.ts` L109–121), y con las preliminares activadas podría instalarlo si el proyecto la vuelve a publicar;
     - la serie v0.1, que solo trae el zip de Switch. Como `asset` no encaja, el launcher lo daría por el de Windows (`UprisingNX-v0.1.3.zip`; [L] `assetpick.ts` L10–17 y L86–101);
     - de la v0.2.0 a la v0.3.8, que no tienen `--compile-only`: no se pueden preparar, y sin preparar no se juega ([L] `launcher.ts` L211).
   - **Si el proyecto cambia la forma de sus etiquetas**, el launcher no verá las versiones nuevas: habrá que revisar `releaseTag`.
   - **El paso `prepare`** es la pieza que falta. Pide la copia una vez, la comprueba con los avisos del propio juego y deja compilada la caché. Al jugar, `{input:game}` lleva la ruta y el juego la lee en su sitio: no copia 1,6 GB a `recompdata`. Usa `--compile-only` y `--rom`, de la v0.3.9 (CHANGELOG L22–23).
   - **Sin `done`:** se vuelve a preparar en cada versión, sola tras actualizar y con la misma copia. Si `FORMAT_VERSION` no cambia, contesta «already up to date» al momento.
   - **`resolution`** lleva sus opciones completas para que el 5, el 7 y el 9 que elige el primer arranque tengan nombre. Las demás filas solo cambian `label`, `help` y, en cinco, `group`.
   - **Cambiar la ROM dentro del juego** no sirve con el launcher: la ruta de `{input:game}` va antes que la que guarda el juego (`zk/lib.rs` L3320–3336). Se cambia con «Preparar».
2. **Nada más que añadir del lado del juego.** El actualizador del juego se apaga solo con `RECOMPLAUNCHER=1`, y sus datos ya van a `recompdata`.

## Qué hace ya el launcher y qué falta

Con su entrada en el catálogo:

- **Instalar y actualizar** desde las releases, con el zip que trae el manifiesto.
- **Versiones:** solo la v0.3.9 y las siguientes, por `releaseTag`. Sin las preliminares que se rehacen ni las versiones que no se pueden preparar.
- **Datos en `recompdata`**, porque el juego sigue `RECOMPLAUNCHER_DATA`. Su actualizador no hace nada.
- **Preparar**: pide la copia, la comprueba, compila el código nativo y el juego la lee en su sitio al jugar.
- **Copias de la partida**, de los estados de guardado y de los logros. Antes de desinstalar, también.
- **Ajustes:** los 21 del manifiesto, en español, con las opciones del juego.
- **Carpetas:** partidas, mods y registros.
- **Big picture:** el juego se abre sin bordes y a pantalla completa.
- **Logros** del propio juego (ver «Logros»).

Falta:

- **Probarlo en una copia aislada** (paso 6, prioridad alta). Hay que comprobar:
  - que la salida de `--compile-only` llega a la barra. El exe es de ventana, no de consola ([R] `platforms/pc/src/main.rs` L2);
  - que cada regla de `wrong_input` salta con su fichero (cifrado, japonés, cortado, que no es una ROM, borrado);
  - que al jugar no aparece `recompdata\game`;
  - que las filas de Ajustes leen bien el `settings.toml` que escribe el juego.
- **«Preparar» en un juego sin `prepare`** (prioridad media). Hoy sale y falla, y el `{input:…}` de `start.args` se pierde sin avisar. Habría que pedir los `inputs` de tipo `game` antes del primer «Jugar» y guardarlos, o no enseñar el botón. A esta entrada no le afecta (trae `prepare`), pero sí a quien añada el repositorio desde Descubrir.
- **Zips de Switch en la elección por su cuenta** (prioridad baja). Si una release futura saliera sin el zip de Windows, el launcher daría por bueno `UprisingNX-v<versión>-switch.zip`: `REJECT` solo descarta `switch-homebrew` ([L] `assetpick.ts` L10–17). Es poco probable, porque el proyecto deja la release en borrador hasta que acaban las de escritorio (CHANGELOG L51). Habría que descartar también los nombres con `-switch` o `UprisingNX`.
- **Requisitos del manifiesto** (prioridad baja). `system` (Windows 10, Vulkan 1.3) podría enseñarse en la ficha. `looks` no hace falta.

## Prueba en una copia aislada (paso 6)

**Hecha (2026-12-10).** Se instaló la v0.3.9 desde «Versiones», en una carpeta de prueba y sin abrir el juego. La v0.4.0 aún no estaba en VirusTotal.
- El zip trae dos ficheros, y quedan en la raíz.
- El launcher lee su `recomplauncher.json`: la preparación, la copia que pide, las acciones «Partidas», «Mods y texturas» y «Registros», y sus partidas.
- Ofrece «Actualizar a 0.4.0» y «Preparar de nuevo».
- No se preparó: hace falta la ROM.
- Su portada se metía debajo de la barra de arriba, por su «qué pones tú» largo. Ya está arreglado en el launcher (`.needs__text`).

## No comprobado

- No se ha abierto el juego ni se ha ejecutado nada de la release. Del zip solo se ha leído su índice, por rangos.
- Cuánto tarda `--compile-only`, cuánto ocupa la caché AOT y cuánto un estado de guardado (si pasa de 64 MiB, las copias lo saltan).
- Que la salida de `--compile-only` llegue al launcher: el exe es de ventana, y con tuberías debería.
- Que `.zcxi` y `.zcia` sirvan por la línea de órdenes: solo los acepta el selector del juego.
- Si el juego borra alguna vez las cachés AOT de un `FORMAT_VERSION` anterior.
- Si existe otra versión del juego de 3DS aparte de la 1.0.
- El juego en línea de la v0.4.0 se ha leído en `main`: puede cambiar antes de su release. Tampoco se ha comprobado si el `portmapper` de Iroh llega a pedir al router que abra un puerto.

## Linux

- Inspeccionado para Linux: 2026-12-18 · Release mirada: `v0.4.2` (2026-12-18) · Modo: **native** (la release trae un tar de Linux con el juego y su `recomplauncher.json`, el mismo que el de Windows).
- Fuentes abreviadas: **[U]** Angle-Brackets/UprisingRecompiled en `v0.4.2` (`df5dd12`), con `zk/` = `zakuro/crates/zakuro/src/` y `core/` = `zakuro/crates/zakuro-core/src/`; **[I]** la inspección automática para Linux (`inspect-repo.mjs --linux`, su `report.md`); **[L]** este launcher. «L…» son líneas.

### Fichero

- La v0.4.2 trae para Linux solo `uprising-recompiled-linux-x64.tar.gz` (19,3 MB). El launcher lo elige, y es el bueno [I]; [L] `src/main/platformcore.ts` L100–125. No hace falta `linux.asset`.
- Lo traen todas las releases desde la v0.2.0, también las que deja pasar el `releaseTag` del catálogo (de la v0.3.9 en adelante). El de ARM64 solo está en la preliminar `beta-builds`, que el `releaseTag` deja fuera (`gh api repos/Angle-Brackets/UprisingRecompiled/releases`).
- Lo hace la CI de la etiqueta en Debian 11 (`rust:1.95-bullseye`). Falla si el binario pide glibc 2.32 o más nueva, porque eso «rompe SteamOS y el Steam Linux Runtime 3.0» [U] `.github/workflows/tag-build.yml` L318–354; `scripts/pc/build-pc.sh`.

### Qué trae y qué se abre

- Dos ficheros, sin carpeta: `uprising-recompiled` (el juego) y `recomplauncher.json` [I]; [U] `tag-build.yml` L355–356.
- Ese `recomplauncher.json` es el de la raíz del repositorio, el mismo que lleva el zip de Windows [U] `tag-build.yml` L355 y L400. Comparado con el de la etiqueta: es igual, y no ha cambiado desde la v0.3.9.
- Su `start.program` vale en Linux: el launcher salta `uprising-recompiled.exe` y abre `uprising-recompiled` [U] `recomplauncher.json` L19–28; [L] `src/main/launcher.ts` L255; `src/main/manifest.ts` L174. No hace falta `linux.exe`.
- Dice también lo que pide en Linux (`system.linux`: glibc 2.31 y Vulkan 1.3) [U] `recomplauncher.json` L333–346. El launcher no lee ese campo.
- No trae otros programas.

### Preparación

- La del catálogo (`--compile-only --rom {input:game}`) valdría en Linux tal cual:
  - las dos opciones no dependen del sistema, y `--compile-only` compila «sin abrir una ventana» y sale [U] `zk/cli.rs` L51–54 y L117–138;
  - escribe los mismos mensajes que traduce el catálogo, y sale con 1 si la ROM no vale o falla la compilación [U] `zk/lib.rs` L364–372 y L4078–4122.
- Pero su programa es `uprising-recompiled.exe`, así que en Linux el launcher la quita [L] `src/main/manifest.ts` L52–63 (`gameManifest`). Entonces:
  - el launcher no pide la copia, y el `{input:game}` de «Jugar» se queda sin valor y no se pasa [L] `src/main/launcher.ts` L263–268;
  - el juego la pide en su primera pantalla, con su propio cuadro (rfd, por el portal de XDG), y la copia entera (unos 1,6 GB) a su carpeta de datos [U] `zakuro/crates/zakuro/Cargo.toml` L57; `README.md` L78; ver «Qué pone el jugador».
- `linux.manifest.prepare.program`, con `["uprising-recompiled"]`, lo arregla. Lo demás de la preparación (argumentos, textos, `wrong_input`, códigos de salida y `after`) se queda, porque `prepare` se mezcla campo a campo [L] `src/main/manifestmerge.ts` L29–30.
- En Linux no hay programas «de ventana»: la salida de `--compile-only` llega al launcher por las tuberías.
- Duda: no lo he probado en Linux. Antes de compilar, el juego hace su arranque normal (`init_app`, [U] `zk/lib.rs` L362); no he mirado si ahí abre el sonido o los mandos.

### Partidas

- Con el launcher, el juego usa `RECOMPLAUNCHER_DATA` también en Linux: no hay código aparte por sistema. Los datos y `settings.toml` van a `{install}/recompdata` [U] `zk/storage.rs` L20–28 y L265–293; `README.md` L95–96; [L] `src/main/launcher.ts` L60–74 (`launcherEnv`).
- Sin el launcher irían a `~/.local/share/zakuro` y `~/.config/zakuro/settings.toml` [U] `zk/storage.rs` L153–188; `README.md` L86–89.

  | index | PC | Linux | kind |
  | --- | --- | --- | --- |
  | 0 | `{data}/user` | `{data}/user` | dir |
  | 1 | `{data}/states` | `{data}/states` | dir |
  | 2 | `{data}/achievements.json` | `{data}/achievements.json` | file |

- Los ficheros son los mismos: el código que los escribe no tiene nada aparte para Linux [U] `zk/saves.rs`; `zk/achievements.rs`; `core/services/host_archive.rs` L58–76. `core/services/fs.rs` solo aparta la Switch (L1071).
- Un estado de guardado lleva la versión del núcleo y solo carga con la misma [U] `core/state/mod.rs` L22–26 y L170–181. Entre Windows y Linux, con la misma versión, debería cargar. Duda: no lo he probado.
- No hace falta `linux.saves`: el manifiesto del tar manda, y las rutas son las mismas [L] `src/main/saves.ts` L57–97.

### Ajustes, mods y logros

- `config` (`{data}/settings.toml`), `folders` (`{data}/user`, `{data}/mods` y `{data}`) y las tres acciones valen igual en Linux [U] `recomplauncher.json` L29–44 y L324–328.
- Los 21 ajustes valen en Linux. `renderer` ofrece Vulkan y OpenGL, y la versión de PC lleva los dos [U] `zakuro/crates/zakuro/Cargo.toml` L50–51. Ninguno es solo de Windows.
- Solo en Linux, el juego tiene «Window system»: Automático, X11 (XWayland) o Wayland [U] `zk/settings.rs` L137–161 y L3634–3636; `zk/window_system.rs` L1–19; `CHANGELOG.md` L94–95.
  - Va en `settings.toml` como `window_system` (`"auto"`, `"x11"` o `"wayland"`), y `ZAKURO_X11` lo fuerza. El manifiesto no lo trae.
  - En Automático, si lo abre Steam en una sesión Wayland, usa X11 para que funcionen el overlay y Steam Input (#80) [U] `zk/window_system.rs` L54–76.
  - El launcher pasa su entorno al juego [L] `src/main/launcher.ts` L62: si el launcher se abrió desde Steam, el juego también lo ve.
- Mods y logros: las mismas carpetas y ficheros que en Windows (`{data}/mods`, `{data}/achievements.json`).
- Actualizador: con `RECOMPLAUNCHER=1` no busca versiones, también en Linux [U] `zk/updater.rs` L131–136, L149, L175, L186 y L218.
- En big picture (`RECOMPLAUNCHER_MODE=bigpicture`) abre a pantalla completa, igual que en Windows [U] `zk/lib.rs` L3256–3257.

### Requisitos y problemas

- glibc 2.31 o más nueva («funciona en SteamOS 3.4 en adelante y en el Steam Linux Runtime») y Vulkan 1.3, con OpenGL de reserva [U] `README.md` L76 y L328; `recomplauncher.json` L338–341; `tag-build.yml` L349–354.
- Sonido por ALSA (cpal), ventana en X11 o Wayland (winit) y SDL3 dentro del binario para los mandos [U] `zakuro/crates/zakuro/Cargo.toml` L52–67. La CI instala ALSA, udev y libusb para compilarlo [U] `tag-build.yml` L337.
  - Duda: qué bibliotecas pide el binario al sistema. No lo he abierto.
- La v0.4.1 arregló OpenGL en Mesa (AMD, Intel y la Deck). En Linux con NVIDIA, presenta las imágenes desde otro hilo [U] `CHANGELOG.md` L100 y L112.
- Issues de Linux, todos cerrados (consultado el 2026-12-18):
  - #9: no arrancaba en SteamOS por la glibc; arreglado en la v0.3.0, compilando con la 2.31;
  - #80: Steam no se enganchaba en Wayland; arreglado en la v0.4.1 con «Window system»;
  - #71: voces mudas en una Deck; era la ROM;
  - #60: fotogramas en el combate aéreo, en la Deck.
- El `requires` del catálogo dice «Windows 10 u 11 de 64 bits». En Linux lo completa la nota.

### Proton

- No hace falta: va en «native», que es la que el proyecto publica para Linux y la Steam Deck [U] `README.md` L68–76.
- El proyecto no explica cómo jugarlo con Proton. Solo dijo que la v0.3.0 hizo más robusto el arranque del mando con Wine y Proton (#9, comentario del 2026-11-30).

### Entrada `linux` del catálogo

```json
{
  "manifest": {
    "prepare": { "program": ["uprising-recompiled"] }
  },
  "note": "La versión para Linux pide glibc 2.31 o más nueva (SteamOS 3.4 en adelante) y Vulkan 1.3, u OpenGL si no hay Vulkan. La partida y los ajustes van en la carpeta del juego, como en Windows, así que las copias valen en los dos."
}
```

### Qué hace ya el launcher en Linux y qué falta

- Hecho:
  - baja el tar, abre `uprising-recompiled` por el manifiesto del juego y le pasa `RECOMPLAUNCHER_DATA`: partidas, ajustes, mods y registros van a `{install}/recompdata`, como en Windows;
  - las copias valen en los dos sentidos, sin `linux.saves`;
  - los 21 ajustes, las carpetas y las acciones valen;
  - el juego no se actualiza solo;
  - con `linux.manifest.prepare` en la entrada (2026-12-19), el launcher pide la copia y compila con su barra.
- Falta:
  - **Probar la preparación en Linux** (prioridad alta): `--compile-only` con una copia de verdad, en un Linux de escritorio y en la Deck.
  - **Leer `system.linux` del manifiesto** (prioridad baja, launcher): avisar antes de instalar si la glibc o Vulkan no llegan.
  - **`requires` para Linux** (prioridad baja, launcher): la ficha enseña el de Windows; ahora solo lo completa la nota.
  - **Ajuste «Sistema de ventanas»** (prioridad baja): se puede añadir en `linux.manifest.settings`, con `window_system` (`"auto"`, `"x11"` o `"wayland"`) en `main`. Ya está en el menú del juego.

## Fuentes

- **Releases:**
  - https://github.com/Angle-Brackets/UprisingRecompiled/releases/tag/v0.3.9;
  - lista: `gh api repos/Angle-Brackets/UprisingRecompiled/releases`;
  - inspección: `node scripts/inspect-repo.mjs Angle-Brackets/UprisingRecompiled`, que lee el zip por rangos. Los zips de la v0.3.1 a la v0.3.8 se han leído igual.
- **Código del juego** (https://github.com/Angle-Brackets/UprisingRecompiled/tree/v0.3.9):
  - `README.md`, `CHANGELOG.md`, `LICENSE`, `zakuro/LICENSE`, `AI_POLICY.md`, `recomplauncher.json`, `Cargo.lock` y `.github/workflows/tag-build.yml`;
  - `zakuro/crates/zakuro/src/`: `lib.rs`, `cli.rs`, `storage.rs`, `settings.rs`, `updater.rs`, `saves.rs`, `achievements.rs`, `recomp_ach.rs`, `mod_manager.rs`, `discord.rs`, `voice_pack.rs`, `menus.rs`, `kiu_options.rs`, `sdl_pad.rs`, `gyro.rs`, `report.rs` y `zig.rs`;
  - `zakuro/crates/zakuro-core/src/`: `mods.rs`, `room.rs`, `state/mod.rs`, `services/fs.rs` y `services/host_archive.rs`;
  - `zakuro/crates/zakuro-aot/src/runtime.rs`;
  - `crates/kiu-common/src/`: `rom.rs`, `hints.rs` y `aot_overrides.rs`;
  - `platforms/pc/src/main.rs`;
  - `zk/cli.rs` y `zk/lib.rs` en `v0.3.8`, para comparar.
- **Juego en línea** (https://github.com/Angle-Brackets/UprisingRecompiled/tree/cbba4871dace44008d0e1c08dc25e3b337e9beb2): `README.md`; `zakuro/crates/zakuro/src/` `ws_room.rs`, `p2p.rs`, `lan_discovery.rs`, `lobby_directory.rs`, `kiu_multiplayer.rs`, `lib.rs` y `settings.rs`; `zakuro/crates/zakuro/Cargo.toml`; `services/public-lobby-worker/README.md` y `src/index.ts`. Diferencias: `gh api repos/Angle-Brackets/UprisingRecompiled/compare/v0.3.9...main`.
- **Crate `toml`:** https://github.com/toml-rs/toml, `crates/toml/src/ser/value/mod.rs` en `toml-v1.1.6` y `crates/toml_writer/src/value.rs` en `toml_writer-v1.1.2`.
- **Issues:** https://github.com/Angle-Brackets/UprisingRecompiled/issues (los 11 abiertos; #39, #65, #66, #67 y #71 con sus comentarios) y la Discussion #37, consultados el 2026-12-10.
- **Catálogo público:** la ficha `uprisingrecompiled` de recomplauncher.com (copia del 2026-12-10), para `art`.
- **Este launcher:** `src/main/launcher.ts`, `manifest.ts`, `manifestmerge.ts`, `config.ts`, `build.ts`, `releases.ts`, `assetpick.ts`, `installer.ts`, `saves.ts` y `achievements.ts`; `src/shared/types.ts`, `savesync.ts` y `consoles.ts`; `src/renderer/src/components/GameSheet.tsx`.
- **Linux (2026-12-18):**
  - código en https://github.com/Angle-Brackets/UprisingRecompiled/tree/v0.4.2: `README.md`, `CHANGELOG.md`, `recomplauncher.json`, `.github/workflows/tag-build.yml` (también en `v0.3.9`, `v0.4.0` y `v0.4.1`), `scripts/pc/build-pc.sh`, `platforms/pc/Cargo.toml` y `zakuro/crates/zakuro/Cargo.toml`;
  - `zakuro/crates/zakuro/src/`: `storage.rs`, `cli.rs`, `lib.rs`, `settings.rs`, `window_system.rs`, `updater.rs`, `saves.rs` y `achievements.rs`; `zakuro/crates/zakuro-core/src/`: `services/host_archive.rs`, `services/fs.rs` y `state/mod.rs`;
  - release https://github.com/Angle-Brackets/UprisingRecompiled/releases/tag/v0.4.2 y lista `gh api repos/Angle-Brackets/UprisingRecompiled/releases`; inspección automática con `--linux`, que lee el tar por rangos y saca su `recomplauncher.json`;
  - issues https://github.com/Angle-Brackets/UprisingRecompiled/issues/9, /60, /71 y /80, y los 9 abiertos, de las búsquedas «linux», «steam deck», «steamdeck», «proton», «wine», «wayland», «glibc», «flatpak» y «appimage»;
  - launcher: `src/main/platformcore.ts` (`pickLinuxAsset`), `manifest.ts` (`gameManifest`, `resolveProgram`), `manifestmerge.ts`, `saves.ts` (`saveTargets`) y `launcher.ts` (`launcherEnv`, `play`).
