# Sonic Mania · RSDKv5 Decompilation + Sonic Mania Decompilation

- **Estado: no se puede instalar con el launcher actual.**
  - En Windows, el juego sale de dos releases de dos repositorios: el motor (`RSDKv5.exe`) de RSDKv5-Decompilation y la lógica del juego (`Game.dll`) de Sonic-Mania-Decompilation.
  - Una entrada del catálogo tiene un solo `repo` y un solo `asset` ([L] `src/shared/types.ts` L24–36), y el instalador descarga un solo fichero ([L] `src/main/installer.ts` L47–135).
  - Más abajo está lo que haría falta y la entrada que quedaría.
- Repositorios y licencias:
  - **RSDKModding/RSDKv5-Decompilation**, el motor. Licencia propia, «RSDKv5(U) Decompilation Source Code License v2.1» (GitHub: «NOASSERTION»).
  - **RSDKModding/Sonic-Mania-Decompilation**, el juego. Licencia propia, «Sonic Mania Decompilation Source Code License v1» (GitHub: «NOASSERTION»). Pide que no haya uso comercial ni se repartan datos del juego ([M] `LICENSE.md`).
  - Inspeccionado: 2026-12-10.
- **Última release:** v1.1.1 (2025-11-01) en los dos, con la misma etiqueta. La v1.1.0 (2024-09-08) también salió el mismo día en los dos.
- **Ficheros de Windows** (64 bits; hay también `v5-windows.zip` y `mania-windows.zip`, de 32):

  | Repositorio | Fichero | Tamaño | sha256 | Dentro |
  |---|---|---|---|---|
  | RSDKv5 | `v5-windows-x64.zip` | 1,5 MB | `5a4629ecbdf6f32da9f620b9c3167b6c26b5a112ee81e54ce1574d91d62bdf61` | `RSDKv5.exe` (1,2 MB) y `RSDKv5U.exe` (1,6 MB), nada más |
  | Sonic Mania | `mania-windows-x64.zip` | 2,8 MB | `7a0698087e3ffdb1eff2e4f8dfe8b17bdfcef879cf07dc2a9294d241bbdcc356` | `v5/Game.dll` y `v5U/Game.dll` (3,0 MB cada una), sin exe |

  - `asset`: `^v5-windows-x64\.zip$` (motor) más `^mania-windows-x64\.zip$` (juego).
  - Las primeras (2022-08-15) eran distintas: `Windows.rar` en la v1.0.0 del motor y `SonicMania-win.zip` en la `v1.0.0-win` del juego, que no lleva la misma etiqueta.
- Manifiesto (`recomplauncher.json`): no, en ninguno de los dos.
- **La app Android lo trae todo junto**: `rsdkv5_mania.apk` lleva el motor y el juego compilados a la vez. Por eso allí basta un APK.
- Fuentes abreviadas:
  - **[V5]** RSDKv5-Decompilation en `v1.1.1` (`bd59396`). `master` lleva 13 commits más; en `DummyCore.cpp` solo cambian las esperas simuladas.
  - **[M]** Sonic-Mania-Decompilation en `v1.1.1` (`56cf1bb`). `master` lleva 15 commits más, sin tocar `SaveGame` ni `Options`.
  - **[A]** el informe Android, `catalog/inspecciones/android/sonic-mania.md`. **[I]** issues. **[L]** este launcher.
  - «L…» son líneas.

## Qué pone el jugador

- **El `Data.rsdk` de su Sonic Mania de PC** (Steam o Epic), que está en la carpeta del juego. El README da también las versiones de consola como fuente ([M] `README.md` L1–12).
- **La versión de Netflix no vale** ([M] `README.md` L12 y L133–134).
- **Mania Plus (Encore, Mighty y Ray) va apagado** en las releases, aunque se tenga el DLC ([V5] `FAQ.md` L2–3). La CI compila con `RETRO_DISABLE_PLUS=ON` ([V5] `.github/workflows/build.yml` L9).
- **Las partidas del juego oficial de PC valen**: basta copiar su `SaveData.bin` a la carpeta de la decompilación ([M] `README.md` L17).

