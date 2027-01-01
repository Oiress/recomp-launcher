# Zelda: Majora's Mask · 2 Ship 2 Harkinian

- Repositorio: 2ship2harkinian/2ship2harkinian (antes HarbourMasters/2ship2harkinian, que redirige aquí) · Licencia: CC0-1.0 · Inspeccionado: 2026-12-10
- Última release: 5.0.1 «Battler Bravo» (2026-08-25) · Fichero de Windows: `2Ship-Battler-Bravo-Win64.zip` (45,0 MB, sha256 `a46664a01623ad5d7cc82d29a9889699f6a98c9501c7a959a089f34380c1f078`; 1335 ficheros, 167,5 MB descomprimido, sin carpeta raíz) · `asset`: `^2Ship-.+-Win64\.zip$`
- Manifiesto (`recomplauncher.json`): no, ni en el zip ni en el repositorio.
- **Releases.** Hay 16, todas con zip de Windows. Se llaman `2Ship-<nombre en clave>-<Alfa|Bravo|Charlie>-Win64.zip`: Rika, Satoko, Rena, Mion, Keiichi y Battler. No hay releases especiales.
- **Desarrollo.** `develop` lleva 135 commits más que 5.0.1. La 5.1.0 se sigue en #1866 y cambia la versión de las partidas (ver «Partidas compartidas con Android»).
- **Fuentes abreviadas:**
  - **[M]** 2ship2harkinian en `5.0.1` (`8a24047f`);
  - **[LUS]** kenix3/libultraship en `7cb10226`, su submódulo;
  - **[F]** linkzenic/2ship2harkinian-Ports en `v5.0.1.ports.5`, el port de Android del catálogo (`2ship` en `catalog/android.json`), con libultraship `linkzenic/libultraship@350e9899`;
  - **[L]** este launcher.

  «L…» son líneas.

## Qué pone el jugador

