# Pokémon Legends: Z-A · ZA Recomp

- Repositorio: Hexveil404/PokeZ-ARecomp (rama `pokemon-za`) · Licencia: MIT («Copyright (c) 2026 Peiikai»; GitHub la muestra como NOASSERTION; `zaprompts` incluye ooz, GPLv3) · Inspeccionado: 2026-12-05
- Última release: v0.1.30 (2026-12-02) · Fichero de Windows: `ZA-Recomp-windows.zip` (191 566 489 bytes; sin versión en el nombre) · `asset`: `^ZA-Recomp-windows\.zip$`
- Manifiesto (`recomplauncher.json`): sí

## Qué pone el jugador

| Input | Formatos | Notas (texto del manifiesto) |
|---|---|---|
| `game` | carpeta; `.nup`; `.nsp`/`.xci` (estos exigen `keys` y `title-keys`) | «Pokemon Legends: Z-A 1.0.0, 2.0.0 or 2.0.2». Sin `check`. |
| `update` | `.nsp` (opcional, `role: update`) | «Game update 2.0.0 or 2.0.2 (.nsp; not needed if your .nup already includes it)» |
| `dlc` | `.nsp` (opcional, `role: dlc`) | «Mega Dimension DLC (.nsp; requires game 2.0.0 or newer; …)» |
| `keys` / `title-keys` | `.keys` (`role: key`) | `prod.keys` / `title.keys` de su consola |