## Preparación

Hoy, a mano. Así lo dejaría el launcher si supiera bajar los dos ficheros:

1. `RSDKv5.exe` del zip del motor.
2. `v5/Game.dll` del zip del juego, **junto al exe y con el nombre `Game.dll`**.
3. El `Data.rsdk` del jugador, en la misma carpeta.

- **Por qué esa DLL.**
  - El motor abre la lógica con el nombre de `Game:gameLogic` (por defecto `Game`; [V5] `RSDKv5/RSDK/User/Core/UserCore.cpp` L331). En Windows usa el nombre tal cual, sin carpeta ([V5] `RSDKv5/RSDK/Core/RetroEngine.cpp` L1285–1293). `Link::Open` le añade `.dll` ([V5] `RSDKv5/RSDK/Core/Link.hpp` L416 y L470–485) y la carga con `LoadLibraryA` (L449), que la busca primero en la carpeta del exe.
  - La de `v5/` es de la revisión 2, la de `RSDKv5.exe`: las dos CI compilan `v5` con `RETRO_REVISION=2` y `v5U` con 3 ([V5] `build.yml` L10–11; [M] `.github/workflows/build.yml` L10–11 y L50–62).
  - Si la revisión no casa, el motor no la enlaza (L1298–1303). Si no está, apunta «Failed to open game logic file» y se queda sin juego (L1319–1324).
  - `RSDKv5U.exe` (el de Sonic Origins, que también lleva v3 y v4) iría con `v5U/Game.dll`. Para Mania no hace falta.
- **El `Data.rsdk`** se busca en la misma carpeta de usuario que las partidas ([V5] `RSDKv5/RSDK/Core/Reader.cpp` L114).
- **Primer arranque.** Sin `Settings.ini`, el motor lo crea con todo por defecto ([V5] `UserCore.cpp` L490–557).

## Partidas

En Windows, la carpeta de usuario (`userFileDir`) es `""` ([V5] `RSDKv5/RSDK/User/Core/UserStorage.cpp` L1150–1171). Todo es relativo a la carpeta de trabajo; con el launcher ([L] `src/main/launcher.ts` L281), `{install}`. Las partidas se leen y se escriben con `LoadUserFile` y `SaveUserFile`, sin cabecera (`UserStorage.cpp` L1027–1101):

| Fichero | Qué es | Tamaño | ¿Compartir? |
|---|---|---|---|
| `SaveData.bin` | Las partidas: `globals->saveRAM`, 0x4000 enteros de 32 bits ([M] `SonicMania/GameVariables.h` L210; `Objects/Global/SaveGame.c` L199–223). Sin comprimir | 65 536 bytes | **sí** |
| `Achievements.bin` | Los 18 logros, un entero por logro (1 es conseguido), en el orden de `UserCore.cpp` L108–125 (L127–136 y L181–191) | 1 024 bytes | **sí** |
| `TimeAttackDB.bin`, `ReplayDB.bin` | Bases de datos de Mania Plus: récords de contrarreloj y lista de repeticiones ([M] `Objects/Helpers/TimeAttackData.c` L436–468; `ReplayDB.c` L27–51). Comprimidas con zlib ([V5] `UserStorage.cpp` L789; `RSDKv5/RSDK/User/Dummy/DummyStorage.cpp` L150–156) | variable | **no** (ver abajo) |
| `Replay_XXXXXXXX.bin` | Repeticiones ([M] `Objects/Global/ReplayRecorder.c` L316, L404 y L526) | variable | no |
| `Settings.ini` | Ajustes del motor ([V5] `UserCore.cpp` L287) | texto | no |