- **ROM.** Majora's Mask, solo en dos volcados ([M] `docs/supportedHashes.json`):

  | Versión | SHA-1 |
  |---|---|
  | N64, EE. UU. 1.0 | `d6133ace5afaa0882cf214cf88daba39e266c078` |
  | GameCube, EE. UU. (Collector's Edition) | `9743aa026e9269b339eb0e3044cd5830a440c1fd` |

  La de N64 es la misma que pide Zelda 64: Recompiled. La europea y la japonesa no valen: lo piden #2028 y #1985, que siguen abiertas.
- **Cómo la reconoce.** Por el CRC de la cabecera y por el CRC32C de la ROM entera ([M] `mm/2s2h/Extractor/Extract.cpp` L55–67).
- **Formatos.** `.z64`, `.n64` y `.v64` (filtro del diálogo, L259).
  - Rechaza un zip, un rar o un 7z por la cabecera (L318–330).
  - Rechaza los tamaños distintos de 32, 54 o 64 MiB (L337).
- **Comprobador:** https://2ship.equipment/.

## Preparación

- **La hace el propio juego, en cada arranque** ([M] `mm/2s2h/BenPort.cpp`). Es igual que en Ship of Harkinian, pero genera el fichero con ZAPD en vez de Torch:
  1. `2ship.o2r` viene en el zip y tiene que ser de esa misma versión. Si no, sale «Missing 2ship.o2r» o «2ship.o2r is outdated» y el juego se cierra (L149–153 y L355–370).
  2. Comprobaciones de Windows:
     - no se abre desde la carpeta temporal (L392);
     - prueba que puede escribir en su carpeta (L408–420);
     - **se cierra si la ruta del exe contiene «OneDrive»** (L430–435).
  3. Sin `mm.o2r`, pregunta «No O2R files found. Generate one now?» y pide la ROM («Open Rom», `OFN_NOCHANGEDIR`; `Extract.cpp` L258–259). Genera `mm.o2r` en su carpeta (L486–535; ZAPD en L469 y L521).
  4. Si encuentra ROM en su carpeta, las ofrece: «ROMs found in application directory. Would you like to process them?» (L507).
- **Con argumentos.** `2ship.exe <rom> [<rom>…]` extrae esas ROM (L446–480).
- **Al actualizar.**
  - `mm.o2r` vale mientras no cambie la versión mayor (`VerifyArchiveVersion`, L282 y L958–959).
  - Si cambia, lo borra y vuelve a pedir la ROM («Outdated ROM Archive», L321–330).
- **Requisitos de PC.** Ni el README ni la web dan mínimos. Del código:
  - Windows de 64 bits: solo se publica el zip `Win64`.
  - DirectX 11, que es el que usa por defecto, u OpenGL. Es el mismo libultraship que Ship of Harkinian (ver `soh.md`).
  - No hace falta el paquete de Visual C++: el runtime va dentro (`MultiThreaded` en Release, [M] `mm/CMakeLists.txt` L207–219).
  - La CI de Windows no enciende `NON_PORTABLE` ([M] `.github/workflows/main.yml` L265).

## Partidas

- **Carpeta:** `{install}\saves\` ([M] `mm/2s2h/SaveManager/SaveManager.cpp` L33).
  - En Windows, la carpeta de datos es la de trabajo: libultraship devuelve «.» ([LUS] `src/ship/Context.cpp` L539–585), con `NON_PORTABLE` apagado por defecto ([LUS] `CMakeLists.txt` L10).
  - El launcher lo abre con `cwd` en la carpeta del exe ([L] `src/main/launcher.ts` L281).
- **Ficheros:**
  - `file1.json`, `file2.json` y `file3.json`, más `file1backup.json` a `file3backup.json`, que son la copia de cada ranura que guardaba la N64 (L228–229 y L232–275).
    - Cada uno lleva `newCycleSave` (la partida del primer día) y `owlSave` (la del búho).
    - También llevan `"version": 7` y `"type": "2S2H_SAVE"` (L449–450, L488–489 y L499–500).
  - `picto<N>.png`: la foto del pictógrafo en color, si está activado `gEnhancements.Items.ColorPictograph` ([M] `mm/2s2h/Enhancements/Items/ColorPictograph.cpp` L16, L27 y L76).
  - `file<N>_invalid_<unix>.json`: partidas que el juego aparta (L179–190). No las borra.
  - `global.json`: formato antiguo de las opciones generales. Solo se lee una vez, para pasarlas a la configuración (L236–239 y L332–386).
- **Escritura directa**, sin fichero temporal (L109–121). Mejor no copiar las partidas con el juego abierto.
- **Versión de las partidas:** `CURRENT_SAVE_VERSION = 7` (L45).
  - Una más antigua se migra al cargarla (L67–106; migraciones 4 a 7).
  - **Una más nueva no se carga.** Con `version` > 7, la migración da -1 y el juego la aparta a `_invalid_` con «Failed to migrate save file, the original file has been backed up.» (L71–73 y L547–551). La ranura sale vacía.
- **Importar:**
  - **Una partida JSON:** se arrastra a la ventana un JSON con `"type": "2S2H_SAVE"`, y va a la primera ranura libre (L278–330).
  - **Una partida de N64 en binario** (FlashRAM, la busca por «ZELD»): va a la primera ranura libre como versión 4 y luego se migra ([M] `mm/2s2h/SaveManager/BinarySaveConverter.cpp` L644–735).
    - Así entra una partida de Zelda 64: Recompiled (`mm.n64.us.1.0.bin`).
    - Problemas abiertos: #516 (no conserva dónde estaba el búho en el autoguardado del recomp) y #515 (no admite partidas de GameCube).
- **Qué no copiar:**
  - `mm.o2r`, que sale de la ROM;
  - `2ship.o2r`, `mods/`, `logs/` y `2ship2harkinian.json`;
  - `randomizer/`, los registros de soluciones ([M] `mm/2s2h/Rando/Spoiler/File.cpp` L9 y L20). La partida lleva sus datos de randomizer (`z64save.h` L368–408);
  - `presets/` (`PresetManager.cpp` L660) y `2S2HTimeSplitData.json` (`TimeSplitsActions.cpp` L298).

## Partidas compartidas con Android

- **El port de Android** es `2ship` en `catalog/android.json` (linkzenic/2ship2harkinian-Ports, `com.twoshipfork.mm`). Guarda en `{storage}/2S2H/saves`: su libultraship pone `sAndroidDataRootPath = "/storage/emulated/0/2S2H"` ([F] `libultraship/src/ship/Context.cpp` L40). Ver `android/2ship.md`.
- **Es el mismo código.**
  - El `SaveManager.cpp` de [F] es el de [M] más bloques de iOS, y la carpeta se calcula al usarla (`SaveManager_GetSavesFolderPath()`, [F] L42–44).
  - `BenJsonConversions.hpp`, `Migrations/7.cpp` y `BinarySaveConverter.cpp` son iguales. `z64save.h` solo cambia una macro de la cruceta (L652–659).
  - Las dos versiones van en `CURRENT_SAVE_VERSION = 7` ([F] L56).
- **Compatibilidad:**
  - **Hoy** pasan en los dos sentidos, también las del randomizer: sus datos van en la partida, y no hay bloqueo por versión.
  - **Riesgo con la 5.1.0.** `develop` ya va en `CURRENT_SAVE_VERSION = 8` (`Migrations/8.cpp`, PR #1933: añade `shipSaveInfo.persistentBunnyHood`).
    - Si el PC pasa a 5.1.0 y Android sigue en 5.0.1, las partidas del PC serán de la versión 8.
    - Android las apartará a `_invalid_` y la ranura saldrá vacía.
    - Si Android sube después su copia, el PC recibe el `_invalid_` y se queda sin `fileN.json`.
    - De Android al PC (de 7 a 8) se migran bien.
- **Ajustes: cada equipo, los suyos.** No se comparte `2ship2harkinian.json`: guarda la ventana, el renderizador, los mandos y los mods de cada equipo.
  - Aquí, además, van las opciones de audio y de fijado de blancos (Z): `CVars/gSettings/AudioSetting` y `CVars/gSettings/ZTargetSetting` (L332–386).
  - No acompañan a la partida.
- **Recomendado:**
  - `"saves": ["{install}/saves"]`, sin `saves_exclude`: no deja ficheros temporales;
  - la entrada 0 va con `{storage}/2S2H/saves` en Android;
  - una sola entrada, en este orden.

## Ajustes

**`2ship2harkinian.json`**, en `{install}` ([M] `BenPort.cpp` L147).
- Usa el mismo libultraship y las mismas claves que Ship of Harkinian (ver `soh.md`). Comprobadas en [LUS]:
  - `Window/Backend/Id` (1 = DirectX 11, 2 = OpenGL) y `Window/Backend/Name` (`src/ship/window/Window.cpp` L125–145; `src/fast/Fast3dWindow.cpp` L32–39 y L399–401);
  - `Window/Fullscreen/Enabled` (`Fast3dWindow.cpp` L86 y L389);
  - la ventana (`src/fast/backends/gfx_dxgi.cpp` L168–171);
  - `Game/Main Archive` y `Game/Patches Archive` (`Context.cpp` L234–235).
- **Mods:** la lista va en `CVars/gSettings/EnabledMods`, separada por `|` (`mm/2s2h/Enhancements/ModMenu/ModMenu.cpp` L28 y L42). «Enable Mods» es `CVars/gEnhancements/Mods/AlternateAssets` (L384).
- **Fotogramas:** `CVars/gInterpolationFPS`, 20 por defecto, y `CVars/gMatchRefreshRate` (`BenPort.cpp` L787–795). Aquí no llevan el prefijo `gSettings`.
- **Menú del juego:** F1 enseña la barra de menús, y los gráficos están en Settings.
- **El README está mal:** dice que los ids del renderizador son 0 = DirectX 11, 1 = OpenGL y 2 = Metal.
  - En el código son 1, 2 y 3 ([LUS] `include/fast/Fast3dWindow.h` L22–26), y `ConfigUpdaters.cpp` (solo la versión 1) no los convierte.
  - Quien siga el README y ponga 1 para OpenGL se queda en DirectX 11.
  - Otra razón para que el launcher lo escriba bien.
- **Qué aporta el launcher:** lo mismo que en Ship of Harkinian, el renderizador y la pantalla completa al abrir, con el juego cerrado.

## Mods

- **Carpeta:** `{install}\mods\`.
  - Viene en el zip con `custom_mod_files_go_here.txt`, y el juego la crea si falta (`BenPort.cpp` L254–262).
  - Busca también en las subcarpetas (`ModMenu.cpp` L141).
- **Formatos:** `.o2r` y `.otr` (`INCLUDE_MPQ_SUPPORT`, [M] `CMakeLists.txt` L77 y L167; `ModMenu.cpp` L111–123). Los `.zip` se ignoran. No hay `.ootrs`.
- **Activar y ordenar.** Desde el menú de mods del juego.
  - Lo nuevo que encuentra lo activa y lo pone al final; lo que ya no está, lo quita (`ModMenu.cpp` L159–176).
- **Herramientas** (README): Retro, y fast64, que con Majora's Mask no va del todo.
- **Comunidad.** GameBanana, «2Ship2Harkinian (Majora's Mask PC Port)»: https://gamebanana.com/games/20371, con 106 mods a 2026-12-10.
  - El recuento sale de `apiv11/Mod/Index` con `_aFilters[Generic_Game]=20371`.
  - No se ha mirado cómo van empaquetados.

## Logros

- El juego no tiene: la búsqueda de código de «achievement» en el repositorio da 0 resultados. RecompAchievements no aplica.
- **Los pone el launcher: 33**, en español, con la lista `mm` del catálogo: historia 7, canciones 4, máscaras 7, objetos 7 y colección 8. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `saves\file?.json`, que solo se lee (`src/main/savereaders/zelda.ts`, `2ship`): de cada hueco, la partida del principio del ciclo y la de la estatua.
  - «Amanece un nuevo día», por terminar la aventura, sale de `fileCompletedAt`. Es el único de los tres Majora que lo apunta: en Zelda 64: Recompiled y en Moonfall Curse no está.
  - Las partidas del aleatorizador no cuentan (`shipSaveInfo.saveType` distinto de 0).
  - No hay uno por entrar en la Luna: la marca existe (`WEEKEVENTREG_ENTERED_THE_MOON`), pero el juego no la pone nunca. Ninguna partida completa la lleva.
- **Comprobado con dos partidas de verdad, pero recortadas:** quien las publicó en GitHub les quitó los objetos, los búhos y el final. Lo que traen (máscaras, botellas, canciones, restos y corazones) se lee bien. También con partidas hechas a mano (`tests/logros-partidas.mjs`).

## Extras

- **Teclas** (README): F1, barra de menús; F11, pantalla completa; Tab, recursos alternativos; Ctrl+R, reiniciar.
- **Randomizer** integrado: `mm/2s2h/Rando/`, y los registros de soluciones en `randomizer/`.
- **Otros ficheros junto al exe:** `logs/2 Ship 2 Harkinian.log` ([LUS] `Context.cpp` L168), `presets/` y `2S2HTimeSplitData.json`.
- **`debug/2ship.pdb`** (139 MB) viene en el zip y no hace falta para jugar.
- **Discord.** El README del zip de 5.0.1 da `discord.com/invite/shipofharkinian`. El de `develop`, más nuevo, da `https://discord.com/invite/sxrPyuh697`: es el que va en la entrada.
- **Issues abiertas que afectan a jugar:**
  - #2052 y #2032: se cierra con 0xC0000005 a los 5 s y a los 27 s. Están abiertas desde «RecompLauncher 0.90.0-beta», el launcher de recomplauncher.com, no este. No tienen respuesta.
  - Mandos: #2054 (mandos de N64), #2046 y #1960 (ratón) y #1998 (GuliKit con x360ce).
  - Partidas: #1946 (una partida de pausa guardada con Great Bay Coast ya limpio la carga sin limpiar), #516 y #515 (importar partidas binarias).
  - #2001: el randomizer se cierra con la cartera de magnate llena al coger una trampa de cartera.

## Antivirus

- **VirusTotal** (consultado el 2026-12-10): ningún antivirus marca `2Ship-Battler-Bravo-Win64.zip` de la 5.0.1.
- El repositorio no tiene issues que hablen de virus ni de antivirus.

## Qué debe hacer el launcher

1. **Añadir la entrada al catálogo** (`catalog/catalog.json`, en `recomps`):
   ```json
   {
     "id": "2ship",
     "name": "Zelda: Majora's Mask",
     "project": "2 Ship 2 Harkinian",
     "repo": "2ship2harkinian/2ship2harkinian",
     "console": "n64",
     "description": "Majora's Mask como juego nativo de PC, hecho desde su decompilación: panorámico, más fotogramas, randomizer y muchas mejoras.",
     "requires": "Tu ROM de The Legend of Zelda: Majora's Mask, versión USA de N64 o la USA de GameCube (Collector's Edition), en .z64, .n64 o .v64 (no dentro de un .zip). La europea y la japonesa no valen. El juego te la pide la primera vez que lo abres: contesta «Yes» a «Generate one now?». Puedes comprobarla en 2ship.equipment.",
     "tags": ["Panorámico", "Alta tasa de fps", "Mods", "Randomizer"],
     "asset": "^2Ship-.+-Win64\\.zip$",
     "exe": ["2ship.exe"],
     "saves": ["{install}/saves"],
     "links": [
       { "label": "Comprobar la ROM", "url": "https://2ship.equipment/" },
       { "label": "Mods en GameBanana", "url": "https://gamebanana.com/games/20371" },
       { "label": "Discord", "url": "https://discord.com/invite/sxrPyuh697" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-2ship2harkinian-cover-d5769dba.jpg",
       "hero": "https://recomplauncher.com/media/pc-2ship2harkinian-hero_web-2d21c66f.jpg",
       "logo": "https://recomplauncher.com/media/pc-2ship2harkinian-logo-e5ad15c3.png",
       "icon": "https://recomplauncher.com/media/pc-2ship2harkinian-icon-74627781.png"
     },
     "manifest": {
       "folders": {
         "data": "{install}",
         "saves": "{install}/saves",
         "mods": "{install}/mods",
         "logs": "{install}/logs"
       },
       "config": [{ "id": "main", "format": "json", "file": "{install}/2ship2harkinian.json" }],
       "settings": [
         {
           "id": "backend",
           "label": "API gráfica",
           "in": "main",
           "group": "Gráficos",
           "help": "Si el juego se cierra nada más abrirlo, prueba OpenGL. Se aplica la próxima vez que lo abras; dentro del juego está en Settings (F1).",
           "defaults": { "Window/Backend/Id": "1", "Window/Backend/Name": "DirectX 11" },
           "choices": [
             { "label": "DirectX 11", "set": { "Window/Backend/Id": "1", "Window/Backend/Name": "DirectX 11" } },
             { "label": "OpenGL", "set": { "Window/Backend/Id": "2", "Window/Backend/Name": "OpenGL" } }
           ]
         },
         {
           "id": "fullscreen",
           "label": "Pantalla completa al abrir",
           "in": "main",
           "group": "Gráficos",
           "help": "Dentro del juego se cambia con F11.",
           "defaults": { "Window/Fullscreen/Enabled": "false" },
           "choices": [
             { "label": "No", "set": { "Window/Fullscreen/Enabled": "false" } },
             { "label": "Sí", "set": { "Window/Fullscreen/Enabled": "true" } }
           ]
         }
       ]
     }
   }
   ```
   - El arte es el de la versión de PC en el catálogo público de recomplauncher.com (id `2ship2harkinian`).
   - `saves` solo lleva lo que comparten PC y Android.
2. **Comprobar la versión antes de restaurar** una copia de otro equipo.
   - Con `SnapshotMeta.version`, comparando los tres primeros números (`5.0.1` contra `5.0.1.ports.5`).
   - Mejor aún, comparando el `version` de los `fileN.json` de la copia con el de las partidas locales.
   - Si la copia viene de una versión más nueva que la instalada, avisar y no restaurar sin confirmación.
3. **Avisar de OneDrive**, como en Ship of Harkinian.

## Prueba en una copia aislada (paso 6)

Hecha el 2026-12-10 con el launcher 0.5.0 (`02fcead`), compilado aparte y con un perfil de prueba: la nube apagada, sin buscar versiones del launcher y la biblioteca en una carpeta temporal. Usó el catálogo de `main` en GitHub, el mismo que trae la 0.5.0. No se abrió el juego ni se puso ninguna ROM.

- **Instalar.** «Instalar» en la biblioteca eligió `2Ship-Battler-Bravo-Win64.zip` de la 5.0.1 (44 976 935 bytes).
  - El SHA-256 del fichero descargado, cogido antes de que el launcher lo borrara, es `a46664a0…f078`: el `digest` de GitHub y el de este informe. El launcher solo le quita el `.part` si coincide.
  - La carpeta queda con los 1335 ficheros del zip, `2ship.exe` entre ellos, más la marca `.recomp-launcher.json`.
  - Sale «Jugar», sin paso de preparación: la ROM la pide el juego.
- **Partidas.** La ficha enseña `{install}\saves` («Lo indica el catálogo»). Con un `saves\file1.json` falso, «Copiar ahora» hace una copia con ese fichero y nada más.
- **Ajustes.** Salen «API gráfica» (DirectX 11) y «Pantalla completa al abrir» (No).
  - Cambiados a OpenGL y Sí, el launcher crea `2ship2harkinian.json` con `{"Window": {"Backend": {"Id": 2, "Name": "OpenGL"}, "Fullscreen": {"Enabled": true}}}`: número y booleano, como los guarda libultraship.
  - Al leer por primera vez un fichero sin `ConfigVersion`, el juego pasa su `ConfigVersion1Updater` ([M] `BenPort.cpp` L969–970). Solo toca los `CVars` y, si había un punto de viaje guardado, crea `WarpPoints` ([M] `mm/2s2h/config/ConfigUpdaters.cpp` L78–82): esos dos valores se quedan.
- **Gestionar.** Carpetas Juego, Datos, Partidas, Mods y Registros, y los cuatro enlaces.
- **Dos carátulas con el mismo nombre.** Esta y la de Zelda 64: Recompiled se llaman «Zelda: Majora's Mask», también para el lector de pantalla (`aria-label` y `title` de la carátula). Se distinguen por la imagen y por la portada, que dice el proyecto. En la prueba, buscar la carátula por su nombre dio primero con la de Zelda 64: Recompiled.

## Qué hace ya el launcher y qué falta

Hecho, con su entrada en el catálogo:

- **Probado en una copia aislada** (paso 6, 2026-12-10): instalar, partidas, copia y ajustes. Ver «Prueba en una copia aislada».
- **Instalar y actualizar** desde las releases, comprobando el SHA-256 que publica GitHub.
- **Al actualizar**, hace una copia de seguridad antes y sustituye fichero a fichero ([L] `src/main/installer.ts` L63–150; `src/main/archive.ts` L128–147). Se quedan `saves/`, `mm.o2r`, los mods y `2ship2harkinian.json`.
- **Partidas** en la nube y compartidas con Android, con `saves`.
- **Aviso de versión al restaurar**, en el PC y en el móvil (los tres primeros números).
- **Ajustes** «API gráfica» y «Pantalla completa al abrir», y botones de carpetas, con el manifiesto integrado.
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»). Sin pestaña Mods, como corresponde.

