# Zelda: Twilight Princess · Dusklight (Android)

- Repositorio: TwilitRealm/dusklight · Licencia: CC0-1.0 · Inspeccionado: 2026-12-06
  - Es una reimplementación del juego hecha por ingeniería inversa a partir de la decompilación zeldaret/tp ([R] `README.md` L13 y L34–35). Es código fuente propio, no una recompilación del ejecutable: `kind` `decomp`.
  - Proyecto muy vivo: 6.634 estrellas (API de GitHub, 2026-12-06) y 383 issues abiertos, 18 de ellos con la etiqueta `Platform-Android` [I]. `main` va 5 commits por delante de v2.0.3 (el último, del 2026-10-20; `compare v2.0.3...main`).
- Última release: v2.0.3 (2026-09-30) · Fichero: `Dusklight-v2.0.3-android-arm64.apk` (56,0 MB; 58.700.704 bytes; sha256 `44aa6ed4717fb0fc6094b62c45e4ddcc8b26ce6ecd9bbca11e97d837cf56fad6`) · `asset`: `^Dusklight-v[0-9.]+-android-arm64\.apk$`
  - Hay 24 releases y 13 traen APK, de v1.0.0-rc.1 (2026-05-09) a v2.0.3. Ninguna va marcada como preliminar.
  - Cada una trae un solo APK, sin variante de 32 bits ni zip. Las tres primeras lo llamaban `Dusk-v…-android-arm64.apk` (rc.1, v1.0.0 y v1.0.1); la expresión de arriba casa desde v1.1.1.
  - La CI solo saca un APK sin firmar (`app-arm64-v8a-release-unsigned.apk`); la firma y la caché inicial de pipelines se ponen fuera de ella ([R] `.github/workflows/build.yml` L154–227).
- APK: paquete `dev.twilitrealm.dusk` · versión 2.0.3 (versionCode 20003000) · SDK mínimo 28 (Android 9), objetivo 36 · ABI arm64-v8a · firma v2 y v3, certificado SHA-256 `aa162c0df5ae18b0e72e2b16e29768bd28eaf60ef8bb09d0d486df7dd2b99702` [APK].
  - **Firma estable**: la misma en los 13 APK publicados, de rc.1 a v2.0.3 [APK].
  - El paquete es `dev.twilitrealm.dusk` desde v1.0.0; rc.1 era `com.twilitrealm.dusk` [APK].
  - versionCode: de v1.0.0 a v1.2.0 fue siempre 1. Desde v1.3.0 sigue la versión (mayor·10⁷ + menor·10⁵ + parche·10³, así que 2.0.3 → 20003000) ([RN] v1.3.0; [APK]). versionName es la etiqueta sin la «v».
  - SDK mínimo 28 desde v2.0.0; antes era 26 [APK].
  - Permisos: `VIBRATE`, `INTERNET` y `MANAGE_EXTERNAL_STORAGE` ([A] `AndroidManifest.xml` L12–14). El último solo se pide si el jugador mueve la carpeta de datos (ver «Partidas»).
- Catálogo público (recomplauncher.com): ficha `dusklight`, «The Legend of Zelda: Twilight Princess» (gc; Windows, Linux, macOS y Android), versión 2.0.3, 1.584.478 descargas. Paquete, firma, SDK mínimo y ABI coinciden con el APK. No tiene campo `ai` [P].
- Comparación con el otro candidato: no aplica. Es el repositorio oficial del proyecto (el que enlaza su web) y el único que se inspecciona.
- IA: el README rechaza las contribuciones hechas sobre todo con IA (L45) y avisa de que solo twilitrealm.dev es la web oficial (L17–18).
- Fuentes abreviadas:
  - **[R]** TwilitRealm/dusklight en `v2.0.3` (`40457c6`, 2026-09-30). **[A]** su carpeta `platforms/android/`.
  - **[B]** encounter/borealis en `4ac5e70` (la capa de plataforma: actividad de Android, selector de archivos, carpeta de datos) y **[AU]** encounter/aurora en `3227d76` (gráficos y tarjeta de memoria). Son los submódulos de v2.0.3.
  - **[RZ]** TwilitRealm/dusklight-randomizer, el aleatorizador que va dentro (submódulo `1f24e81`).
  - **[APK]** los 13 APK y los `.dusk` de dentro, leídos por rangos (manifiesto, firma y lista de ficheros). **[RN]** notas de las releases. **[I]** issues abiertos a 2026-12-06. **[W]** twilitrealm.dev: guía de instalación, FAQ y API de mods. **[P]** catálogo público de recomplauncher.com. «L…» son líneas.

## Qué lleva el APK

Ningún fichero del disco: código, recursos propios y mods oficiales [APK]. **Puede entrar.**