- **No dependen de los ajustes ni de dónde esté `Data.rsdk`.** `Game:dataFile` cambia el nombre del paquete, no la carpeta.
- **Solo cambian de sitio con un mod** que lleve `RedirectSaveRAM=true`: van a `{install}\mods\<carpeta>\` ([V5] `RSDKv5/RSDK/Core/ModAPI.cpp` L251–259).
- **`Achievements.bin`** se escribe al conseguir un logro ([V5] `RSDKv5/RSDK/User/Dummy/DummyAchievements.cpp` L14) y al salir (`UserCore.cpp` L141).
- **`Options.bin` no existe en Windows.**
  - Mania solo lo usa fuera de PC: en PC no lo lee (L106) y guarda sus opciones en `Settings.ini` (L134 y L158–165; [M] `Objects/Helpers/Options.c`).
  - En Windows el motor dice que la plataforma es PC ([V5] `DummyCore.cpp` L17–29).
  - En Android dice que es Switch (L24–25): allí sí escribe `Options.bin` (512 bytes, `GameVariables.h` L222).
  - Lleva idioma, filtro de pantalla, volúmenes, VSync y ventana ([M] `Objects/Helpers/Options.h` L11–27): son del aparato, no de la partida.

### Compartirlas con la app Android

- **`SaveData.bin` vale en los dos.**
  - Es el mismo motor (revisión 2) con el mismo juego: Windows compila con `-DRETRO_REVISION=2` y `-DRETRO_DISABLE_PLUS=ON`; el APK `rsdkv5_mania.apk`, con `-PRETRO_REVISION=2 -PRETRO_DISABLE_PLUS` ([V5] `build.yml` L9–10 y L150).
  - El juego, en los dos, con la versión por defecto: `GAME_VERSION` 6, la última de Steam ([M] `CMakeLists.txt` L26–30).
  - `SaveRAM` son solo enteros de ancho fijo ([M] `Objects/Global/SaveGame.h` L23–48), y x86-64 y ARM (arm64-v8a y armeabi-v7a) son little-endian. El fichero es el mismo byte a byte.
- **`Achievements.bin`:** igual, un bloque de `int32`.
- **`TimeAttackDB.bin` y `ReplayDB.bin` no se pueden compartir.**
  - Cada fila guarda en bruto dos `struct tm` de C, la fecha de creación y la de cambio ([V5] `UserStorage.cpp` L354–357 y L417–425; `UserStorage.hpp` L126–127).
  - `struct tm` ocupa 36 bytes con el compilador de Windows (9 enteros). En Android, la biblioteca de C le añade `tm_gmtoff` y `tm_zone`: 44 bytes en armeabi-v7a y 56 en arm64-v8a.
  - Un fichero de un lado se leería mal en el otro.
  - Los récords de contrarreloj y las repeticiones se quedan en cada aparato. Las repeticiones van atadas a `ReplayDB.bin`.
- **`Options.bin` y `Settings.ini` no se comparten:** son ajustes de cada aparato, y Windows ni siquiera tiene `Options.bin`.
- **Versiones.** El APK de la v1.1.1 se compila con el Mania de la rama principal del día (la CI no fija versión: [V5] `build.yml` L103–107), el 2025-11-01, el mismo día de la etiqueta v1.1.1 de Mania. `SaveGame` no ha cambiado desde entonces.
- **`saves` del PC**, en este orden:

  | Índice | PC | Android |
  |---|---|---|
  | 0 | `{install}/SaveData.bin` | `{storage}/<tu carpeta>/SaveData.bin` (hoy, índice 0 de la entrada Android) |
  | 1 | `{install}/Achievements.bin` | `{storage}/<tu carpeta>/Achievements.bin` (**hoy, índice 2**) |

  - **Hay que tocar la entrada Android.** Hoy sus `saves` son `SaveData.bin`, `Options.bin` y `Achievements.bin`.
  - Las copias emparejan las entradas por posición ([L] `src/shared/savesync.ts` L4–6). Así, el `Options.bin` del móvil caería en el sitio del `Achievements.bin` del PC.
  - Hay que dejarlas en `SaveData.bin` y `Achievements.bin`, en ese orden. `Options.bin` se quita, o va el último si el PC tolera una entrada de más.

### Cómo encontrar la carpeta en el móvil

- **La carpeta la elige el jugador** con el selector de Android (SAF) al abrir la app ([V5] `android/app/src/main/java/org/rems/rsdkv5/Launcher.java` L147–175 y L223–231).
  - La app guarda su dirección (un `content://…/tree/…`) en una línea del fichero `basePathStore`, dentro de su carpeta privada `files` (L36, L48 y L121–145). Ninguna otra app puede leerlo.
  - El permiso sobre la carpeta también es suyo (`takePersistableUriPermission`, L203), y no se comparte.
