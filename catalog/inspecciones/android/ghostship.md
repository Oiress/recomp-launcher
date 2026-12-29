# Super Mario 64 · Ghostship (Android)

- Repositorio: HarbourMasters/Ghostship (el oficial) · Licencia: MIT · Inspeccionado: 2026-12-06
- Última release: 3.0.0 «Nautilus Alfa» (2026-09-07) · Fichero: `Nautilus-Alfa-Android.zip` (13,5 MB, sha256 `f33904ab87c7a99c2465fc244baa43ebdf09d433ef60f63e2b1f8be77b5eafde`) · `asset`: `-Android\.zip$` · `apkInZip`: `\.apk$`
  - El zip solo lleva `Ghostship.apk` (29,5 MB, comprimido dentro) ([APK]).
  - **Es la única release con Android.** 1.0.0 a 2.0.0 solo traían Windows, macOS, Linux y Switch. El nombre del zip cambia con cada versión (`Ghostship-Dutchman-…`, `Mary-Celeste-…`, `Nautilus-…`), y por eso la expresión mira solo el final ([R]).
  - Si una release futura no trae Android, el launcher tiene que quedarse con la última que sí lo traiga.
- APK: paquete `dev.net64.ghostship` · versión 3.0.0 (versionCode 2) · SDK mínimo 24 (Android 7), objetivo 36 · ABIs arm64-v8a y armeabi-v7a · OpenGL ES 3.0 · firma SHA-256 `00785240a0c0db6c54e115c11b4e0ea71540ccce41c39f2ec5c3f8fb86d9485a` ([APK]; [F] `android/app/build.gradle.kts` L127–134 y L139–141).
  - **Firmado con la clave de depuración de Android**, no con una clave del proyecto ([APK]). La CI firma con una clave de release solo si el repositorio tiene el secreto `KEYSTORE_BASE64`; si no, compila «debug-signed» ([F] `.github/workflows/main.yml` L276–326; `build.gradle.kts` L21–33).
  - Consecuencia: es muy probable que la próxima release venga **con otra firma**. Android no deja instalarla encima: hay que desinstalar, y al desinstalar **se borran las partidas** (están en `Android/data`, ver «Partidas»). No se puede comprobar si es estable: solo hay una release con APK.
  - **versionCode fijo en 2** en el código ([F] `build.gradle.kts` L130). La próxima versión puede llevar el mismo: el launcher tiene que saber que hay versión nueva por la etiqueta (o por el SHA-256 del zip), no por el versionCode.
  - Permisos: solo `VIBRATE`. No pide almacenamiento ni `INTERNET` ([APK]; [F] `android/app/src/main/AndroidManifest.xml` L35). `allowBackup="false"` (L45): la copia de seguridad de Android tampoco guarda nada.
  - **No acepta ficheros de otras apps** (ningún `VIEW` ni `SEND`) ([APK]).
- Catálogo público (recomplauncher.com): solo la ficha de escritorio `ghostship` «Super Mario 64» (n64), Windows, Linux y macOS, versión 3.0.0, 171.565 descargas. Sin datos de Android, tag `Mods`, sin campo `ai` ([CAT]).
- **Comparación con izzy2lost/Ghostship** (el fork Android):

  | | HarbourMasters/Ghostship | izzy2lost/Ghostship |
  |---|---|---|
  | Versión | 3.0.0 (2026-09-07) | 1.0.1 (2026-01-29) |
  | Paquete | `dev.net64.ghostship` | `com.ghostship.android` |
  | Firma | `00785240…` (depuración) | `e17888f6…` |
  | Almacenamiento | `Android/data`, sin permisos | pide «Acceso a todos los archivos» |
  | Issues | abiertos (27, contando PR) | desactivados |

  Se elige **el oficial**. El trabajo Android de izzy2lost (extraer la ROM en el móvil) ya está dentro de 3.0.0: el PR #250 es el #225 de izzy2lost rebasado, con sus 8 commits ([PR] #225 y #250; [R] 3.0.0: «Add Android support, based on Waterdish's work» y «Android on device extraction»). Su fork no publica nada desde enero.