| Fichero | Tamaño | Qué es |
|---|---|---|
| `lib/arm64-v8a/libmain.so` | 46,5 MB | el juego, compilado desde [R] |
| `lib/arm64-v8a/libc++_shared.so` | 1,4 MB | biblioteca de C++ del NDK |
| `assets/initial_pipeline_cache.db` | 11,1 MB | caché de pipelines ya preparada, para no compilar shaders al empezar ([AU] `README.md` L18). Se copia en el primer arranque ([RN] v1.0.1) |
| `assets/res/*.ttf` | 4,5 MB | fuentes libres: Alegreya SC, Fira Sans, Inter, Material Symbols y Noto Mono |
| `assets/res/icon.png`, `logo.png`, `org-icon*.png` | 1,9 MB | icono y logo de Dusklight |
| `assets/res/prelaunch-bg.png` | 1,4 MB | fondo de la pantalla de inicio: una captura del juego de 1920×1080, desenfocada y oscurecida. Está también en el repositorio (`res/`) |
| `assets/res/rml/*.rcss` | 0,1 MB | estilos de la interfaz |
| `assets/mods/randomizer.dusk` | 3,2 MB | el aleatorizador oficial [RZ] (ver «Mods») |
| `assets/mods/cosmetics.dusk` | 0,2 MB | mod oficial para cambiar los colores de la ropa de Link, el equipo y los compañeros (`mod.so` e icono) |
| `assets/mods/luau_runtime.dusk` | 0,5 MB | intérprete Luau para los mods con scripts (`mod.so` y licencia MIT de Luau) |
| `assets/PublicSuffixDatabase.list`, `assets/dexopt/*` | 0,1 MB | lista pública de dominios de una biblioteca y perfiles de arranque de Android |

- El aleatorizador lleva `mod.so`, icono, banner y 9 imágenes ([RZ] `res/`):
  - un logo propio, «Twilight Princess Randomizer», con nombre de textura de Dolphin (`tex1_608x100_…png`): sustituye al título de la pantalla de inicio;
  - 8 iconos `.bti` de 2,4–2,8 KB para objetos que el juego original no da como objeto normal: los fragmentos de la Sombra Fundida y del Espejo del Crepúsculo y el Cristal Oscuro. En el código se llaman `kCustomItemImages` ([RZ] `src/hooks.cpp` L776–785). No consta de dónde salen y [RZ] no tiene licencia.

## Qué pone el jugador

- **Su disco de Twilight Princess, de GameCube o de Wii**, volcado por él ([R] `README.md` L22–23 y L28–32; [W] FAQ). Al elegirlo, el juego calcula el XXH3-128 de la imagen reconstruida, así que da igual el formato ([R] `src/dusk/iso_validate.cpp` L30–63; [B] `src/disc.cpp` L280–339):

  | Disco | ID | XXH3-128 |
  |---|---|---|
  | GameCube, EE. UU. | GZ2E01 | `14e886f08e548a000afde98a3195e788` |
  | GameCube, Europa | GZ2P01 | `9ef597588b0035ca9e91b333fa9a8a7e` |
  | GameCube, Japón | GZ2J01 | `5967dc7a6a553652f4d2050aeef6f368` |
  | Wii, EE. UU., rev. 0 | RZDE01 | `b3d91fbea59e5c66934d04c01566728e` |
  | Wii, EE. UU., rev. 2 | RZDE01 | `c3ec420921a1b36d6ae43f576491d25c` |
  | Wii, Europa | RZDP01 | `6095a924a57e5fb4294ac96fb85a09a1` |
  | Wii, Japón | RZDJ01 | `d3866821c7fc6999e6e8bbef8b6875aa` |
  | Wii, Corea | RZDK01 | lo reconoce, pero no lo admite |

- **Formatos**: `.iso`, `.gcm`, `.ciso`, `.gcz`, `.nfs`, `.rvz`, `.wbfs`, `.wia` y `.tgc` ([R] `src/dusk/ui/prelaunch.cpp` L87–90). El README manda volcarlo como explica la wiki de Dolphin y recomienda convertirlo con Dolphin o nodtool (L28–30). Un `.iso` de GameCube ocupa 1,36 GiB; en `.rvz` ocupa menos.
- **Si no coincide** el hash, avisa de que la imagen puede estar dañada o modificada y deja seguir con «Continue anyway» ([R] `ui/prelaunch.cpp` L240–262 y L693–727). Con la coreana dice que no la admite.
- **Con disco de Wii** se juega con la interfaz de la versión de GameCube, porque la decompilación es la de GameCube ([R] `README.md` L34–35).
- Nada más: ni BIOS, ni keys, ni actualizaciones.

## Preparación

