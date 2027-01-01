# Animal Crossing: New Horizons · ACNHRecomp (Project Dodo)

- Repositorio: Nycolazs/ProjectDodo · Licencia: MIT · Inspeccionado: 2026-12-05
- Última release: v0.12.1 (2026-12-01) · Fichero de Windows: `ACNHRecomp-v0.12.1-windows-x64.zip` (188 401 139 bytes; las pre-releases son sólo de Android) · `asset`: `^ACNHRecomp-.*-windows-x64\.zip$`
- Manifiesto (`recomplauncher.json`): sí, desde 0.12.1. El README dice «This has not been tried with RecompLauncher itself yet, on any system» (issues #108 y #115, «RecompLauncher support»).

## Qué pone el jugador

- `game` (obligatorio, carpeta): «Your own extracted copy with update 3.0.3: one folder with exefs and romfs inside. No NSP, XCI or keys.» `check: {"nup_build_id": "FF1D1C05670DB6021C85B624A710B963"}` (build ID de `exefs/main` de la 3.0.3).
- `dlc` (opcional, carpeta): «Happy Home Paradise: the extracted RomFS folder of your own add-on, with Model directly inside.»
- Versiones (`docs/VERSIONS.md`, build ID de `main`): 1.0.0 `7FC1BAFF976AECA414520CB89F4616CB`, 2.0.7 `0948E48778171EE6D5D7A65813ED5FCC`, 3.0.2 `FCD2BB238ABE99E925B4E452DF1F41F1`, 3.0.3 `FF1D1C05670DB6021C85B624A710B963`. La 3.0.2 y la 3.0.3 reciben todos los arreglos (60 FPS nativos, panorámico, ratón); sólo la 3.0.3 juega online. Title ID `01006F8002326000`.

## Preparación (build)

- Orden: `acnh_prepare.exe "<carpeta>" --dlc=<carpeta> --out "{data}/game" --progress`. Label: «Building the game from your copy (this can take a while)».
- Formato (`prepare/prepare_cli.cpp`): un bucle de 250 ms imprime `progress <d>.<dd> <etapa>` cuando cambia el texto o cada 30 s (para que un enlace largo no parezca colgado). Durante el enlace añade `: linking …` (el texto del elemento desde «linking »). Además imprime `[<etapa>]` al empezar cada etapa y `  <texto>` (dos espacios) por cada línea de log.
- Etapas (nombre impreso, en minúsculas; pesos `kWeight` de `prepare/prepare.cpp`):

| Etapa | Tramo | Qué hace |
|---|---|---|
| `check` | 0–0,02 | entradas, versión, carpeta, plataformas, zig, espacio libre |
| `exefs` | 0,02–0,04 | copia el ExeFS |
| `recompile` | 0,04–0,22 | traduce `main`, `sdk` y `subsdk0` a C++; en 3.0.2/3.0.3 con la variante SpeedFix de 60 FPS (si falla, reintenta sin ella) |
| `shaders` | 0,22–0,34 | `spirv_harness --prepare` → `spirv.pak` |
| `packs` | 0,34–0,50 | `romfs.pak` (unos 10,5 GB) y `aoc/<n>/` |
| `compile` | 0,50–0,98 | compila `game\windows-x64\acnh_game.dll` (la etapa larga) |
| `finish` | 0,98–1 | escribe `.import\index.tsv`, `game.ini` y `.import\complete` |

- Final: `progress 1 Ready` y `ready: <carpeta> (abi <abi>)`, código 0. Fallo: `acnh_prepare: <motivo>` (o `cancelled`) en stderr. Códigos: 0 listo, 2 rechazado (ficheros, carpeta, espacio, herramientas), 1 falló una etapa, 4 cancelado, 64 orden mal escrita (imprime el uso y `acnh_prepare: <qué>`).
- Mensajes útiles: «This game isn't prepared yet: choose your own extracted copy (a folder with exefs and romfs).» (sin copia y sin carpeta preparada, código 64); «--dlc needs a folder» (`--dlc=` vacío, 64); «acnh_prepare: a preparation is running already» (1); «not enough free space for the game folder: X needed, Y free on <carpeta>» (2); «the shaders are converted from the extracted RomFS: pick its folder (this game folder has only romfs.pak, and no shaders converted for this version)» (2).
- Sin copia: si `{data}\game` tiene `game.ini` y `.import\`, la prepara otra vez desde lo que contiene («as the launcher's Prepare again»). Con copia o sin ella, conserva lo que ya está bien: log «romfs.pak: written before from this RomFS (N files), kept», «shaders: converted before, kept», «every platform chosen has its library built from this main for this version of Project Dodo: kept».
- `done`: `{data}/game/game.ini` y `{data}/game/.import/complete`. `finish` los reescribe en cada ejecución correcta; `.import/complete` se borra al cambiar de versión o al sustituir contenido. Nunca imprime «Already built». No usa `wrong-input`.
- Duración: no encontrado para `acnh_prepare`. Como referencia, la compilación desde el código fuente (README, 12 hilos, 30 GB de RAM): Recompile unos 8 min, Shaders unos 2 min, Build «1 to 2 hours the first time». Issue #116 («Rebuilding Installation Stuck»): parado en el 99 % durante el enlace; la 0.12.0 no mostraba progreso ahí.
- `prepare.options`: ninguna (la CLI tiene `--platforms`, `--no-60fps`, `--jobs`, `--x86-level v2|v3`, `--in-place`, que el manifiesto no usa).
- Requisitos (README): Windows 10/11 x64, CPU con SSE4.2 (más rápido con AVX2), GPU con Vulkan 1.3. «There are no tested minimum or recommended specifications for 30 or 60 FPS yet». Espacio: unos 10,5 GB de juego y la preparación necesita más (lo comprueba en `check`). `system`: Windows 10.0.18362 + Vulkan 1.3.

## Partidas

- `saves` del manifiesto (12, en este orden): `{data}/game/user/device_save`, `…/device_save.size`, `…/profiles`, `…/save`, `{data}/game/users.txt` y `{data}/game/user/save_4e584855534552310000000000000002` … `…0008` (jugadores 2 a 8).
- Qué es cada uno: `device_save` = la isla (`main.dat`, `mainHeader.dat`, `Villager0\personal.dat`…; una isla por consola); `profiles` = copias de perfil del propio juego (`active.txt`); `save` y `save_<uid>` = los datos de cada jugador; `users.txt` = la lista de jugadores.
- Copiar los 12, en ese orden: `tests/recomplauncher_test.py` dice que el orden no cambia entre versiones «its copies are restored by position: only add at the end».
- Lo que no se copia, y está bien así (el manifiesto nombra subcarpetas concretas, no `user` entero): `{data}\game\nextendo_account.json` (los tokens de la cuenta; dice «Do not share that file»), `user\backups\` (10 copias manuales + 3 automáticas por isla), `user\replaced\` y `device_save.old`. No hay que sustituir la lista por `{data}/game/user`.
- Privacidad (README): `users.txt` puede llevar los 10 primeros caracteres del nombre de la cuenta de Windows; `nx_play.log` puede llevar ese nombre, carpetas y el usuario de Nextendo.
- README, «With RecompLauncher»: prepara una carpeta nueva, así que una isla anterior no está; hay que exportarla (Saves > Export) e importarla. Antes de desinstalar, copiar `recompdata/game/user`. La importación del juego (F1 > Saves) lee JKSV, Checkpoint, forks de yuzu, Ryujinx/Ryubing y otra copia de Dodo; exporta `ACNH-<fecha>-<hora>/` o `.zip`.

## Ajustes

- Fichero: `{data}\game\config.ini`, con secciones (`[video]` + `fullscreen` = `video.fullscreen`); el juego lo reescribe agrupado y con la cabecera `# Project Dodo settings…`. Las claves `seccion/clave` del manifiesto son compatibles.
- En el manifiesto (9): `game/language` (auto, en-US, en-GB, es, es-419, fr, fr-CA, de, it, nl, ru, ja, ko, zh-CN, zh-TW, pt-BR), `video/fullscreen`, `video/resolution` (window/native/540/720/1080/1440/2160), `video/frame_rate` (30/60), `video/antialiasing` (off/fxaa/ssaa15/ssaa2), `video/shadows` (on/low/off), `video/anisotropy` (game/2/4/8/16), `video/vsync`, `video/show_fps`.
- Útiles fuera del manifiesto (`runtime/src/config.cpp`): `video.preset` (custom/quality/balanced/low), `video.mode` (docked/handheld), `video.upscaler` (linear/fsr) + `video.fsr_sharpness_pct`, `video.aspect`, `video.frame_gen` (off/builtin/fsr/lsfg; `fsr` es la de AMD, `lsfg` necesita lsfg-vk y tu propio `Lossless.dll`), `video.hdr` (scrgb/hdr10), `video.temporal` (fsr/dlaa), `video.gpu` (auto/discrete/integrated), `audio.volume`, `audio.reverb`, `audio.mute_background`, `input.layout` (console/xbox), `input.rumble`, `game.time_travel_enabled`, `game.mods`, `game.mod_fetch`, `online.mode` (nextendo/local), `online.enabled`.
- Ojo: `frame_rate 60` sin el mod SpeedFix hace que el juego vaya al doble de velocidad; el juego lo activa solo (ver Mods).

## Mods

- Dónde: `{data}\game\mods\<id>\romfs\…` (LayeredFS: sólo sustituye ficheros existentes). Parches JSON NookKit en `romfs\NookKit\{Message,Bcsv,Pack}\`, aplicados en memoria.
- Activación y orden: `[game] mods = a,b` en `config.ini` (separados por comas; gana el primero). Se aplica en el siguiente Jugar.
- Incluidos: `ptbr` y `speedfix60`, copiados en cada inicio desde `mods\` del paquete + `bundle.txt` (salvo `game.mod_fetch = off` o `NX_MOD_FETCH=0`); se activan solos con `pt-BR` y con 60 FPS.
- Importación: carpeta o zip con `romfs/` (hasta 3 niveles, p. ej. `atmosphere\contents\01006F8002326000\romfs`), `NookKit/` suelto o `.json` sueltos. ExeFS/Skyline no se importa.
- El gestor de mods está en «ACNHRecomp Launcher.exe», que RecompLauncher no abre (arranca `acnh.exe`). Issue #133 («Mod Support») pide integración con GameBanana.

## Logros

- **El juego apunta los suyos en la partida:** los de las millas Nook, con lo que llevas contado de cada uno y la fecha de cada meta. El port no los enseña ni tiene otros.
- **Los pone el launcher: 45**, en español, con la lista `acnh` del catálogo: bichos, peces y mar 16, la isla 10, vecinos y visitas 10 y casa y taller 9. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher. Tampoco son los nombres del juego.
  - Salen de `{data}\game\user\device_save\Villager?\personal.dat`, que solo se lee (`src/main/savereaders/more.ts`, `acnh`). La fecha de cada uno es la que apuntó el juego.
  - La partida va tapada con AES-128-CTR, y con qué se destapa lo dice su propia cabecera, `personalHeader.dat`: no hace falta ninguna clave.
  - Dónde están los datos depende de la versión de la partida: de la 1.0.0 a la 3.0.3. Con otra, o sin la cabecera, el launcher dice que no la puede leer y enseña los que ya tenía apuntados.
  - El formato, de [NHSE](https://github.com/kwsch/NHSE) (`RevisionChecker.cs`, `Encryption.cs`, `PersonalOffsets*.cs` y `LifeSupportAchievement.cs`): los datos, no su código.
- **Comprobado con partidas de verdad** de la consola, de tres versiones del juego, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`). Cada meta es una de las del propio juego.