- **Datos del juego dentro del APK: no.** `assets/gamedata.zip` lleva `config.yml`, las recetas YAML de Torch (842 ficheros) y `ghostship.o2r` (384 KB: fuentes, botones, iconos de logros y shaders, todo del proyecto) ([APK]; [F] `build.gradle.kts` L35–101). `sm64.o2r` se genera en el móvil con la ROM del jugador.
- **Uso de IA:** los 8 commits del PR #250 (la parte Android) llevan «Co-authored-by: Claude» ([PR] #250). El catálogo público no pone `ai` en la ficha de Ghostship.
- Fuentes abreviadas:
  - **[F]** HarbourMasters/Ghostship en la etiqueta `3.0.0` (`deb091c`, 2026-09-06). **[K]** su carpeta `android/app/src/main/java/dev/net64/ghostship/` (Kotlin).
  - **[R]** notas de las releases. **[PR]** pull requests del oficial. **[I]** issues abiertos del oficial.
  - **[APK]** lectura del APK de 3.0.0 (dentro del zip) y de `gamedata.zip`.
  - **[IZ]** izzy2lost/Ghostship (release 1.0.1).
  - **[CAT]** catálogo público de recomplauncher.com (`pc-catalog-web.json`). «L…» son líneas.

## Qué pone el jugador

- **ROM de N64 de Super Mario 64**, de EE. UU. o de Japón, **en `.z64`** ([F] `README.md` L16–23; [K] `GameAssets.kt` L37–41):
  - EE. UU.: SHA-1 `9bef1128717f958171a4afac3ed78ee2bb4e86ce`;
  - Japón: SHA-1 `8a20a5c83d6ceb0f0506cfc9fa20d8f438cafe51`.
- **Se comprueba el SHA-1 del fichero tal cual** ([K] `LauncherActivity.kt` L128–137). Un `.n64` o `.v64` (bytes cambiados) no pasa, ni un `.zip`. El README remite a una web para convertir `.n64` a `.z64` ([F] `README.md` L22–23).
- Si no vale, lo dice con la lista de SHA-1 admitidos y el que ha salido.

## Preparación

Todo lo hace una pantalla propia antes del juego, `LauncherActivity`, en un proceso aparte (`:launcher`) ([F] `AndroidManifest.xml` L75–78; [F] `README.md` L44–48):

1. **Desempaquetar.** Copia `gamedata.zip` (recetas, `config.yml` y `ghostship.o2r`) a `Android/data/dev.net64.ghostship/files/` ([K] `GameAssets.kt` L69–134). Lo repite cuando cambia la versión de esos ficheros, y en ese caso borra `sm64.o2r` para regenerarlo.
2. **La ROM.** Botón **Choose Super Mario 64 ROM** → selector del sistema (`OpenDocument`) ([K] `LauncherActivity.kt` L35–38). Copia el fichero, comprueba el SHA-1 y lo guarda como `baserom.us.z64` en la carpeta de la app (L111–154). Una ROM japonesa se guarda con el mismo nombre (`GameAssets.kt` L31–35).
3. **Conversión.** Torch genera `sm64.o2r` en el móvil (`LauncherActivity.kt` L156–170). «Extraction runs once and takes a few minutes» ([F] `README.md` L47); el código habla de «a minute or more on older hardware» ([K] `GameAssets.kt` L136–140). Mantiene la pantalla encendida mientras tanto: si se corta, el archivo queda a medias (`LauncherActivity.kt` L172–186).
4. **El juego arranca solo** al terminar (L188–201).
- **Al actualizar no hay que volver a elegir la ROM:** la copia guardada se vuelve a convertir sola si hace falta ([K] `LauncherActivity.kt` L46–60).
- No necesita «Acceso a todos los archivos» ni ningún permiso.

## Partidas

- **Carpeta:** `{data}/saves/`, es decir `Android/data/dev.net64.ghostship/files/saves/` ([F] `src/port/data/Saves.cpp` L18):
  - `save_0.json` a `save_3.json`, una por ranura (L44 y L84);
  - `global.json` (L107–122);
  - un `default.sav` de versiones anteriores se convierte y queda como `default.sav.bak` (L55–77).
- **Otras apps no llegan** desde Android 11. **Al desinstalar se borra todo**: partidas, ajustes, mods y la copia de la ROM.
- **Exportar e importar desde el juego:** con el menú abierto aparece el botón **Mods** junto a **Menu** ([K] `MainActivity.kt` L115–143) → **Saves** ([K] `ModsActivity.kt` L111):
  - exportar una partida o todas en un zip, `ghostship-saves.zip`, donde elija el jugador (`CreateDocument`) ([K] `SaveStore.kt` L29 y L52–74);
  - importar un `.json` o ese zip (`OpenMultipleDocuments`) ([K] `SaveStore.kt` L76–123; `SavesActivity.kt` L34–43).