Falta:

- **Aviso de OneDrive** (prioridad media), igual que en Ship of Harkinian.
- **Mods de GameBanana** (prioridad media), igual que en Ship of Harkinian pero solo con `.o2r` y `.otr`.
- **Importar una partida de Zelda 64: Recompiled** (prioridad baja).
  - El juego la importa si se arrastra el `.bin` a su ventana. El launcher solo podría explicarlo y abrir la carpeta: no puede arrastrar por el jugador.
  - Además, #516 sigue abierta.
- **Preparar la ROM desde el launcher** (prioridad baja): con `2ship.exe <rom>`. El juego ya la pide él mismo.
- **No instalar `debug/`** (prioridad baja): son 139 MB.
- **El nombre de la carátula** (prioridad baja): que su `title` y su `aria-label` lleven también el proyecto, para distinguirla de la de Zelda 64: Recompiled. Motivo de no hacerlo aquí: es código (`src/renderer/src/views/Library.tsx`), no del catálogo.
- **Logros con una partida de verdad entera** (prioridad baja): los objetos, los búhos y el de terminar la aventura solo se han probado con partidas hechas a mano. Los objetos llevan los mismos números que en Zelda 64: Recompiled, que sí se ha comprobado.

## Linux

Inspeccionado para Linux: 2026-12-18 (release 5.0.1; código en la etiqueta `5.0.1`, libultraship `7cb10226`).