1. **Instalar el APK.** La guía oficial solo explica permitir la instalación desde el navegador o el gestor de archivos y seguir pese a los avisos de Play Protect [W].
2. **Primer arranque.**
   - Si la compilación lleva Sentry, pregunta si se envían informes de fallos ([R] `src/m_Do/m_Do_main.cpp` L949–952).
   - Después sale «Welcome to Dusklight», para elegir un ajuste inicial: «Classic», sin mejoras, como en GameCube, o «Dusklight», con mejoras gráficas y de comodidad, algunas de la versión de Wii U, que es la recomendada ([R] `src/dusk/ui/preset.cpp` L64–92). Todo se puede cambiar luego.
3. **Pantalla de inicio**, con los botones «Select Disc Image», «Settings», «Mods» y «Quit» ([R] `ui/prelaunch.cpp` L502–510 y L925–960).
   - «Select Disc Image» abre el selector de Android (SDL3 `SDL_ShowOpenFileDialog`, `ACTION_OPEN_DOCUMENT`) ([B] `src/file_select/file_select.cpp` L271–306).
   - El juego se queda con el permiso permanente sobre ese fichero y lo lee donde está, sin copiarlo ([B] `BorealisActivity.java` L426–470 y L533–545). Guarda su URI en `backend.isoPath` ([R] `ui/prelaunch.cpp` L266–280). Si el jugador mueve o borra el fichero, tendrá que elegirlo otra vez.
   - Lo comprueba con una ventana de progreso («Verifying disc image», L347) y el botón pasa a «Play».
   - El mismo botón elige la modalidad: normal, Speedrun o la que añada un mod, como el aleatorizador. Cada una tiene sus propias partidas (ver «Partidas»).