- Es el mismo formato que Ghostship de PC (el mismo `Saves.cpp`).

## Mods

- **Carpeta `{data}/mods/`**, que el juego crea con un `custom_mod_files_go_here.txt` ([F] `src/port/Engine.cpp` L387–392). Valen `.o2r`, `.otr`, `.zip` y carpetas sueltas ([K] `ModStore.kt` L13–28; [F] `README.md` L69).
- **Gestor dentro de la app:** botón **Mods** → importar ficheros o una carpeta, ordenar (▲▼), encender o apagar, exportar y reiniciar el juego ([K] `ModsActivity.kt` L36–59 y L109–138).
  - El orden se guarda como prefijo `NNN_` en el nombre; apagado = el nombre acaba en `.disabled` ([K] `ModStore.kt` L16–27).
  - También se pueden dejar en `mods/` con un explorador de archivos, si el móvil deja entrar en `Android/data` ([F] `README.md` L48).
- **Mods de código: no en Android.** En PC, Ghostship carga mods en C (TCC, `docs/scripting.md`), pero en Android se compila con `ENABLE_SCRIPTING OFF` ([F] `CMakeLists.txt` L463–465). Solo valen los de recursos.
- Herramientas: retro y fast64 ([F] `README.md` L71–73). Comunidad: el Discord de HarbourMasters.

## Logros

- **Sí tiene: 45 logros** propios de Ghostship, en seis grupos: jefes (11), gorras (3), muertes (8), extras (8), niveles (8) y estrellas (7) ([F] `src/port/mods/achievements/Achievements.cpp`).
- Encendidos por defecto (`Achievements`, L245). Tienen su ventana en el menú, «Achievements», que se puede sacar aparte ([F] `GhostshipMenuAchievements.cpp`).
- **Se guardan dentro de cada partida** (`shipSaveData.achievementSaveData`, L252), es decir, en `saves/save_N.json`. No hay un fichero aparte.

## Ajustes

- **Fichero:** `{data}/ghostship.cfg.json` ([F] `src/port/Engine.cpp` L208–209). Registro en `{data}/logs/Ghostship.log` (L203–204).
- **Menú:** el de Ghostship. En Android se abre con el botón **Menu** de los controles táctiles.
  - Settings → Touch Controls: activarlos, tamaño, opacidad y «Edit Touch Layout» para moverlos ([F] `src/port/ui/GhostshipMenuSettings.cpp` L379–398).
- **Gráficos:** solo OpenGL ES 3.0 en Android ([F] `build.gradle.kts` L141; `CMakeLists.txt` L559). El Vulkan de 3.0.0 es para escritorio.

## Controles