- Versiones admitidas por build ID de `exefs/main` (offset 0x40, `runtime/main.c`): 1.0.0 `7222e13ecf6adb32`, 2.0.0 `8a1c86c437394b69`, 2.0.2 `b1f12fd919eae86a`.
- Reglas del paso (`runtime/ui/launcher_prepare.h`): carpeta extraída + update/DLC → «Updates and DLC require a packaged base game (.nsp, .xci or .nup).»; carpeta que no es Z-A → «Select an extracted Pokemon Legends: Z-A 1.0.0, 2.0.0 or 2.0.2 game.»; el DLC sólo entra por paquete (las carpetas extraídas no lo traen, README).
- Importador `zaimport` (C#/LibHac): `zaimport [--no-keys] [--title-keys <file>] <prod.keys> <out> <pkgs...>`. Toma las title keys de los tickets, de `--title-keys` o de `title.keys`/`title.keys.txt` junto a `prod.keys`; comprueba los hashes de los paquetes; DLC `0x0100F43008C45002`.

## Preparación (build)

- Orden: `lasrecomp.exe --prepare --game=… --update=… --dlc=… --keys=… --title-keys=…` (sólo forma `--flag=RUTA`). Label: «Import and compile your game».
- Qué imprime en stdout, en orden:
  1. `Reading your game files...` (línea suelta, sin `progress`: `set_job` en modo headless).
  2. Importación, 0–0,25: `progress %.3f Copying game files` (carpeta; como mucho una por segundo) o `progress %.3f Reading game packages` (paquetes).
  3. Código, 0,25–0,95: `progress %.3f <paso>` con 0,25 + 0,7·f en cada llamada de la compilación (muchas líneas por segundo). Pasos: `Checking completed build files...`, `Reading the game code...`, `Recompiling...`, `Resuming compilation...`, `Finishing...`. Cada cambio de paso sale también como línea suelta.
  4. Shaders: `progress 0.96 Preparing shaders from your game files` cada 5 s mientras trabaja `zaprompts` (normalmente 30 s – 1,5 min; a los 10 min lo corta y cuenta como fallo).
  5. Final: `progress 1 Game ready` y código 0.
- Fallo: `Setup failed: <motivo>` en stderr y código 1. Errores de argumentos: «Use --game=PATH, --update=PATH, --dlc=PATH, --keys=PATH or --title-keys=PATH.», «Unknown setup argument.», «A setup input was supplied twice.», «An input path is empty.» (las rutas pasan por `canonical`: si el fichero ya no existe, también falla), «Select the base game when changing an update or DLC.», «An update, DLC or key input is not a regular file.», «Setup inputs must be outside the managed game folders. Omit --game to rebuild retained files.», «No supported Pokemon Legends: Z-A game found. Select your copy again.»
- Reaprovecha: guarda un sello (ruta, tamaño y fecha de las entradas) en `{data}\extracted\.recomplauncher-source`; con el mismo sello y los ficheros bien, no importa otra vez. Sin `--game` usa los ficheros que ya tiene (prueba `test_rebuild_without_original_copy` de `tools/test_recomplauncher.py`). La compilación es incremental. Trabaja en `.recomplauncher-stage` y cambia con `.recomplauncher-previous` (si falla, conserva el juego anterior).
- `done`: `{data}/extracted/.recomplauncher-ready`. Se borra antes de compilar y se escribe en cada ejecución correcta. Nunca imprime «Already built». No usa `wrong-input`.
- Duración: README, «10 to 30 minutes depending on your CPU», una vez; tras una actualización sólo se compila lo que cambió. Linux: «about 20 minutes, once». Activar un mod de código: «about a minute».
- `prepare.options`: ninguna. Requisitos (README): Windows 10 1903+ u 11 de 64 bits; AVX2 (con SSE4.2 funciona, más lento); Vulkan 1.2+ (1.3 recomendado) o DirectX 12 (feature level 11_0, shader model 6.0); 8 GB de RAM (16 recomendados); unos 12 GB libres. `system`: Windows 10.0.18362 + Vulkan 1.2.

## Partidas

- `saves` del manifiesto: `{data}/save` y `{data}/larecomp.ini`.
- Dentro: `{data}\save\save_0\main` (formato JKSV) y las copias propias `{data}\save\backup-YYYYMMDD-HHMMSS\` (`runtime/ui/launcher.mm`).
- Perfiles (`runtime/profiles.h`, hasta 16, nombre de 32 bytes como mucho): el principal es la propia carpeta de datos; los demás, `{data}\profiles\<nombre>\save\` y `{data}\profiles\<nombre>\larecomp.ini`; el último elegido, en `{data}\profiles\current.txt`. El manifiesto no incluye `{data}/profiles`: no se copian.
- Issue #369 (no encuentra la partida con RecompLauncher): un usuario lo arregló copiando su partida a `pokez-arecomp\recompdata\save\save_0`.

## Ajustes

- Fichero: `{data}\larecomp.ini`, `clave = valor` sin secciones (`runtime/settings.c`). El manifiesto trae 22 en Display, Graphics, Audio y Controls (`fullscreen`, `resolution`, `fps60`, `fps60_lock`, `present_mode`, `show_fps`, `upscaler`, `antialias`, `aniso16`, `shadow_resolution`, `ambient_occlusion`, `indirect_light`, `tex_hd`, `volume`, `reverb`, `movie_audio`, `prompts`, `rumble`, `background_input`, `battle_abxy_position`, `xbox_attack_layout`, `mouse_sens`).
- Útiles fuera del manifiesto: `graphics_api` (vulkan/dx12), `hdr`, `hdr_peak_nits`, `hdr_paper_white_nits`, `aspect` (original/unlocked), `operation_mode` (auto/docked/handheld), `language`, `mystery_gift`, `content_stones`, `content_trade`, `draw_distance`, `smooth_anim`, `rstick_deadzone`, `menu_confirm`, `mods_order`, `mods_off`, `mods_code_on`.
- Con perfiles, cada perfil tiene su propio `larecomp.ini` (`profiles\<nombre>\larecomp.ini`): los cambios del launcher sólo van al principal.

## Mods

- Dónde: `{data}\mods\<nombre>\romfs\…`, o el formato Switch/Ryujinx con el title ID `0100F43008C44000`, o una carpeta con `arc/` (`runtime/services/mod_layout.c`). Nombres que empiezan por `.` o `_` se ocultan.
- Orden y estado en `larecomp.ini`, nombres separados por `|`: `mods_order` (gana el primero; los no listados van detrás por nombre), `mods_off` (no se cargan), `mods_code_on` (mods cuyo código se ejecuta; `LARECOMP_CODE_MODS=1` los activa todos).
- Código: programas exlaunch/Hakkun (`exefs/subsdk0`–`9`) y parches `.pchtxt`; el interruptor «Code» está apagado por defecto y al activarlo se compila una vez (README: «about a minute»). Un `.pchtxt` cambia el id de la biblioteca (`runtime/gamebuild.c`): hay que volver a preparar. `.ips` y trucos no funcionan.
- Con RecompLauncher no se ve la página Mods del juego (arranca con `--play`). Con `--play`, un mod de código sin compilar se intenta compilar y, si falla, se salta (`runtime/codemods.c`).
- Packs de texturas HD: `{data}\textures\hd\` + ajuste `tex_hd`.

## Logros

- El juego no tiene.
- **Los pone el launcher: 17**, en español, con la lista `za` del catálogo: capturas 5, Pokédex 2, megaevolución 4 y alfas y variocolores 6. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `{data}\save\save_0\main` y de la misma ruta de cada perfil (`{data}\profiles\*`), que solo se leen (`src/main/savereaders/pokemon.ts`, `za`). Todos los cuenta la Pokédex: especies capturadas y vistas, megaevoluciones, alfas y variocolores.
  - La partida va tapada como las demás de Pokémon de la Switch, con una máscara que es la misma para todas.
  - El formato, de [PKHeX](https://github.com/kwsch/PKHeX) (`SAV9ZA.cs`, `SaveBlockAccessor9ZA.cs` y `Zukan9a.cs`): los datos, no su código.
  - No hay de la historia ni de los rangos: no se ha encontrado dónde los apunta.
- **Comprobado con una partida de verdad** de la consola, con la Pokédex de Luminalia completa (232 especies), publicada en GitHub por quien la hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`). El bloque de la Pokédex mide 159848 bytes, que no es un número exacto de fichas: va una por especie, de la 1 a la 1025, y lo de detrás no se usa.

