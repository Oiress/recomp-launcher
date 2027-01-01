# Pokémon: Let's Go, Pikachu! y Eevee! · Let's Go Recomp

- Repositorio: raulzrrs/letsgo-recomp · Licencia: MIT («Copyright (c) 2026 raulzito12345rrs», con partes de Peiikai bajo la MIT de LAS Recomp; GitHub la muestra como NOASSERTION) ([R] `LICENSE` L1–4; `LICENSE-LASRecomp`) · Inspeccionado: 2026-12-10
- Última release: v0.7.8 (2026-11-21) · Fichero de Windows: `LetsGoRecomp-0.7.8-windows.zip` (88,0 MB, 92 224 327 bytes, sha256 `1ec3395689822e1f6c089c14fb3bac25879e18c785d6ee05843cadc5a3085a09`; 152 ficheros, 270,6 MB descomprimido, todo dentro de `LetsGoRecomp\`) · `asset`: `^LetsGoRecomp-[0-9.]+-windows(-x64)?\.zip$`
- Manifiesto (`recomplauncher.json`): no, ni en el zip ni en el repositorio. El PR #60, abierto y sin fusionar, lo añadiría (ver «Extras»).
- **Releases.** Hay 23, de la v0.1.0 (2026-10-16) a la v0.7.8, todas estables.
  - Cada una trae un solo zip, siempre `LetsGoRecomp-<versión>-windows.zip` ([R] `Makefile` L197–234), y la expresión los coge todos. La v0.5.0 trae además tres capturas `.jpg`; el README enlaza dos ([R] `README.md` L17 y L19).
  - El `(-x64)?` de la expresión es por si el proyecto adopta el nombre que propone el PR #60, `LetsGoRecomp-0.7.6-windows-x64.zip` ([PR60], descripción). No coge un `-arm64` ni un `-rc1`.
  - **Sin `releaseTag`.** Todas las etiquetas son `vX.Y.Z` (de `v0.1.0` a `v0.7.8`), de una sola serie, sin nocturnas ni etiqueta que se mueva, y todas las releases traen su zip de Windows.
    - Las releases se hacen a mano: el repositorio no tiene `.github/`.
    - Los PR abiertos de Android (#41, un APK) y de Linux (#71, una AppImage) solo cambian el `Makefile`, y no dicen con qué etiqueta se publicarían.
    - Si un día sale otra serie de etiquetas (una propia del port de Android, por ejemplo), habrá que ponerlo (`^v\d`).
    - Una release de la misma serie con solo el APK o la AppImage no lo necesita: el launcher no elige esos ficheros y se queda con la última que trae algo para Windows ([L] `src/main/assetpick.ts` L13–14; `src/main/releases.ts` L93–102).
  - No publican `SHA256SUMS`: vale el SHA-256 de GitHub.
  - No hace falta `assetNoAvx2`: desde la v0.7.0 el código del juego se compila en el PC del jugador para su CPU, con AVX2 o sin él ([R] `CHANGELOG.md` L146–152; `runtime/gamelib.c` L19–38).
  - `main` está en el mismo commit que `v0.7.8`.
- **Fuentes abreviadas:**
  - **[R]** raulzrrs/letsgo-recomp en `v0.7.8` (`47e3000`);
  - **[LAS]** peiikai/LASRecomp en `5676ee8` (`main`, 2026-12-08), de donde sale el runtime;
  - **[PR60]** el PR #60 de raulzrrs/letsgo-recomp en `d6644b6`, abierto;
  - **[L]** este launcher.

  «L…» son líneas.
- **Comparado con LAS Recomp** (Link's Awakening) y con ZA Recomp (`pokez-arecomp.md`), que salen del mismo runtime:
  - **Lo mismo:** `larecomp.ini` con `clave = valor` sin secciones, partidas en `save\`, la copia del juego en `extracted\`, el registro `lasrecomp.log`, las variables `LARECOMP_*` y la compilación del código del juego en el PC con `lasgen` (el generador `tools/gen.py` empaquetado con PyInstaller) y Zig ([LAS] `runtime/settings.c` L24–27, `runtime/services/fs.c` L31, `runtime/gamebuild.c` L146–148, `runtime/paths.c` L258).
  - **Distinto:**
    - Let's Go guarda las partidas de Pikachu en `save-pikachu\`;
    - escribe `larecomp.ini` directamente, y LAS Recomp lo escribe en un `.tmp` y luego lo cambia de sitio ([LAS] `settings.c` L395–400 y L514);
    - guarda un solo registro anterior, y LAS Recomp, cinco ([LAS] `runtime/platform/windows.c` L306).
  - **A diferencia de ZA Recomp,** no tiene `--prepare` ni manifiesto: solo se prepara desde su propia ventana.
- El id `letsgo-recomp` es el mismo que usa el catálogo público de recomplauncher.com para este repositorio, y de ahí salen las imágenes (`art`). La carátula y el logo son los de *Let's Go, Pikachu!*.

## Qué pone el jugador

- **Juegos.** *Let's Go, Eevee!* (`0100187003A36000`) o *Let's Go, Pikachu!* (`010003F003A34000`), de cartucho o de eShop y de cualquier región ([R] `README.md` L62–65; `docs/release-README.txt` L10–12, que es el `README.txt` del zip). El juego lo comprueba con el programa que pone `main.npdm` ([R] `runtime/gamesetup.c` L27–28 y L73).
- **Versiones.** Reconoce cuatro por el id del módulo `main`: 8 bytes en 0x40 de su cabecera NSO, no un hash del fichero ([R] `gamesetup.c` L29–31 y L76–110).

  | Juego | Versión | id de `main` | Opciones |
  |---|---|---|---|
  | Eevee | 1.0.0 | `0a3f0d21e67dad80` | todas |
  | Eevee | 1.0.2 | `5831ec64d6b696fd` | todas, desde la v0.7.6 |
  | Pikachu | 1.0.0 | `1c375692de4f4b87` | todas |
  | Pikachu | 1.0.2 | `c208db6a4ef4361f` | sin 60/120 fps, combates salvajes ni saltar la pantalla de mandos |

  - Cualquier otra versión se acepta, sin esas tres opciones, y al juego se le dice que es la 1.0.0 (`gamesetup.c` L110; [R] `runtime/main.c` L186–194).
  - La más probada es Eevee 1.0.0; Pikachu 1.0.0, menos ([R] `README.md` L67). El `README.txt` dice que Pikachu 1.0.0 se probó hasta la pantalla del nombre (L11–12); la v0.2.1 cuenta además una partida con 60 fps, combates salvajes y la traducción ([R] `CHANGELOG.md` L792–796).
  - El proyecto no da CRC ni SHA de ningún fichero.
- **Formatos** ([R] `gamesetup.c` L135–170 y L196–258):
  - una carpeta con `exefs` (la que tiene `main` y `main.npdm`) y `romfs` (la que tiene `bin\message`), o con un `romfs.bin` en lugar de `romfs`. El `romfs.bin` tiene que ser un RomFS plano: una imagen IVFC no vale ([R] `runtime/romfs_build.c` L320);
  - también un volcado «plano», con los ficheros de código junto al `bin\` del RomFS;
  - se puede elegir una carpeta de más arriba: busca hasta 5 niveles;
  - un `.xci`, `.nsp`, `.nca`, `.nsz` o `.xcz` no vale: dice «Those are packed game files» y pide extraerlo ([R] `runtime/ui/launcher_lg.mm` L223–240);
  - el RomFS tiene que estar entero: con menos de 27 000 ficheros no lo acepta. Eevee 1.0.0 y 1.0.2 y Pikachu 1.0.0 tienen 27 818 ([R] `romfs_build.c` L23–24 y L312–342; issue #37).
- **Con la actualización 1.0.2:** `exefs` y `romfs` de la copia ya actualizada. La versión sale del `exefs` (ver «No comprobado»).
- **Ni claves ni DLC.** Al ir extraído, no pide `prod.keys` ni `title.keys`.
- **Un juego por carpeta.** Para tener los dos, el proyecto pide descomprimir el zip dos veces ([R] `docs/release-README.txt` L42–43). «Change folder...» cambia de juego en la misma carpeta, pero vuelve a compilar.
- **Después de prepararlo,** el juego solo usa su copia de `extracted\` ([R] `main.c` L172): la carpeta del jugador ya no hace falta, tampoco para recompilar tras una actualización (`gamesetup.c` L198–203).

## Preparación

- **No hay paso de preparación para el launcher.** La hace la pantalla de inicio del juego la primera vez que se abre ([R] `README.md` L69–79; `docs/release-README.txt` L27–34):
  1. «Select game folder...» abre el diálogo de carpetas de Windows ([R] `launcher_lg.mm` L251–252).
  2. Copia `exefs` a `extracted\exefs\`, y copia el `romfs.bin` o lo monta a partir de `romfs\` en `extracted\romfs.bin`. Luego lo comprueba (`gamesetup.c` L222–258).
  3. Compila el código del juego para la CPU del PC:
     - `lasgen\lasgen.exe` traduce a C los cuatro módulos (`main`, `sdk`, `subsdk0` y `subsdk1`);
     - `zig\zig.exe cc` compila ese C en paralelo y `lld-link` lo enlaza ([R] `runtime/gamebuild.c` L120–153, L301–330 y L442–494).
  4. Escribe `extracted\lasgame.dll` y `lasgame.dll.id` y borra lo intermedio (`gamebuild.c` L496–508). Sale «Pokémon: Let's Go, Eevee! - ready to play» y el botón Play ([R] `launcher_lg.mm` L215–221).
- **Barra de progreso, solo en su ventana** (`launcher_lg.mm` L199–213; `gamesetup.c` L172–182; `gamebuild.c` L426–444):
  - del 0 al 15 %, copiar y montar el RomFS; del 15 al 100 %, el código: el generador cuenta un 20 %, la compilación un 75 % y el enlace va desde el 95 %;
  - textos: «Looking for the game files...», «Copying the game files...», «Building the game data image...», «Reading the game code...», «Recompiling the game code...» y «Finishing...»;
  - no imprime líneas `progress <0..1> <texto>`, y lo demás va a `lasrecomp.log`. El launcher no puede seguirla.
- **Tiempo.**
  - La ventana dice de 10 a 30 minutos (`launcher_lg.mm` L211).
  - El proyecto midió 22 minutos con una CPU de 20 hilos (`docs/release-README.txt` L32–33), y «14 to 28 minutes with 20 compile jobs» (notas de la v0.7.6).
  - Usa tantas tareas como hilos tenga la CPU, sin pasar de los GB de RAM menos 2 (`gamesetup.c` L184–187).
- **Disco y memoria.** 5,7 GB en el pico y 4,6 GB después; 5,2 GB de RAM (`docs/release-README.txt` L22–23). Las cachés de Zig van dentro de `extracted\.gamebuild` y se borran al acabar (`gamebuild.c` L309–319 y L508).
- **Descargas.** Ninguna: el generador y el compilador vienen en el zip.
  - Solo «Make the 2x images», si el jugador lo pulsa, descarga waifu2x-ncnn-vulkan 20250915 (35 MB) de las releases de GitHub de nihui y comprueba su SHA-256 ([R] `runtime/ui2x.c` L1–4, L42–46 y L211–236; `launcher_lg.mm` L129–171).
- **Otros programas.**
  - `lasgen.exe` y `zig.exe` corren en un *job* de Windows y se cierran con el juego ([R] `runtime/platform/windows.c` L392–403).
  - La pantalla de inicio y el juego son el mismo proceso: Play arranca el juego dentro (`main.c` L181–205).
  - Solo si el rango de memoria del juego está ocupado, se vuelve a lanzar con la misma línea de órdenes y se cierra (`main.c` L40–56; `windows.c` L268–289). El launcher lo sigue igual, porque espera a que no quede ningún programa abierto de la carpeta ([L] `src/main/launcher.ts` L147–153).
- **Al actualizar.** Si la versión nueva cambia el id del código del juego, la pantalla de inicio lo recompila sola una vez, sin pedir la carpeta (`launcher_lg.mm` L512–518; `gamesetup.c` L198–203).
  - Ese id junta el del generador y el nivel de CPU: `v3` con AVX2, `v2` sin él ([R] `gamelib.c` L19–38; `Makefile` L106–114).
  - Según las notas de la v0.7.8, desde la 0.7.6 o la 0.7.7 no recompila; desde una anterior, sí.
- **`--play`** se salta la pantalla de inicio ([R] `main.c` L176). Sin código compilado, o con el de otra versión, el juego se para con un error fatal ([R] `gamelib.c` L88–115).
- **Variables de prueba.** `LARECOMP_SETUP_DIR=<carpeta>` empieza la preparación con esa carpeta, y `LARECOMP_LAUNCHER_AUTOPLAY=1` juega en cuanto está listo ([R] `launcher_lg.mm` L9–13, L489–494 y L537). Son para las pruebas del proyecto y abren la ventana igual: no sirven como paso de preparación.
- **Errores** (`launcher_lg.mm` L223–240):
  - no hay juego en esa carpeta;
  - son ficheros empaquetados;
  - no es Let's Go;
  - no se pudo copiar: pide unos 6 GB libres;
  - el código no compiló: pide unos 2 GB libres y el `lasrecomp.log`;
  - falta el compilador: pide volver a descargar la release;
  - el `romfs.bin` no se puede leer.

## Partidas

- **Carpeta de datos = carpeta del exe**, siempre ([R] `runtime/paths.h` L5–11; `runtime/paths.c` L81–123).
  - Por orden: `LARECOMP_DATA_ROOT`; el directorio de trabajo, si tiene `extracted\`; la carpeta del exe. No hay modo instalado ni portátil.
  - El launcher arranca el juego con `cwd` = carpeta del exe ([L] `launcher.ts` L281), así que todo cae en `{install}`.
  - Si no puede escribir ahí, lo dice en una ventana y se cierra con código 1. Pide no ponerlo en Program Files (`paths.c` L110–120; `docs/release-README.txt` L27).
  - El exe declara la página de códigos UTF-8, así que valen rutas con acentos ([R] `runtime/platform/windows.manifest` L7).
- **Partida de Eevee:** `{install}\save\save_0\savedata.bin`. **De Pikachu:** `{install}\save-pikachu\save_0\savedata.bin` ([R] `runtime/services/fs.c` L20, L694–707 y L716–721; `docs/PROGRESSO.md` L26; `CHANGELOG.md` L793). El registro del issue #63 lo confirma: `[fs] mounted host directory save-pikachu/save_0`.
  - La subcarpeta sale del tipo de partida que abre el juego (`save_<tipo>`). Si el juego abriera la tarjeta SD, iría a `save\sdcard\` (`fs.c` L714).
  - Escribe con `pwrite` directamente en el fichero, sin fichero temporal (`fs.c` L550–555).
  - `LARECOMP_SAVE_DIR` cambia la carpeta, para las pruebas; entonces Pikachu no usa la suya (`fs.c` L696–699).
- **Ajustes:** `{install}\larecomp.ini` ([R] `runtime/settings.c` L11–17).
- **Lo demás que escribe en `{install}`** ([R] `docs/release-README.txt` L45–46; `paths.c` L145–146; `.gitignore` L24–32):
  - `extracted\`: la copia del juego y el código compilado, unos 4,6 GB;
  - `mods\`;
  - `cache\`: `vk_pipelines.bin`, `spirv\`, `glsl.pak` y, con la interfaz a 2x, `ui2x.pak`, `waifu2x\` y `ui2x_work\`. El launcher ya deja fuera de las copias las carpetas `cache` ([L] `src/shared/savesync.ts` L45–48);
  - `lasrecomp.log` y `lasrecomp-prev.log`, solo si el juego se abre sin salida estándar (ver «Qué debe hacer el launcher»);
  - `NVIDIA Corporation\`, que crea el driver de NVIDIA en la carpeta de trabajo.
- **Los dos juegos en una carpeta.** Cada uno tiene la suya: cambiar de juego no borra las partidas del otro.
- **Qué copiar:** `save\`, `save-pikachu\` y `larecomp.ini`. Nada de `extracted\`, `mods\` ni `cache\`.

## Ajustes

- **Fichero:** `{install}\larecomp.ini`, `clave = valor` sin secciones, con un comentario `#` en la primera línea ([R] `settings.c` L254–314).
  - Lo lee una vez al arrancar. Acepta `clave=valor`, quita el CR de los ficheros con CRLF e ignora las claves que no conoce ([R] `settings.c` L62–68 y L223–246).
  - Lo reescribe entero, en su orden, al pulsar Play en la pantalla de inicio y al cerrar el menú F12. Las claves que no conoce desaparecen ([R] `launcher_lg.mm` L703–711; `runtime/ui/menu.mm` L72, L79 y L409).
  - La pantalla de inicio (páginas Game, Graphics, Image and sound, Controls y Mods) y el menú F12 dentro del juego cambian lo mismo ([R] `README.md` L36–48).
- **Claves** ([R] `settings.c` L19–60, por defecto; L64–148, lectura; L254–314, escritura; `runtime/settings.h`; `runtime/ui/settings_ui.mm` L511–656 y L685–824; `launcher_lg.mm` L480–484 y L648–682; `runtime/hle/bindings.c` L30–52 y L231–259):

  | Clave | Por defecto | Valores | Dónde |
  |---|---|---|---|
  | `fullscreen` | 0 | 0, 1 | Graphics («When the game starts») |
  | `render_height` | 0 | 0 (automática: la ventana), 720, 1080, 1440, 2160; acepta de 360 a 4320 | Graphics. Con FSR 3.1 no cuenta ([R] `runtime/nvn/output_scale.c` L84–90) |
  | `fps` | 30 | 30, 60, 120; otro valor es 30 | Graphics y F12. Solo el mundo: menús, Pokédex, combates y capturas a 30. Solo en las tres versiones conocidas ([R] `runtime/hle/fps60.c` L271–285) |
  | `aa` | `smaa` | `off`, `smaa`, `taa`, `fsr3` | Graphics y F12 |
  | `smaa` · `upscaler` | 1 · `bilinear` | claves viejas que escribe para versiones anteriores. `aa` va detrás y manda | — |
  | `fsr3_preset` | `quality` | `native` (1,0x), `quality` (1,5x), `balanced` (1,7x), `performance` (2,0x), `ultra` (3,0x) | F12, solo con FSR 3.1 |
  | `fsr3_sharpness` · `taa_sharpness` | 0.50 · 0.50 | de 0 a 1 | F12, deslizadores |
  | `frame_gen` | 0 | 0, `auto`, 2, 3, 4 | Graphics y F12 |
  | `fg_method` | `rerender` | `rerender`, `flow` | F12, Advanced |
  | `ssao_level` | 0 | de 0 a 4 (4 = Ultra, con sombras de contacto) | Graphics y F12 |
  | `gi_level` | 0 | de 0 a 3 | Graphics y F12 |
  | `shadow_filter` | `smooth` | `game`, `bilinear`, `smooth` | Graphics y F12 |
  | `show_fps` | 0 | 0, 1 | Graphics y F12 |
  | `ui2x` | 1 | 0, 1. Solo hace algo con `cache\ui2x.pak` | Graphics |
  | `volume` · `brightness` · `contrast` · `saturation` | 1.00 | de 0 a 2 · de 0,5 a 1,5 · de 0,5 a 1,5 · de 0 a 2 | Image and sound, deslizadores |
  | `mouse_sens` · `stick_deadzone` | 0.100 · 0.15 | número | Controls |
  | `pad_layout` | `nintendo` | `nintendo`, `xbox`, `swap_ab` | Game |
  | `bind_pad_*` · `bind_key_*` | — | solo las teclas y botones cambiados | Controls |
  | `wild_battle` · `skip_controller` | 0 · 0 | 0, 1. Solo en las tres versiones conocidas | Game |
  | `mod` | vacío | nombres de carpetas de `mods\` separados por `\|` | Mods |
  | `fx_custom` y sus parámetros | 0 | ver `settings_ui.mm` L728–806 | F12, Advanced |
  | `mv_objects` | 1 | 0, 1 | F12, Advanced |

  - Sin menú: `resolution` (`match`, `dynamic`, `75%`, `50%`, `25%` o `Nx`; `match` por defecto), `render_thread` (1), `vertex_read` (`auto`, `copy`, `direct`), `dpad_move` (0), `blur_quality` (1), `reverb` (1), `movie_audio` (1) y `game_lang` (vacío, que es `en-US`; una partida empezada sigue en su idioma, [R] `docs/HISTORICO.md` L170).
- **El filtrado anisotrópico 16x** no es un ajuste: va siempre ([R] `runtime/nvn/vulkan/textures.c` L1119–1134; `CHANGELOG.md` de la v0.1.0).
- **FSR 1** tampoco: solo se usa si falta `amd_fidelityfx_vk.dll` ([R] `settings.h` L14; `settings.c` L170–171).

## Mods

- **Formato:** carpetas LayeredFS como las de Atmosphere: `{install}\mods\<nombre>\romfs\...`, o cualquier carpeta con un `romfs\` hasta 4 niveles más abajo (`atmosphere\contents\<title id>\romfs\`...). Con packs para los dos juegos, busca primero el del juego preparado ([R] `runtime/mods.h` L1–8; `runtime/mods.c` L26–51).
- **Activos y orden:** `mod = <nombre>|<nombre>` en `larecomp.ini`. Si dos cambian el mismo fichero, gana el primero. Hasta 32 ([R] `mods.h` L17; `mods.c` L87–120).
- **Instalar en el juego:** página Mods, «Install a mod...», con el `.zip`, `.rar` o `.7z` tal como se bajó ([R] `README.md` L83–86; `launcher_lg.mm` L298–376).
  - Lo abre con el `tar.exe` de Windows en `mods\.install` y copia su `romfs\` a `mods\<nombre del fichero>\romfs` ([R] `mods.c` L173–220).
  - El mod nuevo queda activo y el primero. También ve los que se copian a mano, al volver a su ventana (`launcher_lg.mm` L520–528).
- **No valen** los mods de código: `exefs`, parches IPS ni trucos ([R] `README.md` L85).
- **Idioma:** un mod que cambia los textos de un solo idioma (`romfs\bin\message\<idioma>\`) hace que el juego pida ese idioma ([R] `mods.c` L122–151).
  - La traducción PT-BR de Pokémon Switch Brasil cambia los textos de inglés y español: en una partida nueva se elige English o Español ([R] `docs/release-README.txt` L55–59).
- **Ficheros grandes:** desde la v0.7.7, un fichero que no cabe en la memoria que el juego reserva se lee en una reserva de 256 MB (issue #55; [R] `CHANGELOG.md` L17–20).
- **Comunidad:** GameBanana, juego «Pokémon Let's Go!» (id 6773). Allí están, por ejemplo, «Modern Pokemon Sprites» (734245) y «PlayStation Buttons» (496128), del autor del issue #55. Valen los que solo traen `romfs`.

## Logros

- El juego no tiene: no hay nada en el código ni en los docs (búsqueda de `achievement` y `trophy`). El PR #60 propone Recomp Achievements como mejora; no está hecho.
- **Los pone el launcher: 21**, en español, con la lista `letsgo` del catálogo: historia 9 y Pokédex 12. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `save\save_0\savedata.bin` y, si está, `save-pikachu\save_0\savedata.bin`, que solo se leen (`src/main/savereaders/pokemon.ts`, `letsgo`): las medallas, las técnicas de tu compañero, el Hall de la Fama, los títulos de maestro de cada Pokémon y la Pokédex. Cuentan las dos partidas, la de Pikachu y la de Eevee.
  - Antes comprueba la suma de control de cada bloque que lee.
  - El formato, de [PKHeX](https://github.com/kwsch/PKHeX) (`SAV7b.cs`, `EventWork7b.cs` y `Zukan7b.cs`): los datos, no su código.
- **Comprobado con partidas de verdad** de la consola, también con la historia terminada, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`). En ninguna se ha vencido a Rojo: dónde está esa marca lo dice [PKHeX](https://github.com/kwsch/PKHeX) (`flags_gg_en.txt`).

## Extras

- **Menú F12** dentro del juego, con los mismos ajustes al momento. Con mando: − y + a la vez, y luego Settings ([R] `README.md` L46; `docs/release-README.txt` L63–65). `LARECOMP_MENU_KEY` cambia la tecla, porque Steam usa F12 para las capturas ([R] `runtime/ui/menu.mm` L5–6).
- **La pantalla de inicio se maneja con el mando** ([R] `launcher_lg.mm` L471), pero elegir la carpeta del juego o un mod abre el diálogo de Windows.
- **Interfaz a 2x** («Make the 2x images»): tarda unos minutos y ocupa cerca de 1 GB en `cache\` ([R] `launcher_lg.mm` L129–171). No funciona en alguna AMD integrada (#30).
- **Combates salvajes** (experimental) y **saltar la pantalla de mandos**. La pantalla de inicio sale en inglés o en portugués, según Windows (`LARECOMP_LANG`).
- **No hay** funciones en línea, Poké Ball Plus ni segundo jugador ([R] `README.md` L94).
- **Regalo misterioso:** sin conexión, la pantalla «Conectando...» no tiene salida y hay que cerrar el juego ([R] `CHANGELOG.md` L781–782; issue #79).
- **Port de Android** de CowKillers (`letsgo-recomp-android`): el autor dice que no es suyo (#58). No se ha inspeccionado.
- **Fork «Let's Go Online!»** (#42), que anuncia regalo misterioso nativo, guardado atómico y servicios en línea. No se ha inspeccionado.
- **PR #60** (abierto, de Xarishark, 2026-11-11):
  - añade `recomplauncher.json` y los argumentos `--game=<carpeta>` y `--prepare`, que prepara sin ventana, imprime `progress` y sale con 0 cuando está listo ([PR60], descripción);
  - su manifiesto usa las mismas claves y valores que la entrada de abajo;
  - si se fusiona, el manifiesto del zip mandará.
- **Issue #81** (2026-12-09): el equipo de RecompLauncher (recomplauncher.com) pide al proyecto un `recomplauncher.json`. Sin respuesta.
- **No está firmado:** al abrirlo a mano, SmartScreen avisa ([R] `docs/release-README.txt` L28–29).

## Requisitos

- Windows 10 u 11 de 64 bits ([R] `README.md` L52–58).
- CPU x86-64 con SSE4.2 (Intel Nehalem o AMD Bulldozer, o posteriores). Mejor con AVX2: sin él, el código se compila para CPU antiguas y va más lento. Lo comprueba al arrancar ([R] `windows.c` L180–188).
- GPU con Vulkan 1.3: se salta las que dicen menos (`docs/release-README.txt` L21). El zip no trae `vulkan-1.dll`: usa el que instala el driver ([R] `Makefile` L202–203).
- RAM: hasta 3,8 GB jugando y 5,2 GB al prepararlo (`docs/release-README.txt` L22).
- Disco: unos 6 GB libres (L23).
- Gráficas integradas: desde la v0.7.7, la memoria que el juego comparte con la GPU se queda 1,5 GB por debajo de la que tiene la GPU, y nunca baja de 2 GB (#59 y #63; [R] `CHANGELOG.md` L14–16). Siguen abiertos varios issues de Intel (ver abajo).
- Solo Windows: no hay release de Linux ni de macOS (#3, #27, #46 y #73; PR #39 y #71).

## Enlaces

- No tiene web, Discord ni wiki: la wiki está activada pero vacía.
- Cómo se juega: https://github.com/raulzrrs/letsgo-recomp#how-to-play
- Problemas conocidos: https://github.com/raulzrrs/letsgo-recomp#known-issues
- Mods en GameBanana: https://gamebanana.com/games/6773
- Vídeo de presentación: https://youtu.be/mGk-wBu1wCk ([R] `README.md` L22)

## Issues abiertos que afectan a jugar (44 abiertos y 5 PR)

- **El autor:**
  - hasta la v0.7.8 contestó casi todos los fallos y sacó los arreglos en días: los del 31 de octubre (#49 a #53), en la v0.7.6, el 1 de noviembre;
  - desde el 2026-11-21 no ha contestado ningún issue ni PR, ni ha subido código: #77, #80 y #81 siguen sin respuesta;
  - de los 44 abiertos ha contestado 25. Muchos siguen abiertos a la espera de que quien lo contó confirme el arreglo.
- Los marcados «desde RecompLauncher» venían de ese otro launcher.
- **Se congela o se cierra tras un rato:**
  - #21, #33, #35 y #51: se congela, a veces con la música sonando. El autor lo dio por arreglado en la v0.7.6 (unas tablas que se llenaban) y pide el registro si vuelve ([R] `CHANGELOG.md` L26–27). Sin confirmar.
  - #24: la GPU se cuelga en un combate (con Wrap) en NVIDIA. La v0.7.6 trae un parche de la comunidad ([R] `CHANGELOG.md` L31). Sin confirmar.
  - #56: `VK_ERROR_DEVICE_LOST` («sr failed: -4», `exec.c:313`) a los 1–3 minutos, con Pikachu en la v0.7.6, desde RecompLauncher. Otro jugador adjuntó un registro parecido.
  - #63: cierre con código 3 por falta de memoria en una GPU integrada (`sr failed: -2`), desde RecompLauncher. La v0.7.7 limita esa memoria. En #59, ya cerrado, lo arregló en una Intel UHD 620.
- **No arranca o se cierra al empezar:**
  - #80 (2026-12-06): código -1073741511 (0xC0000139, «una DLL que necesita es demasiado antigua») nada más abrir la v0.7.8, desde RecompLauncher. Sin respuesta.
  - #77 (2026-12-03): se cierra en el primer fotograma con una Intel UHD de Jasper Lake (v0.7.8), dentro de `igvk64.dll`. El registro avisa de que la GPU no tiene `shaderInt64`. Sin respuesta.
  - #64: lo mismo en una Intel UHD 620 con un driver de 2022, desde RecompLauncher. El autor pide actualizar el driver.
  - #43: sin Vulkan 1.3 no funciona.
  - #31: un `romfs.bin` ilegible cerraba el juego. Desde la v0.7.3 lo detecta la preparación.
- **Al poner el nombre:** #52 (Ryzen 3 5300U) y #53. La v0.7.6 cambió cuándo se prepara la letra de esa pantalla. Sin confirmar.
- **Rendimiento:** #20, bajan los fps en Ciudad Verde (con una RX 7600). El autor midió que el límite era la CPU, el hilo que traduce los comandos gráficos, y lo mejoró en la v0.6.0.
- **Textos en blanco:** #49 (Intel UHD) y #50 (Pikachu, RTX 3050). Desde la v0.7.6, si el driver no acepta toda la memoria, comparte menos; con menos de unos 1,7 GB sigue sin texto ([R] `CHANGELOG.md` L28–30).
- **Menú F12 durante una cinemática:** #28, se cerraba. El autor no pudo repetirlo.
- **Preparación:** #54, la compilación falló en la v0.7.6 y se arregló con más espacio libre. Desde la v0.7.7, el registro guarda el error entero.
- **Interfaz a 2x:** #30, no funciona en una AMD integrada. Desde la v0.7.6 se para y lo dice; el juego va igual sin ella.
- **Mods:** #55, los sprites grandes cerraban el juego (arreglado en la v0.7.7). El autor del mod dice que ahora se ven pixelados. Sin respuesta.
- **Regalo misterioso:** #79, la pantalla «Conectando...» no deja volver.
- **Combates salvajes:** #67, cambiaban el shiny y el tamaño del Pokémon. Arreglado en la v0.7.8 ([R] `CHANGELOG.md` L5–8), pero sigue abierto.
- **Peticiones:** #74, saltar la pantalla de inicio; #75, intercambio local; #69, dos jugadores, vibración y movimiento; #62, FSR 4, DLSS y XeSS; #36, cámara; #38, avance rápido; #40, el stick va como una cruceta; Linux (#3, #27, #46 y #73) y UWP (#2).
- **Ajeno a este port:** #58, del port de Android de terceros.
- **PR abiertos:** #60 (soporte de RecompLauncher), #70 (ventana de inicio redimensionable y «Add to Steam»), #39 y #71 (Linux) y #41 (Android).

## Antivirus

- **VirusTotal** (2026-12-10, buscado por el SHA-256 de GitHub, sin subir ni descargar nada): 0 de 60 antivirus marcan `LetsGoRecomp-0.7.8-windows.zip`; el último análisis era del día anterior. https://www.virustotal.com/gui/file/1ec3395689822e1f6c089c14fb3bac25879e18c785d6ee05843cadc5a3085a09
- **Issues:** ninguno, abierto o cerrado, habla de virus, antivirus, Defender, troyanos, SmartScreen, Smart App Control, malware, VirusTotal ni cuarentena, tampoco en los comentarios. Búsqueda de GitHub del 2026-12-10, también en portugués («vírus», «antivírus», «quarentena»).
- **El propio proyecto avisa** en el `README.txt` del zip:
  - el exe no está firmado y SmartScreen dice «Windows protected your PC» (L28–29);
  - el error «The game code builder is missing» puede venir de que el antivirus haya puesto en cuarentena `lasgen\lasgen.exe`, «a PyInstaller program, sometimes flagged by mistake» (L75–76);
  - no dice qué antivirus ni qué versión.
- **Sin aviso:** no hay ninguna detección concreta, y VirusTotal sale limpio. El README del zip dice que un antivirus puede poner `lasgen.exe` en cuarentena, pero no dice cuál ni cuándo: no hay un hecho que se pueda comprobar para el motivo. Si alguno lo marca, lleva aviso, aunque el proyecto lo llame error.

## Qué debe hacer el launcher

1. **Entrada del catálogo** (`catalog/catalog.json`):
   ```json
   {
     "id": "letsgo-recomp",
     "name": "Pokémon: Let's Go, Pikachu! y Eevee!",
     "project": "Let's Go Recomp",
     "repo": "raulzrrs/letsgo-recomp",
     "console": "switch",
     "description": "Pokémon: Let's Go, Pikachu! y Let's Go, Eevee! de Switch recompilados como programa nativo de Windows a partir de tu copia: hasta 4K, SMAA, TAA o FSR 3.1, 60 fps en el mundo (experimental) y mods de traducciones y texturas.",
     "requires": "Tu Pokémon: Let's Go, Eevee! o Let's Go, Pikachu! de Switch, de cualquier región, extraído en sus carpetas exefs y romfs (los .xci y .nsp hay que extraerlos antes). Con la 1.0.0 de los dos y la 1.0.2 de Eevee van todas las opciones; con otras versiones no hay 60 fps, combates salvajes ni saltar la pantalla de mandos. El juego te pide la carpeta la primera vez y recompila su código para tu PC (de 10 a 30 minutos). Un juego por instalación. Procesador con SSE4.2 (mejor con AVX2), gráfica con Vulkan 1.3, unos 4 GB de RAM (5,2 al prepararlo) y unos 6 GB libres.",
     "tags": ["Hasta 4K", "60 fps experimental", "FSR 3.1", "Mods"],
     "asset": "^LetsGoRecomp-[0-9.]+-windows(-x64)?\\.zip$",
     "exe": ["LetsGoRecomp.exe"],
     "saves": ["{install}/save", "{install}/save-pikachu", "{install}/larecomp.ini"],
     "links": [
       { "label": "Cómo se juega", "url": "https://github.com/raulzrrs/letsgo-recomp#how-to-play" },
       { "label": "Problemas conocidos", "url": "https://github.com/raulzrrs/letsgo-recomp#known-issues" },
       { "label": "Mods en GameBanana", "url": "https://gamebanana.com/games/6773" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-letsgo-recomp-cover-2e2f9d59.jpg",
       "hero": "https://recomplauncher.com/media/pc-letsgo-recomp-hero_web-b7fc64df.jpg",
       "logo": "https://recomplauncher.com/media/pc-letsgo-recomp-logo-1adfffd4.png",
       "icon": "https://recomplauncher.com/media/pc-letsgo-recomp-icon-15f8079f.png"
     },
     "manifest": {
       "folders": {
         "saves": [{ "path": "{install}/save-pikachu", "if": "{install}/save-pikachu" }, { "path": "{install}/save" }],
         "mods": "{install}/mods",
         "game": "{install}/extracted"
       },
       "config": [{ "id": "main", "format": "ini", "file": "{install}/larecomp.ini" }],
       "exit_codes": {
         "3": "El juego se cerró por un error. Para contarlo al proyecto, ábrelo con LetsGoRecomp.exe desde su carpeta, repite lo que hiciste y adjunta en un issue el lasrecomp.log que deja allí."
       },
       "settings": [
         {
           "id": "render_height",
           "label": "Resolución interna",
           "group": "Gráficos",
           "help": "Automática es la de la ventana. Con FSR 3.1 no cuenta: manda su modo.",
           "defaults": { "render_height": "0" },
           "choices": [
             { "label": "Automática", "set": { "render_height": "0" } },
             { "label": "720p", "set": { "render_height": "720" } },
             { "label": "1080p", "set": { "render_height": "1080" } },
             { "label": "1440p", "set": { "render_height": "1440" } },
             { "label": "4K", "set": { "render_height": "2160" } }
           ]
         },
         {
           "id": "fullscreen",
           "label": "Pantalla completa",
           "group": "Gráficos",
           "defaults": { "fullscreen": "0" },
           "choices": [
             { "label": "No", "set": { "fullscreen": "0" } },
             { "label": "Sí", "set": { "fullscreen": "1" } }
           ]
         },
         {
           "id": "aa",
           "label": "Antialiasing",
           "group": "Gráficos",
           "help": "SMAA es ligero. TAA y FSR 3.1 son más estables; FSR 3.1 además dibuja a menos resolución y la amplía.",
           "defaults": { "aa": "smaa" },
           "choices": [
             { "label": "No", "set": { "aa": "off" } },
             { "label": "SMAA", "set": { "aa": "smaa" } },
             { "label": "TAA", "set": { "aa": "taa" } },
             { "label": "FSR 3.1", "set": { "aa": "fsr3" } }
           ]
         },
         {
           "id": "fsr3_preset",
           "label": "Modo de FSR 3.1",
           "group": "Gráficos",
           "help": "Cuánto más pequeña que la ventana se dibuja la escena antes de ampliarla: cuanto más, más rápido y menos nítido.",
           "when": { "aa": "fsr3" },
           "defaults": { "fsr3_preset": "quality" },
           "choices": [
             { "label": "Nativo (1,0x)", "set": { "fsr3_preset": "native" } },
             { "label": "Calidad (1,5x)", "set": { "fsr3_preset": "quality" } },
             { "label": "Equilibrado (1,7x)", "set": { "fsr3_preset": "balanced" } },
             { "label": "Rendimiento (2,0x)", "set": { "fsr3_preset": "performance" } },
             { "label": "Ultrarrendimiento (3,0x)", "set": { "fsr3_preset": "ultra" } }
           ]
         },
         {
           "id": "fps",
           "label": "Fotogramas por segundo",
           "group": "Gráficos",
           "help": "Experimental, y solo en el mundo: menús, Pokédex, combates y capturas siguen a 30. Solo con Eevee 1.0.0 o 1.0.2 y Pikachu 1.0.0; con otras versiones se queda en 30.",
           "defaults": { "fps": "30" },
           "choices": [
             { "label": "30, como la consola", "set": { "fps": "30" } },
             { "label": "60", "set": { "fps": "60" } },
             { "label": "120", "set": { "fps": "120" } }
           ]
         },
         {
           "id": "frame_gen",
           "label": "Generación de fotogramas",
           "group": "Gráficos",
           "help": "Imágenes intermedias del mundo, en cualquier gráfica (60 fps con 2x son 120); la ventana muestra el juego un fotograma más tarde. Automática pone tantas como deje la frecuencia de tu pantalla (60 fps a 240 Hz: 4x). Experimental.",
           "defaults": { "frame_gen": "0" },
           "choices": [
             { "label": "No", "set": { "frame_gen": "0" } },
             { "label": "Automática", "set": { "frame_gen": "auto" } },
             { "label": "2x", "set": { "frame_gen": "2" } },
             { "label": "3x", "set": { "frame_gen": "3" } },
             { "label": "4x", "set": { "frame_gen": "4" } }
           ]
         },
         {
           "id": "ssao_level",
           "label": "Oclusión ambiental (SSAO)",
           "group": "Gráficos",
           "help": "Sombras suaves en las esquinas y donde se juntan los objetos. Ultra añade sombras de contacto donde tocan el suelo.",
           "defaults": { "ssao_level": "0" },
           "choices": [
             { "label": "No", "set": { "ssao_level": "0" } },
             { "label": "Baja", "set": { "ssao_level": "1" } },
             { "label": "Media", "set": { "ssao_level": "2" } },
             { "label": "Alta", "set": { "ssao_level": "3" } },
             { "label": "Ultra", "set": { "ssao_level": "4" } }
           ]
         },
         {
           "id": "gi_level",
           "label": "Luz indirecta (GI)",
           "group": "Gráficos",
           "help": "La luz que rebota en las superficies cercanas: su color en el suelo y las paredes de alrededor.",
           "defaults": { "gi_level": "0" },
           "choices": [
             { "label": "No", "set": { "gi_level": "0" } },
             { "label": "Baja", "set": { "gi_level": "1" } },
             { "label": "Media", "set": { "gi_level": "2" } },
             { "label": "Alta", "set": { "gi_level": "3" } }
           ]
         },
         {
           "id": "shadow_filter",
           "label": "Bordes de las sombras",
           "group": "Gráficos",
           "advanced": true,
           "defaults": { "shadow_filter": "smooth" },
           "choices": [
             { "label": "Como el juego", "set": { "shadow_filter": "game" } },
             { "label": "Bilineal", "set": { "shadow_filter": "bilinear" } },
             { "label": "Suaves", "set": { "shadow_filter": "smooth" } }
           ]
         },
         {
           "id": "show_fps",
           "label": "Mostrar los fps",
           "group": "Gráficos",
           "defaults": { "show_fps": "0" },
           "choices": [
             { "label": "No", "set": { "show_fps": "0" } },
             { "label": "Sí", "set": { "show_fps": "1" } }
           ]
         },
         {
           "id": "wild_battle",
           "label": "Combates salvajes (experimental)",
           "group": "Juego",
           "help": "Tocar un Pokémon salvaje empieza un combate clásico en vez de ir directo a la captura; su botón CATCH lanza una Poké Ball. Aún no reparte la experiencia. Solo con Eevee 1.0.0 o 1.0.2 y Pikachu 1.0.0.",
           "defaults": { "wild_battle": "0" },
           "choices": [
             { "label": "No", "set": { "wild_battle": "0" } },
             { "label": "Sí", "set": { "wild_battle": "1" } }
           ]
         },
         {
           "id": "skip_controller",
           "label": "Saltar la pantalla de mandos",
           "group": "Juego",
           "help": "Empieza en el logo de Game Freak, con tu mando ya elegido. Solo con Eevee 1.0.0 o 1.0.2 y Pikachu 1.0.0.",
           "defaults": { "skip_controller": "0" },
           "choices": [
             { "label": "No", "set": { "skip_controller": "0" } },
             { "label": "Sí", "set": { "skip_controller": "1" } }
           ]
         },
         {
           "id": "pad_layout",
           "label": "Botones del mando",
           "group": "Controles",
           "help": "Nintendo: A a la derecha y B abajo. Xbox: A abajo y B a la derecha, como dicen las letras de su mando. La tercera solo cambia A y B, para mods de botones hechos así.",
           "defaults": { "pad_layout": "nintendo" },
           "choices": [
             { "label": "Nintendo", "set": { "pad_layout": "nintendo" } },
             { "label": "Xbox", "set": { "pad_layout": "xbox" } },
             { "label": "Nintendo con A y B cambiados", "set": { "pad_layout": "swap_ab" } }
           ]
         }
       ]
     }
   }
   ```
   - **Sin `prepare` ni `inputs`.** La preparación es la de la ventana del juego, con su barra, y no se puede hacer fuera (ver «Preparación»). «Jugar» abre la pantalla de inicio: la primera vez, el jugador elige ahí su carpeta.
   - **Sin `--play`.** La pantalla de inicio es la que recompila sola tras una actualización.
   - **`saves`:** no cambiar las posiciones después: las copias van por posición. Si `save-pikachu` no existe, no aporta nada ([L] `src/main/saves.ts` L66 y L75–80). No usar `{install}` entero ni `{install}/*.ini`: cogería `extracted\` (4,6 GB) o la marca `.recomp-launcher.json`.
   - **Ajustes:** el launcher los escribe antes de abrirlo ([L] `launcher.ts` L279) y el juego los lee al arrancar. Al pulsar Play o cerrar F12, reescribe el fichero entero con lo que tiene, que incluye lo del launcher. `fsr3_preset` sale apagado si `aa` no es `fsr3` ([L] `src/main/config.ts` L220–228).
   - **`exit_codes`:** un error fatal acaba en `abort()`, y los issues #56 y #63 lo cuentan como código 3 ([R] `runtime/dispatch.c` L257–271; `windows.c` L223–228).
   - **Sin `releaseTag`:** una sola serie de etiquetas `vX.Y.Z` (ver la cabecera).
   - **`accent`:** el catálogo público no lo da. Se puede poner uno a mano o dejarlo sin él, como Banjo.
2. **Guardar el registro del juego** (código nuevo, ver «Falta»). El launcher abre los juegos con `spawn` y `stdio: 'ignore'` ([L] `launcher.ts` L74–78 y L281), y entonces Node le da al juego una salida de errores que va a NUL: libuv abre `NUL` para las tres primeras. El juego solo escribe `lasrecomp.log` y solo enseña su ventana de error si no tiene ninguna ([R] `windows.c` L151–178 y L190–221). Así, un error fatal cierra el juego sin decir nada, y el proyecto pide ese registro en cada informe ([R] `CONTRIBUTING.md` L24; `README.md` L96–97).
3. **Vigilar el PR #60.** Si se fusiona, el zip traerá `recomplauncher.json` con `prepare` (`--prepare --game={input:game}`, que imprime `progress`). Entonces hay que revisar esta entrada: el manifiesto del zip manda.

## Qué hace ya el launcher y qué falta

Con la entrada de arriba, sin código nuevo:

- **Instalar y actualizar** desde las releases, con el SHA-256 que publica GitHub.
  - La expresión elige el zip sin distinguir mayúsculas ([L] `src/main/assetpick.ts` L71–77).
  - Quita la carpeta raíz `LetsGoRecomp\` ([L] `src/main/archive.ts` L104–112).
  - Al actualizar, pone los ficheros nuevos encima y deja el resto ([L] `archive.ts` L128–147). El zip no trae `extracted\`, `save\`, `save-pikachu\`, `mods\`, `cache\` ni `larecomp.ini`, así que no se tocan.
- **Jugar:** abre `LetsGoRecomp.exe` con `cwd` = `{install}`, y sale su pantalla de inicio. No hay preparación, así que sale «Jugar» desde el principio.
- **Copias y nube** de `save\`, `save-pikachu\` y `larecomp.ini`.
- **Ajustes:** resolución, pantalla completa, antialiasing, modo de FSR 3.1, fps, generación de fotogramas, SSAO, GI, bordes de las sombras, mostrar los fps, combates salvajes, saltar la pantalla de mandos y botones del mando, escritos en `larecomp.ini`.
- **Carpetas:** partidas (la de Pikachu si existe), mods y datos del juego.
- **Aviso** si se cierra con código 3.
- **Logros**, con la lista del launcher y lo que dicen las partidas (ver «Logros»). **Sin pestaña Mods:** es solo para Modtopia.

Falta:

- **Guardar el registro del juego** (prioridad alta).
  - Por ejemplo, con un campo del manifiesto (`start.log: "{install}/lasrecomp.log"`): el launcher pasaría ahí stdout y stderr, movería el anterior a `lasrecomp-prev.log` y, si se cierra con error, enseñaría la última línea `FATAL:`.
  - Motivo: hoy el fallo es mudo y el jugador no tiene nada que adjuntar. Mientras tanto, el mensaje del código 3 explica cómo sacarlo.
- **Probarlo en una copia aislada** (prioridad alta, paso 6 de la regla):
  - instalar y ver «Jugar» sin preparación;
  - que los ajustes quedan en `larecomp.ini`;
  - las copias, con `save-pikachu` sin crear;
  - y si aparece `lasrecomp.log` al abrirlo desde el launcher.
- **Revisar la entrada si se fusiona el PR #60** (prioridad media). Con `--prepare`, la preparación iría en el launcher con su barra, y `--game=` evitaría el diálogo de carpetas de Windows.
- **Los dos juegos** (prioridad media). Una entrada da una instalación, y una carpeta tiene un solo juego. Para jugar a Eevee y a Pikachu hacen falta dos carpetas, y el launcher no lo ofrece. Cambiar de juego en la misma recompila cada vez (de 10 a 30 minutos).
  - Motivo: el proyecto lo pide así ([R] `docs/release-README.txt` L42–43). Hay que decidir si va una segunda entrada o varias instalaciones por entrada.
- **Mods de GameBanana** (prioridad baja). Habría que:
  - listar los del juego 6773 y descargarlos;
  - buscar su `romfs\` y ponerlo en `mods\<nombre>\romfs`;
  - añadirlo al principio de `mod`.

  Motivo: el juego ya los instala él mismo desde su página Mods con el fichero descargado, y la pestaña Mods del launcher es solo para Modtopia.
- **Deslizadores** (prioridad baja): volumen, brillo, contraste, saturación, nitidez de FSR 3.1 y de TAA, zona muerta y sensibilidad del ratón son números en `larecomp.ini`, y el launcher aún no enseña deslizadores ([L] `config.ts` L205).
- **Saltar la pantalla de inicio** (prioridad baja; lo pide el issue #74), con `--play` como ajuste de argumentos.
  - Motivo para esperar: tras una actualización que cambia el código, `--play` se para con un error fatal en vez de recompilar, y desde el launcher ese error no se ve.
- **Big picture** (prioridad baja): la pantalla de inicio va con el mando, pero el diálogo de carpetas de Windows no. Solo pasa en la primera preparación y al instalar un mod.

## Prueba en una copia aislada (paso 6)

**Hecha (2026-12-10).** Se instaló la v0.7.8 en una carpeta de prueba, sin abrir el juego.
- Sus 24 ficheros quedan en la raíz.
- La entrada hace de manifiesto entero: los 13 ajustes salen con sus valores por defecto y las tres rutas de partidas.
- No tiene «Preparar de nuevo».

## No comprobado

- No se ha abierto el juego ni descargado el zip. La lista de ficheros sale de la inspección por rangos.
- Que, abierto desde el launcher, el juego no escriba `lasrecomp.log` ni enseñe su ventana de error. Se deduce de `windows.c` L158 y de cómo Node abre los programas con `stdio: 'ignore'` (con NUL). Hay que mirarlo en el paso 6.
- Que el código de salida tras un error fatal sea 3 también con este launcher: lo cuentan los issues #56 y #63, que venían de otro.
- Con la 1.0.2: que la versión se lea bien de un `exefs` actualizado y que su `romfs` pase la comprobación de 27 000 ficheros. El código dice que Eevee 1.0.2 tiene 27 818.
- Que una partida de consola o de emulador (`savedata.bin`) valga tal cual. Es el fichero que escribe el juego, pero el proyecto no lo dice.
- Que el juego abra la tarjeta SD (`save\sdcard\`).
- La causa de #80 (0xC0000139). El zip no trae `vulkan-1.dll` y usa el del sistema: un cargador de Vulkan antiguo encajaría, pero nadie lo ha confirmado.
- Si SmartScreen avisa al abrirlo desde el launcher. Depende de si lo descargado lleva la marca de Internet.
- Cómo va de verdad: no se ha jugado.

## Linux

- Inspeccionado para Linux: 2026-12-18 · Release mirada: `v0.7.8` (2026-11-21) · Modo: **proton** (no hay versión para Linux).
- Fuentes abreviadas: **[R]** raulzrrs/letsgo-recomp en `v0.7.8` (`47e3000`); **[PR39]** el PR #39 en `49a2be3` y **[PR71]** el PR #71 en `bce8911`, los dos abiertos; **[L]** este launcher. «L…» son líneas.

### Fichero

- Ninguna de las 23 releases trae nada para Linux: solo el zip de Windows (`node scripts/inspect-repo.mjs raulzrrs/letsgo-recomp --linux`). El launcher instala ese zip y lo abre con Proton.
- Las releases se hacen a mano con `make dist`, que solo arma el zip de Windows ([R] `Makefile` L197–234). No hay CI (`.github/`).
- `mode: "proton"` lo mantiene así aunque un día salga un fichero de Linux, hasta volver a inspeccionarlo (ver «Falta»).

### Qué trae y qué se abre

- **Lo mismo que en Windows:** `LetsGoRecomp.exe` (el `exe` de la entrada), abierto con `proton waitforexitandrun` en un prefijo propio, `~/.local/share/recomp-launcher/proton/letsgo-recomp` ([L] `src/main/platform.ts` L59–61; `src/main/platformcore.ts` L278–304).
- **El código trae la parte de Linux de LAS Recomp** (`runtime/platform/linux.c`), sin probar: «The Linux branch is LAS Recomp's, kept but untested here» ([R] `Makefile` L2–3 y L12–25). El README solo nombra Windows 10 y 11 ([R] `README.md` L54).
- **Versiones de Linux de otros, sin release:**
  - PR #39 (2026-10-26): cuatro arreglos para compilarlo en Linux. Su autor jugó a Eevee y a Pikachu en una Steam Deck, a 28–30 fps en el mundo ([PR39], descripción).
  - PR #71 (2026-11-25): binario de Linux y `make appimage`, probado en Fedora 45 con RADV. Guarda en `$XDG_DATA_HOME/lasrecomp`, y FSR 3.1 se queda en Windows. Su AppImage lleva dentro `lasgame.so`, el código del juego compilado con la copia de quien lo arma ([PR71], descripción).
  - PR #18 (2026-10-21): un AppImage y su CI. Se cerró sin fusionar el 2026-10-23.
  - Un fork con versión nativa, que va en Bazzite (#46: `git.kdb424.xyz/kdb424/letsgo-recomp`). No se ha inspeccionado.
- El autor no ha contestado a ninguno de esos PR, y no sube nada desde el 2026-11-21 (ver «Issues abiertos»).

### Preparación

- **Con Proton falla al compilar.** La pantalla de inicio compila el código del juego con el `zig.exe` del zip ([R] `runtime/gamebuild.c` L120–153 y L309–318). Con Wine, zig falla en el primer fichero, en un segundo («checking cache failed: manifest_create Unexpected»), y la pantalla dice «the game code didn't compile» (L412–416).
  - Lo cuentan #27 (2026-10-23, con Wine o Proton; y otra vez el 2026-12-07, en una Steam Deck con Proton 11.0 y la v0.7.8) y #65 (2026-11-18, con Proton, «through recomp launcher», parado en el 15 %; su registro, de la v0.7.7, da el mismo error). Quien abrió #65 lo cerró el mismo día: le fue con la versión nativa del PR #39.
  - Es zig, que con Wine no puede bloquear el fichero de su caché. Pasa igual en Savage Wind (Revivedx/SavageWindRecomp#366, con Wine 11.0) y en Mario Kart World Recomp, donde cambiar la carpeta de la caché no lo arregla (adriadam10/mkw-recomp#738).
  - Mario Kart World Recomp lo arregló compilando con su propio `clang.exe` cuando zig falla solo por la caché (#738). Let's Go no tiene ese arreglo.
- **Un apaño a mano** (#27, 2026-12-07): `LARECOMP_CC` cambia zig por otro compilador ([R] `gamebuild.c` L128–130).
  - Con el clang de llvm-mingw, descargado aparte, y `LARECOMP_CC="Z:/…/x86_64-w64-mingw32-clang.exe" %command%` en las opciones de Steam, compiló 919 de 921 ficheros. Los dos que faltaban y el enlace los hizo a mano, y luego el juego fue bien con GE-Proton11-16, a 30 fps.
  - El launcher no tiene dónde poner una variable para un juego: le pasa el entorno con que se abrió él ([L] `src/main/launcher.ts` L60–63 y L274–278). No se ha probado si así llegaría al juego a través de Proton.
- **Elegir la carpeta:** el diálogo de Windows sale con el de Wine, y las carpetas de Linux están en la unidad `Z:`. #73 (2026-11-30) cuenta que con Proton «claims to not be able to read the game dump», sin registro ni respuesta del autor.
- Lo demás, como en Windows (ver «Preparación»): la copia va a `{install}/extracted` y pide unos 6 GB libres.

### Partidas

- **Con Proton guarda donde en Windows,** en la carpeta del exe: `{install}` ([R] `runtime/paths.c` L81–98). El registro de #27 lo confirma: `[paths] data: Z:\home\USER\LetsGoRecomp`.
- Son los mismos ficheros en la misma carpeta, así que las `saves` del PC valen tal cual, sin `linux.saves`: una copia del PC se restaura en Linux, y al revés.

  | index | PC | Linux (Proton) | kind |
  |---|---|---|---|
  | 0 | `{install}/save` | `{install}/save` | dir |
  | 1 | `{install}/save-pikachu` | `{install}/save-pikachu` | dir |
  | 2 | `{install}/larecomp.ini` | `{install}/larecomp.ini` | file |

### Ajustes, mods y logros

- **Ajustes:** `{install}/larecomp.ini`, el mismo fichero con las mismas claves. Los de la entrada valen igual.
- **Mods:** `{install}/mods` y el orden de `mod =` van igual.
  - «Install a mod...» abre el fichero con `%SystemRoot%\System32\tar.exe` ([R] `runtime/mods.c` L191–200), y «Make the 2x images» descarga con `curl.exe` y abre con `tar.exe` ([R] `runtime/ui2x.c` L214–219). El PR #71 cuenta que, fuera de Windows, esas dos cosas fallaban por eso ([PR71]).
  - Wine no trae esos dos programas en `System32` (no comprobado en un prefijo de Proton). Copiar el mod a mano a `mods\<nombre>\romfs` vale igual.
- **FSR 3.1** usa `amd_fidelityfx_vk.dll`, una DLL de Windows: con Proton tendría que cargar igual (no comprobado).
- **Logros:** los del launcher, como en Windows (va con Proton, en la misma carpeta).
- **La letra de la pantalla de inicio:** la v0.2.0 daba un error con Wine («Could not load font file!») porque buscaba `segoeui.ttf`, que el prefijo no trae (#3). Ahora, si no está, usa otra ([R] `runtime/ui/settings_ui.mm` L42–57).

### Requisitos y problemas

- Los del PC (ver «Requisitos»): SSE4.2 (mejor AVX2), Vulkan 1.3, hasta 3,8 GB de RAM jugando (5,2 al prepararlo) y unos 6 GB libres. Con Proton, el Vulkan es el del driver de Linux.
- **Steam Deck:** con Proton, la preparación falla igual (#27). La versión nativa del PR #39 iba a 28–30 fps.
- **Issues de Linux, todos abiertos menos #65:** #3 (la letra con Wine, ya arreglado), #27 (zig con Wine), #46 y #73 (piden versión para Linux; #73, porque con Proton no lee la copia del juego).
  - El autor solo contestó #3 (2026-10-18): por ahora solo hay versión de Windows; la de Linux sale de LAS Recomp, pero nadie la ha probado.

### Proton

- **Lo que se sabe:**
  - se abre y llega a la pantalla de inicio (#3, #27 y #65);
  - la preparación falla al compilar con zig (#27 y #65), y solo pasa con el apaño de `LARECOMP_CC`;
  - con el código ya compilado, se juega a 30 fps con GE-Proton11-16 (#27).
- Es la única vía: no hay versión de Linux publicada.

### Entrada `linux` del catálogo

```json
{
  "mode": "proton",
  "note": "No hay versión para Linux: se abre la de Windows con Proton. Hoy, con Proton, la preparación de la primera vez falla al compilar el código del juego (issue #27 del proyecto), y solo hay un apaño a mano."
}
```

- Sin `saves` ni `manifest`: con Proton el juego guarda en `{install}`, como en el PC.

### Qué hace ya el launcher en Linux y qué falta

Hecho, con la entrada de arriba:

- **Instalar y actualizar** el zip de Windows, y **abrirlo con Proton** en un prefijo propio.
- **Partidas** de `save`, `save-pikachu` y `larecomp.ini` en copias y en la nube, intercambiables con las del PC.
- **Ajustes** de la entrada, en `larecomp.ini`.

Falta:

- **Que se pueda preparar con Proton** (prioridad alta). Hoy no se puede jugar sin el apaño a mano.
  - Lo mejor sería que el proyecto lo arregle como Mario Kart World Recomp (#738): compilar con clang cuando zig falla por la caché.
  - Mientras, el launcher podría dejar poner variables de entorno por juego (`LARECOMP_CC`). El compilador lo tendría que bajar el jugador.
- **Probarlo con Proton** (prioridad alta): instalar, abrir la pantalla de inicio, ver dónde falla la preparación y las copias de partidas.
- **Avisar en Linux antes de instalarlo** (prioridad media): `LinuxSpec` no tiene cómo decir que hoy no funciona en Linux, y la `note` solo sale en la ficha.
- **Volver a inspeccionarlo si publica versión para Linux** (prioridad media). Con el código de hoy guardaría en `~/.local/share/lasrecomp`, la misma carpeta que LAS Recomp ([R] `paths.c` L99–103; [PR71]): los dos juegos se pisarían.
- **El mensaje del código 3** (prioridad baja): pide abrir `LetsGoRecomp.exe` desde su carpeta, y en Linux eso necesita Proton. Falta ver si Proton devuelve el código del juego.
- **Instalar mods desde el juego** (prioridad baja): con Proton, «Install a mod...» fallaría si no hay `tar.exe` (ver «Ajustes, mods y logros»).

## Fuentes

- **Releases:**
  - https://github.com/raulzrrs/letsgo-recomp/releases/tag/v0.7.8 y sus notas (también las de la v0.7.6 y la v0.7.7);
  - lista: `gh api repos/raulzrrs/letsgo-recomp/releases`;
  - inspección: `node scripts/inspect-repo.mjs raulzrrs/letsgo-recomp`, que lee el zip por rangos.
- **Código del juego** (https://github.com/raulzrrs/letsgo-recomp/tree/v0.7.8):
  - `runtime/main.c`, `paths.c` y `paths.h`, `settings.c` y `settings.h`, `gamesetup.c` y `gamesetup.h`, `gamebuild.c`, `gamelib.c` y `gamelib.h`, `mods.c` y `mods.h`, `romfs_build.c`, `ui2x.c`, `dispatch.c`;
  - `runtime/services/fs.c`, `runtime/platform/windows.c` y `windows.manifest`, `runtime/input_bind.h`;
  - `runtime/ui/launcher_lg.mm`, `settings_ui.mm` y `menu.mm`;
  - `runtime/hle/bindings.c`, `fps60.c`, `wildbattle.c` y `controller_skip.c`;
  - `runtime/nvn/output_scale.c` y `runtime/nvn/vulkan/textures.c`;
  - `Makefile`, `.gitignore`, `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE`, `LICENSE-LASRecomp`;
  - `docs/release-README.txt` (igual que el `README.txt` del zip), `docs/PROGRESSO.md`, `docs/DEPURACAO.md` y `docs/HISTORICO.md`.
- **LAS Recomp** (https://github.com/peiikai/LASRecomp/tree/5676ee8): `runtime/settings.c`, `runtime/services/fs.c`, `runtime/platform/windows.c`, `runtime/gamebuild.c` y `runtime/paths.c`.
- **PR #60:** https://github.com/raulzrrs/letsgo-recomp/pull/60 (`d6644b6`), su descripción y su `recomplauncher.json`. **PR #70:** su descripción.
- **Issues:** https://github.com/raulzrrs/letsgo-recomp/issues, todos los abiertos con sus comentarios, y los cerrados #1, #32, #37, #59 y #78. Búsquedas de antivirus en títulos, textos y comentarios. Consultados el 2026-12-10.
- **Wiki:** `git clone https://github.com/raulzrrs/letsgo-recomp.wiki.git` contesta que no existe.
- **GameBanana:** `https://gamebanana.com/apiv11/Mod/734245?_csvProperties=_sName,_aGame` y lo mismo con 496128, consultadas el 2026-12-10.
- **Catálogo público:** https://recomplauncher.com/pc-catalog-web.json (id `letsgo-recomp`). Las cuatro imágenes contestan 200.
- **Launcher:**
  - `src/main/launcher.ts` (`spawnProgram` con `stdio: 'ignore'`, `waitForGameToClose`, `endSession`);
  - `src/main/config.ts` (INI, `when`, deslizadores), `saves.ts`, `archive.ts`, `installer.ts`, `assetpick.ts` y `manifest.ts`;
  - `src/shared/types.ts` y `src/shared/savesync.ts`.
- **Linux (2026-12-18):**
  - releases: `gh api repos/raulzrrs/letsgo-recomp/releases` y `node scripts/inspect-repo.mjs raulzrrs/letsgo-recomp --linux`: ninguna trae nada para Linux;
  - código en `v0.7.8` (https://github.com/raulzrrs/letsgo-recomp/tree/v0.7.8): `Makefile`, `README.md`, `runtime/paths.c`, `runtime/gamebuild.c`, `runtime/mods.c`, `runtime/ui2x.c` y `runtime/ui/settings_ui.mm`; búsqueda de «proton» y «wine» en el código (nada);
  - PR #39 (https://github.com/raulzrrs/letsgo-recomp/pull/39, `49a2be3`) y PR #71 (https://github.com/raulzrrs/letsgo-recomp/pull/71, `bce8911`), abiertos, y PR #18, cerrado: descripciones y ficheros;
  - issues (consultadas el 2026-12-18): #3, #27, #46, #65 (y el `lasrecomp.log` que adjunta) y #73, con sus comentarios; búsquedas de linux, proton, wine, «steam deck», steamos y bazzite;
  - el mismo fallo de zig con Wine en otros proyectos: https://github.com/Revivedx/SavageWindRecomp/issues/366 y https://github.com/adriadam10/mkw-recomp/pull/738;
  - launcher: `src/main/platformcore.ts` (`pickLinuxAsset`, `protonCommand`), `platform.ts` (`compatDataDir`, `spawnGameProgram`), `launcher.ts` (`launcherEnv`) y `saves.ts`; `src/shared/types.ts` (`LinuxSpec`).