- Controles táctiles propios, **encendidos por defecto** en Android ([F] `src/port/ui/TouchControls.cpp` L17–21).
- Mando físico por SDL.
- **Cuidado:** con algunos mandos el botón Select no abre el menú. Si se apagan los controles táctiles, ya no hay forma de volver al menú ([I] #302 y #310). Arreglarlo pasa por borrar los datos de la app, y con ellos las partidas.

## Requisitos

- Android 7 o más nuevo, OpenGL ES 3.0. Sirve en 64 bits (arm64-v8a) **y en 32 bits** (armeabi-v7a) ([APK]).
- Espacio: 30 MB de la app instalada, unos 4 MB de recetas, la copia de la ROM (8 MB) y `sm64.o2r`.

## Problemas conocidos

Issues abiertos de Android ([I], 2026-12-06):

- **Cierres en Whomp's Fortress** (el segundo nivel): al tocar los bloques que caen (#268, confirmado por otro jugador en un Odin 3 con Android 15), en el puente que cae (#280) y otro sin detalles (#308).
- **#311 Cierre al caer por la trampilla del pasillo de la puerta de 8 estrellas**, que es la entrada al primer nivel de Bowser. Si le pasa a todos, impide avanzar. Un solo informe, en un Retroid.
- **#302 y #310: sin menú si se apagan los controles táctiles** (ver «Controles»).
- Ninguno tiene respuesta del equipo.

## Enlaces

- Repositorio: https://github.com/HarbourMasters/Ghostship
- Releases: https://github.com/HarbourMasters/Ghostship/releases
- Web: https://ghostship.net64.dev/
- Discord de HarbourMasters: https://discord.com/invite/harbourmasters (el enlace del README, `discord.com/invite/shipofharkinian`, ya no es válido)

## Qué hace ya el launcher y qué falta

Lo que hará la primera versión de la app:

- **Instalar y actualizar** `Ghostship.apk` de dentro del zip, comprobando el paquete `dev.net64.ghostship` y el SHA-256 que publica GitHub. La firma `00785240…` **no se fija en el catálogo**: es la de depuración de la CI y se espera que cambie, así que fijarla haría saltar el aviso de «firma distinta» en cada instalación nueva. El aviso va en `notes`.
  - **Versión:** por etiqueta de la release (o SHA-256 del zip), no por versionCode, que está fijo en 2. Aceptar un versionCode igual al instalado.
  - **Si la firma cambia** (lo esperable, por ser de depuración): no instalar encima. Explicar que hay que exportar las partidas desde el juego (Menu → Mods → Saves → Export all), desinstalar, instalar y volver a importarlas. Y avisar de que habrá que elegir otra vez la ROM.
- **Abrir y desinstalar, preguntando antes.** Dice que las partidas se borran y si la última está en GitHub. Si falta, ofrece subirla antes. Si no hay copia, recuerda cómo exportarlas. No dice que también se borran los logros, los mods y la copia de la ROM.
- **Enseñar** los requisitos (también 32 bits), los pasos (ROM de EE. UU. o Japón en `.z64`), dónde están las partidas, cómo exportarlas y los enlaces.
- **Avisos:**
  - no apagar los controles táctiles si el mando no abre el menú (#302, #310);
  - los cierres conocidos en Whomp's Fortress y en la trampilla del primer Bowser.

Alcanzable después:

- **Copia de las partidas a través del juego** (prioridad alta). El launcher no puede leer `Android/data`, pero el juego exporta `ghostship-saves.zip` donde diga el jugador. El launcher puede pedir con SAF una carpeta suya del almacenamiento compartido, pedir al jugador que exporte ahí y subir el zip al repositorio privado. Restaurar es lo mismo al revés: el launcher deja el zip en esa carpeta y el jugador lo importa desde **Saves**.
- **Logros leyendo ese zip** (prioridad media). Los logros van dentro de cada `save_N.json`. Con el zip exportado se podrían enseñar en el launcher.
- **Mods** (prioridad baja). El launcher no puede escribir en `mods/`, pero puede dejar un `.o2r` o `.zip` que elija el jugador en una carpeta compartida para que lo importe desde **Mods → Import mod**. Siempre como acción suya.

No alcanzable:

- **Nada de `Android/data/dev.net64.ghostship`** (partidas, mods, ajustes) desde Android 11, ni con SAF.
- **Pasarle la ROM, un mod o una partida a la app:** no acepta `VIEW` ni `SEND`; todo entra por sus selectores.
- **Mods de código:** desactivados en Android.

## Fuentes

- Oficial: https://github.com/HarbourMasters/Ghostship/tree/3.0.0
  - `android/app/build.gradle.kts`, `android/app/src/main/AndroidManifest.xml` y `.github/workflows/main.yml`;
  - `android/app/src/main/java/dev/net64/ghostship/`: `LauncherActivity.kt`, `GameAssets.kt`, `MainActivity.kt`, `ModsActivity.kt`, `ModStore.kt`, `SavesActivity.kt` y `SaveStore.kt`;
  - `src/port/Engine.cpp`, `src/port/data/Saves.cpp`, `src/port/ui/TouchControls.cpp`, `src/port/ui/GhostshipMenuSettings.cpp`;
  - `src/port/mods/achievements/Achievements.cpp`, `Achievements.h` y `GhostshipMenuAchievements.cpp`;
  - `CMakeLists.txt`, `README.md` y `docs/scripting.md`.
- Release 3.0.0 (notas y `Nautilus-Alfa-Android.zip`, leído por rangos; el APK de dentro va comprimido y se leyó entero). Releases 1.0.0 a 2.0.0 (sin Android).
- Pull requests #225 y #250. Issues abiertos #268, #280, #302, #308, #310 y #311.
- izzy2lost: https://github.com/izzy2lost/Ghostship (release 1.0.1 y su APK, leído por rangos).
- Web: https://ghostship.net64.dev/. Invitaciones de Discord comprobadas con la API pública de invitaciones.
- Catálogo público: ficha `ghostship` de recomplauncher.com (imágenes comprobadas, responden).