4. **Controles.** Los táctiles vienen **apagados** ([R] `src/dusk/settings.cpp` L111).
   - Sin mando y sin táctil, en la partida sale el aviso «No Device Assigned»: hay que configurar el puerto 1 ([R] `src/dusk/ui/overlay.cpp` L125–140 y L392–402).
   - Lo más fácil es activarlos antes de jugar: «Settings» → Input → Touch Controls. En partida, el menú se abre tocando con tres dedos (L190–191), aunque a algunos no les funciona ([I] #2141).
5. **Si la imagen sale negra o rota**: «Settings» → Prelaunch → Graphics Backend → OpenGL ES, y reiniciar ([R] `src/dusk/ui/settings.cpp` L493 y L623). OpenGL ES es experimental [RN v1.2.0].
- **Sin VIEW ni SEND.** La app no acepta ficheros de otras: solo tiene la actividad principal y el aviso de USB ([A] `AndroidManifest.xml` L40–55).
- **Argumentos al abrirla.** La actividad está exportada y lee los extras `borealis_args` (una cadena) o `borealis_argv` (una lista), y los antiguos `dusk_args` y `dusk_argv` ([A] `README.md` L42–57; `DuskActivity.java` L67–84; [B] `BorealisActivity.java` L108–170). Por ejemplo, `adb shell am start -n dev.twilitrealm.dusk/.DuskActivity --es borealis_args "--backend vulkan"`.
  - Opciones útiles ([R] `m_Do_main.cpp` L546–620): `--backend` (auto, vulkan u opengles, solo para esa vez), `--load-save 1-3`, `--cvar clave=valor`, `--mods` y la ruta del disco.
  - Es `singleInstance` ([A] L46): si el juego ya está abierto, los extras no se leen.
- **Android 9 y 10** son los que peor van: en Android 10 hay pantalla negra tras elegir el disco en todas las versiones ([I] #2782), y no se puede mover la carpeta de datos porque pide «Acceso a todos los archivos», que no existe antes de Android 11 (#2782 y #2139).

## Partidas

- **Dónde.** La carpeta de datos es, de serie, el almacenamiento interno de la app: `{internal}` = `getFilesDir()`, es decir, `/data/user/0/dev.twilitrealm.dusk/files/`.
  - Sale de `SDL_GetPrefPath`, que es a la vez la carpeta de datos y la de caché ([B] `src/data.cpp` L630–647 y L715–751; [R] `m_Do_main.cpp` L630–632).
  - Que es `getFilesDir()` se ve en dos sitios: la actividad copia ahí los mods de serie (`getFilesDir()/bundled_mods`) y el juego los busca en su caché ([A] `DuskActivity.java` L26–55; [R] `m_Do_main.cpp` L499–504); y el proveedor de documentos publica `getFilesDir()` como carpeta de datos ([B] `BorealisDocumentsProvider.java` L235–245).
  - Ahí van también la caché y los registros. `Android/data/dev.twilitrealm.dusk/files/` está vacía ([I] #1754).

  | Ruta dentro de la carpeta de datos | Qué es | Fuente |
  |---|---|---|
  | `USA/Card A/01-GZ2E-gczelda2.gci` | partida normal (tres ranuras), como tarjeta de memoria en carpeta GCI. Disco europeo: `EUR/Card A/01-GZ2P-…`; japonés: `JAP/Card A/01-GZ2J-…`; de Wii: `01-RZDE-…`, `01-RZDP-…` y `01-RZDJ-…` | [AU] `lib/dolphin/card.cpp` L22–35 y L57–71; `lib/card/CardGciFolder.cpp` L29–41; [R] `m_Do/m_Do_MemCard.cpp` L84–92 y L970–981 |
  | `…/Card A/01-GZ2E-gczelda2-speedrun.gci` | modalidad Speedrun | [R] `src/dusk/speedrun.cpp` L26–28; `game_mode.cpp` L85–89 |
  | `…/Card A/01-GZ2E-randomizer.gci` | aleatorizador | [RZ] `src/session.cpp` L522–535 |
  | `…/Card A/<nombre>.mods/<id>.json` | datos que guardan los mods con esa partida | [R] `src/dusk/save_manager.cpp` L773–782 |
  | `…/Card A/backups/<nombre>-<fecha UTC>.dusksave` | copias del gestor de partidas, hasta 10 por partida | [R] `save_manager.cpp` L169–172 y L641–697; `save_manager.hpp` L15 |
  | `MemoryCardA.USA.raw` (o `EUR`, `JAP`) | la tarjeta entera, si se elige «Card Image» en vez de «GCI Folder» | [AU] `card.cpp` L66–68; [R] `ui/settings.cpp` L636–673 |
  | `config.json` y `achievements.json` | ajustes y logros | [R] `src/dusk/config.cpp` L27; `achievements.cpp` L53 |
  | `mods/` y `texture_replacements/` | mods y packs de texturas del jugador | [R] `m_Do_main.cpp` L932; `texture_replacements.cpp` L22 |
  | `logs/`, `sentry/`, `bundled_mods/` y `mod_cache/` | registros, informes de fallos, mods de serie (se copian del APK en cada arranque) y librerías nativas de los mods | [R] `src/dusk/logging.cpp` L41–44; `m_Do_main.cpp` L499–504, L533–537 y L645–650; [A] `DuskActivity.java` L26–55 |
  | `data_location.json` | dónde está la carpeta si se ha movido | [B] `src/data.cpp` L32 y L406–416 |

- **Cómo se llega desde fuera.** La app publica esa carpeta como raíz «Dusklight» del selector de archivos de Android (desde v1.0.1, [RN]). Es un `DocumentsProvider` con autoridad `dev.twilitrealm.dusk.documents`, raíz `dev.twilitrealm.dusk` y documento raíz `root` ([A] `AndroidManifest.xml` L29–38; [B] `BorealisDocumentsProvider.java` L28–31 y L58–79).
  - Admite elegir la carpeta entera (`FLAG_SUPPORTS_IS_CHILD`), leer, escribir, crear, borrar y renombrar (L133–196 y L205–223).
  - Solo está mientras los datos sigan en su sitio de siempre: si se mueven, la raíz desaparece (L235–245 y L279–293).
  - Otra app solo llega a ella a través del selector del sistema (`MANAGE_DOCUMENTS`), con `ACTION_OPEN_DOCUMENT_TREE`.
- **Mover la carpeta de datos**: «Settings» → Prelaunch → Data Folder → Change Data Folder ([R] `ui/settings.cpp` L526–575).
  - Solo vale una carpeta del almacenamiento compartido y, desde Android 11, pide «Acceso a todos los archivos» ([B] `BorealisActivity.java` L173–229 y L340–424). Los datos se mudan al reiniciar.
  - Así quedan en `{storage}/<carpeta elegida>/`, a la vista de cualquier gestor de archivos, y desinstalar ya no los borra.
- **Gestor de partidas** (desde v2.0.0): «Settings» → Prelaunch → Save Files ([RN] v2.0.0–v2.0.2; [R] `ui/saves_window.cpp` L455).
  - Importa y exporta `.gci`, `.raw` y `.dusksave` con el selector del sistema. Un `.dusksave` es un zip con `save.json`, el `.gci` y los datos de mods ([R] `save_manager.cpp` L221–260).
  - Hace y restaura copias, y cambia la región de una partida al importarla, también entre GameCube y Wii.
  - Desde v2.0.1 solo se cargan los `.gci` con el nombre exacto; los demás hay que importarlos con el gestor [RN].
- **Compatibilidad.** Las partidas de GameCube son las mismas que las de Dolphin (`01-GZ2*-gczelda2.gci`); las de Wii, no. En PC van en la misma estructura (`TwilitRealm/Dusklight/USA/Card A`, dentro de `%APPDATA%`, `~/.local/share` o `~/Library/Application Support`) [W] FAQ, así que el mismo fichero vale en los dos.
- **Desinstalar** borra todo lo de la carpeta interna. Android podría llevárselo en su copia automática (`allowBackup="true"`, [A] L17), pero no hay que contar con ello.

## Mods

- **Formato** ([R] `docs/modding.md` L1–80): paquetes `.dusk`, que son zips con `mod.json` (con `id` obligatorio) y, según el mod:
  - `res/`, `overlay/` y `textures/`: solo datos;
  - `lib/android-aarch64/mod.so`: código nativo (`mods/loader/natives.cpp` L36–41);
  - scripts Luau.
- **Carpetas.** Los del jugador van en `mods/` de la carpeta de datos. Los de serie se copian del APK a `bundled_mods/` en cada arranque, y las librerías nativas se sacan a `mod_cache/` ([R] `m_Do_main.cpp` L493–537 y L932).
- **Se activan solos**: todo mod que aparece en `mods/` arranca encendido (`mod.<id>.enabled`, que vale `true` si no se ha tocado, [R] `src/dusk/mods/loader/loader.cpp` L106–107 y L182–183).
- **Gestor dentro del juego**: botón «Mods» de la pantalla de inicio. Tiene buscador de twilitrealm.dev, instala con comprobación de SHA-256 y tamaño, y avisa de actualizaciones (`backend.checkForModUpdates`) ([R] `src/dusk/mods/catalog.cpp` L24, L43–62 y L91–110). En Android admite mods con código nativo (L462–469).
- **Comunidad**: la API (`https://twilitrealm.dev/api/v1/games/dusklight`) daba 89 mods el 2026-12-06 [W]:
  - 87 sirven en Android, y 58 de ellos llevan código nativo (29 no);
  - categorías: Gameplay 29, Models 29, UI 13, Utility 9, Graphics 8 y Audio 1.
- **De serie**: el aleatorizador (una modalidad propia, con sus partidas y su generador de semillas), Cosmetics y el intérprete Luau.
- **Packs de texturas**: en `texture_replacements/`, con los nombres de Dolphin y en subcarpetas ([R] `src/dusk/texture_replacements.cpp` L22; `docs/modding.md` L665).
- **Para hacer mods**: el SDK está en `sdk/`, con la guía `docs/modding.md` y la plantilla TwilitRealm/mod-template ([R] `sdk/` y `docs/modding.md`).

## Logros

- **50 logros propios** ([R] `src/dusk/achievements.cpp`):
  - 9 de desafío, como «Hero of Twilight» o «Deathless»;
  - 8 de colección: insectos dorados, Poes, botellas…;
  - 10 de minijuegos;
  - 11 varios;
  - 12 de trucos de speedrun («Glitched»).
- **Fichero**: `achievements.json` en la carpeta de datos (L53).
  - Formato: `{"<id>": {"progress": n, "unlocked": true|false, "extra": …}}`, con sangría de 2 (L1227–1245).
  - Al desbloquear uno sale un aviso si está activo `game.enableAchievementToasts` (L1288–1298).
- **Solo cuentan** en la modalidad normal y en Speedrun, no en el aleatorizador ni en las de otros mods (L1307–1308).
- Son del propio juego: no usan la biblioteca de logros de RecompLauncher.

## Ajustes

- **Fichero**: `config.json` en la carpeta de datos, con claves planas y sangría de 4 ([R] `src/dusk/config.cpp` L27 y L538–566). Las más útiles ([R] `src/dusk/settings.cpp`):

  | Clave | De serie | Qué es |
  |---|---|---|
  | `backend.graphicsBackend` | `"auto"` | `vulkan` u `opengles` en Android (L179) |
  | `backend.isoPath` y `backend.isoVerification` | vacío | el disco elegido y si pasó la comprobación (L177–178) |
  | `backend.cardFileType` | GCI Folder | carpeta GCI o tarjeta entera (L185) |
  | `backend.checkForUpdates` y `backend.checkForModUpdates` | `true` | avisos de versión nueva del juego y de los mods (L183–184) |
  | `game.enableTouchControls` | `false` | controles táctiles (L111) |
  | `game.touchTargeting` | Hybrid | fijar objetivo con el táctil: Hybrid, Hold o Switch (L112) |
  | `game.internalResolutionScale` | 0 (auto) | resolución interna (L83) |
  | `video.maxFrameRate` | 240 | límite de fotogramas (L20) |
  | `game.instantSaves` y `game.autoSave` | `false` | guardado al instante y automático (L57 y L61) |
  | `game.enableAchievementToasts` | `true` | avisos de logros (L71) |

- **Menú**: pestañas Prelaunch (solo antes de jugar), Video, Input, Audio, Gameplay, Cheats, Interface y Tools ([R] `ui/settings.cpp` L493–1671).
- **Argumentos**: `--backend` vale solo para esa vez y no toca `config.json` ([R] `m_Do_main.cpp` L386–411).
  - `--cvar` tampoco se guarda, y además deja esa clave fuera de `config.json` al guardar, con lo que se pierde el valor que tuviera ([R] `config.cpp` L547–553; `config_var.hpp` L47–52).
- **Avisos de versión nueva**: «Update available!» con un botón que abre la página de la release en el navegador ([R] `ui/prelaunch.cpp` L226–240).
- **Copia de la configuración**: v1.3.1 arregló que algunos Android estropeasen `config.json` al salir [RN].

## Controles

- **Mando** (SDL3): USB o Bluetooth, hasta cuatro puertos, con botones configurables y `gamecontrollerdb.txt` propio en la carpeta de datos ([R] `m_Do_main.cpp` L659).
  - Giroscopio y vibración nativos en Android desde v1.4.0 [RN].
  - Esa misma versión rompió la asignación del mando Pro de Switch en Android [RN v1.4.0].
- **Táctil** (desde v1.4.0): mando en pantalla con editor de posiciones («Customize Layout»), fijar objetivo tocando (Hybrid, Hold o Switch), cámara táctil con sensibilidad del 25 al 400 %, y gancho y Hawkeye con el táctil (v1.4.1) ([R] `ui/settings.cpp` L952–1011; [RN]).
- **Menús**: con el dedo o el ratón (`game.enableMenuPointer`, [R] `settings.cpp` L113). El menú del juego se abre tocando con tres dedos o con el botón del mando que indica el aviso ([R] `ui/overlay.cpp` L186–200).

## Requisitos

- **Android 9** (API 28) o posterior, **arm64-v8a** ([APK]; [A] `app/build.gradle` L8–27).
- **Gráficos**: Vulkan 1.1 o más. OpenGL ES funciona «lo mejor que se puede», sin toda la precisión ni el rendimiento ([R] `README.md` L25–26; [RN] v1.2.0). El manifiesto solo declara OpenGL ES 2.0 ([A] L5), así que Google Play no filtraría por Vulkan.
- **Memoria**: emula 256 MB de MEM1 y 24 MB de MEM2 ([R] `m_Do_main.cpp` L705–706). Por los issues, pide un móvil de gama media alta: hay quejas de memoria en móviles de 6 GB ([I] #2865).
- **Espacio**: 56 MB del APK, más lo que copia a su carpeta al arrancar (unos 20 MB, según los tamaños del APK: la caché de pipelines y los mods de serie con sus librerías), el disco del jugador (hasta 1,36 GiB en `.iso`) y los mods.
- **GPU con problemas** (ver «Problemas conocidos»): Mali-G52, G310, G610 y T830; Adreno de gama baja (506, 540, 610 y 710; [I] #1257 y #2067 para los dos primeros); PowerVR IMG BXM; Kirin ([I] #954, un cuadro negro pixelado). v2.0.1 y v2.0.3 arreglaron cierres al arrancar Vulkan en Adreno, como el Galaxy S23 y la Odin 2 [RN].

## Problemas conocidos

Issues abiertos que afectan a jugar en Android [I]:

- **Pantalla negra o no arranca**:
  - #2782: Android 10, tras elegir el disco, en todas las versiones;
  - #2646: Mali-T830;
  - #2433: Adreno 610, en v1.4.1 (v2.0.0 dice haber arreglado Vulkan en esa GPU);
  - #1098: PowerVR IMG BXM-8-256, «Failed to init graphics backend»;
  - #1184: Snapdragon 8 Elite, tras cambiar la resolución, y sigue después de reinstalar.
- **Gráficos rotos**:
  - #2847: Mali-G52, geometría rota en Vulkan y texturas en bloques en OpenGL ES;
  - #2445: Mali-G310, vértices disparados;
  - #2351: Mali-G52 MC2, `VK_ERROR_DEVICE_LOST` y sin OpenGL ES;
  - #2542 y #2719: Vulkan en Adreno; #2561: el Adreno 710 vuelve solo a OpenGL ES;
  - #1257 (Adreno 506) y #2067 (Adreno 540): imagen muy rota; #954: un cuadro negro pixelado con procesador Kirin;
  - #2781: destellos por encima de 30 fps en Adreno;
  - #2625: el agua parpadea en OpenGL ES con más de 1x de resolución;
  - #1751: faltan texturas en Kakariko (AYN Thor);
  - #2761: el HUD no se adapta a pantallas 20:9;
  - #2599: el menú dice Vulkan aunque use OpenGL ES.
- **Memoria y rendimiento**:
  - #2865: la RAM sube a 9–10 GB y no baja al salir (Mali-G610);
  - #2199: v1.4.1 va peor a 2x;
  - #1405: parones de 5 segundos en un Galaxy S24;
  - #1623: el sonido va de medio segundo a segundo y medio por detrás;
  - #1659: el minimapa de Hyrule cuelga el juego.
- **Cierres**: #2694, al salir de la primera persona (S26 Ultra); #2824, en el minijuego del gancho del aleatorizador (Pixel 10 XL).
- **Mandos**:
  - #2535: mando con cable Rock Candy y adaptador Mayflash;
  - #2110 y #2142: ejes del giroscopio cambiados o invertidos;
  - #1022: giroscopio y vibración en consolas Android;
  - #2141: el gesto de tres dedos no abre el menú.
- **Datos**: #1754, la carpeta de `Android/data` está vacía y no sirve para Syncthing; #2139, no deja cambiar la carpeta.
- **Pedido**: #2167, cargar controladores Turnip (libadrenotools). Hoy no se puede.

## Enlaces

- Repositorio: https://github.com/TwilitRealm/dusklight
- Web oficial: https://twilitrealm.dev
- Guía de instalación: https://twilitrealm.dev/install/
- Preguntas frecuentes: https://twilitrealm.dev/faq/
- Mods: https://twilitrealm.dev/mods/
- Discord: https://discord.gg/6NpMhefCK9 ([R] `README.md` L5–7)
- Decompilación: https://github.com/zeldaret/tp
- Plantilla de mods: https://github.com/TwilitRealm/mod-template
- Aurora: https://github.com/encounter/aurora
- El repositorio no tiene wiki.

## Qué hace ya el launcher y qué falta

Con la primera versión de la app Android:

- **Instalar y actualizar** desde la release, con `asset` `^Dusklight-v[0-9.]+-android-arm64\.apk$`, comprobando el paquete `dev.twilitrealm.dusk` y la firma `aa162c0d…9702`, que es la misma en todas.
  - El versionCode sube con cada versión desde v1.3.0, y versionName es la etiqueta sin «v».
  - El juego también avisa de versiones nuevas y abre la release en el navegador. Si el jugador instala desde ahí, es el mismo APK con la misma firma: el launcher solo verá la versión nueva.
- **Abrir**: `dev.twilitrealm.dusk/.DuskActivity`, la actividad principal (exportada).
- **Desinstalar, preguntando antes.** Dice que las partidas se borran, que el launcher no puede copiarlas y cómo exportarlas («Settings» → Prelaunch → Save Files).
- **Enseñar** requisitos, pasos, dónde están las partidas y enlaces.

Falta, por prioridad:

1. **Avisar también de lo demás que se borra** (baja). La pregunta de antes de desinstalar solo habla de las partidas. Con los datos en su sitio de siempre, se borran además sus copias, los logros, los ajustes y los mods.
2. **Comprobar el móvil antes de instalar** (alta; sirve para todo el catálogo): arm64-v8a, API 28 o más y `FEATURE_VULKAN_HARDWARE_VERSION` de 0x401000 o más (Vulkan 1.1).
   - Si falta Vulkan 1.1, avisar en vez de impedirlo: queda OpenGL ES, experimental.
   - En Android 9 y 10, avisar de #2782 y de que no se puede mover la carpeta de datos.
3. **Pasos claros para la primera vez** (alta): los del campo `setup`.
   - Incluyen activar el táctil desde «Settings» antes de jugar, porque viene apagado y el gesto de tres dedos falla a algunos (#2141).
   - Y qué hacer con la pantalla negra.
4. **Copia de las partidas con SAF** (media; hay que probarlo en un móvil).
   - Se pide una vez `ACTION_OPEN_DOCUMENT_TREE`, el jugador elige la raíz «Dusklight» y el launcher guarda el permiso (`takePersistableUriPermission`). El árbol es `content://dev.twilitrealm.dusk.documents/tree/root`.
   - Con ese permiso se copian `*/Card A/*.gci` (todas las modalidades y las de los mods), `backups/*.dusksave` y las carpetas `*.mods/`. Se subirían a `recomp-launcher-data` cuando la app tenga nube.
   - Para restaurar, el `.gci` se escribe con su nombre exacto en su `Card A`, con el juego cerrado. El launcher no puede saber si sigue abierto: hay que pedírselo al jugador.
   - Si el jugador movió la carpeta de datos, la raíz desaparece: entonces se pide el árbol de esa carpeta del almacenamiento compartido.
   - Las partidas de GameCube son el mismo fichero que en PC: si Dusklight entra en el catálogo de escritorio, la misma partida podría ir y venir entre el PC y el móvil.
5. **Logros** (media): leer `achievements.json` con el mismo permiso y enseñar los 50. Las claves y los nombres están en `src/dusk/achievements.cpp`, que es CC0. Son del propio juego, así que la regla de RecompLauncher no los toca.
6. **«Abrir con OpenGL ES» solo esa vez** (media): un intent explícito a `.DuskActivity` con el extra `borealis_args` = `--backend opengles`.
   - Sirve de rescate si Vulkan deja la pantalla en negro, sin tocar `config.json`.
   - Solo funciona con el juego cerrado (`singleInstance`).
   - No usar `--cvar` para nada que deba quedarse: borra de `config.json` el valor que tuviera esa clave.
7. **Registro para avisar de fallos** (baja): con el permiso del punto 4, leer el último fichero de `logs/` para adjuntarlo a un issue.
8. **Mods** (baja): un enlace a twilitrealm.dev/mods. El juego ya busca, instala y actualiza mods.
   - El launcher no debe dejar un `.dusk` en `mods/` por su cuenta: todo mod que aparece ahí arranca encendido, y 58 de los 87 para Android llevan código nativo.
   - Si algún día se hace, solo como acción explícita del jugador y con aviso. Así lo pide además la regla del proyecto: el código de un mod nunca se permite solo.
9. **Packs de texturas** (baja): copiar a `texture_replacements/` una carpeta que elija el jugador, con el permiso del punto 4. Son solo imágenes, pero no hay ningún catálogo con API para ellos aparte de los mods.

No hace falta:

- **Comprobar el disco.** El juego ya calcula su hash, con barra de progreso, y explica qué pasa si no coincide.

No alcanzable:

- **Darle el disco al juego.**
  - No acepta VIEW ni SEND, y solo lee el disco con el permiso que le da su propio selector.
  - `--dvd <ruta>` pide una ruta de fichero de verdad, que el juego solo puede abrir si tiene «Acceso a todos los archivos».
- **Escribir en `Android/data/dev.twilitrealm.dusk`.** Está cerrado desde Android 11 y, además, el juego no lo usa.
- **Mover la carpeta de datos o cambiar ajustes por el jugador.**
  - Lo primero solo se hace desde el juego.
  - `config.json` está al alcance con el punto 4, pero no se toca sin que el jugador lo decida, y el juego lo vuelve a escribir al salir ([RN] v1.3.1).

Dudas que quedan:

- **Imágenes con aspecto del juego en el APK.** No hay ficheros del disco, pero sí el fondo de la pantalla de inicio (una captura desenfocada) y, en el aleatorizador, 8 iconos `.bti` de objetos del juego y un logo hecho por ellos. No consta cómo se hicieron los iconos, y [RZ] no tiene licencia. Ni lo uno ni lo otro es un fichero copiado del disco, pero hay que tenerlo presente.
- **Sentry en Android.** La CI pasa `SENTRY_DSN`, pero el APK se firma fuera de ella: no se ha podido confirmar si la versión de Android pregunta por los informes de fallos.
- **Acceso por SAF a la raíz «Dusklight»** (puntos 4, 5, 7 y 9): sale de leer el código del proveedor; falta probarlo en un móvil.
- **`--cvar`**: lo de que borra la clave sale de leer `config.cpp`; no se ha probado.

## Fuentes

- Releases: https://github.com/TwilitRealm/dusklight/releases (24; la última, https://github.com/TwilitRealm/dusklight/releases/tag/v2.0.3).
- Código en v2.0.3: https://github.com/TwilitRealm/dusklight/tree/v2.0.3
  - `platforms/android/` (`AndroidManifest.xml`, `app/build.gradle`, `DuskActivity.java`, `README.md` y `res/values/strings.xml`);
  - `src/m_Do/` (`m_Do_main.cpp` y `m_Do_MemCard.cpp`);
  - `src/dusk/`: `data.cpp`, `settings.cpp`, `config.cpp`, `config_var.hpp`, `iso_validate.cpp`, `save_manager.cpp`, `achievements.cpp`, `speedrun.cpp`, `game_mode.cpp`, `texture_replacements.cpp` y `logging.cpp`;
  - `src/dusk/ui/`: `prelaunch.cpp`, `settings.cpp`, `preset.cpp`, `overlay.cpp` y `saves_window.cpp`;
  - `src/dusk/mods/` (`catalog.cpp` y `loader/`), `docs/modding.md` y `.github/workflows/build.yml`.
- Borealis: https://github.com/encounter/borealis/tree/4ac5e7052a8c49a122f8d57f626b5c75c5ca6968 (`BorealisActivity.java`, `BorealisDocumentsProvider.java`, `src/data.cpp`, `src/disc.cpp` y `src/file_select/`).
- Aurora: https://github.com/encounter/aurora/tree/3227d76c60e1e782ca576610bce61c9e7744d8be (`lib/dolphin/card.cpp`, `lib/card/CardGciFolder.cpp` y `README.md`).
- Mods de serie: https://github.com/TwilitRealm/dusklight-randomizer (`src/hooks.cpp` y `src/session.cpp`) y https://github.com/TwilitRealm/dusklight-cosmetics (`mod.json`).
- Web: https://twilitrealm.dev/install/, https://twilitrealm.dev/faq/ y la API de mods, `https://twilitrealm.dev/api/v1/games/dusklight`.
- Issues: https://github.com/TwilitRealm/dusklight/issues?q=is%3Aissue+is%3Aopen (383 abiertos el 2026-12-06).