## Extras

- Link Play (prueba): intercambios y combates entre dos copias. En LAN, UDP 47810–47817; por internet, códigos en F1 > Online (STUN). README, «Multiplayer (test)».
- Regalo misterioso: F1 > Online (`mystery_gift`, apagado), lista de Project Pokémon EventsGallery, ficheros en `{data}\cache\mystery_gift\` y `mystery_gift\bcat\normal\`; requiere 2.0.2.
- F1 > Content: Megapiedras de Clasificatoria en la tienda (`content_stones`) y evoluciones por intercambio sin intercambiar (`content_trade`).
- DirectX 12 (Dozen) para tarjetas cuyo Vulkan falla: F1 > Display > Graphics API; si no arranca, vuelve solo a Vulkan.
- Verificación de ficheros: `{install}\zaprompts\zaprompts.exe --romfs <extracted\romfs.bin o extracted\romfs> --verify cache\verify.txt`, con la raíz de datos como carpeta de trabajo; unos 5 s; resultado «ok <ver>», «damaged <ver> <n>» + packs, «unknown» o «missing <nombres>»; log `cache\verify.log`. Detecta la actualización 2.0.2 dañada que cuelga el juego al cargar a Scraggy (#173 y otras). El propio juego la lanza en segundo plano también al arrancar con `--play` (`launcher_prompts_kick` en `runtime/ui/launcher.mm`, llamado desde `runtime/main.c`), una vez por copia; con `--play` también prepara `cache\content`, `cache\maxlod` y `cache\drawdist` si hacen falta.
- Capturas con F10, fuentes de la consola (Settings > Files), cambio de versión, MonZaMac (macOS). Discussions en GitHub; Discord y wiki no encontrados.
- Soporte (README, «Third-party launchers»): «External launchers aren't supported», RecompLauncher incluido; antes de abrir una issue hay que reproducirlo abriendo `lasrecomp.exe` directamente y adjuntar `logs/`.
- Con `RECOMPLAUNCHER` definido, volver a la pantalla de título cierra el juego con código 3 (`runtime/main.c`; el manifiesto lo marca como `ok`). El log de juego sale por stderr (sólo va a `logs\play.log` si stderr es una consola); `logs\launcher.log` sí se escribe.
- Issues abiertas (41): #394 (importar NSP dice que no hay `prod.keys`), #369 (partida con RecompLauncher), #366 (no detecta ExeFS/RomFS), #328 (se para en el 96 %); cierres #392, #393, #378, #377, #331, #311; otras #388, #384, #354, #330, #291, #173; peticiones #329 (Nextendo), #346 (16:10), #337, #335.

## Qué debe hacer el launcher

Revisado el 2026-12-05 a las 22:50. Ya resuelto en el launcher: en una reconstrucción el diálogo no rellena `game` ni los inputs de actualización o DLC (`Dialogs.tsx`, `partOfCopy`), y `runPrepare` quita los que coinciden con lo guardado. Si el jugador elige una actualización o un DLC nuevos sin la copia, le pide también la copia (`launcher.ts`, l. 293–306). Así no se llega a «Select the base game when changing an update or DLC.» (`launcher_prepare.h`, l. 97–98). Las keys pueden quedarse: sin `--game` no se usan y no molestan. El propio proyecto prueba la reconstrucción sin copia en `test_rebuild_without_original_copy`.

Pendiente:

1. Aplicar el parche de catálogo de abajo:
   - `asset`;
   - textos de paso en español;
   - reglas `wrong_input` que marcan `game`;
   - `saves_add` con `{data}/profiles`, porque hoy sólo se copian las partidas y los ajustes del perfil principal;
   - 8 ajustes que el manifiesto no trae.
2. Selector de perfil en Jugar: leer las carpetas de `{data}\profiles\` y `profiles\current.txt`, y añadir `--profile=<nombre>` a `start.args` (`<main>` para el principal). Con RecompLauncher no se ve la pantalla de inicio, que es el único sitio donde se cambia de perfil.
3. Aviso de archivos dañados: tras jugar, leer `{data}\cache\verify.txt` (lo escribe el propio juego). Si empieza por `damaged` o `missing`, avisar con los paquetes que nombra y proponer volver a importar la copia. No hace falta lanzar `zaprompts`.
4. Pestaña Mods para este formato: listar `{data}\mods` y editar `mods_order`, `mods_off` y `mods_code_on` (nombres separados por `|`). Al cambiar un mod de código, repetir la preparación sin `--game`: el id de la biblioteca incluye los `.pchtxt` activos. Los `subsdk` sin compilar los compila `--play` y, si fallan, los salta.
5. Fallos: el launcher ya enseña las últimas líneas (incluida `Setup failed: …`, que sale por stderr). Al informar de un fallo, recordar al jugador que el proyecto pide reproducirlo con `lasrecomp.exe` directamente y adjuntar `logs\`.
6. Sliders: `volume` y `mouse_sens` vienen como `slider` en el manifiesto y el launcher aún no los muestra.

```json
{
  "asset": "^ZA-Recomp-windows\\.zip$",
  "manifest": {
    "saves_add": ["{data}/profiles"],
    "prepare": {
      "texts": {
        "Copying game files": "Copiando los archivos del juego",
        "Reading game packages": "Leyendo los paquetes del juego",
        "Checking completed build files": "Comprobando lo que ya estaba compilado…",
        "Reading the game code": "Leyendo el código del juego…",
        "Recompiling": "Recompilando…",
        "Resuming compilation": "Reanudando la compilación…",
        "Finishing": "Terminando…",
        "Preparing shaders from your game files": "Preparando los shaders a partir de tus archivos",
        "Game ready": "Juego listo"
      },
      "wrong_input": [
        { "match": "Select an extracted Pokemon Legends: Z-A|No supported Pokemon Legends: Z-A game found", "input": "game", "reason": "No es Pokémon Legends: Z-A 1.0.0, 2.0.0 o 2.0.2." },
        { "match": "Updates and DLC require a packaged base game", "input": "game", "reason": "Con actualización o DLC, el juego base tiene que ser un paquete (.nsp, .xci o .nup), no una carpeta." }
      ]
    },
    "settings": [
      { "id": "graphics_api", "label": "API gráfica", "group": "Display", "help": "DirectX 12 ayuda si el driver de Vulkan cuelga o dibuja mal el juego (algunas AMD). Se aplica al siguiente inicio.", "choices": [ { "label": "Vulkan", "set": { "graphics_api": "vulkan" } }, { "label": "DirectX 12", "set": { "graphics_api": "dx12" } } ] },
      { "id": "hdr", "label": "HDR", "group": "Display", "choices": [ { "label": "No", "set": { "hdr": "0" } }, { "label": "Sí", "set": { "hdr": "1" } } ] },
      { "id": "aspect", "label": "Proporción", "group": "Display", "defaults": { "aspect": "unlocked" }, "choices": [ { "label": "La de la pantalla", "set": { "aspect": "unlocked" } }, { "label": "16:9 original", "set": { "aspect": "original" } } ] },
      { "id": "operation_mode", "label": "Modo de la consola", "group": "Display", "choices": [ { "label": "Automático", "set": { "operation_mode": "auto" } }, { "label": "Sobremesa", "set": { "operation_mode": "docked" } }, { "label": "Portátil", "set": { "operation_mode": "handheld" } } ] },
      { "id": "language", "label": "Idioma del juego", "group": "Display", "choices": [ { "label": "El del sistema", "set": { "language": "auto" } }, { "label": "Español", "set": { "language": "es" } }, { "label": "English", "set": { "language": "en-US" } }, { "label": "Français", "set": { "language": "fr" } }, { "label": "Deutsch", "set": { "language": "de" } }, { "label": "Italiano", "set": { "language": "it" } }, { "label": "Nederlands", "set": { "language": "nl" } }, { "label": "Русский", "set": { "language": "ru" } }, { "label": "日本語", "set": { "language": "ja" } }, { "label": "한국어", "set": { "language": "ko" } }, { "label": "简体中文", "set": { "language": "zh-Hans" } }, { "label": "繁體中文", "set": { "language": "zh-Hant" } } ] },
      { "id": "mystery_gift", "label": "Regalo misterioso", "group": "Content", "help": "El juego cree que hay conexión y descarga la lista de regalos. Requiere la versión 2.0.2.", "defaults": { "mystery_gift": "0" }, "choices": [ { "label": "No", "set": { "mystery_gift": "0" } }, { "label": "Sí", "set": { "mystery_gift": "1" } } ] },
      { "id": "content_stones", "label": "Megapiedras de Clasificatoria en la tienda", "group": "Content", "choices": [ { "label": "No", "set": { "content_stones": "0" } }, { "label": "Sí", "set": { "content_stones": "1" } } ], "help": "Se prepara en segundo plano a partir de tus archivos y se aplica en el siguiente inicio." },
      { "id": "content_trade", "label": "Evolución por intercambio sin intercambiar", "group": "Content", "choices": [ { "label": "No", "set": { "content_trade": "0" } }, { "label": "Sí", "set": { "content_trade": "1" } } ], "help": "Se prepara en segundo plano a partir de tus archivos y se aplica en el siguiente inicio." }
    ]
  }
}
```

Comprobación del parche:
- es JSON válido;
- se ha unido al manifiesto real con la lógica de `mergeManifest` y no choca con ningún `id` existente;
- los textos y las reglas se han probado con una copia de `makeTranslator` y del filtro de `wrong_input`.
- Idiomas: `zh-Hans`/`zh-Hant` (`g_language_codes` de `runtime/settings.c`).
- Regalo misterioso: el README pide la versión 2.0.2.

## Qué hace ya el launcher y qué falta

Hecho:

- **Parche aplicado en el catálogo:**
  - `asset`;
  - 9 textos de paso;
  - 2 reglas `wrong_input`;
  - `saves_add` con `{data}/profiles`, así que se copian todos los perfiles y no solo el principal;
  - 8 ajustes que el manifiesto no trae.
- **Reconstrucción sin la copia.**
  - No se pasan la copia, la actualización ni el DLC que ya estaban.
  - Una actualización o un DLC nuevos piden también la copia.
- **Carpetas** de mods, registros, caché y perfiles.
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»).

Falta:

- **Selector de perfil al jugar** (prioridad media): `--profile=<nombre>`. Con el launcher no se ve la pantalla de inicio del juego, que es el único sitio donde se cambia de perfil.
  - Motivo: los ajustes `args` tienen opciones fijas; hacen falta opciones calculadas al momento.
- **Aviso de archivos dañados** (prioridad media): leer `{data}\cache\verify.txt` después de jugar.
- **Pestaña Mods** (prioridad media): `mods_order`, `mods_off` y `mods_code_on`, separados por `|`.
- **Deslizadores** (prioridad baja): `volume` y `mouse_sens`.
  - Motivo: el editor de ajustes aún no los dibuja.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v0.1.32; código en la etiqueta `v0.1.32`).

### Fichero

- La release trae tres paquetes de Linux con los mismos ficheros (`tools/za/dist-linux.sh`, l. 3-5; `docs/linux.md`, l. 230-233):
  - `ZA-Recomp-v0.1.32-linux-x86_64.zip` (162 MB);
  - `ZA-Recomp-v0.1.32-linux-x86_64.AppImage` (140 MB);
  - `zarecomp_0.1.32_amd64.deb`.
- El launcher elige el zip: zip con «linux» y x86_64, por delante del AppImage, y el `.deb` queda fuera. Es el bueno, no hace falta `linux.asset`:
  - es la carpeta del AppImage, sin FUSE: se abre con `./zarecomp`, una copia del `AppRun` que abre `usr/bin/lasrecomp` (`dist-linux.sh`, l. 158-166; `tools/linux/AppRun`);
  - trae el `recomplauncher.json` en la raíz (`dist-linux.sh`, l. 165). El AppImage lo lleva dentro, donde el launcher no lo ve.
- Todo va dentro de `ZA Recomp-v0.1.32-linux-x86_64/`, que el launcher quita. Arriba quedan `zarecomp`, `usr/`, `recomplauncher.json`, `zarecomp.desktop` y `zarecomp.png` (inspección automática, `report.md`).
- Dentro, `usr/bin/` lleva `lasrecomp` (el juego), `zaimport` (lee `.nsp`/`.xci` con tus keys; .NET autocontenido), `lasgen` y `zaprompts` (PyInstaller), Zig y `za-default.ini` (`dist-linux.sh`, l. 79-98).
- El zip guarda 21 enlaces simbólicos, todos en `usr/bin/zaprompts/_internal/`: bibliotecas de Pillow y numpy, como `libpng16-…so`. Se ha visto leyendo por rangos su directorio central.
  - El launcher no los rehace: `extractZip` (`src/main/archive.ts`) escribe cada enlace como un fichero con la ruta de destino dentro.
  - `zaprompts` hace los iconos de botones con los ficheros del juego, y lleva `verify_files`, `content_mod` y `lod_mod` (`tools/zaprompts.spec`, l. 1-5 y 18).
  - Duda: puede que no le haga falta, porque sus extensiones buscan las bibliotecas reales en `pillow.libs/` y `numpy.libs/`, que también vienen. No comprobado.

### Qué abre y preparación

- El manifiesto del zip (el mismo que el del repositorio) pone `["lasrecomp.exe", "AppRun", "zarecomp", "ZA Recomp-linux-x86_64.AppImage"]` en `start` y `prepare` (l. 96-124). En Linux encuentra `zarecomp`. No hace falta `linux.exe`.
  - El AppImage de la release no se llama como dice el manifiesto (`ZA-Recomp-v0.1.32-…`), así que con el AppImage no iría.
- Prepara el mismo programa, igual que en Windows: `--prepare --game=… --update=… --dlc=… --keys=… --title-keys=…` (`runtime/main.c`, l. 297-302).
  - Imprime `progress <0..1> <texto>` y termina con «Game ready» y `{data}/extracted/.recomplauncher-ready` (`runtime/ui/launcher_prepare.h`, l. 28 y 152-176). Sin `#ifdef` de sistema.
  - Los textos y las reglas `wrong_input` del catálogo valen igual.