## Extras

- Nextendo Online (`docs/NEXTENDO.md`): sólo 3.0.3 (si no, error 2306-0819); visitas, Dodo Codes, diseños, Happy Home Network, NookLink. Requiere `curl` en el PATH y una cuenta con correo confirmado y Discord vinculado. Errores conocidos 2306-0802, 2618-0513, 2618-0519. Clave `online.mode = nextendo`.
- Juego local (`docs/LOCAL_PLAY.md`): `online.enabled=1`; protocolo de ldn_mitm (también con una Switch); hasta 8 jugadores; misma red o VPN tipo ZeroTier/Hamachi.
- amiibo, viaje en el tiempo, Discord Rich Presence, app de cámara, menú F1 en 12 idiomas, app de Android que usa la carpeta preparada en el PC.
- Enlaces: Discord https://discord.gg/VJW9Dtdu7a · wiki de GitHub activa · https://github.com/sponsors/Nycolazs · https://ko-fi.com/nycolazs.
- Issues abiertas: #116 (reconstrucción parada), #108 y #115 (RecompLauncher), #133 (mods), #48 (carpeta más pequeña: NSZ, zip); gráficos y rendimiento #127, #125 (Intel Iris Xe), #122, #121 y #118 (ultrapanorámico), #103, #97, #79, #49 (Intel UHD 630); cierres #126, #107, #83; Android #110, #109, #105, #94, #80.