- **No hay carpeta por defecto en el código.** La guía de la entrada Android recomienda crear `Documents/SonicMania` ([A]).
- **Así que el launcher Android tiene que pedírsela al jugador** con su propio selector (`ACTION_OPEN_DOCUMENT_TREE`) y guardar su propio permiso.
  - Puede abrirlo ya en `Documents/SonicMania` (`EXTRA_INITIAL_URI`, como hace la app en L227).
  - Puede comprobar que es la buena, porque la app deja allí:
    - `Data.rsdk` (lo pone el jugador) y `Settings.ini` (lo crea el motor al primer arranque);
    - `.nomedia` (L188–189) y `log.txt` (`RSDK.java` L109–123);
    - la carpeta `mods`.
- **El juego también acepta la carpeta al arrancarlo.** Su actividad `.RSDK` es pública (`exported`, con la acción `android.intent.action.RUN`; `android/app/src/main/AndroidManifest.xml` L44–57). Si el `Intent` trae una dirección en `data`, usa esa carpeta en vez de la guardada ([V5] `RSDK.java` L84–88).
  - Así, el launcher podría abrir el juego con la carpeta que eligió el jugador en el launcher, dándole permiso de lectura y escritura con el propio `Intent`. Los dos usarían la misma.
  - No lo he probado: falta ver que el permiso que viaja con el `Intent` le basta al juego para los ficheros de dentro de la carpeta.
  - Si el jugador abre el juego desde su propio icono, vuelve a la carpeta que guardó la app (`Launcher.java` L121–145), que puede ser otra.
- Ojo: hoy el plugin Android solo lee ficheros dentro de las carpetas de la propia app (`safeFile`, `CLAUDE.md`). Leer y escribir en esa carpeta del jugador sería una capacidad nueva.

## Mods