- Con `RECOMPLAUNCHER`, el juego no enseña su pantalla de inicio ni busca versiones (`runtime/main.c`, l. 319-327; `runtime/ui/launcher.mm`, l. 3305).
- Duda: el proyecto no había probado en Linux su preparación completa (zaimport, lasgen y Zig), ni guardar y cargar partida, ni los mods (`docs/linux.md`, l. 267-271). Pide al menos 8 GB de RAM (l. 274).

### Partidas

- `RECOMPLAUNCHER_DATA` manda sobre todo lo demás: la carpeta de datos es `{install}/recompdata`, como en Windows (`runtime/paths.c`, l. 221-231 y 292-301).
  - Sin el launcher sería `~/.local/share/zarecomp`, o `$XDG_DATA_HOME/zarecomp` (l. 132-137).
- Así, las entradas del PC (`{data}/save`, `{data}/larecomp.ini`; manifiesto, l. 135-138) y `saves_add` (`{data}/profiles`) son las mismas rutas en Linux.
  - Sin `linux.saves`, las copias van y vienen entre el PC y Linux.
  - Son los mismos ficheros: el mismo runtime y el mismo `larecomp.ini`.
- Duda: una copia de Windows trae su `larecomp.ini`, que puede llevar `graphics_api = dx12` (`runtime/settings.c`, l. 331 y 506). No está comprobado qué hace la versión de Linux con eso.