### Fichero

- `2Ship-Battler-Bravo-Linux.zip` (15,5 MB). Dentro, solo `2ship.appimage` (con permiso de ejecución) y `readme.txt` (inspección automática, `report.md`).
- El launcher lo elige solo: es el único fichero con «Linux» en el nombre. No hace falta `linux.asset`.
- Se compila en Ubuntu 22.04 con gcc 12 y un SDL2 2.30.3 hecho aparte, y se empaqueta con linuxdeploy (`.github/workflows/main.yml`, l. 119-200; `CMakeLists.txt`, l. 191-193; `CMake/Packaging.cmake`, l. 44-60).
- El #1700 pide publicar el AppImage sin zip, como hace ya Ship of Harkinian desde la 9.3.0. Si lo hacen, el launcher lo elige igual.

### Qué abre y preparación

- El zip se descomprime y queda `{install}/2ship.appimage`: la búsqueda automática lo encuentra. No hace falta `linux.exe`.
- No hay preparación: la primera vez pregunta «No O2R files found. Generate one now?» y crea `mm.o2r` con la ROM (`mm/2s2h/BenPort.cpp`, l. 488).
  - Busca ROMs dentro del AppImage y en la carpeta de datos, que con el launcher es `{install}` (l. 296-297 y 497-507). El `readme.txt` del zip y el README (l. 26-28) dicen lo mismo: dejar la ROM junto al AppImage.
  - Si no hay ninguna, abre el diálogo del sistema (`mm/2s2h/Extractor/Extract.cpp`, l. 286 y 458). Hace falta `zenity` (o `kdialog`). Sin él, ni avisa: se queda sin hacer nada (#1471, abierto). El 2026-01-20, un colaborador del proyecto contestó allí que prefiere seguir con los diálogos del sistema, y que quizá avise cuando falte `zenity`.

### Partidas y carpeta de datos

- La 5.0.1 no tiene lo de Ship of Harkinian 9.3.0 (`~/.local/share/soh`): su `BenPort.cpp` no mira `APPIMAGE` ni `SHIP_HOME`. libultraship usa `SHIP_HOME` si existe y, si no, la carpeta desde la que se abre (`src/ship/Context.cpp`, l. 539-584).
- Con el launcher se abre desde `{install}` (`src/main/launcher.ts`, l. 288). Así que todo va a `{install}`, como en Windows: `saves/` (`mm/2s2h/SaveManager/SaveManager.cpp`, l. 33), `2ship2harkinian.json`, `mods/` y `logs/`.
  - Lo confirma el #2069 (2026-12-17): abierto desde otro launcher en Linux, su registro estaba en `logs/` de la carpeta del juego.
- `saves`, `folders` y `config` del catálogo valen tal cual. No hace falta `linux.saves`: las copias van y vienen entre el PC y Linux (`src/main/saves.ts`, l. 83-96).
- Aun así conviene `SHIP_HOME={install}` en `linux.manifest.start.env`: si 2Ship copia la novedad de Ship of Harkinian (los dos usan libultraship), una instalación nueva se iría a `~/.local/share`. Con la variable puesta, no cambia nada.

### Ajustes, mods y logros

- Los mismos que en Windows y en la misma carpeta.
- «API gráfica»: en Linux solo hay OpenGL (`src/fast/Fast3dWindow.cpp`, l. 31-39). Con DirectX 11 en el ajuste, libultraship coge OpenGL (`src/ship/window/Window.cpp`, l. 134-146). Se esconde en Linux con `{ "id": "backend", "choices": [] }`.
- En el modo juego de Steam Deck se abre siempre a pantalla completa (`Fast3dWindow.cpp`, l. 60-80).
- Logros: los del launcher, como en Windows: salen de la misma partida.

### Requisitos y problemas

- glibc 2.35 o más nueva, seguramente: es la de Ubuntu 22.04, donde se compila. No se ha leído el AppImage.
- OpenGL. Si no puede montar el AppImage, el launcher lo abre con `APPIMAGE_EXTRACT_AND_RUN=1`. Para montarlo hace falta `/dev/fuse`, un `fusermount` o `fusermount3` con setuid y, con el runtime antiguo, libfuse2 (`appImageMounts`, `src/main/platform.ts`).
- Su `.desktop` pide terminal (`mm/linux/2s2h.desktop`, l. 5). El launcher no la abre, y no hace falta.
- Issues abiertos de Linux:
  - #1471: sin `zenity` no arranca la extracción y no dice nada;
  - #2069: se cierra con el código 139 en el controlador de NVIDIA, tras procesar la ROM y pulsar F11; dice también que en GNOME empieza en una ventana muy pequeña;
  - #1721: en el modo juego de Steam Deck no se puede configurar el giroscopio;
  - #1136 (2025, sin respuesta) y #519 (2024, Fedora 40 y Ubuntu 24.04): se cerraban al abrir. Son de versiones viejas.
- Proton: no hace falta.

### Qué hace ya el launcher en Linux y qué falta

- Ya: elige el zip, lo descomprime, abre el AppImage (montado o descomprimido, según lo que pida su runtime) y copia `{install}/saves`.
- Hecho (2026-12-19), en la entrada `linux`: `SHIP_HOME={install}` en `linux.manifest.start.env`, por si cambia como Ship of Harkinian; «API gráfica» escondida; y una `note` con lo de la ROM junto al juego y `zenity`.
- Falta, prioridad baja: avisar de `zenity` si no está, porque el juego no lo dice (#1471).
- Sin probar en un Linux de verdad: no se ha abierto el juego.

## Fuentes

- **Releases:**
  - https://github.com/2ship2harkinian/2ship2harkinian/releases/tag/5.0.1;
  - lista: `gh api repos/2ship2harkinian/2ship2harkinian/releases`;
  - inspección: `node scripts/inspect-repo.mjs 2ship2harkinian/2ship2harkinian`.
- **Código del juego** (https://github.com/2ship2harkinian/2ship2harkinian/tree/5.0.1):
  - `mm/2s2h/BenPort.cpp` y `mm/2s2h/config/ConfigUpdaters.cpp`;
  - `mm/2s2h/SaveManager/SaveManager.cpp`, `BinarySaveConverter.cpp` y `Migrations/`;
  - `mm/2s2h/Extractor/Extract.cpp`;
  - `mm/2s2h/Enhancements/ModMenu/ModMenu.cpp`, `Items/ColorPictograph.cpp` y `Trackers/TimeSplits/TimeSplitsActions.cpp`;
  - `mm/2s2h/Rando/Spoiler/File.cpp` y `mm/2s2h/PresetManager/PresetManager.cpp`;
  - `mm/include/z64save.h`, `mm/CMakeLists.txt`, `CMakeLists.txt` y `.github/workflows/main.yml`;
  - `docs/supportedHashes.json` y el `readme.txt` del zip.
  - De `develop`: `README.md` (Discord), `SaveManager.cpp` y `Migrations/8.cpp`.
- **libultraship** (https://github.com/kenix3/libultraship/tree/7cb10226e7875ec48ceec2f841d00afd84eef964): `src/ship/Context.cpp`, `src/ship/window/Window.cpp`, `src/fast/Fast3dWindow.cpp`, `src/fast/backends/gfx_dxgi.cpp`, `include/fast/Fast3dWindow.h` y `CMakeLists.txt`.
- **Port de Android** (https://github.com/linkzenic/2ship2harkinian-Ports/tree/v5.0.1.ports.5): `mm/2s2h/SaveManager/SaveManager.cpp`, `mm/include/z64save.h` y su libultraship (`linkzenic/libultraship@350e9899`, `src/ship/Context.cpp`). Más `catalog/inspecciones/android/2ship.md`.
- **GameBanana:** `https://gamebanana.com/apiv11/Util/Search/Results?_sModelName=Game&_sSearchString=2ship` y `…/apiv11/Mod/Index?_aFilters[Generic_Game]=20371`, consultadas el 2026-12-10.
- **Issues:** https://github.com/2ship2harkinian/2ship2harkinian/issues (#515, #516, #1866, #1946, #1960, #1985, #1998, #2001, #2028, #2032, #2046, #2052 y #2054, consultadas el 2026-12-10).
- **Catálogo público:** https://recomplauncher.com/pc-catalog-web.json (id `2ship2harkinian`).
- **Launcher:**
  - `src/main/launcher.ts`, `installer.ts`, `archive.ts`, `config.ts` y `saves.ts`;
  - `src/shared/savesync.ts`.
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs 2ship2harkinian/2ship2harkinian --linux` (lista del zip de Linux y su `readme.txt`, leídos por rangos);
  - código en la etiqueta `5.0.1`: `README.md`, `mm/2s2h/BenPort.cpp`, `mm/2s2h/Extractor/Extract.cpp`, `mm/2s2h/SaveManager/SaveManager.cpp`, `CMakeLists.txt`, `CMake/Packaging.cmake`, `mm/linux/2s2h.desktop` y `.github/workflows/main.yml`; de `develop` (2026-12-01), `README.md` y `BenPort.cpp`, para ver que tampoco cambian la carpeta de datos;
  - libultraship `7cb10226`: `src/ship/Context.cpp`, `src/ship/window/Window.cpp` y `src/fast/Fast3dWindow.cpp`;
  - issues abiertos #1471 (con sus comentarios), #1700, #2069, #1721, #1136 y #519;
  - launcher: `src/main/installer.ts`, `launcher.ts`, `manifest.ts` (`findExecutables`), `saves.ts`, `config.ts`, `platform.ts` y `platformcore.ts`.