- **Cargador propio** ([V5] `ModAPI.cpp`):
  - **Carpeta:** `{install}\mods\<carpeta>\` con su `mod.ini` (L516).
  - **Lista y orden:** `mods\modconfig.ini` (L520).
  - **`mod.ini`** (L655–722): `ModID`, `Name`, `Description`, `Author`, `Version`, `TargetVersion`, `ForceVersion`, `RedirectSaveRAM`, `DisableGameLogic`, `TxtScripts` y `LogicFile`.
  - **`LogicFile`** son DLL del mod que el motor carga con `Link::Open`, o sea, código nativo (L702–722). Nunca se activan solas.
- **Comunidad:** GameBanana (<https://gamebanana.com/games/6045>). Allí se mezclan mods para el Mania Mod Loader del juego oficial y mods para la decompilación; no todos valen.
- **Los vídeos y los filtros de pantalla con OpenGL** necesitan un mod `GLShaders` ([V5] `FAQ.md` L17–35). Con DirectX 9, el de las releases de Windows, no hace falta.

## Logros

- **Los 18 de Mania**, con nombre y descripción en el motor ([V5] `UserCore.cpp` L108–125). Se guardan en `Achievements.bin`, un entero por logro y en ese orden.
- **El juego avisa al conseguir cada uno, pero no tiene lista** ([A]). El launcher podría enseñarlos leyendo ese fichero, que es del propio juego.
- **#332 de Mania:** los de las medallas (`ACH_GOLD_MEDAL` y `ACH_SILVER_MEDAL`) no se consiguen. Se arreglará cuando entre `modapi-v3`.

## Ajustes

`Settings.ini` en `{install}`. Se lee con iniparser como `Sección:clave`, sin distinguir mayúsculas ([V5] `UserCore.cpp` L287–420).

- **Lo reescribe el motor**:
  - al crearlo (L556);
  - cuando el jugador cambia las opciones en el menú del juego, que en PC guarda aquí ([M] `Options.c` L158–165).
- **Formato.** Los booleanos los escribe como `y` y `n` (`SaveSettingsINI`, L561–749).

| Sección | Clave | Por defecto | Qué hace |
|---|---|---|---|
| `Game` | `language` | 0 | 0 EN, 1 FR, 2 IT, 3 DE, 4 ES, 5 JP, 6 KO, 7 chino simplificado, 8 tradicional ([V5] `RetroEngine.hpp` L39–49) |
| `Game` | `dataFile` · `gameLogic` | `Data.rsdk` · `Game` | paquete y DLL del juego |
| `Game` | `devMenu`, `region`, `faceButtonFlip`, `disableFocusPause`, `fastForwardSpeed`, `username` | | menú de desarrollo y otros |
| `Video` | `windowed` · `border` · `exclusiveFS` | `y` · `y` · `n` | ventana |
| `Video` | `vsync` · `tripleBuffering` | `n` · `n` | |
| `Video` | `pixWidth` · `winWidth` · `winHeight` · `fsWidth` · `fsHeight` · `refreshRate` · `maxPixWidth` | | tamaños |
| `Video` | `screenShader` · `shaderSupport` | 0 · `y` | filtro de pantalla |
| `Audio` | `streamsEnabled` · `streamVolume` · `sfxVolume` | `y` · 0,8 · 1,0 | sonido |
| `Keyboard Map 1`… | | | teclas |

El menú de opciones del propio juego ya cambia idioma, filtro, ventana y VSync en PC: en el launcher bastaría con el idioma y VSync.

## Requisitos

- **Windows de 64 bits** (hay zip de 32).
  - DirectX 9 con `d3dcompiler`, XInput y XAudio2 ([V5] `platforms/Windows.cmake` L5–6 y L44–49).
  - En Windows 7 no funciona ([I] RSDKv5 #278).
- **Mandos:** solo XInput (los de Xbox). Para otros hace falta compilar con OpenGL ([V5] `FAQ.md` L14–15).
- **Issues abiertos que afectan a jugar en Windows** ([I] RSDKv5):
  - **#339:** si otro programa lee o escribe un fichero del juego con el juego abierto (`log.txt`, `Settings.ini` o un fichero de un mod), la ventana se refresca y recarga los shaders. Pasa, por ejemplo, con la vista previa del Explorador de archivos. El launcher no debería leer ni copiar las partidas mientras se juega.
  - **#179:** con DX9, la imagen se encoge al cambiar de ventana con Alt+Tab o Alt+Intro.
  - **#292:** el cargador de mods se cierra con ciertos caracteres Unicode en los ficheros de un mod.

## Enlaces

- Motor: <https://github.com/RSDKModding/RSDKv5-Decompilation> · juego: <https://github.com/RSDKModding/Sonic-Mania-Decompilation>
- Preguntas frecuentes: <https://github.com/RSDKModding/RSDKv5-Decompilation/blob/master/FAQ.md> y <https://github.com/RSDKModding/Sonic-Mania-Decompilation#faq>
- Mods: <https://gamebanana.com/games/6045> · mods de ejemplo: <https://github.com/RSDKModding/RSDKv5-Example-Mods>

## Qué debe hacer el launcher

1. **Instalar dos ficheros de dos repositorios**: la extensión que falta. Una propuesta (no existe en `CatalogEntry`):
   ```json
   "extraAssets": [
     {
       "repo": "RSDKModding/Sonic-Mania-Decompilation",
       "asset": "^mania-windows-x64\\.zip$",
       "sameTag": true,
       "files": { "v5/Game.dll": "Game.dll" }
     }
   ]
   ```
   - **`sameTag`:** la release del juego con la misma etiqueta que la del motor. Si una de las dos aún no la tiene, no se actualiza.
   - **Comprobación:** el SHA-256 de GitHub de los dos ficheros.
   - **`files`:** qué se saca del zip y con qué nombre. Solo `v5/Game.dll`.
2. **Con eso, la entrada** (la propuesta está en la respuesta de esta inspección):
   - `asset` `^v5-windows-x64\.zip$`, `exe` `["RSDKv5.exe"]` y `console` `pc`;
   - `saves` `["{install}/SaveData.bin", "{install}/Achievements.bin"]`;
   - `folders.mods`, `config` `ini` sobre `{install}/Settings.ini`, y los ajustes de idioma y VSync.
3. **Ordenar las `saves` de la entrada Android** como arriba.
4. **Logros** desde `Achievements.bin` (18 enteros y nombres fijos).

## Qué hace ya el launcher y qué falta

Hecho: nada. El juego no está en el catálogo de PC, porque no se puede instalar.

Falta:

- **Instalar el motor y la DLL del juego** (prioridad alta, es lo que lo bloquea). Motivo: un fichero de un solo repositorio por entrada.
  - Otra salida sería que el propio proyecto publicara un zip con los dos, o un `recomplauncher.json` que lo pidiera. Hoy no lo hace.
- **Ordenar las `saves` Android de Mania** (prioridad alta antes de activar las partidas compartidas). Motivo: el índice 1 no casa.
- **Encontrar la carpeta del juego en el móvil** (prioridad media). Motivo: la guarda la app en su carpeta privada; hace falta que el jugador la elija otra vez en el launcher, y un permiso nuevo del plugin.
- **Logros desde `Achievements.bin`** (prioridad baja).

## Fuentes

- Releases: <https://github.com/RSDKModding/RSDKv5-Decompilation/releases/tag/v1.1.1> y <https://github.com/RSDKModding/Sonic-Mania-Decompilation/releases/tag/v1.1.1>, con sus listas (`gh api …/releases`). Contenido de los zip: su directorio central, leído con peticiones Range.
- Motor ([V5]):
  - `RSDKv5/RSDK/Core/RetroEngine.cpp`, `RetroEngine.hpp`, `Reader.cpp`, `Link.hpp` y `ModAPI.cpp`;
  - `RSDKv5/RSDK/User/Core/UserCore.cpp`, `UserCore.hpp`, `UserStorage.cpp` y `UserStorage.hpp`;
  - `RSDKv5/RSDK/User/Dummy/DummyCore.cpp`, `DummyStorage.cpp` y `DummyAchievements.cpp`;
  - `CMakeLists.txt`, `platforms/Windows.cmake` y `.github/workflows/build.yml`;
  - `android/app/src/main/java/org/rems/rsdkv5/Launcher.java` y `RSDK.java`;
  - `README.md`, `FAQ.md` y `LICENSE.md`.
- Juego ([M]):
  - `SonicMania/Objects/Global/SaveGame.c` y `SaveGame.h`, `ReplayRecorder.c`;
  - `SonicMania/Objects/Helpers/Options.c` y `Options.h`, `TimeAttackData.c` y `ReplayDB.c`;
  - `SonicMania/Game.h`, `GameVariables.h`, `CMakeLists.txt` y `.github/workflows/build.yml`;
  - `README.md` y `LICENSE.md`;
  - las comparaciones `v1.1.1...master` de los dos repositorios.
- Issues: RSDKv5 #339, #292, #278 y #179; Sonic Mania #332 (abiertos a 2026-12-10).
- Launcher: `src/shared/types.ts` (`CatalogEntry`), `src/main/installer.ts`, `launcher.ts` y `src/shared/savesync.ts`.