### Ajustes, mods y logros

- `{data}/larecomp.ini`, como en Windows. La primera vez lo crea desde `za-default.ini` (`docs/linux.md`, l. 196-197).
- Los 22 ajustes del manifiesto valen; su escalado solo ofrece bilineal y FSR 1 (manifiesto, l. 388-406).
- `graphics_api` del catálogo (Vulkan o DirectX 12): DirectX 12 es Dozen, que solo viene en el zip de Windows (`tools/dx12/build_dozen.sh`, l. 1-6). `dist-linux.sh` no lo copia. En Linux, solo Vulkan: aviso en `linux.manifest`.
- FSR 4.1.2 y DLSS/DLAA existen en Linux, con ficheros que pone el jugador (`docs/linux.md`, l. 35-58):
  - FSR 4: `libamd_fidelityfx_upscaler_vk.so` junto a `lasrecomp`;
  - DLSS: `libnvidia-ngx-dlss.so.<versión>` en la carpeta de datos, que con el launcher es `{data}`, no `~/.local/share/zarecomp`.
  - No están en el manifiesto ni en el catálogo.
- Mods (`{data}/mods`) y perfiles (`{data}/profiles`): las mismas carpetas que en Windows.
- Logros: los del launcher, como en Windows (`{data}` es la misma carpeta).

