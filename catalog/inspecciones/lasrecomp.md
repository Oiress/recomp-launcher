# Zelda: Link's Awakening · LAS Recomp

> **Aviso de antivirus (2026-12-10).** Windows Defender quitó el `lasrecomp.exe` de la v0.6.0 al abrir el juego, como `Trojan:Win32/Bearfoos.B!ml` (#845), y antes el de la Beta 5.4, como troyano (#587). El autor lo da por un falso positivo y cuenta que Microsoft lo quitó de sus definiciones. El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: peiikai/LASRecomp · Licencia: MIT para su propio código. Un párrafo del `LICENSE` deja fuera lo que es de Nintendo y lo de `third_party/` (por eso GitHub dice NOASSERTION) ([R] `LICENSE`; `README.md` L350–351) · Inspeccionado: 2026-12-10
- Última release: v0.6.2, «Beta 6.2» (2026-12-02) · Fichero de Windows: `LAS.Recomp-v0.6.2-windows.zip` (96,4 MB, 101 056 662 bytes, sha256 `df82e761edd28573bef537e5e69e0dca23f8eea42b803d234df41cde61dd73c9`; 387 ficheros, 291,5 MB descomprimido, todo dentro de `LAS Recomp/`)
- `asset`: `^(LAS[. ]Recomp|ReAwakening)-(v|beta_)?[0-9][0-9.]*-windows(-x64)?\.zip$` · `releaseTag`: `^(v[0-9]|beta_[0-9])`
- Manifiesto (`recomplauncher.json`): no en v0.6.2, ni en el zip ni en el repositorio. Sí en la rama `develop` (`tools/recomplauncher.json`), y su Makefile lo copia junto al exe ([D] `Makefile` L502). Ver «Próxima versión».
- Es una beta ([R] `README.md` L84–90). El README avisa de que casi todo el código lo escribió una IA (Claude), dirigida, probada y revisada por una persona (L3–9).
- **Releases y nombres** (14 releases; `gh api repos/peiikai/LASRecomp/releases`):
  - Estables, ocho: `beta_5` a `beta_5.4` (2026-10-23 a 10-29), con `LAS.Recomp-beta_5[.N]-windows.zip`; `beta_6` (2026-11-15), con `LAS.Recomp-v0.6.0-windows.zip`; `v0.6.1` y `v0.6.2`, con `LAS.Recomp-v0.6.N-windows.zip`. GitHub guarda el espacio de «LAS Recomp» como un punto ([D] `tools/nightly_publish.sh` L16). Las etiquetas `beta_3` y `beta_4` existen, pero sin release.
  - Preliminares:
    - `nightly`: la etiqueta no cambia. La release es del 2026-11-15 y sus ficheros se sustituyen cada día. Cada uno sale con dos nombres, `LAS.Recomp-nightly-<fecha>-<commit>-…` y `ReAwakening-nightly-…`, en `-windows-x64.zip`, `-windows.zip` y `-windows-arm64.zip` ([D] `.github/workflows/nightly.yml` L366–382);
    - `experimental`: solo ARM64;
    - las de prueba, `test-<issue>-<tema>` (`LAS.Recomp-test-812-heaplog-windows.zip`…). Las pruebas del propio flujo de publicación, `ci-test-*`, también salen como preliminares ([D] `.github/workflows/release.yml` L17–18).
  - La etiqueta de una release es la versión que lleva el programa, hoy `v0.6.2` ([R] `runtime/ui/launcher.mm` L120; [D] `release.yml` L10). El propio juego solo da por releases `beta_<n>`, `beta_<n>.<m>`, `v0.<n>.<m>` y, tras la beta, `v1.0.0` y siguientes; `test-*`, `alpha_*` y lo demás, no ([R] `runtime/ui/update_tags.h` L2 y L9–10).
  - La próxima estable se llamará `ReAwakening-<versión>-windows-x64.zip`, con la carpeta `LAS Recomp/` dentro ([D] `Makefile` L462–476 y L511–513).
- **Por qué `asset` y `releaseTag`.** Probado con `releasesOfEntry` y `pickAssetDetail` del launcher sobre las 14 releases:
  - `asset` coge el zip de las ocho estables y el nombre nuevo (`ReAwakening-v1.0.0-windows-x64.zip`). Deja fuera las nocturnas, las de prueba y ARM64;
  - en la nocturna y en las `test-*`, `asset` no encaja con nada, y sin `releaseTag` el launcher elige igual su zip de Windows por su cuenta. Con «incluir preliminares», la más nueva hoy sería `test-812-heaplog`, y Versiones las enseñaría todas;
  - `releaseTag` deja solo las ocho estables y las que vengan con `v…`. La nocturna, además, nunca parecería nueva: su etiqueta no cambia y su fecha es la del 2026-11-15.
- **Fuentes abreviadas:**
  - **[R]** peiikai/LASRecomp en `v0.6.2` (`4683b80`);
  - **[D]** la rama `develop` en `60caea6` (2026-12-10), aún sin publicar;
  - **[L]** este launcher.

  «L…» son líneas.
- El id `lasrecomp` es el del catálogo público de recomplauncher.com para este repositorio, y de ahí sale el arte.

## Qué pone el jugador

- **Los ficheros extraídos de su copia** de The Legend of Zelda: Link's Awakening para Switch (programa `01006BB00C6F0000`, [R] `runtime/kernel.c` L846), versión 1.0.0, 1.0.1 o 1.1.0 (README L72–77).
- **Formato:** una carpeta con `exefs` (con `main` y `main.npdm`) y `romfs` (con `region_common`).
  - El juego las busca en la carpeta elegida o hasta cuatro niveles por debajo. Las dos pueden ser la misma carpeta ([R] `runtime/romfs_build.c` L131–169; `runtime/romfs_build.h` L34–38).
  - Rechaza los paquetes `.xci`, `.nsp`, `.nca`, `.nsz` y `.xcz`: «Those are game packages, not game files» (`romfs_build.c` L149–151; `launcher.mm` L474–480).
  - Un `romfs.bin` suelto no vale: `romfs` tiene que ser una carpeta (respuesta del autor en #337). Los `.nup`, tampoco (#558, en espera).
  - No pide keys: los ficheros llegan ya extraídos.
- **Cómo reconoce la versión.** Por el build ID de `exefs/main` ([R] `runtime/game_addresses/versions.h` L2–11):

  | Versión | Build ID de `exefs/main` | SHA-256 de `exefs/main.npdm` |
  |---|---|---|
  | 1.0.0 | `AE16F71E002AF8CB059A9A74C4D90F34BA984892` | — |
  | 1.0.1 | `909E904AF78AC1B8DEEFE97AB2CCDB51968F0EC7` | `f0fbe16569637adc67a35ed3d9d341ef012bca79cd4011e75f47ab6477b28c0a` |
  | 1.1.0 | `909E904AF78AC1B8DEEFE97AB2CCDB51968F0EC7` | `97eb5b50aab8a01952c3ac390ab57929138b4b030ce806e62d071e1fa6113257` |

  - 1.0.1 y 1.1.0 comparten programa y romfs, y una sola compilación del código. El `main.npdm` solo sirve para nombrarlas (versions.h L7–8).
  - Un build ID que no conoce se rechaza: no hay tabla de reserva (versions.h L2–3). El aviso es «Wrong version of the game», con el principio del build ID (`launcher.mm` L323–357).
- **Cómo comprueba el romfs** (`launcher.mm` L246–254 y L353–389):
  - tiene que traer 3836 ficheros, los mismos en las tres versiones. Con menos: «Game files incomplete»;
  - suma sus bytes: 6 232 003 695 en la 1.0.0 y 6 232 003 903 en la 1.0.1 y la 1.1.0 ([R] `runtime/game_addresses.c` L122–127). Si no cuadra, deja jugar y avisa de «Game files damaged or changed».
- **Región y DLC.** El código no mira la región: solo el build ID y el romfs. El juego no tiene DLC.

## Preparación

- **La hace el propio juego, en su pantalla de inicio.** Mientras no está hecha, no se puede jugar ([R] `launcher.mm` L1–8 y L435–436). Va en un hilo de la propia pantalla: no pasa el testigo a otro programa.
  1. El jugador elige la carpeta. El juego busca `exefs` y `romfs` y comprueba la versión (`launcher.mm` L631–634).
  2. Borra la preparación anterior o a medias (L659) y copia `exefs` y `romfs` a `{install}\extracted` (L664–666).
     - En la misma unidad NTFS hace enlaces duros: no ocupa otra vez los 6 GB ([R] `romfs_build.c` L284–294; `romfs_build.h` L40–41). En otra unidad, copia.
     - Nunca escribe a través de un enlace, para no estropear los ficheros del jugador (#909; `romfs_build.c` L296–299).
  3. Compila el código del juego ([R] `runtime/gamebuild.c`):
     - `lasgen\lasgen.exe`, el generador (`tools/gen.py` empaquetado con PyInstaller, README L317–320), pasa a C `exefs/main` y `exefs/sdk` (L301–307 y L681–682);
     - `zig\zig.exe` lo compila y lo enlaza con `lld-link` en `extracted\lasgame.dll` (L938; `runtime/gamelib.h` L14);
     - lo intermedio queda en `extracted\.gamebuild`, con la caché de zig en `extracted\.gamebuild\zig-cache` (L678, L729 y L743–747);
     - usa tantos trabajos como núcleos, pero no más que los GB de RAM menos 2 (`launcher.mm` L581–584);
     - en Windows lanza el generador con Control Flow Guard y shadow stacks apagados, por #337 y #779 (`gamebuild.c` L78–88).
  4. Prepara los shaders, con su barra y un botón para saltarlo (`launcher.mm` L535–550). En los arranques siguientes los prepara de fondo (L552–564).
  5. Al acabar: «Game files ready.» (L683).
- **Progreso.** Una barra en su ventana: la copia es la primera décima y la compilación el resto (`launcher.mm` L519 y L572–578). Pasos: «Copying the game files...», «Reading the game code...», «Recompiling...», «Resuming compilation...» y «Finishing...» (`gamebuild.c` L897 y L906). No imprime nada por la salida estándar.
- **Tiempo.** «Unos minutos», y solo una vez (`launcher.mm` L436 y L580). No se ha medido.
- **Disco.**
  - El README pide unos 12 GB libres (L38). Si falla la copia, el aviso dice «about 12 GB»; si falla la compilación, «about 2 GB» (`launcher.mm` L481 y L485).
  - El propio juego calcula 6,3 GB de ficheros del juego más 0,4 GB de lo compilado y las cachés (L754–755). Con enlaces duros, los 6,3 GB no se ocupan dos veces.
- **Si se corta**, guarda las piezas ya compiladas y sigue la próxima vez. «System > Clear build cache» borra lo compilado (README L229–233; `launcher.mm` L590 y L2966–2967).
- **Al actualizar LAS Recomp**, el siguiente arranque recompila solo, con su barra, las piezas que cambian (`launcher.mm` L2300–2312). Usa la copia de `extracted`: no hace falta la carpeta original.
- **Sin modo sin ventana en v0.6.2.** `LARECOMP_LAUNCHER_EXTRACT=<carpeta>` prepara y sale, pero es un interruptor de pruebas: no da progreso y sale siempre con 0. Si ha ido bien solo lo dice el registro, con `READY` o `NOT READY` (L2285–2291). Por eso la entrada no lleva `prepare`: «Jugar» abre el juego y el juego prepara, como en Ship of Harkinian.
- **Comprobaciones al arrancar:**
  - procesador con AVX2, FMA y BMI2. Si no, un cuadro («LAS Recomp needs a CPU with AVX2») y sale con código 1 ([R] `runtime/platform/windows.c` L528–540);
  - carpeta con permiso de escritura. Si no, un cuadro («not Program Files») y sale con código 1 ([R] `runtime/paths.c` L99–103 y L369–377);
  - OneDrive: si la carpeta de datos está sincronizada, avisa de cuánto subiría y ofrece «Choose another folder» o «Keep it here» (`launcher.mm` L748–755, L816–820 y L2322–2330).
- **Busca versiones nuevas** en cada arranque ([R] `launcher.mm` L147–204 y L3120–3137):
  - pregunta a `api.github.com/repos/peiikai/LASRecomp/releases` con el `curl.exe` de Windows y deja la respuesta en `cache\releases.json`;
  - si hay una más nueva, enseña «Update available!» con un enlace que abre la página de la release en el navegador. No se instala sola;
  - `LARECOMP_NO_UPDATE_CHECK=1` la quita ([R] `docs/debug-hooks.md` L35; `launcher.mm` L2159). La entrada lo pone en `start.env`, como la de sm64coopdx con `--skip-update-check`.

## Partidas

- **Carpeta de datos** ([R] `runtime/paths.h` L1–14; `paths.c` L333–381). Manda la primera regla que se cumple:
  1. `LARECOMP_DATA_ROOT`;
  2. la carpeta de inicio, si tiene `extracted/` (L341: «dev / portable»);
  3. la carpeta que diga `data_root.txt`, junto al exe (L343–366). La elige el jugador en la pantalla de inicio;
  4. la carpeta del exe (L127–132).

  El launcher abre el juego con `cwd` en la carpeta del exe ([L] `src/main/launcher.ts` L281), así que todo queda en `{install}`.
- **Consecuencia (deducida del código).** Tras preparar en `{install}`, cada arranque desde esa carpeta cumple la regla 2. Entonces «Settings > System > Data folder > Change...» sale desactivado, con «A source checkout uses its own folder.» ([R] `paths.c` L512–517; `launcher.mm` L1962–1981). Solo se puede mover antes de la primera preparación. Entonces `data_root.txt` lleva a otra carpeta que el launcher no sigue.
- **Qué guarda la carpeta de datos** (`paths.c` L113–115): `save/`, `rando/`, `larecomp.ini`, `fonts/`, `gamecontrollerdb.txt`, `cache/` y `extracted/`. Los registros, `lasrecomp.log` y hasta cinco `lasrecomp-backup-*.log`, van junto al exe (`windows.c` L306 y L452–465).
- **Partidas normales:** `{install}\save\save_<tipo>\savedataN.bin` ([R] `runtime/services/fs.c` L31, L1063–1069 y L1118–1123).
  - El autor habla de `savedata0.bin` a `savedata3.bin` (#892).
  - Formato: 0x5EE0 bytes, enteros little-endian, con dos CRC32. Por lo que se sabe, 1.0.1 y 1.1.0 usan el de la 1.0.0 ([R] `docs/save-format.md` L3–4, L17, L41 y L45).
  - Escritura con diario: escribe `<fichero>.pending` y lo renombra al confirmar. Uno que queda tras un cierre se descarta al montar (`fs.c` L579–583 y L1093–1097). Por eso `saves_exclude: ["*.pending"]`.
  - `save\sdcard\` es el montaje de la tarjeta SD, que escribe directo (L1075 y L1116). No se ha visto qué guarda.
  - `LARECOMP_SAVE_DIR` cambia la carpeta (`docs/debug-hooks.md` L42).
- **Partidas del randomizer**, una carpeta por semilla: `{install}\rando\<semilla>\` ([R] `runtime/rando.c` L3–5; `fs.c` L1064–1067). Lleva:
  - `romfs/` (ficheros del juego cambiados), `exefs/1.0.0.pchtxt`, `settings.json` y el registro de soluciones;
  - `seed_id.txt`, `request.json` y `generate.log` (`runtime/ui/rando_tab.mm` L456–559);
  - su propia `save/`. Si la semilla lo necesita, junto a cada partida va un `savedataN.bin.flagsx` con más marcas de evento ([R] `runtime/hle/flags_ext.c` L1–12).

  `rando_seed`, en `larecomp.ini`, dice cuál se juega (`rando.c` L4–5 y L169–174).
  - **No van en `saves`.** `romfs/` sale de la copia del juego y no debe ir a la nube. Y sin `settings.json` y `romfs/`, la pantalla de inicio no enseña la semilla (`launcher.mm` L971–984): sus partidas quedarían sin poder jugarse. Ver «Falta».
  - Mientras genera una semilla con salas de mazmorra barajadas, el generador crea `rando\<semilla>\.room_overlay`, con enlaces al romfs del juego, y lo borra al acabar ([R] `tools/rando/las_headless.py` L152–205). Una copia de `rando` tendría que saltarla.
- **Ajustes:** `{install}\larecomp.ini` (ver «Ajustes»).
- **Qué no copiar:** `extracted/` (la copia del juego), `cache/` (shaders y `releases.json`), `fonts/` (fuentes importadas, `paths.h` L3–4) y los registros.
- **Modo portátil.** En Windows siempre lo es: todo va junto al exe (README L210–218; `paths.h` L11–12).
- **Compartir con Android: no se puede.** La app de Android del proyecto guarda en `Android/data/<paquete>/files` (`paths.c` L133–136), y la regla de las partidas compartidas deja fuera `Android/data`. El autor prepara un gestor de partidas que cambiará esa carpeta e importará partidas de un emulador (#892).

## Ajustes

**`larecomp.ini`**, en la carpeta de datos ([R] `runtime/settings.c` L22–27). `LARECOMP_SETTINGS` lo cambia.
- Líneas `clave = valor`, sin secciones. Lee con `sscanf(" %63[^= ] = %127[^\n]")`, así que vale también sin espacios (L205–217).
- Lo lee una vez por arranque (L205–208). Al guardar sus ajustes, lo reescribe entero con lo que tiene en memoria, con una línea de comentario arriba (L393–512). Un cambio hecho por fuera con el juego abierto se pierde.
- **Fichero nuevo.** Si faltan `menu_tip_seen` y `aspect_asked`, lo da por un fichero viejo y se salta el consejo del menú y la pregunta del aspecto del primer arranque (L330–331 y L382–383). La entrada lleva `new` con los dos a `0`.

| Clave | Valores (por defecto en negrita) | Fuente |
|---|---|---|
| `fullscreen` | **`0`**, `1`. F11 o Alt+Intro dentro del juego | L233; `runtime/ui/menu.mm` L703–704 |
| `aspect` | **`unlocked`** (llena la ventana, hasta ultrapanorámico), `original` (16:9 con bandas) | L232; `menu.mm` L698–702 |
| `resolution` | **`auto`** (hoy, la de la pantalla), `match`, `1x` a `4x` (veces 1080p; con gráfica integrada, `1x` es 720p), `75%`, `50%`, `25%`. `5x` a `8x`, de versiones viejas, se leen como `4x` | L185–197 y L257–266; `menu.mm` L741–778 |
| `dynamic_resolution` | **`0`**, `1`. Encendida, `resolution` no cuenta | L277; `menu.mm` L784–789 |
| `fps_target` | **`60`**, `30`, `mixed` (30 fuera y 60 en interiores). Solo cuenta con `dynamic_resolution = 1` | L282; `settings.h` L155; `menu.mm` L794–802 |
| `dynamic_min` | `360`, **`540`**, `720` | L278–281 |
| `upscaler` | **`auto`** (AMD FSR 1; bilineal con gráfica integrada), `fsr1`, `bilinear`. Solo cuenta si dibuja por debajo de la ventana | L191–197, L267–271 y L429–430; `menu.mm` L817–843 |
| `antialias` | **`off`**, `smaa` | L272; `menu.mm` L846–848 |
| `shadows` | `off`, `0.5x`, **`default`**, `2x`, `3x`, `4x` | L273–276; `menu.mm` L854–860 |
| `ambient_occlusion` | **`switch`**, `high`, `off` | L283; `menu.mm` L849–853 |
| `frame_interp` | **`0`**, `1`. «Frame Generation», experimental | L255; `menu.mm` L862–865 |
| `language` | **`auto`**, `ja`, `en-US`, `es`, `fr`, `de`, `it`, `nl`, `ru`, `ko`, `zh-Hans`, `zh-Hant`, `pt-BR` (solo los menús) | L88–92 y L321–328; #919 |
| `text_speed` | **`normal`**, `fast`, `instant` | L40 y L343–346 |
| `prompts` | **`auto`**, `nintendo`, `xbox`, `playstation` | L318–319 y L467–468 |
| `menu_tip_seen` · `aspect_asked` | `0` / `1`: el consejo y la pregunta del primer arranque | L330–331 y L382–383 |
| `rando_seed` · `rando_last` · `rando_options` · `rando_preset` | la semilla activa (vacía: sin randomizer), la última jugada y las opciones del randomizer | L219–226, L352–353 y L508–512 |

- Hay muchas más: sonido (`volume`, `audio_output`…), mando (`rumble`, `background_input`, `bind_pad_*`, `bind_key_*`), extras (`move_360`, `hookshot_8way`, `blur_removal`, `mirror_mode`…), trucos, cosméticos, clima y cronómetro (L408–512).
- **Menú del juego:** F1 o Esc, y Menos + Más en el mando (README L149; la línea de comentario del fichero, L408).
- **Qué aporta el launcher.** Lo que sirve antes de abrirlo o desde big picture: pantalla completa, aspecto, resolución, resolución dinámica con sus fotogramas, escalado, antialiasing, sombras, oclusión ambiental, generación de fotogramas, idioma y velocidad del texto. La entrada usa las claves y valores de arriba, y las ayudas salen de los textos del menú del juego.

## Mods

- **No tiene sistema de mods** en v0.6.2 ni en `develop`: no hay carpeta `mods` ni cargador.
- Lo único que funciona hoy es cambiar ficheros dentro de `extracted\romfs`. Así se ponen traducciones; los cambios en `exefs` no sirven, porque el código ya está compilado (respuestas del autor en #919, 2026-12-07). El juego avisa entonces de «Game files damaged or changed», pero deja jugar (`launcher.mm` L385–389).
- El autor deja #919 abierto para el soporte de mods, sin fecha.
- Algunas opciones reimplementan ideas de mods de GameBanana (360 Controls, XBOX UI, PS4 UI Buttons, No Hero Mode Indicator), sin usar sus ficheros (README L283–289).

## Logros

- **El juego no tiene en la v0.6.4:** no hay nada de «achievement» ni «trophy» en su código.
- **Los pone el launcher: 27**, en español, con la lista `las` del catálogo: aventura 6, objetos 10 y colección 11. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `save\save_*\savedata?.bin`, que solo se lee (`src/main/savereaders/zelda.ts`, `las`): objetos, instrumentos, mejoras, canciones, caracolas, piezas de corazón, figuras, el intercambio y las hojas. Antes comprueba su suma de control.
  - El formato, de la documentación del proyecto (`docs/save-format.md`).
  - No hay uno por terminar la aventura: la partida no lo apunta.
  - Las partidas del aleatorizador no cuentan: van en `rando\<semilla>\save`, otra carpeta.
- **Comprobado con partidas de verdad** de la consola, también completas, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`).
- **En `develop` el juego sí tiene los suyos**, sin cuenta ni red ([D] `docs/local-achievements.md` L1–10):
  - los desbloqueos van a `achievements-las-v1.log`, en la carpeta de datos ([D] `runtime/ui/achievements_overlay.mm` L204): una línea `<id> <hora unix>` por logro y una `IMPORTED <hora>` ([D] `runtime/achievements.cpp` L55–56, L74 y L107);
  - el documento habla de 128 logros del juego normal. `runtime/achievement_rules.inc` trae hoy 184: 136 `LA-` del juego, 41 `LR-` de las semillas del randomizer y 7 trofeos `LT-`;
  - los nombres están en ese fichero, compilados en el programa. Algunos títulos vienen del set de RetroAchievements de Link's Awakening DX (`achievement_rules.inc` L72–73).
- Cuando salga esa versión, habrá que decidir si sustituyen a los del launcher (ver «Falta»).

## Extras

- **Randomizer integrado**, de LAS-Randomizer (MIT, en `third_party/`) ([R] README L141–143 y L276–281).
  - Se hace en la pestaña RANDOMIZER de la pantalla de inicio, con preajustes, ID de semilla para compartirla, rastreador y registro de soluciones.
  - La pantalla de inicio escribe `rando\<nombre>\request.json` y lanza `rando-gen\rando-gen.exe <romfs> <carpeta de la semilla> <request.json>` ([R] `runtime/ui/rando_tab.mm` L420–453 y L456–567). `rando-gen` es el generador empaquetado con PyInstaller (README L308–311).
  - Nunca sobrescribe una semilla: si el nombre ya existe, usa «Nombre (2)» (L461).
  - El generador escribe líneas `stage <0..1> <paso>` en `generate.log`, y la pantalla las enseña como barra. Si falla, el motivo va en una línea `error …` (L570–594; `tools/rando/las_headless.py` L562–569).
  - En un Snapdragon 865 tarda unos cinco minutos ([R] `docs/android.md` L74). En el PC no se ha medido.
  - **¿Podría ofrecerlo el launcher?** No compensa. El `request.json` lo arma la pantalla de inicio a partir de decenas de opciones, el ID de semilla se codifica en el código del juego (`rando_tab.mm` L315–325) y la pantalla ya enseña el progreso. Lo fácil es abrir la carpeta `rando`, y eso ya lo hace la entrada.
- **Otros:** cronómetro con LiveSplit, cosméticos, clima, filtros de Game Boy, movimiento en 360 grados y gancho en 8 direcciones (README L144–159).
- **Se reinicia solo** si el rango de memoria que necesita está ocupado. En Windows, el proceso nuevo lo espera el viejo, que sale con su código ([R] `runtime/main.c` L44–46 y L98–120; `windows.c` L655–681).
- **Mando en la pantalla de inicio.** La pantalla abre los mandos ella misma ([R] `launcher.mm` L1478–1487).
- **La release trae también** un APK de Android (`com.lasrecomp.android`, arm64, Android 11 o más, según el catálogo público), AppImage de Linux, `.dmg` de macOS y un kit `.laskit` para iPhone, que se completa en el escritorio con los ficheros del jugador. Ninguno es para Windows.
- **Proyectos que salen de este:** Let's Go Recomp, SkywardRecomp, PokeL-ARecomp y SMRPG Recomp (este último lo dice su descripción en el catálogo público). Lo que compartan con LAS Recomp se comprobará en la inspección de cada uno: preparar en la pantalla de inicio, datos junto al exe, `LARECOMP_NO_UPDATE_CHECK`, el registro que no se escribe con el launcher y la nocturna con etiqueta fija.

## Requisitos

- Windows 10 u 11 de 64 bits, solo x86-64 ([R] README L17 y L34). ARM64 solo sale en las nocturnas y en algunas de prueba ([D] `release.yml` L15–16).
- CPU x86-64 con AVX2 y FMA: Intel Haswell (4.ª generación) o posterior, o AMD Ryzen (README L35). El código pide también BMI2 (`windows.c` L535).
- GPU con Vulkan 1.3 y el controlador al día, más o menos tan rápida como una Switch: GeForce GTX 900, Radeon RX 400 o gráfica integrada de Ryzen, Intel Iris Xe o posterior (README L36). `vulkan-1.dll` no viene en el zip: la pone el controlador ([D] `Makefile` L470–471).
- 8 GB de RAM (16 recomendados) (README L37).
- Unos 12 GB libres para preparar (README L38). Si la carpeta del jugador está en otra unidad, la copia ocupa los 6,3 GB enteros.
- Con gráfica integrada, la resolución `1x` es 720p y el escalado por defecto es bilineal (`settings.c` L191–197; `menu.mm` L766–768).

## Enlaces

- Discord: https://discord.gg/DhrgdYqdcY (README L81–82)
- No tiene web ni wiki (el repositorio no tiene la wiki activada).

## Issues abiertos que afectan a jugar (20 abiertos)

- #812 (2026-11-15): la iluminación sale mal desde la Beta 6. Hay una versión de prueba, `test-812-heaplog` (2026-12-09).
- #968 y #919: con una traducción que lleva caracteres mal guardados, LAS Recomp se cierra con código 3 donde la Switch sigue. Arreglado para la próxima versión; mientras, la de prueba `test-919-bad-text`. En #968, el juego se abrió desde otro launcher (RecompLauncher 0.95.0-beta.1), que guardó él mismo la salida del juego en su carpeta `game-output`.
- #854: la hierba tiembla al mover la cámara. El autor cree que es la cámara del propio juego; espera respuesta.
- #915: un mando de Xbox 360 no responde bien; espera respuesta.
- #930: fallo gráfico del rayo con el clima «Storm». Arreglado para la próxima.
- #950: una semilla imposible con la tienda aleatoria. Arreglado para la próxima, pero las semillas con tienda aleatoria saldrán distintas con el mismo ID.
- #817: el HUD en los bordes con pantallas ultrapanorámicas. Arreglado para la próxima.
- #955: no se pueden asignar los clics del ratón. Arreglado para la próxima.
- #779: Windows en ARM se cierra al compilar. No afecta a la variante del catálogo.
- Peticiones: #892 (carpeta de partidas e importar partidas de emulador: en desarrollo), #919 (mods), #887 (soporte de RecompLauncher: hecho en `develop`), #558 (`.nup`), #552 (amiibo), #173 (HDR), #246 (árabe) y #831 (estación aleatoria).

## Antivirus

- **VirusTotal** (2026-12-10, buscado por el SHA-256 de GitHub, sin subir ni descargar nada): 0 de 63 antivirus marcan `LAS.Recomp-v0.6.2-windows.zip`; el último análisis era de hacía 6 días. https://www.virustotal.com/gui/file/df82e761edd28573bef537e5e69e0dca23f8eea42b803d234df41cde61dd73c9
- **#845 (2026-11-18, cerrado con la etiqueta «status: resolved third party»).**
  - Quien lo abrió solo escribió «DETECTED». Otro jugador contó que Windows Defender borró el `.exe` de la Beta 6 (v0.6.0) cuando fue a abrir el juego, después de prepararlo. Ese jugador dio el nombre de la detección: `Trojan:Win32/Bearfoos.B!ml`.
  - El autor lo da por un falso positivo de `lasrecomp.exe`. Explica que «!ml» es una suposición del aprendizaje automático, frecuente con programas nuevos sin firmar.
  - Lo mandó a Microsoft, y el 19 de noviembre contó que Microsoft lo da por limpio y lo quitó de sus definiciones.
- **#587 (2026-11-05, cerrado).** «Windows Keeps Deleting EXE file», con la Beta 5.4. El autor vio en la captura del jugador que Defender marcó `lasrecomp.exe` como troyano al arrancarlo. El nombre exacto solo está en la imagen. El autor dijo que lo mandaría a Microsoft.
- **Otros issues que nombran el antivirus**, sin detección:
  - #508: `lasgame.dll` no cargaba (error 126) con Defender apagado;
  - #337: el generador se cerraba por Control Flow Guard;
  - #909: un antivirus o el indexador pueden tener un fichero abierto (arreglo de la copia con enlaces);
  - #704: la cuarentena de macOS;
  - #55: una medida de velocidad con Defender encendido.
- No hay issues con «SmartScreen», «Smart App Control» ni «VirusTotal» que cuenten una detección.
- **Lleva aviso**, aunque el proyecto lo dé por un falso positivo (ver el aviso de arriba y [antivirus.md](../antivirus.md)).
- Para esta inspección no se ha descargado, instalado ni ejecutado ningún fichero de sus releases. El zip solo se ha leído por rangos (su índice).

## Próxima versión: ReAwakening (rama `develop`)

En `develop` (`60caea6`, 2026-12-10), sin release todavía:

- **Cambia de nombre:** «ReAwakening, formerly LAS Recomp» ([D] `README.md` L1–3; `.github/workflows/ci.yml` L53, #926).
  - El zip de Windows será `ReAwakening-<versión>-windows-x64.zip`.
  - Las nocturnas ya salen con los dos nombres (`nightly.yml` L366–382; `tools/nightly_publish.sh` L16–30).
  - El APK nocturno se instala aparte, como «ReAwakening Nightly» (`com.lasrecomp.android.nightly`, `nightly.yml` L86, L517 y L559–560). El «APK de ReAwakening» de la nocturna es la misma app con el nombre nuevo.
- **Trae `recomplauncher.json`** en el zip, junto al exe ([D] `tools/recomplauncher.json`; `Makefile` L502):
  - pide la carpeta con `exefs` y `romfs` (`game`, de tipo carpeta, con `exefs/main`);
  - `prepare`: `lasrecomp.exe --prepare --new-data-dir {install} --game-files {game}`, hasta una hora;
  - `start`: `lasrecomp.exe --new-data-dir {install}`;
  - `saves`: `{install}/save` en primera posición, como la entrada de hoy;
  - `config` `main` (`larecomp.ini`) y seis ajustes en inglés: inicio (pantalla de inicio o directo con `--play`), ventana, resolución, `fps_target`, antialiasing y sombras. Su `fps_target` no enciende la resolución dinámica, sin la que no cuenta ([R] `settings.h` L155).
- **`--prepare`** prepara sin ventana. Imprime `progress <0..1> <paso>` por la salida estándar, y un `error <motivo>` si falla. Sale con 0 (listo), 1 (error) o 3 (cancelado), y guarda las piezas ya compiladas ([D] `docs/debug-hooks.md` L26–41; `runtime/ui/launcher.mm` L2409–2478).
- **Con `RECOMPLAUNCHER=1`**, que este launcher ya pone ([L] `launcher.ts` L55–68):
  - no busca versiones nuevas ni se actualiza solo;
  - con `RECOMPLAUNCHER_MODE=bigpicture` abre a pantalla completa;
  - escribe `lasrecomp.log` aunque el launcher le dé otra salida ([D] `runtime/main.c` L429–435; `runtime/platform/windows.c` L563–575; `docs/debug-hooks.md` L49–50).
- **Actualizador propio**, con un manifiesto firmado (`update-windows.txt`, `tools/update_manifest.sh`). No es un `SHA256SUMS`: `sumsKey` no aplica.
- **Logros** (ver «Logros»).

## Qué debe hacer el launcher

1. **Añadir la entrada al catálogo** (`catalog/catalog.json`, en `recomps`):
   ```json
   {
     "id": "lasrecomp",
     "name": "Zelda: Link's Awakening",
     "project": "LAS Recomp",
     "repo": "peiikai/LASRecomp",
     "console": "switch",
     "description": "Link's Awakening de Switch recompilado a un programa nativo de Windows con Vulkan a partir de tu copia: ultrapanorámico, hasta cuatro veces los 1080p de la Switch, resolución dinámica, generación de fotogramas y un randomizer con partidas aparte para cada semilla.",
     "requires": "Tu copia de The Legend of Zelda: Link's Awakening para Switch (programa 01006BB00C6F0000), versión 1.0.0, 1.0.1 o 1.1.0, ya extraída: una carpeta con las carpetas exefs y romfs. No valen .xci, .nsp ni .nca, ni un romfs.bin, y no hacen falta keys. La primera vez, el juego te la pide en su pantalla de inicio, la copia a su carpeta y compila su código: unos minutos. Procesador con AVX2, gráfica Vulkan 1.3, 8 GB de RAM y unos 12 GB libres.",
     "tags": ["Ultrapanorámico", "Randomizer", "Generación de fotogramas", "Resolución dinámica"],
     "asset": "^(LAS[. ]Recomp|ReAwakening)-(v|beta_)?[0-9][0-9.]*-windows(-x64)?\\.zip$",
     "releaseTag": "^(v[0-9]|beta_[0-9])",
     "exe": ["lasrecomp.exe"],
     "saves": ["{install}/save"],
     "links": [
       { "label": "Discord", "url": "https://discord.gg/DhrgdYqdcY" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-lasrecomp-cover-5597cd9d.jpg",
       "hero": "https://recomplauncher.com/media/pc-lasrecomp-hero_web-bc53ff60.jpg",
       "logo": "https://recomplauncher.com/media/pc-lasrecomp-logo-ea800ec4.png",
       "icon": "https://recomplauncher.com/media/pc-lasrecomp-icon-12eabdfd.png"
     },
     "manifest": {
       "start": { "env": { "LARECOMP_NO_UPDATE_CHECK": "1" } },
       "saves_exclude": ["*.pending"],
       "folders": {
         "data": "{install}",
         "saves": "{install}/save",
         "randomizer": "{install}/rando"
       },
       "exit_codes": {
         "1": "LAS Recomp no pudo arrancar. Suele ser que no puede escribir en su carpeta, que no encuentra su carpeta de datos o que el procesador no tiene AVX2: lo dice en un cuadro antes de cerrarse.",
         "3": "LAS Recomp se cerró por un fallo."
       },
       "config": [
         {
           "id": "main",
           "format": "ini",
           "file": "{install}/larecomp.ini",
           "new": { "menu_tip_seen": "0", "aspect_asked": "0" }
         }
       ],
       "settings": [
         {
           "id": "fullscreen",
           "label": "Pantalla completa al abrir",
           "in": "main",
           "group": "Gráficos",
           "help": "Dentro del juego se cambia con F11 o Alt+Intro.",
           "defaults": { "fullscreen": "0" },
           "choices": [
             { "label": "No", "set": { "fullscreen": "0" } },
             { "label": "Sí", "set": { "fullscreen": "1" } }
           ]
         },
         {
           "id": "aspect",
           "label": "Relación de aspecto",
           "in": "main",
           "group": "Gráficos",
           "help": "Libre llena la ventana y enseña más isla en pantallas anchas, hasta ultrapanorámicas. Original deja el 16:9 del juego, con bandas.",
           "defaults": { "aspect": "unlocked" },
           "choices": [
             { "label": "Libre", "set": { "aspect": "unlocked" } },
             { "label": "Original (16:9)", "set": { "aspect": "original" } }
           ]
         },
         {
           "id": "resolution",
           "label": "Resolución",
           "in": "main",
           "group": "Gráficos",
           "help": "1x a 4x multiplican los 1080p de la Switch; con gráfica integrada, 1x es 720p. Automática es hoy la de la pantalla. Con la resolución dinámica encendida no cuenta.",
           "defaults": { "resolution": "auto" },
           "choices": [
             { "label": "Automática", "set": { "resolution": "auto" } },
             { "label": "La de la pantalla", "set": { "resolution": "match" } },
             { "label": "1x (1080p)", "set": { "resolution": "1x" } },
             { "label": "2x (4K)", "set": { "resolution": "2x" } },
             { "label": "3x", "set": { "resolution": "3x" } },
             { "label": "4x (8K)", "set": { "resolution": "4x" } },
             { "label": "75 % de la pantalla", "set": { "resolution": "75%" } },
             { "label": "50 % de la pantalla", "set": { "resolution": "50%" } },
             { "label": "25 % de la pantalla", "set": { "resolution": "25%" } }
           ]
         },
         {
           "id": "dynamic_resolution",
           "label": "Resolución dinámica",
           "in": "main",
           "group": "Gráficos",
           "help": "Sube y baja la resolución para mantener los fotogramas, como mucho hasta la de la pantalla. Los 30 fps solo existen con ella.",
           "defaults": { "dynamic_resolution": "0", "fps_target": "60" },
           "choices": [
             { "label": "No", "set": { "dynamic_resolution": "0" } },
             { "label": "Sí, a 60 fps", "set": { "dynamic_resolution": "1", "fps_target": "60" } },
             { "label": "Sí, a 30 fps", "set": { "dynamic_resolution": "1", "fps_target": "30" } },
             { "label": "Sí, 30 fuera y 60 en interiores", "set": { "dynamic_resolution": "1", "fps_target": "mixed" } }
           ]
         },
         {
           "id": "upscaler",
           "label": "Escalado",
           "in": "main",
           "group": "Gráficos",
           "help": "Solo cuenta cuando el juego dibuja por debajo de la resolución de la ventana: con una resolución menor o con la dinámica. Automático es AMD FSR 1, o bilineal con gráfica integrada.",
           "defaults": { "upscaler": "auto" },
           "choices": [
             { "label": "Automático", "set": { "upscaler": "auto" } },
             { "label": "AMD FSR 1", "set": { "upscaler": "fsr1" } },
             { "label": "Bilineal", "set": { "upscaler": "bilinear" } }
           ]
         },
         {
           "id": "antialias",
           "label": "Antialiasing",
           "in": "main",
           "group": "Gráficos",
           "help": "SMAA suaviza los bordes sin emborronar las texturas. Ayuda más con una resolución interna baja.",
           "defaults": { "antialias": "off" },
           "choices": [
             { "label": "No", "set": { "antialias": "off" } },
             { "label": "SMAA", "set": { "antialias": "smaa" } }
           ]
         },
         {
           "id": "shadows",
           "label": "Sombras",
           "in": "main",
           "group": "Gráficos",
           "help": "2x a 4x las dibujan a más resolución que la Switch y gastan más memoria de vídeo. 0.5x va más rápido, con bordes más toscos.",
           "defaults": { "shadows": "default" },
           "choices": [
             { "label": "Como la Switch", "set": { "shadows": "default" } },
             { "label": "2x", "set": { "shadows": "2x" } },
             { "label": "3x", "set": { "shadows": "3x" } },
             { "label": "4x", "set": { "shadows": "4x" } },
             { "label": "0.5x", "set": { "shadows": "0.5x" } },
             { "label": "No", "set": { "shadows": "off" } }
           ]
         },
         {
           "id": "ambient_occlusion",
           "label": "Oclusión ambiental",
           "in": "main",
           "group": "Gráficos",
           "help": "Las sombras suaves en las esquinas y alrededor de los objetos. Alta las dibuja hasta al doble de resolución que la Switch.",
           "defaults": { "ambient_occlusion": "switch" },
           "choices": [
             { "label": "Como la Switch", "set": { "ambient_occlusion": "switch" } },
             { "label": "Alta", "set": { "ambient_occlusion": "high" } },
             { "label": "No", "set": { "ambient_occlusion": "off" } }
           ]
         },
         {
           "id": "frame_interp",
           "label": "Generación de fotogramas",
           "in": "main",
           "group": "Gráficos",
           "advanced": true,
           "help": "Experimental. Dibuja imágenes de más entre los fotogramas del juego, hasta la frecuencia de la pantalla: 120 fps en una de 120 Hz. Puede tener fallos visuales.",
           "defaults": { "frame_interp": "0" },
           "choices": [
             { "label": "No", "set": { "frame_interp": "0" } },
             { "label": "Sí", "set": { "frame_interp": "1" } }
           ]
         },
         {
           "id": "language",
           "label": "Idioma",
           "in": "main",
           "group": "Juego",
           "help": "Automático sigue el idioma de Windows. Portugués de Brasil solo cambia los menús: el texto del juego queda en inglés.",
           "defaults": { "language": "auto" },
           "choices": [
             { "label": "Automático", "set": { "language": "auto" } },
             { "label": "Español", "set": { "language": "es" } },
             { "label": "Inglés", "set": { "language": "en-US" } },
             { "label": "Francés", "set": { "language": "fr" } },
             { "label": "Alemán", "set": { "language": "de" } },
             { "label": "Italiano", "set": { "language": "it" } },
             { "label": "Neerlandés", "set": { "language": "nl" } },
             { "label": "Ruso", "set": { "language": "ru" } },
             { "label": "Japonés", "set": { "language": "ja" } },
             { "label": "Coreano", "set": { "language": "ko" } },
             { "label": "Chino simplificado", "set": { "language": "zh-Hans" } },
             { "label": "Chino tradicional", "set": { "language": "zh-Hant" } },
             { "label": "Portugués de Brasil (solo menús)", "set": { "language": "pt-BR" } }
           ]
         },
         {
           "id": "text_speed",
           "label": "Velocidad del texto",
           "in": "main",
           "group": "Juego",
           "defaults": { "text_speed": "normal" },
           "choices": [
             { "label": "Normal", "set": { "text_speed": "normal" } },
             { "label": "Rápida", "set": { "text_speed": "fast" } },
             { "label": "Instantánea", "set": { "text_speed": "instant" } }
           ]
         }
       ]
     }
   }
   ```
   - `asset` y `releaseTag`: ver el principio. Sin `releaseTag`, una nocturna o una de prueba se instalaría con «incluir preliminares» aunque `asset` no la nombre.
   - Sin `prepare`: prepara el propio juego (ver «Preparación»).
   - `saves` solo lleva `{install}/save`, en la misma posición que el manifiesto de la próxima versión. Así, las copias de hoy se restauran bien cuando el juego traiga el suyo, que manda sobre `saves` de la entrada ([L] `src/main/manifest.ts` L153–158).
   - `larecomp.ini` no va en `saves`, igual que en el manifiesto de `develop`: lleva gráficos de cada PC y la semilla activa.
   - `start.env` quita la búsqueda de versiones del juego, porque las actualizaciones las trae el launcher.
   - `exit_codes`: el 1 sale de las comprobaciones del arranque, que enseñan su cuadro (ver «Preparación»). El 3 es el de `abort()` tras un fallo ([R] `runtime/dispatch.c` L258–261; #968). Al cerrar el juego, sale con 0 (`launcher.mm` L2434 y L2746; `main.c` L174).
   - `new` crea el fichero, si no existe, con el consejo y la pregunta del primer arranque pendientes. El launcher lo hace antes de jugar y al cambiar un ajuste ([L] `src/main/config.ts` L253–288).
   - Las ayudas de los ajustes traducen los textos del menú del juego (`menu.mm` L698–865).
2. **Añadir el aviso de antivirus** a la lista `antivirus` y a `catalog/antivirus.md` (ver «Antivirus»).
3. **Cuando salga la próxima versión, volver a inspeccionarla** (ver «Falta»): trae manifiesto, prepara desde el launcher y cambia de nombre.

## Prueba en una copia aislada (paso 6)

**Hecha (2026-12-10), sin instalarlo: tiene aviso de antivirus.** En la copia aislada solo se miró el aviso: la carátula, la portada, Descubrir y big picture. Su `releaseTag` se probó con Node y las releases reales (ver «Qué debe hacer el launcher»).

Lo demás sigue pendiente:

- Con el aviso de antivirus puesto, no se pulsa «Instalar» en el repositorio de verdad (CLAUDE.md, «Avisos de antivirus»). La instalación se prueba con un repositorio falso que imite su zip: carpeta raíz `LAS Recomp/`, un `lasrecomp.exe` falso y las carpetas `lasgen`, `rando-gen` y `zig`. Con el de verdad solo se mira la marca y lo que enseña Versiones.
- Qué mirar:
  - que Versiones enseña solo las ocho estables, cada una con su zip, sin la nocturna ni las de prueba, también con «incluir preliminares»;
  - que la carpeta queda con `lasrecomp.exe` arriba (sin `LAS Recomp/`) y sale «Jugar», sin preparación;
  - que al cambiar un ajuste crea `larecomp.ini` con `menu_tip_seen = 0`, `aspect_asked = 0` y la clave del ajuste;
  - que la copia de partidas lleva `save/` sin los `.pending`;
  - que el programa falso recibe `LARECOMP_NO_UPDATE_CHECK=1`, con `cwd` en la carpeta del juego;
  - que los códigos 1 y 3 del programa falso sacan sus mensajes;
  - con un `lasrecomp.exe` falso que escriba en su salida de error, si esa salida llega a algún sitio (ver «No comprobado»: en v0.6.2 parece que se pierde `lasrecomp.log`).

## Qué hace ya el launcher y qué falta

Hecho, con su entrada en el catálogo:

- **Instalar y actualizar** desde las releases estables, con el SHA-256 que publica GitHub. Quita la carpeta raíz `LAS Recomp/` ([L] `src/main/archive.ts` L103–112).
- **Solo las estables:** `releaseTag` deja fuera la nocturna y las de prueba, también en Versiones ([L] `src/main/assetpick.ts` L19–32; `src/main/releases.ts` L85–121).
- **Al actualizar**, hace una copia de las partidas antes y sustituye fichero a fichero ([L] `src/main/installer.ts` L91 y L129–131; `archive.ts` L123–147). Se quedan `extracted/`, `save/`, `rando/`, `cache/`, `larecomp.ini` y `data_root.txt`. El juego recompila después lo que cambie.
- **Partidas** normales en copias y en la nube, sin `.pending`.
- **Ajustes:** los once de arriba, con `larecomp.ini` creado como en el primer arranque.
- **Carpetas** de datos, partidas y randomizer.
- **Sin aviso de versiones nuevas dentro del juego** (`start.env`).
- **Códigos de salida** 1 y 3 explicados.
- **Aviso de antivirus**, en cuanto se añada a la lista.
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»). Sin pestaña Mods: el juego no los tiene.

Falta:

- **Volver a inspeccionarlo cuando salga ReAwakening** (prioridad alta, al salir).
  - Motivo: el juego dejará de preparar solo y pasará el testigo al launcher, con otro nombre de zip y su propio manifiesto.
  - Comprobar el nombre del zip con `asset`, y la etiqueta con `releaseTag`.
  - Traducir los pasos de `--prepare` (`prepare.texts`), explicar sus códigos 1 y 3 y añadir `prepare.min_free_gb` (12, README L38).
  - Revisar los ajustes. Los del catálogo con el mismo `id` corrigen los suyos campo a campo ([L] `src/main/manifestmerge.ts` L14–43). Su `fps_target` y el `dynamic_resolution` del catálogo escriben la misma clave: hay que dejar uno.
  - **Adoptar la preparación hecha dentro del juego.** Con manifiesto y `prepare`, el launcher pedirá preparar a quien ya preparó en la pantalla de inicio, porque nunca guardó `preparedTag` ([L] `manifest.ts` L170–182). Y si esa persona ya no tiene su carpeta de ficheros, `--game-files {game}` iría sin valor.
- **Partidas del randomizer** (prioridad media).
  - Las partidas de cada semilla (`rando\<semilla>\save`) no van en las copias, y al desinstalar se borran con la carpeta.
  - Meter `rando` entero subiría a la nube ficheros sacados del juego (`romfs/` de cada semilla). Meterlo sin `romfs` ni `settings.json` dejaría semillas que la pantalla de inicio no enseña.
  - Hace falta una de dos: una copia local que pueda llevar `rando` sin subirlo, o un `saves` con comodín en medio de la ruta (`{install}/rando/*/save`), que hoy no existe ([L] `src/main/saves.ts` L50–72: el comodín solo vale en el último nombre).
- **Avisar al desinstalar** (prioridad media). Borrar la carpeta se lleva la copia del juego, las semillas y los ajustes. La copia previa solo guarda `save/` ([L] `installer.ts` L246–263). Los ficheros originales del jugador no se tocan, aunque `extracted` sean enlaces duros.
- **`lasrecomp.log` en v0.6.2** (prioridad media, si el paso 6 lo confirma).
  - El juego deja de escribir su registro si recibe una salida de error válida, y el launcher le da `NUL` ([R] `windows.c` L452–458; [L] `launcher.ts` L281). Sin registro, tampoco sale el cuadro de los fallos (`windows.c` L542–551).
  - La próxima versión lo arregla justo para los launchers ([D] `windows.c` L563–575). Mientras, el launcher podría mandar la salida del juego a un fichero, como hizo el otro launcher en #968.
- **Los logros del propio juego** (prioridad media, cuando salgan en una release). Leer `achievements-las-v1.log`, con los nombres de `runtime/achievement_rules.inc` leídos de su repositorio, como en los demás juegos que los tienen. Antes hay que mirar los títulos que vienen del set de RetroAchievements. Los del launcher conseguidos hasta entonces quedan guardados.
- **Carpeta de datos movida** (prioridad baja). Si el jugador eligió otra antes de preparar, `{install}\data_root.txt` la nombra y las rutas de la entrada no la encuentran. El launcher podría avisar si existe ese fichero.
- **Pantalla completa en big picture** (prioridad baja). v0.6.2 no mira `RECOMPLAUNCHER_MODE`: quien juegue desde la tele tiene que poner «Pantalla completa al abrir» en «Sí». La próxima versión lo hace sola.
- **Mods** (prioridad baja): el juego no tiene sistema de mods.
- **Randomizer desde el launcher** (prioridad baja): no compensa (ver «Extras»). Elegir la semilla activa pediría opciones que salen de las carpetas de `rando`, y los ajustes de hoy son fijos.
- **Instalarlo en una copia aislada** (prioridad alta, paso 6 de la regla). Ver «Prueba en una copia aislada».

## No comprobado

- No se ha abierto el juego ni se ha descargado el zip. Solo se ha leído su índice por rangos: 387 ficheros, 291,5 MB.
- **Que v0.6.2 no escriba `lasrecomp.log` abierto desde el launcher.** Se deduce de tres cosas:
  - el código del juego no redirige el registro si ya tiene una salida de error válida (`windows.c` L452–458);
  - Node, con `stdio: 'ignore'`, le da `NUL`;
  - `develop` lo cambia justo para RecompLauncher ([D] `windows.c` L564–565).

  Tampoco se ha visto si sale el cuadro de los fallos.
- **Que «Data folder» salga desactivado** después de preparar, al abrirlo desde su carpeta. Se deduce de `paths.c` L341 y L512–517 y de `launcher.mm` L1962–1981.
- El tiempo real de la preparación, el disco que ocupa `extracted\.gamebuild` y lo que ocupa el `romfs/` de una semilla.
- Que la pantalla de inicio se maneje bien con el mando desde big picture o Moonlight. El código abre los mandos, pero no se ha probado.
- Que una `savedataN.bin` de la consola o de un emulador, puesta en `save\save_0\`, funcione en v0.6.2. El formato es el mismo, pero la importación aún está en desarrollo (#892).
- Qué guarda el juego en `save\sdcard\`.
- El nombre exacto de la próxima release de Windows: sale del Makefile de `develop`, no de una release.
- El nombre de la detección de #587: solo está en una captura.

## Linux

- Inspeccionado para Linux: 2026-12-18 · Release mirada: `v0.6.3` (2026-12-12) · Modo: **native** (cada release estable trae un AppImage para Linux x86-64, y el juego se prepara él mismo, como en Windows).
- Fuentes abreviadas: **[X]** peiikai/LASRecomp en `v0.6.3` (`36af228`); **[Y]** su rama `develop` en `446f380` (2026-12-18), sin publicar; **[T]** AppImage/type2-runtime en `20251108` (`dd6cebe`), el arranque que lleva su AppImage; **[L]** este launcher. «L…» son líneas.
- Tiene aviso de antivirus: para esta inspección no se ha descargado ni leído ningún fichero de sus releases, tampoco el AppImage. Lo que lleva dentro sale del script que lo arma y de su CI.

### Fichero

- Las ocho releases estables (`beta_5` a `v0.6.3`) traen `LAS.Recomp-<versión>-linux-x86_64.AppImage` y `…-linux-aarch64.AppImage` (`gh api repos/peiikai/LASRecomp/releases`). El de x86-64 de la v0.6.3 ocupa 108,4 MB (113 633 784 bytes, sha256 `e7898aadc56cecc3cb8c82c197885d0086e001828681fd796fce3c21e6795e85`).
  - El de aarch64 es experimental: es una copia de la nocturna del día ([X] `docs/linux.md` L3–8; `.github/workflows/release.yml` L22–24).
- **La elección automática acierta hoy.** Coge el AppImage x86-64 de cada estable (probado con `pickLinuxAsset` sobre los nombres de la v0.6.3 y la `beta_5.4`; [L] `src/main/platformcore.ts` L100–147). El `releaseTag` de la entrada ya deja fuera la nocturna y las de prueba.
- **Aun así, `linux.asset`.** La nocturna ya publica, además del AppImage, un `…-linux-x86_64.tar.gz`, con los dos nombres (`LAS.Recomp-…` y `ReAwakening-…`; ficheros de la release `nightly` del 2026-12-17).
  - Si la próxima estable lo trae, la elección automática se quedará con el `.tar.gz` (13 puntos frente a 12).
  - Ese `.tar.gz` es portátil: con su `portable.txt`, guarda los datos junto al programa, en `{install}`, y no mira `~/.local/share/lasrecomp` ([Y] `runtime/paths.c` L127–179; PR #856). Quien ya jugó perdería de vista su copia preparada y sus partidas, y `linux.saves` apuntaría a otro sitio.
  - La expresión fija el AppImage, también con el nombre `ReAwakening-`. Probada con `pickLinuxAsset` sobre los ficheros de la v0.6.3, los de la `beta_5.4` y los de una estable inventada con los de la nocturna (`ReAwakening-v1.0.0-linux-x86_64.AppImage` y `.tar.gz`…).

### Qué trae y qué se abre

- **Un solo fichero.** El launcher deja el AppImage tal cual en `{install}`, con permiso de ejecución, y al actualizar borra el de la versión anterior ([L] `src/main/installer.ts` L133–136 y L155–156). Lo encuentra solo, porque es el único programa de la carpeta ([L] `src/main/manifest.ts` L202–226; `launcher.ts` L254–260): no hace falta `linux.exe`.
- **Lo que lleva dentro**, según el script que lo arma ([X] `tools/linux/package.sh` L7–10 y L39–60):
  - `AppRun`, que abre `usr/bin/lasrecomp` sin cambiar de carpeta ([X] `tools/linux/AppRun` L1–4);
  - en `usr/bin`, junto al programa: `lasgen/` (el generador del código del juego), `zig/` (el compilador), `gamelib-src/` (lo que se compila con él), `rando-gen/` (el randomizer), las letras y el icono;
  - en `usr/lib`: SDL3, FFmpeg (solo LGPL) y shaderc. glibc, libstdc++, el cargador de Vulkan y los drivers son los del sistema (L62–82).
  - Ningún código del juego: CI lo comprueba antes de publicar ([X] `package.sh` L35; `release.yml` L449–458).
  - `docs/linux.md` L100–102 no nombra `lasgen` ni `zig`, pero `package.sh` sí los mete (L53–57).
- **Sin `recomplauncher.json`** en la v0.6.3. `develop` lo pondrá en la raíz del AppImage (PR #856), donde el launcher no lo ve: solo lee el de `{install}`. Vale la entrada del catálogo, con `linux.manifest`.
- **AppImage de tipo 2** (arranque `type2-runtime` 20251108, [X] `package.sh` L100–108).
  - No usa `libfuse.so.2`: busca en el `PATH` un `fusermount` o `fusermount3` con setuid ([T] `src/runtime/runtime.c` L417–510 y L1740–1751).
  - Con `APPIMAGE_EXTRACT_AND_RUN=1` se descomprime entero en `/tmp` (o `$TMPDIR`) en cada arranque, y se borra al cerrar (L1580–1670).

### Preparación

- **Igual que en Windows: la hace el propio juego en su pantalla de inicio** ([X] `docs/linux.md` L19). La entrada no lleva `prepare`, y el launcher enseña «Jugar» desde el principio.
  1. Elige la carpeta del jugador con el selector del escritorio. Necesita `xdg-desktop-portal` o `zenity`: sin ninguno de los dos, lo dice en un aviso ([X] `runtime/ui/launcher.mm` L701–716).
  2. Copia `exefs` y `romfs` a `extracted/`, en su carpeta de datos. En el mismo sistema de ficheros hace enlaces duros (`link()`); si no, copia los 6,3 GB ([X] `runtime/romfs_build.c` L291–294).
  3. Compila el código con lo que trae el AppImage: `lasgen/lasgen` y `zig/zig cc` para `x86_64-linux-gnu`, a `extracted/lasgame.so` ([X] `runtime/gamebuild.c` L305–318 y L481–489; `runtime/gamelib.h` L13–22). Si faltaran: «the game code builder is missing from this copy of LAS Recomp» (L363 y L452).
  4. La caché de zig va dentro de la carpeta de trabajo (L728–736). Nada se escribe en el AppImage, que es de solo lectura.
- **Disco:** unos 12 GB libres, como en Windows ([X] `README.md` L38), pero en la partición de `~/.local/share`, no en la de la biblioteca. Si la copia del juego está en otro sistema de ficheros (la tarjeta SD de una Steam Deck), no hay enlaces duros y los 6,3 GB se copian enteros (deducido de `romfs_build.c` L293).
- **Tiempo:** no se ha medido. El README cuenta una preparación mucho más rápida en la Steam Deck desde #434 (L263).
- **No entra en modo de desarrollo.** El launcher lo abre con la carpeta de trabajo en `{install}` ([L] `launcher.ts` L288), que nunca tiene `extracted/`, la carpeta que mira esa regla ([X] `runtime/paths.c` L341). En Windows sí entraba (ver «Partidas»).

### Partidas

- **Todo va a `~/.local/share/lasrecomp`** (`$XDG_DATA_HOME/lasrecomp` si esa variable es una ruta absoluta), no a la carpeta del programa: el AppImage es de solo lectura ([X] `runtime/paths.c` L137–141; `docs/linux.md` L21–25; `README.md` L210–217). Es la misma carpeta que `{local}/lasrecomp` del launcher ([L] `platformcore.ts` L28–36).
  - Manda la primera regla que se cumpla: `LARECOMP_DATA_ROOT`; `extracted/` en la carpeta de inicio; la carpeta que nombre `~/.local/share/lasrecomp/data_root.txt`; y `~/.local/share/lasrecomp` ([X] `paths.c` L333–366).
  - Arranca dentro de esa carpeta, y ahí van `save/`, `rando/`, `larecomp.ini`, `cache/`, `extracted/` y los registros (L113–115 y L367–380).
- **Los mismos ficheros que en el PC:** `save/save_<tipo>/savedataN.bin`, con el diario `.pending`, del mismo código en todos los sistemas ([X] `runtime/services/fs.c` L31, L1061–1069, L1090–1097 y L1118–1123). Una copia del PC se restaura tal cual en Linux, y al revés. `*.pending` ya queda fuera por el `saves_exclude` de la entrada.

  | index | PC | Linux | kind |
  |---|---|---|---|
  | 0 | `{install}/save` | `{local}/lasrecomp/save` | dir |

- **La carpeta de datos se puede mover.** En Windows, tras preparar, esa opción sale desactivada (ver «Partidas»). En Linux no, porque la carpeta de inicio no tiene `extracted/` ([X] `paths.c` L512–517; `launcher.mm` L1979–1981). Si el jugador la mueve, la nueva queda en `~/.local/share/lasrecomp/data_root.txt` (`paths.c` L108–117), y el launcher no la sigue: copiaría la carpeta de antes.
- Las partidas del randomizer siguen fuera de `saves`, como en el PC: `~/.local/share/lasrecomp/rando/<semilla>/save` (`fs.c` L1064–1067).

### Ajustes, mods y logros

- **`larecomp.ini`**, en la carpeta de datos: `{local}/lasrecomp/larecomp.ini` ([X] `runtime/settings.c` L24–27, ruta relativa a esa carpeta). Las claves son las del PC.
  - `linux.manifest` cambia su `file`. El `new` de la entrada se queda, porque se mezcla por `id` ([L] `src/main/manifestmerge.ts` L17–26 y L38).
  - Si la carpeta aún no existe, el launcher la crea al escribir un ajuste ([L] `src/main/config.ts` L171–172).
- **Carpetas** de la entrada (`data`, `saves` y `randomizer`): en Linux, dentro de `{local}/lasrecomp`.
- **Idioma «Automático»:** en Linux sigue `LC_ALL`, `LC_MESSAGES` o `LANG`, no el idioma de Windows ([X] `settings.c` L127–157). `linux.manifest` corrige solo la ayuda de ese ajuste.
- **Mods:** la v0.6.3 no tiene, como la v0.6.2. **Logros:** los del launcher, de la misma partida (`~/.local/share/lasrecomp/save`).
- **Versiones nuevas:** en Linux las busca con `/usr/bin/curl` ([X] `launcher.mm` L191–206). El `LARECOMP_NO_UPDATE_CHECK=1` de la entrada también vale aquí (L2159). La v0.6.3 no se actualiza sola: solo enseña un enlace a la release (L3116–3137).
- **Registro y errores, también desde el launcher.** Sin terminal (y el launcher no le da una), la salida va a `~/.local/share/lasrecomp/lasrecomp.log`, con los cinco anteriores ([X] `runtime/platform/linux.c` L382–383 y L417–443; `docs/linux.md` L21–25). Con eso, los errores salen en un cuadro: el de la CPU sin AVX2 (`linux.c` L449–461), el de la carpeta (`paths.c` L99–103) y el de un fallo, con lo que pasó (`linux.c` L603–621). En Windows, desde el launcher, no (ver «Falta»).
  - Un fallo acaba en `abort()` ([X] `runtime/dispatch.c` L258–261). En Linux eso es la señal SIGABRT, no el código 3, así que el mensaje del 3 de la entrada no sale ([L] `launcher.ts` L175). Descomprimido (`APPIMAGE_EXTRACT_AND_RUN`), el arranque del AppImage lo devuelve como 127 ([T] `runtime.c` L1657–1659).

### Requisitos y problemas

- **Sistema:** glibc 2.35 o más nueva (Ubuntu 22.04, Debian 12, Fedora 36, Arch…), un driver de Vulkan 1.3 (Mesa RADV, ANV, NVK… o el de NVIDIA) y una CPU con AVX2 ([X] `docs/linux.md` L14–15; `README.md` L30–38). Se compila en contenedores de Ubuntu 22.04 (`docs/linux.md` L81–84).
  - Sin AVX2, FMA y BMI2, sale con el código 1 y un cuadro ([X] `linux.c` L449–461).
  - Desde Linux 6.7 vigila por páginas lo que escribe el juego; con uno anterior va sin eso (`docs/linux.md` L16–18).
- **Wayland y X11:** lleva SDL 3.4.16 ([X] `README.md` L392). Ningún issue abierto de Wayland.
- **FUSE.** Si no arranca por FUSE, el proyecto pide instalar `fuse3` o usar `APPIMAGE_EXTRACT_AND_RUN=1` ([X] `docs/linux.md` L34–35).
  - El launcher mira el runtime de cada AppImage ([L] `appImageMounts`, `src/main/platform.ts`). Este, que no usa `libfuse.so.2`, lo monta si hay `/dev/fuse` y un `fusermount` o `fusermount3` con setuid; si no, lo abre descomprimido, que tarda más y ocupa `/tmp`.
- **Steam Deck:** el proyecto la soporta ([X] `README.md` L34 y L92–96). La v0.6.3 arregla un cierre al volver a la pantalla de inicio con sonido, visto en la Deck (notas de la release).
  - En una Deck (#346, 2026-10-23), el AppImage no se montaba, ni desde la terminal ni desde Steam: «No suitable fusermount binary found on the $PATH». Según el autor, ese SteamOS no tiene `fusermount`. El apaño es `APPIMAGE_EXTRACT_AND_RUN=1`; el README de la v0.6.3 lo sigue pidiendo si no arranca (L96).
  - En el modo Escritorio, Steam da su configuración de mando de escritorio a lo que no abre él, y el botón B manda también Escape (#346; `README.md` L94–95). Abierto desde el launcher en ese modo, pasaría lo mismo si al launcher no lo ha abierto Steam (no comprobado).
  - Va a velocidad completa en la Deck y la ROG Ally desde #392 (`README.md` L260).
- **Menús en chino o coreano:** el proyecto pide instalar una letra para ellos (`fonts-noto-cjk`); solo trae las del ruso y el japonés (`docs/linux.md` L46–47).
- **Issues abiertos de Linux** (2026-12-18):
  - #1018: en Linux no hay sonido 5.1, solo estéreo (Fedora 45). Marcado como arreglado para la próxima;
  - #1017: se queda en 30 fps con una Intel Arc 140T. Marcado como arreglado para la próxima;
  - #457: integrar el AppImage en el escritorio. No afecta al launcher.
  - Varios fallos del juego abiertos los cuentan jugadores de Linux (#1022, #1025, #1031…), pero no son de Linux.
- **Wine y Proton:** ni la documentación ni los issues hablan de abrir con ellos la versión de Windows. El único issue que los nombra (#16, cerrado) habla del rendimiento de la versión de Linux.

### Proton

- No hace falta: la versión de Linux es la que el proyecto prueba antes de cada release (`make smoketest`, [X] `docs/linux.md` L3–4 y L92–98).
- Con Proton, además, la preparación tendría el problema de su familia: el `zig.exe` de Windows no puede usar su caché con Wine y no compila (raulzrrs/letsgo-recomp#27, que sale de este mismo código). No se ha probado con LAS Recomp.

### Entrada `linux` del catálogo

```json
{
  "mode": "native",
  "asset": "^(LAS[. ]Recomp|ReAwakening)-(v|beta_)?[0-9][0-9.]*-linux-x86_64\\.AppImage$",
  "saves": [
    { "index": 0, "spec": "{install}/save", "path": "{local}/lasrecomp/save", "kind": "dir" }
  ],
  "manifest": {
    "folders": {
      "data": "{local}/lasrecomp",
      "saves": "{local}/lasrecomp/save",
      "randomizer": "{local}/lasrecomp/rando"
    },
    "config": [{ "id": "main", "format": "ini", "file": "{local}/lasrecomp/larecomp.ini" }],
    "settings": [
      {
        "id": "language",
        "help": "Automático sigue el idioma del sistema (LANG). Portugués de Brasil solo cambia los menús: el texto del juego queda en inglés."
      }
    ]
  },
  "note": "En Linux guarda todo (su copia del juego, las partidas y los ajustes) en ~/.local/share/lasrecomp, no en la carpeta del juego. Se prepara él mismo en su pantalla de inicio, como en Windows: necesita unos 12 GB libres en esa carpeta, Vulkan 1.3 y glibc 2.35 o más nueva."
}
```

- `asset`: ver «Fichero». Hoy no cambia nada.
- `saves`: la entrada 0 del PC.
- `manifest`: las carpetas, `larecomp.ini` y la ayuda del idioma. No lleva `start`: el `start.env` de la entrada (`LARECOMP_NO_UPDATE_CHECK`) se queda tal cual. Un `start` aquí sustituiría ese `env` entero ([L] `manifestmerge.ts` L28).
- Sin `exe`: el AppImage es el único programa de la carpeta.
- Sin `APPIMAGE_EXTRACT_AND_RUN` en `start.env`: lo descomprimiría en cada arranque también donde FUSE funciona. Mejor que lo decida bien el launcher (ver «Falta»).

### Qué hace ya el launcher en Linux y qué falta

Hecho, con la entrada de arriba:

- **Instalar y actualizar** el AppImage x86-64 de las releases estables, con el SHA-256 de GitHub, y borrar el de la versión anterior.
- **Abrirlo** con `LARECOMP_NO_UPDATE_CHECK=1`: montado o, si no se puede, descomprimido.
- **Partidas** de `~/.local/share/lasrecomp/save` en copias y en la nube, intercambiables con las del PC.
- **Ajustes** en `~/.local/share/lasrecomp/larecomp.ini`, y las carpetas de datos, partidas y randomizer.

Falta:

- **Probarlo en un Linux de verdad** (prioridad alta): instalar, preparar en la pantalla de inicio, jugar y copiar las partidas, también en la Steam Deck. Tiene aviso de antivirus: instalarlo para probar lo decide el usuario.
- **Volver a inspeccionarlo cuando salga ReAwakening** (prioridad alta, al salir).
  - Traerá el `.tar.gz` portátil, con `recomplauncher.json` en su raíz (`--prepare` y `--new-data-dir {install}`), y el AppImage se actualizará solo, salvo con `RECOMPLAUNCHER=1`, que el launcher ya pone ([Y] `runtime/paths.c` L127–179 y L290–308; PR #856; la nocturna ya publica `update-linux-*.txt`).
  - Hay que elegir entre el AppImage (datos en `~/.local/share/lasrecomp`) y el `.tar.gz` (datos en `{install}`), y ver cómo pasan los datos de uno a otro.
  - El `.tar.gz` solo se cree portátil si no hay `APPIMAGE` en el entorno ([Y] `paths.c` L131–142). El launcher ya no pasa el suyo a los juegos (`withoutAppImageEnv`, `src/main/platformcore.ts`), así que los datos se quedarían en `{install}`.
- **Volver a abrirlo descomprimido si no arranca montado** (prioridad baja). Lo demás de FUSE ya está (2026-12-19): el launcher mira el runtime de cada AppImage y si hay un `fusermount` o `fusermount3` con setuid, y si no lo hay lo descomprime (el caso de la Steam Deck de #346).
- **Seguir la carpeta de datos movida** (prioridad baja): leer `~/.local/share/lasrecomp/data_root.txt`. En Windows pasa lo mismo con `{install}\data_root.txt` (ver «Falta»).
- **Avisar de un cierre por fallo** (prioridad baja): en Linux llega como señal o como 127, y el launcher solo explica códigos ([L] `launcher.ts` L175). El juego ya lo cuenta en su cuadro.
- **La ficha** (prioridad baja): `description` y `requires` hablan de Windows. La `note` de Linux lo completa.

## Fuentes

- **Releases:**
  - https://github.com/peiikai/LASRecomp/releases/tag/v0.6.2;
  - lista y etiquetas: `gh api repos/peiikai/LASRecomp/releases` y `.../tags`;
  - inspección: `node scripts/inspect-repo.mjs peiikai/LASRecomp`, que lee el zip por rangos;
  - `asset` y `releaseTag`, probados con `releasesOfEntry` y `pickAssetDetail` del launcher sobre las 14 releases.
- **Código del juego** (https://github.com/peiikai/LASRecomp/tree/v0.6.2):
  - `README.md`, `LICENSE`, `docs/debug-hooks.md`, `docs/save-format.md`, `docs/android.md`;
  - `runtime/paths.h` y `paths.c`, `runtime/main.c`, `runtime/settings.c` y `settings.h`, `runtime/rando.c`, `runtime/kernel.c`, `runtime/dispatch.c`, `runtime/gamebuild.c`, `runtime/gamelib.h`, `runtime/hle/flags_ext.c`;
  - `runtime/romfs_build.c` y `romfs_build.h`, `runtime/game_addresses.c` y `runtime/game_addresses/versions.h`;
  - `runtime/services/fs.c`, `runtime/platform/windows.c`;
  - `runtime/ui/launcher.mm`, `runtime/ui/update_tags.h`, `runtime/ui/menu.mm` y `runtime/ui/rando_tab.mm`;
  - `tools/rando/las_headless.py`.
- **Rama `develop`** (https://github.com/peiikai/LASRecomp/tree/60caea6db8c08b6938fb2b347c2c8a1c23aa4ff1):
  - `README.md`, `Makefile`, `tools/recomplauncher.json`, `tools/update_manifest.sh`, `tools/nightly_publish.sh`;
  - `docs/debug-hooks.md` y `docs/local-achievements.md`;
  - `runtime/main.c`, `runtime/platform/windows.c`, `runtime/ui/launcher.mm`, `runtime/ui/achievements_overlay.mm`, `runtime/achievements.cpp`, `runtime/achievement_rules.inc`;
  - `.github/workflows/release.yml`, `nightly.yml` y `ci.yml`.
- **Issues** (consultadas el 2026-12-10): #55, #337, #508, #587, #704, #779, #812, #817, #845, #854, #887, #892, #909, #915, #919, #930, #950, #955 y #968; la lista de abiertas; y búsquedas de virus, antivirus, defender, trojan, smartscreen, «smart app control», malware, virustotal, quarantine, «false positive» y «windows security».
- **Catálogo público:** https://recomplauncher.com/pc-catalog-web.json (id `lasrecomp`).
- **Launcher** (`src/main/`):
  - `launcher.ts` (`launcherEnv`, `cwd` y `stdio`), `installer.ts` y `archive.ts` (instalar, actualizar, desinstalar);
  - `manifest.ts` y `manifestmerge.ts` (manifiesto del juego y del catálogo);
  - `releases.ts` (`latestRelease`, `releaseList`) y `assetpick.ts` (`releasesOfEntry`, `pickAssetDetail`);
  - `config.ts` (`writeGameSetting`, `applyLaunchConfig`) y `saves.ts` (`saveTargets`);
  - `src/shared/types.ts` y `src/shared/savesync.ts` (`excludeRe`, `wildcard`).
- **Linux (2026-12-18):**
  - Releases: `gh api repos/peiikai/LASRecomp/releases` (nombres y tamaños de los ficheros de Linux de las estables y de la nocturna, sin descargar ninguno), las notas de https://github.com/peiikai/LASRecomp/releases/tag/v0.6.3 y `node scripts/inspect-repo.mjs peiikai/LASRecomp --linux`, que no lee sus ficheros (aviso de antivirus);
  - código en `v0.6.3` (https://github.com/peiikai/LASRecomp/tree/v0.6.3): `README.md`, `docs/linux.md` y `docs/debug-hooks.md`; `runtime/paths.c`, `runtime/settings.c`, `runtime/gamebuild.c`, `runtime/gamelib.h`, `runtime/romfs_build.c`, `runtime/dispatch.c`, `runtime/services/fs.c`, `runtime/platform/linux.c` y `runtime/ui/launcher.mm`; `tools/linux/package.sh`, `appimage.sh`, `AppRun` y `lasrecomp.desktop`; `.github/workflows/release.yml`;
  - rama `develop` (https://github.com/peiikai/LASRecomp/tree/446f380d1f49cbef7bfe059548ae588ec73e5f0b): `runtime/paths.h` y `paths.c`, y el PR #856 (https://github.com/peiikai/LASRecomp/pull/856);
  - el arranque de su AppImage: https://github.com/AppImage/type2-runtime/blob/20251108/src/runtime/runtime.c;
  - issues (consultadas el 2026-12-18): #16, #37, #69, #346, #348, #457, #526, #887, #1017 y #1018, y las abiertas que nombran Linux o la Steam Deck; búsquedas de linux, «steam deck», appimage, proton, wine, wayland, fuse, steamos, flatpak, bazzite, gamescope y glibc. Y https://github.com/raulzrrs/letsgo-recomp/issues/27, por el zig de Windows con Wine;
  - launcher: `src/main/platformcore.ts` (`scoreLinuxAsset`, `pickLinuxAsset`, `xdgDirs`), `platform.ts` (`hasFuse2`, `spawnGameProgram`), `installer.ts`, `manifest.ts` (`gameManifest`, `findExecutables`), `manifestmerge.ts`, `launcher.ts` (`launcherEnv`, `cwd`, códigos de salida), `config.ts` y `saves.ts` (`saveTargets`); `src/shared/types.ts` (`LinuxSpec`).