## Qué debe hacer el launcher

Revisado el 2026-12-05 a las 22:50.

Lo que ya hace bien con este juego:
- En una reconstrucción el diálogo no rellena `game` ni el DLC (`Dialogs.tsx`, `partOfCopy`), y `runPrepare` quita el DLC si es el mismo de antes (`launcher.ts`, l. 293–306). `acnh_prepare` recibe sólo `--out {data}/game --progress` y prepara otra vez desde la carpeta: sin copia, toma como entrada la carpeta ya preparada si tiene `game.ini` y `.import\` (`prepare/prepare_cli.cpp`).
- Un DLC nuevo sin la copia: el launcher pide también la copia (`launcher.ts`, l. 304–305), aunque `acnh_prepare` lo aceptaría solo. Con la carpeta preparada como entrada, `add_ons()` copia el DLC en `aoc/<n>/` («Nothing in aoc/ is ever deleted», `prepare/prepare.cpp`). Mejora menor: permitirlo en este juego.
- Los `done` se reescriben en cada éxito.
- Las líneas `progress` se repiten cada 30 s, así que la regla de una hora sin salida no salta.

Pendiente:

1. Parche de catálogo (abajo):
   - `asset` y enlace de Discord;
   - las etapas en español: llegan como palabras sueltas en inglés (`check`, `packs`, `compile`…);
   - el aviso de la isla anterior y de guardar la copia;
   - dos reglas `wrong_input`. La de «pick its folder» cubre el caso en que una versión nueva tiene que volver a convertir los shaders y en la carpeta sólo queda `romfs.pak`: entonces sale con código 2 y hay que elegir la copia;
   - `prepare.exit_codes` con el significado de cada código: 2 rechazado (ficheros, carpeta, espacio, herramientas), 1 falló una etapa, 4 cancelado, 64 falta la copia u orden mal escrita. El motivo concreto sigue saliendo en las últimas líneas (`acnh_prepare: …` en stderr);
   - 10 ajustes. `frame_rate` se sustituye para añadir `60native`, y el preajuste escribe sus claves como hace la pantalla del juego: en `config.ini` un preajuste sólo rellena las claves que faltan.
2. `check.nup_build_id` para carpetas: leer 16 bytes en el offset 0x40 de `<carpeta>\exefs\main` y compararlos en hexadecimal con `FF1D1C05670DB6021C85B624A710B963`. Si no coinciden, nombrar la versión con la tabla de «Qué pone el jugador». Hoy sólo se aplica `check.file`.
3. Etapa `compile` (0,50–0,98): enseñar el tiempo transcurrido dentro de la etapa y avisar de que puede tardar. Su duración con `acnh_prepare` no está medida; la compilación desde el código fuente tarda 1–2 h la primera vez.
4. Copias de seguridad: no cambiar el orden de los 12 `saves`, porque `saves.ts` también guarda cada copia por su posición (`index`). Avisar de que `users.txt` lleva parte del nombre de la cuenta de Windows antes de subirlo a GitHub.
5. Pestaña Mods para este formato:
   - carpeta `{data}\game\mods\<id>\romfs`;
   - activos y orden en `[game] mods = a,b` (comas; gana el primero);
   - `ptbr` y `speedfix60` fijos, porque los activan el idioma y los 60 FPS.
   El gestor del proyecto está en «ACNHRecomp Launcher.exe», que nuestro launcher no abre.

```json
{
  "asset": "^ACNHRecomp-.*-windows-x64\\.zip$",
  "links": [ { "label": "Discord", "url": "https://discord.gg/VJW9Dtdu7a" } ],
  "manifest": {
    "prepare": {
      "after": "Si ya tenías una isla en otra instalación, expórtala allí (Saves > Export) e impórtala en esta (F1 > Saves). Guarda tu copia extraída: una versión futura puede necesitarla para volver a convertir los shaders.",
      "texts": {
        "check": "Comprobando tu copia",
        "exefs": "Copiando el código del juego",
        "recompile": "Recompilando el código del juego",
        "shaders": "Convirtiendo los shaders",
        "packs": "Empaquetando los archivos del juego (unos 10,5 GB)",
        "compile": "Compilando el juego para este PC (la parte larga)",
        "/^compile: linking.*$/": "Enlazando el juego (puede estar un rato sin moverse)",
        "finish": "Terminando",
        "Ready": "Listo"
      },
      "wrong_input": [
        { "match": "This game isn't prepared yet", "input": "game", "reason": "Elige tu copia extraída con la actualización 3.0.3 (una carpeta con exefs y romfs)." },
        { "match": "the shaders are converted from the extracted RomFS: pick its folder", "input": "game", "reason": "Hay que volver a convertir los shaders: elige otra vez la carpeta de tu copia extraída." }
      ],
      "exit_codes": { "1": "Una etapa de la preparación ha fallado: el motivo está en las últimas líneas («acnh_prepare: …»).", "2": "La preparación no ha empezado: no valen tu copia, la carpeta del juego, el espacio libre o las herramientas (lo dicen las últimas líneas).", "4": "Preparación cancelada.", "64": "Falta tu copia del juego o la orden está mal escrita (lo dicen las últimas líneas)." }
    },
    "settings": [
      { "id": "frame_rate", "label": "Fotogramas por segundo", "group": "Video", "defaults": { "video/frame_rate": "30" }, "choices": [ { "label": "30 (como la consola)", "set": { "video/frame_rate": "30" } }, { "label": "60 con el mod SpeedFix", "set": { "video/frame_rate": "60" } }, { "label": "60 nativos", "set": { "video/frame_rate": "60native" } } ] },
      { "id": "preset", "label": "Preajuste", "group": "Video", "choices": [ { "label": "Personalizado", "set": { "video/preset": "custom" } }, { "label": "Calidad", "set": { "video/preset": "quality", "video/mode": "docked", "video/resolution": "native", "video/upscaler": "linear", "audio/reverb": "1" } }, { "label": "Equilibrado", "set": { "video/preset": "balanced", "video/mode": "handheld", "video/resolution": "native", "video/upscaler": "fsr", "audio/reverb": "1" } }, { "label": "PC modesto", "set": { "video/preset": "low", "video/mode": "docked", "video/resolution": "540", "video/upscaler": "fsr", "video/frame_gen": "off", "audio/reverb": "0" } } ] },
      { "id": "mode", "label": "Modo de la consola", "group": "Video", "choices": [ { "label": "Sobremesa", "set": { "video/mode": "docked" } }, { "label": "Portátil", "set": { "video/mode": "handheld" } } ] },
      { "id": "upscaler", "label": "Escalado", "group": "Video", "choices": [ { "label": "Lineal", "set": { "video/upscaler": "linear" } }, { "label": "FSR 1", "set": { "video/upscaler": "fsr" } } ] },
      { "id": "temporal", "label": "Antialiasing temporal", "group": "Video", "choices": [ { "label": "No", "set": { "video/temporal": "off" } }, { "label": "FSR", "set": { "video/temporal": "fsr" } }, { "label": "DLAA", "set": { "video/temporal": "dlaa" } } ] },
      { "id": "frame_gen", "label": "Generación de fotogramas", "group": "Video", "choices": [ { "label": "No", "set": { "video/frame_gen": "off" } }, { "label": "La del juego", "set": { "video/frame_gen": "builtin" } }, { "label": "FSR (AMD)", "set": { "video/frame_gen": "fsr" } } ] },
      { "id": "hdr", "label": "HDR", "group": "Video", "choices": [ { "label": "No", "set": { "video/hdr": "off" } }, { "label": "scRGB", "set": { "video/hdr": "scrgb" } }, { "label": "HDR10", "set": { "video/hdr": "hdr10" } } ] },
      { "id": "reverb", "label": "Reverberación", "group": "Audio", "choices": [ { "label": "Sí", "set": { "audio/reverb": "1" } }, { "label": "No (ahorra CPU)", "set": { "audio/reverb": "0" } } ] },
      { "id": "online_mode", "label": "Juego en línea", "group": "Online", "defaults": { "online/mode": "nextendo" }, "choices": [ { "label": "Nextendo (cuenta propia)", "set": { "online/mode": "nextendo" } }, { "label": "Desactivado", "set": { "online/mode": "local" } } ] },
      { "id": "local_play", "label": "Juego local entre PCs", "group": "Online", "defaults": { "online/enabled": "0" }, "choices": [ { "label": "No", "set": { "online/enabled": "0" } }, { "label": "Sí", "set": { "online/enabled": "1" } } ] }
    ]
  }
}
```

Comprobación del parche:
- es JSON válido;
- se ha unido al manifiesto real con la lógica de `mergeManifest`;
- los textos y las reglas se han probado con una copia de `makeTranslator` y del filtro de `wrong_input`.

Origen de los valores:
- `config.cpp` (`kMappings` y `presets()`): `video.frame_gen` (`builtin`, `fsr`), `video.temporal` (`fsr`, `dlaa`), `video.hdr` (`scrgb`, `hdr10`), `60native` y los presets;
- `docs/NEXTENDO.md`: `online.mode`, con `nextendo` por defecto;
- `docs/LOCAL_PLAY.md`: `online.enabled`.

## Qué hace ya el launcher y qué falta

Hecho:

- **Parche aplicado en el catálogo:**
  - `asset` y enlace de Discord;
  - las etapas en español;
  - 2 reglas `wrong_input`;
  - `prepare.exit_codes` (1, 2, 4 y 64);
  - 10 ajustes (`frame_rate` con `60native`);
  - el aviso de la isla anterior.
- **Se comprueba la versión de tu copia** (`check.nup_build_id` en carpetas). Se lee el build ID de `exefs\main` y, si no es la 3.0.3, se dice cuál es: 1.0.0, 2.0.7 o 3.0.2 (`versions` en el catálogo).
  - Probado con carpetas falsas de cada versión, sin `exefs\main`, con un `main` que no es NSO y con uno cortado.
- **«Tiempo en este paso»** junto al texto del paso, para la etapa larga de compilación.
- **Copias de partidas** sin la cuenta de Nintendo (`saves_exclude`).
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»).

Falta:

- **Pestaña Mods** (prioridad media): `{data}\game\mods\<id>\romfs` y `[game] mods = a,b`, con `ptbr` y `speedfix60` fijos.
- **Aviso sobre `users.txt`** (prioridad baja): lleva parte del nombre de la cuenta de Windows. Va a tu repositorio privado, pero conviene decirlo.
- **Añadir el DLC sin la copia** (prioridad baja): `acnh_prepare` lo admite, pero el launcher pide también la copia en todos los juegos.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v0.13.0; código en la etiqueta `v0.13.0`).

### Fichero

- La release trae `ACNHRecomp-v0.13.0-linux-x64.tar.gz` (106 MB; 381 MB descomprimido, 12.102 ficheros, todo dentro de `ACNHRecomp/`). 18 releases traen uno (inspección automática, `report.md`).
- El launcher lo elige solo: tar con «linux» y x64. No hay AppImage ni `.deb`. No hace falta `linux.asset`.
- Lo hace la CI en Ubuntu 22.04 (glibc 2.35) (`.github/workflows/build.yml`, l. 130-183; `tools/package_release_linux.sh`, l. 1-8). Dentro (`package_release_linux.sh`, l. 46-97):
  - `ACNHRecomp Launcher`: la ventana del juego;
  - `acnh` (x86-64-v3, AVX2) y `acnh_compat` (x86-64-v2, para CPU sin AVX2): la ventana elige uno;
  - `acnh_prepare`: la preparación por línea de órdenes;
  - `libSDL3.so.0`, `libvpx`, `libvorbis` y `libogg` junto a ellos (`$ORIGIN`);
  - `tools/zig/` y `tools/shaders/spirv_harness` (NativeAOT, sin .NET), `mods/` (pt-BR y SpeedFix), `Start ACNHRecomp.sh` y `recomplauncher.json`.
- Al ser un tar, lo descomprime el `tar` del sistema: conserva permisos y enlaces.

### Qué abre y preparación

- Su `recomplauncher.json` es el mismo del repositorio y del zip de Windows (`package_release_linux.sh`, l. 94). Nombra los programas de los tres sistemas (l. 31-62):
  - prepara `acnh_prepare <carpeta> --dlc=… --out {data}/game --progress`, y termina con `{data}/game/game.ini` y `{data}/game/.import/complete`;
  - juega `ACNHRecomp Launcher` con `RECOMPLAUNCHER=1`, `NX_DATA_ROOT={data}/game` y `NX_LOG`.
- En Linux encuentra `acnh_prepare` y `ACNHRecomp Launcher`, sin `.exe`. No hace falta `linux.exe`.
  - `Start ACNHRecomp.sh` solo abre el mismo programa.
- La preparación es la misma que en Windows: los mismos textos, `exit_codes` y reglas del catálogo. Usa el Zig y la herramienta de shaders que trae el tar, sin descargar nada (`package_release_linux.sh`, l. 72-83).
  - Compila el código para `game/linux-x64/` (l. 7). Una carpeta preparada en Windows no vale para jugar en Linux, ni al revés: se prepara en cada sistema.
- Con `RECOMPLAUNCHER=1`, su ventana no busca versiones nuevas (`launcher/desktop.cpp`, l. 328-340).

### Partidas

- El juego usa la carpeta de `NX_DATA_ROOT`, que el manifiesto fija en `{data}/game` (`runtime/src/platform_linux.cpp`, l. 230-233).
  - Las 12 entradas del PC (`{data}/game/user/...` y `{data}/game/users.txt`; manifiesto, l. 63-76) son las mismas rutas en Linux.
- Son los mismos ficheros: el mismo programa. Sin `linux.saves`, las copias van y vienen entre el PC y Linux, en el mismo orden. `saves_exclude` (`nextendo_account.json`) vale igual.
- `users.txt` puede llevar parte del nombre de la cuenta: aquí, el usuario de Linux (ver «Partidas»).
- La ventana guarda su `launcher.ini` con `SDL_GetPrefPath`, en `~/.local/share/ACNHRecomp/` (`launcher/files.cpp`, l. 197-206). No es partida.
  - Sin el launcher, la carpeta del juego por defecto sería `~/.local/share/ACNHRecomp/Game` (l. 208-220).

### Ajustes, mods y logros

- `{data}/game/config.ini`, como en Windows (manifiesto, l. 94-102). Los 9 ajustes del manifiesto y los 10 del catálogo valen igual.
- Mods: `{data}/game/mods`, como en Windows. La primera vez, el juego copia ahí pt-BR y SpeedFix del `mods/` del tar (`package_release_linux.sh`, l. 92-93; `README.txt`, l. 31-33).
- Logros: los del launcher, como en Windows (`{data}` es la misma carpeta).

### Requisitos y problemas

- x86-64 con SSE4.2 (con `acnh_compat`, sin AVX2), glibc 2.35 o más nueva y Vulkan 1.3 (Mesa o NVIDIA) (`README.txt` del tar, l. 39-40; manifiesto, l. 465-470).
- Si hay `DISPLAY`, prefiere X11 (XWayland) a Wayland: con Wayland, libdecor con GTK cerraba el juego en algunos GNOME. `SDL_VIDEO_DRIVER` manda sobre eso (`runtime/src/platform_linux.cpp`, l. 914-917).
- Issues de Linux: los de cuelgues y pantallas negras (#7, #40 y #100) están cerrados. Abiertos, ninguno solo de Linux. #122 (tirones) no dice el sistema.
- No hay nada de Wine ni Proton: la versión de Linux es nativa.

### Qué hace ya el launcher en Linux y qué falta

- Ya, sin datos del catálogo:
  - elige y descomprime el tar y quita `ACNHRecomp/`;
  - lee su manifiesto, prepara con `acnh_prepare` y juega con `ACNHRecomp Launcher`;
  - las partidas van y vienen con el PC (todo en `{data}/game`).
- Falta, prioridad baja: probarlo en Linux con una copia de prueba (preparación, Jugar y restaurar una copia del PC).
- Falta, prioridad baja: el aviso de `users.txt` (ya pendiente en Windows) vale también para el usuario de Linux.

## Fuentes

- https://github.com/Nycolazs/ProjectDodo/blob/main/recomplauncher.json · tests/recomplauncher_test.py
- https://github.com/Nycolazs/ProjectDodo/blob/main/prepare/prepare_cli.cpp · prepare/prepare.cpp · prepare/prepare.h · prepare/README.md
- https://github.com/Nycolazs/ProjectDodo/blob/main/runtime/src/config.cpp · runtime/src/saves.h · runtime/src/save_profiles.h · runtime/src/save_storage.h · runtime/src/mod_manager.h · runtime/src/mod_manager.cpp · runtime/src/mod_fetch.cpp · runtime/src/nookkit.h
- https://github.com/Nycolazs/ProjectDodo/blob/main/docs/VERSIONS.md · docs/NEXTENDO.md · docs/LOCAL_PLAY.md · README.md («With RecompLauncher», requisitos, tabla de compilación)
- https://github.com/Nycolazs/ProjectDodo/releases/tag/v0.12.1 · https://github.com/Nycolazs/ProjectDodo/issues (títulos consultados el 2026-12-05)
- Launcher, revisado a las 22:50: `src/main/launcher.ts` (`runPrepare`, reconstrucción sin copia, `trackerOpts`, `done`), `src/main/manifest.ts` (`mergeManifest`, `rebuildsWithoutCopy`, `saveSpecs`), `src/main/build.ts` (`makeTranslator`), `src/main/saves.ts` (`index`, `excludeRe`), `src/main/config.ts` (`readGameSettings`, `lineSet`), `src/renderer/src/components/Dialogs.tsx` (`SetupDialog`)
- Linux (etiqueta `v0.13.0`): `ACNHRecomp-v0.13.0-linux-x64.tar.gz` leído (lista, `recomplauncher.json`, `README.txt`, `Start ACNHRecomp.sh`); https://github.com/Nycolazs/ProjectDodo/tree/v0.13.0 — `tools/package_release_linux.sh`, `.github/workflows/build.yml`, `launcher/main.cpp`, `launcher/files.cpp`, `launcher/desktop.cpp`, `runtime/src/platform_linux.cpp`
- Linux: issues #7, #40, #100 (cerrados) y #122 (abierto)
- Linux, launcher (estado a 2026-12-18): `src/main/platformcore.ts`, `src/main/archive.ts` (`extractTar`), `src/main/manifest.ts` (`gameManifest`), `src/main/saves.ts`