### Requisitos y problemas

- glibc 2.35 o más nueva, Vulkan 1.3 y CPU con AVX2. El `.deb` de la v0.1.32 pide `libc6 (>= 2.35)` y `libvulkan1` (su `control`, leído por rangos; `docs/linux.md`, l. 12-13 y 203-206).
- Nativo, sin Wine ni Proton: «Experimental» (`docs/linux.md`, l. 186-188).
- FUSE: con el zip no hace falta. Con el AppImage, `fuse3` o `APPIMAGE_EXTRACT_AND_RUN=1` (l. 32-33).
- Mando: la vibración, las luces y el giroscopio de los mandos de PlayStation y Switch necesitan acceso a `/dev/hidraw*` (las reglas udev de Steam); sin él, el mando funciona igual (l. 25-30).
- Issues abiertos de Linux:
  - #284: la GPU se cuelga con un ataque concreto (Linux, RTX 5080);
  - #396: con Mesa ANV va el doble de rápido con un dispositivo Vulkan 1.2;
  - #369: en Steam Deck no encontraba la partida tras pasar a la 0.1.28;
  - #398: texto que parpadea en las cajas en Steam Deck, arreglado en la v0.1.31 según el proyecto.

### Qué hace ya el launcher en Linux y qué falta

- Ya:
  - elige el zip bueno, lo descomprime y quita la carpeta de arriba;
  - marca ejecutables `zarecomp` y los ELF;
  - lee el manifiesto, prepara con barra y juega con `zarecomp --play`;
  - las partidas van y vienen con el PC (todo en `{data}`).
- Hecho (2026-12-19), en el launcher: `extractZip` rehace en Linux los enlaces simbólicos de los zip que apuntan dentro de la carpeta del juego (`safeLinkTarget`, `src/main/archive.ts`). Este zip trae 21.
- Hecho (2026-12-19): en Linux, «API gráfica» solo ofrece Vulkan, con una ayuda que lo explica (`linux.manifest`).
- Falta, prioridad media: probar la preparación entera en Linux con una copia de prueba.
- Falta, prioridad baja: ajustes de FSR 4 y DLSS para Linux, o una nota de dónde poner sus ficheros (`{data}`).

## Fuentes

- https://github.com/Hexveil404/PokeZ-ARecomp/blob/pokemon-za/recomplauncher.json
- https://github.com/Hexveil404/PokeZ-ARecomp/blob/pokemon-za/runtime/ui/launcher_prepare.h
- https://github.com/Hexveil404/PokeZ-ARecomp/blob/pokemon-za/runtime/ui/launcher.mm (`set_job`, `setup_progress`, `build_progress`, `launcher_verify_kick`, `backup_name`)
- https://github.com/Hexveil404/PokeZ-ARecomp/blob/pokemon-za/runtime/main.c · runtime/gamebuild.c · runtime/codemods.c · runtime/profiles.h · runtime/settings.c · runtime/settings.h · runtime/services/mod_layout.c
- https://github.com/Hexveil404/PokeZ-ARecomp/blob/pokemon-za/tools/test_recomplauncher.py · tools/zaimport/Program.cs · tools/za/prompt_textures.py · docs/dev-tools.md
- https://github.com/Hexveil404/PokeZ-ARecomp/blob/pokemon-za/README.md (requisitos, instalación, «Third-party launchers», perfiles, mods, multijugador, DirectX 12)
- https://github.com/Hexveil404/PokeZ-ARecomp/releases/tag/v0.1.30 · https://github.com/Hexveil404/PokeZ-ARecomp/issues
- Launcher (estado a 2026-12-05 22:50): `src\main\launcher.ts` (`runPrepare`: reconstrucción sin copia, l. 291–307), `src\renderer\src\components\Dialogs.tsx` (`partOfCopy`), `src\main\manifest.ts` (`mergeManifest`), `src\main\build.ts` (`makeTranslator`), `src\main\config.ts` (`readGameSettings`)
- Linux (etiqueta `v0.1.32`): `ZA-Recomp-v0.1.32-linux-x86_64.zip` leído por rangos (lista, modos y enlaces, `recomplauncher.json`); el `control` de `zarecomp_0.1.32_amd64.deb` (sus primeros bytes); https://github.com/Hexveil404/PokeZ-ARecomp/tree/v0.1.32 — `docs/linux.md`, `tools/za/dist-linux.sh`, `tools/linux/AppRun`, `tools/zaprompts.spec`, `tools/dx12/build_dozen.sh`, `.github/workflows/linux-appimage.yml`, `runtime/paths.c`, `runtime/main.c`, `runtime/ui/launcher_prepare.h`, `runtime/ui/launcher.mm`, `runtime/settings.c`
- Linux: issues abiertos #284, #369, #396 y #398
- Linux, launcher (estado a 2026-12-18): `src\main\platformcore.ts`, `src\main\archive.ts` (`extractZip`), `src\main\manifest.ts` (`gameManifest`), `src\main\saves.ts`
