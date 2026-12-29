# Pokémon Pokopia · Recompia (Android)

- Repositorio: Dittobyte/Recompia · Licencia: GPL-3.0 · Inspeccionado: 2026-12-06
- Última release: v0.23.1 (2026-12-05) · Fichero: `Recompia-0.23.1-android-arm64.apk` (70,9 MB; 74 383 132 bytes, sha256 `c593b8f8d9e41fa1221bb6cb66b59e85d1a07312c872dc16a60f0e674a09d27b`, igual que el `digest` de GitHub y que el `SHA256SUMS.txt` de la release) · `asset`: `^Recompia-.*-android-arm64\.apk$`
  - Hay APK desde v0.17.0 (2026-11-23): 19 releases en 13 días, una de ellas preliminar (v0.18.0-alpha.1). Hasta v0.16 no hay APK en las releases ([GH]).
  - Va suelto, sin zip. No hay variante de 32 bits ni de x86.
- APK: paquete `org.recompia.pkp` · versión 0.23.1 (versionCode 23010000) · SDK mínimo 30 (Android 11), objetivo 35 · ABI arm64-v8a · firma SHA-256 `dc0aed262352f23193c1fcbbbf8a44267ada2e827f5237a94ccd9a69f0508c47` (esquema v2), **la misma en v0.17.0, v0.18.0-alpha.1, v0.22.5, v0.23.0 y v0.23.1** ([APK]).
  - versionCode = (mayor×100 + menor)×10⁶ + parche×10⁴ ([R] `build.gradle.kts` L33–37 y L48). v0.17.0 salió con uno más bajo que el de las 0.16 de prueba y no se instalaba encima; está arreglado desde 0.17.5 (#888, [R] `CHANGELOG.md` L525).
  - Se firma con un keystore propio que no está en el repositorio (`build.gradle.kts` L23–31).
  - Pide Vulkan 1.3 en el manifiesto (`uses-feature` `android.hardware.vulkan.version` `0x403000`, obligatorio; [R] `AndroidManifest.xml` L4). Eso solo lo usa Google Play para filtrar: al instalar un APK, Android no lo mira.
- **El APK no lleva datos del juego** ([APK]: 240 ficheros, 212 MB descomprimido). **Entra.**
  - Código: el runtime (`libpkp_rt.so`, 11,3 MB), SDL3, libadrenotools y la toolchain para compilar en el móvil (`libllvm_exec.so`, 90,5 MB; `libpython_exec.so`; `libspirv_harness.so`, 5,3 MB), más su tar (`assets/recompia-toolchain.tar`, 88,6 MB: Python, sysroot, cabeceras de clang y el kit de compilación, que son scripts del proyecto).
  - Datos propios: `assets/gpu/turnip.zip` (Mesa Turnip 26.3.1, MIT, 3,5 MB), `assets/prompts/prompt_icons.pak` (iconos de Kenney, CC0), `assets/dump_hashes.json` (los hashes para comprobar la copia, no la copia), los esquemas de `pkp.ini` y `controls.ini`, los scripts de shaders y las licencias.
  - Imágenes de la interfaz hechas para el proyecto (logo, escenas de isla y de prado: [R] `res/drawable-nodpi/`, `CHANGELOG.md` L1393) y la fuente Inter.
  - El juego (`libpkpgame.so`) se genera en el móvil a partir del volcado del jugador.
- Catálogo público (recomplauncher.com): ficha `recompia` (windows, linux, macos y android; 216 114 descargas). Coinciden paquete, versión 0.23.1, SDK mínimo, ABI y firma. Trae `android_saves: ["{storage}/Recompia/save"]` y `android_saves_shared: true`: es correcto, pero le falta `coop-saves`. `ai: {"uses":["code"],"by":"store"}`.
- **Hecho con ayuda de IA.** `PROJECT.md` L44 pide el trailer `Co-Authored-By: Claude` en los commits, y el repositorio trae `.claude/`, `AGENTS.md` y `GEMINI.md`. El README no lo dice.
- El informe de escritorio es [D]; aquí solo va lo propio de Android.
- Fuentes abreviadas:
  - **[R]** Recompia en `main` @ `7d59aef` (2026-12-05), que es v0.23.1 más el modo táctil «Full (Experimental)», aún sin publicar ([R] `CHANGELOG.md` L6). Las rutas de Android son relativas a `game-build/android/app/src/main/`, y el código Kotlin está en `java/org/recompia/pkp/`;
  - **[APK]** lectura por rangos de los APK de v0.17.0, v0.18.0-alpha.1, v0.22.5, v0.23.0 y v0.23.1 (manifiesto, firma, lista de ficheros y `dump_hashes.json`), con `scripts/inspect-repo.mjs --android` y un script propio sobre `scripts/apkparse.mjs`;
  - **[P]** catálogo público de recomplauncher.com, leído con `inspect-repo.mjs`;
  - **[D]** `catalog/inspecciones/recompia.md`;
  - **[GH]** API de GitHub (releases, notas e issues, 2026-12-06).
  - «L…» son líneas.

## Qué pone el jugador

- **Su volcado descifrado de Pokopia para Switch 2, versión 2.0.1a (update 655360)**, title ID `0400A3A01EE4C000`, **en carpetas**: unos 7,3 GB ([R] README L141). Es la misma carpeta que acepta el launcher de PC, pero aquí no vale un paquete.
- **Formas que acepta** ([R] `ui/DumpScanner.kt` L8–11, una copia de `launcher/src-tauri/src/dump.rs`):
  - `<carpeta>/base/{exefs,romfs}` y `<carpeta>/updates/<versión>/{exefs,romfs}`; gana la actualización válida más alta;
  - una carpeta con `exefs` y `romfs` dentro, o la propia `exefs`;
  - una actualización volcada sin los ficheros del juego base se completa con `base/romfs` (la app lo apunta en `romfs_base`).
- **Qué comprueba antes de compilar:**
  - que `exefs` tenga `main`, `sdk`, `subsdk0`, `rtld` y `main.npdm` (L15), y el build ID del NSO, en el offset 0x40 (L83–90);
  - que ningún fichero se haya estropeado al copiarlo en modo texto (L92–106);
  - que el romfs esté completo: 36 ficheros y 7 246 052 773 bytes ([APK] `assets/dump_hashes.json`).
  - Si algo falla, el paso «Game files» dice qué pasa (versión vieja, solo el juego base, ficheros que faltan) y cómo arreglarlo; «Show details» da la lista ([R] README L282). El SHA-256 de cada fichero de `exefs` lo comprueba después el script de compilación.
- **Hashes de la 2.0.1a** ([APK] `dump_hashes.json`). Build ID de `main`: `76a489f3bd3642fa5e18bd83d32c98bacc5f7d0e`.

  | Fichero | SHA-256 |
  |---|---|
  | `main` | `8a8ce87b4edfce88c6260da5dd80d6cafc03a761eebc842d7a3476e353a8336f` |
  | `sdk` | `7c12078e9f853f5d77f395155f7308f264fa6e93fadaeba8dca525f4483c09b2` |
  | `subsdk0` | `2e91ffc8b6f036ffd34fdb3c3dc280dec80956308e34ea866167650842c9f3be` |
  | `rtld` | `166d3b75ec5559cd241cbacf03dbf16c267a2cbfc95c33c41ba02d3a03c5616f` |
  | `main.npdm` | `de024cc0dcdf3480b1fca447344fce0a35f49aaffe842c25e5fb4c6d359d42b4` |

- **Ni `.nup`, ni `.nx`, ni `.nsp`, ni `.xci`.** La app no tiene código para leerlos (no aparecen en `java/`).
  - Quien solo tenga el `.nup` o el `.nx` lo desempaqueta antes con Recompia en el PC. Queda en `nup_dump/`, con la forma de arriba y los DLC que traiga en `nup_dump/aoc` ([R] `launcher/src-tauri/src/unpack.rs` L2–5; README L297). Esa carpeta es la que se copia al móvil.
- **DLC (opcional).** Va dentro de la misma carpeta del volcado, en `aoc/<id de 16 cifras hexadecimales>/romfs` ([R] `ui/DumpScanner.kt` L205–208). La app lo apunta en `[fs] aoc_dir` de `pkp.ini` ([R] `ui/AppViewModel.kt` L206–216).
  - Un `.nsp` de DLC suelto no vale: se importa antes en el PC, que lo deja en `<aoc>\<id>\romfs` ([D]), y se copia esa carpeta dentro de `aoc/` del volcado.
- **Dónde ponerla:** en cualquier sitio (README L146–148).
  - «Found on this phone» busca en `/storage/emulated/0` hasta dos niveles de profundidad, sin entrar en `Android`, y en `/sdcard/Recompia/dump` ([R] `ui/SetupScreen.kt` L302–313). El README recomienda `Download`.
  - «Choose a folder» abre el selector del sistema (`OpenDocumentTree`, L255). Si la carpeta está en la memoria interna o en una microSD, la lee donde está. Si viene de otro proveedor (una memoria USB, la nube), ofrece copiarla a `/sdcard/Recompia/dump` ([R] `build/Copier.kt` L40–52; `ui/AppViewModel.kt` L170–188).
  - Hay que copiarla en binario: una copia por FTP en modo texto estropea los ficheros (README L146).
- **«Abrir con» (VIEW/SEND): no.** Ninguna actividad tiene filtros para recibir ficheros, y `.GameActivity` no está exportada ([R] `AndroidManifest.xml` L41–70).

## Preparación

**Todo ocurre en el móvil: no hace falta PC** ([R] README L96 y L144–152). El PC solo ayuda a desempaquetar un `.nup` o un `.nsp` y a ahorrarse la traducción de shaders. La preparación en PC está en [D].

Pasos de la app, en inglés: «Get started» → «Storage access» → «Game files» → «Build» → «Graphics driver» (solo con Adreno) → «Shaders» → «Play». En Home, «How to get your game files onto the phone» repite cómo copiar el volcado (README L154).

- **Permiso.** «Acceso a todos los archivos» (`MANAGE_EXTERNAL_STORAGE`), con la página del sistema ([R] `AndroidManifest.xml` L11–12; `Storage.kt` L14–27). Con él lee el volcado donde esté y guarda sus datos en `/sdcard/Recompia`, cuyas carpetas crea (`Storage.kt` L30–39).
- **Compilación («Build» → «Start building»).**
  - **Herramientas.** La app trae su propia toolchain: clang, lld y llvm-ar de LLVM 19.1.7 en un solo ejecutable (`libllvm_exec.so`), Python 3.14 (`libpython_exec.so`), un sysroot y el kit de compilación (`pkp_build.py`, el traductor y `dump_hashes.json`) ([R] `tools/android/ondevice/package.sh` L3–11).
    - El tar se desempaqueta la primera vez en la zona privada, `<filesDir>/toolchain` ([R] `build/Toolchain.kt` L10–21).
    - Las bibliotecas nativas se extraen al instalar (`useLegacyPackaging`) para que se puedan ejecutar (`build.gradle.kts` L108–113).
  - **Servicio.** La lleva un servicio en primer plano (`BuildService`, tipo `specialUse`: «Local compilation of the user's own game files») con un wake lock de hasta 12 h ([R] `AndroidManifest.xml` L72–80; `build/BuildService.kt` L107–109).
    - Sigue con la app cerrada, y «Pause» guarda lo hecho.
    - Si el sistema la corta, «Continue building» sigue donde se quedó (README L281).
  - **Orden:** `libpython_exec.so -I -u recompia_build.py --dump <volcado> --work /sdcard/Recompia/build --out <filesDir>/game/libpkpgame.so --jobs 0 --native-lib-dir … --toolchain-dir …` (`BuildService.kt` L182–198).
  - **Fases:** check, lift, compile, link y finish. Usa 4 trabajos por defecto, con 512 MB cada uno, y se puede reanudar ([R] `tools/android/ondevice/driver/recompia_build.py` L4–40, L74–76 y L118–123).
    - Códigos de salida: 0 hecho, 1 error, 2 cancelado, 3 sin espacio y 5 sesión de PGO.
  - **Tiempo:** unos 45 min en un Snapdragon 8 Gen 3 enchufado; más en móviles lentos o calientes (README L149; `res/values/ui_strings.xml` L113).
  - **Espacio:** pide 2600 MiB para trabajar y 300 MiB para el resultado (`recompia_build.py` L34–40). Al acabar quedan unos 0,6 GB en `build` (README L142).
  - **Resultado.** El juego compilado (`libpkpgame.so`) va a `<filesDir>/game`, dentro de la app, porque Android no deja cargar bibliotecas desde el almacenamiento compartido ([R] `Paths.kt` L28–32).
  - **Opciones**, apagadas por defecto ([R] `build/BuildOptions.kt` L6–11; `ui_strings.xml` L119–129):
    - «Optimized build» (PGO): unas 2,5 veces más larga, más una partida de prueba de 10 a 20 min, y 2 GiB más de espacio;
    - «Tune for this CPU».
- **Driver gráfico (solo con Adreno).** Hay que pulsar «Use the included Turnip driver»: con el driver del móvil la imagen sale negra (README L150 y L278).
  - La app trae Mesa Turnip 26.3.1 (`assets/gpu/turnip.zip`) y lo carga con libadrenotools. Lo desempaqueta en la zona privada y lo apunta en `[gfx] vulkan_driver_dir` ([R] `ui/GpuDriver.kt` L43–59).
  - Conoce las Adreno 740, 750, 753, 810, 829, 830 y 840. Una Adreno 740 o más nueva que no esté en la lista sale en Home como «sin probar» ([R] `ui/PhoneDefaults.kt` L33–40). El README habla de Adreno 6xx, 7xx y 8xx (L140).
  - Se pueden añadir otros drivers en zip, con el formato de los emuladores (`meta.json` y la biblioteca), en `/sdcard/Recompia/drivers/` (`GpuDriver.kt` L43–50 y L203). En Mali no se puede: lo piden en #965.
  - Con Mali, Xclipse (Exynos) y otras usa el driver del sistema, con valores prudentes (README L140).
- **Shaders.** La compilación no los crea (`BuildService.kt` L286–292). Hay dos caminos:
  - «Translate on this phone»: de 1,5 a 2 h; se puede pausar.
    - Pide 12 GiB libres al empezar y deja unos 6,6 GB en `/sdcard/Recompia/shader_cache`.
    - Usa `libspirv_harness.so`, con un trabajo por núcleo (README L142 y L151; `BuildService.kt` L236–282 y L569–570).
  - «Import a shader cache from a PC install»: se copia la carpeta `shader_cache` de Recompia en el PC, sin `corpus`, a `/sdcard/Recompia/shader_cache`. La app no usa `corpus` ni los `pipeline_*` (README L151; `BuildService.kt` L366–380).
  - **Cuándo da la caché por buena.** Si `setup.json` dice `complete`, el traductor es de la versión 2 o posterior, y están `spirv/results.tsv` y los paquetes de `spirv.archive` (`BuildService.kt` L551–556). Sin ella, Home ofrece «Play anyway» ([R] `ui/HomeScreen.kt` L120–150).
- **Espacio total** (README L142 y L279).
  - Hace falta sitio para:
    - el volcado, 7,3 GB;
    - la compilación, 0,6 GB;
    - los shaders: 12 GB libres al empezar, de los que se quedan 6,6.
  - Si el volcado aún no está en el móvil, hacen falta **unos 20 GB libres**.
  - Con menos de 12 GiB de memoria (RAM más swap), al jugar se usan además unos 5 GB de almacenamiento como memoria ([R] `ui/PhoneDefaults.kt` L22–24). Si no hay sitio, el juego arranca sin ellos y avisa ([R] `GameActivity.kt` L47–52).
- **Después de actualizar la app.** Si la versión nueva cambia la interfaz del juego (`pkp_rt_api`) o el kit de compilación, Home enseña «Set up again». Hay que compilar otra vez (unos 45 min); las partidas y los shaders se quedan ([R] `BuildService.kt` L608–624; README L216).
  - Lo dice la primera línea de las notas de cada release ([GH]):
    - sin compilar: «**Update:** press **Update** in the launcher. No **Set up again** needed.» (v0.23.0 y v0.23.1);
    - compilando: «…then **Set up again** once…» (v0.19.0 y v0.22.0).
  - Esas mismas notas avisan de que en el cooperativo todos necesitan la misma versión.
- **Calor.** El móvil tiene que estar enchufado y en un sitio fresco durante la compilación y los shaders. La app avisa cuando se calienta (README L149 y L280).

## Partidas

- **Raíz de datos:** `/sdcard/Recompia`, es decir, `{storage}/Recompia` ([R] `Paths.kt` L12). El juego arranca con `--game <raíz>`, y las rutas relativas de `pkp.ini` cuentan desde ahí ([R] `GameActivity.kt` L149; `GameLauncher.kt` L62–72).
- **Partida:** `{storage}/Recompia/save` (`[fs] save_dir = save`, [R] `ui/PhoneDefaults.kt` L75), con la misma forma que en PC: `save/account/<cuenta>/` y `save/account/<cuenta>.meta` ([R] `docs/save-backups.md` L17–18). El log de #944 lo confirma: «save data in 'save'».
- **Cooperativo:** `{storage}/Recompia/coop-saves/<id del grupo>/`, con `coop.marker` y `coop.json` ([R] `Coop.kt` L11 y L38).
- **Sin perfiles.** En el móvil hay una sola partida.
  - El PR #1112 (borrador) trae los perfiles del PC (`profiles.json` y `profiles/<id>/`), para que una carpeta copiada entre PC y móvil conserve sus jugadores.
- **Copiar con el juego abierto no es seguro.** El runtime guarda en dos fases.
  - Mientras existan `<cuenta>.commit` o `<cuenta>.journal.<pid>`, la copia no vale ([R] `docs/save-backups.md` L32–33; `runtime/src/services/fs_volume.cpp`).
  - Un juego cerrado a la fuerza puede dejar `.commit`, `.journal.*` y `.work.*`.
  - Lo seguro es copiar con el juego cerrado.
- **Exportar e importar desde la app** («Saves», en Home) ([R] `ui/StorageScreen.kt` L162–205; README L304):
  - exporta `recompia-saves-<fecha>.zip` con todo `save/`; las rutas del zip empiezan por `save/`;
  - importa un zip de la app o de la carpeta `save` de un PC. Antes mueve la partida actual a `{storage}/Recompia/save-backup-<aaaammdd-hhmmss>`;
  - una partida escrita por una versión más nueva puede no cargar en una más vieja (README L214).
- **«Storage»**, en Home, enseña lo que ocupa cada cosa. Desde ahí se borra la compilación, los shaders, un volcado copiado o las partidas ([R] `ui/AppViewModel.kt` L305–331; README L312).
- **Al desinstalar** (README L218 y L310):
  - se borra lo que la app guarda dentro: el juego compilado, la toolchain, el driver y los ajustes y la distribución de los controles táctiles;
  - `/sdcard/Recompia` se queda: partidas, shaders, `pkp.ini` y `controls.ini`;
  - al reinstalar, hay que repetir la preparación entera, aunque los shaders los encuentra;
  - Android no hace copia de seguridad de la app (`allowBackup=false`, [R] `AndroidManifest.xml` L35–37).
- **Lo demás que hay en la raíz** ([R] `Paths.kt` L13–24; `ui/PhoneDefaults.kt` L91 y L116–117; `ui/AppViewModel.kt` L242):
  - `logs/pkp.log`, `build/`, `dump/` (solo si se copió el volcado) y `shader_cache/` (6,6 GB);
  - `assets/prompts/prompt_icons.pak`, `album/` (capturas) y, si existen, `drivers/`, `mods/` y `save-backup-*`.
  - Para la nube bastan `save/` y `coop-saves/`.

## Partidas compartidas con el PC

- **Con la nube del juego de PC `recompia`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-recompia` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [recompia.md](../recompia.md).
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{storage}/Recompia/save` (carpeta, sin `*.commit`, `*.journal.*`, `*.work.*`, `coop-uid.txt` y `uuid-backup`) con `{install}/save` del PC.
  - 1: `{storage}/Recompia/coop-saves` (carpeta, sin `*.commit`, `*.journal.*` y `*.work.*`) con `{install}/coop-saves` del PC.
- **Lo demás del PC** (posiciones 2 y 3) no se toca en el móvil, y restaurar en el PC una copia del móvil no lo vacía.
- **Versiones:** antes de restaurar, el launcher avisa si la copia es de otra versión (compara los tres primeros números).
- **Del PC solo:** `profiles.json` y `profiles` (posiciones 2 y 3), y las partidas cooperativas a pantalla partida.
- **No se copian** `coop-uid.txt` ni `uuid-backup`, que son de cada equipo, ni los ficheros a medio escribir (`*.commit`, `*.journal.*` y `*.work.*`). En el PC, el manifiesto integrado los deja fuera igual (`saves_exclude`).
- **Lo que lee el jugador** (`note`): «Usa la misma versión de Recompia en los dos. En el PC, juega con la cuenta por defecto (sin perfiles ni partida importada): el móvil solo abre esa. Las partidas cooperativas a pantalla partida son solo del PC. Cambia de partida con el juego cerrado.»

## Mods

- **La app no tiene página de mods**: en `java/` no aparecen ni `romfs_mod` ni la carpeta `mods`.
- El runtime es el mismo que en PC, así que tiene sus dos caminos. Ninguno está probado en el móvil.
  - **Carpeta de reemplazo (`[fs] romfs_mod`).** Una carpeta con la forma del `romfs`, cuyos ficheros sustituyen a los del juego (textos, texturas, traducciones) ([R] README L180–194; `runtime/docs/CONFIG.md` L299).
    - Los mods que cambian ficheros con shaders no funcionan.
    - En PC se elige en «Settings > Game > Mods»; en el móvil solo se puede escribir a mano en `pkp.ini`.
  - **Modtopia.** El runtime busca mods en `<juego>/mods`, que en el móvil es `{storage}/Recompia/mods` ([R] `game-build/src/pkp_main.cpp` L551–552; `runtime/CMakeLists.txt` L240–241).
    - La pestaña Mods del menú del juego enciende y apaga los mods de ficheros.
    - El código de un mod solo se permite en la página Mods del launcher de PC, que en el móvil no existe ([R] `runtime/games/pkp/ui/pkp_options_mods.cpp` L5–7).
    - El único mod de código que trae el proyecto (Community Achievements 0.4.3) solo tiene binarios para Windows y Linux x64 ([R] `launcher/src-tauri/carried/community_achievements-0.4.3.pkmod`).
  - `[mods] off` y `locked`, en `pkp.ini` (CONFIG.md L303–304).
- La comunidad y el catálogo de Modtopia son los del PC ([D]).

## Logros

- **No hay en Android.**
  - Community Achievements es un mod de código de Modtopia (red `achievements.pokopia-native.workers.dev`) y no trae binario para Android.
  - Aunque lo trajera, su código no se puede permitir en el móvil (ver «Mods»).
- No hay ningún fichero de logros que leer en `/sdcard/Recompia`.

## Ajustes

- **Ficheros:** `pkp.ini` y `controls.ini`, en `{storage}/Recompia`. Los ajustes y la distribución de los controles táctiles se guardan dentro de la app (README L305).
- **Valores del primer arranque**, según el móvil ([R] `ui/PhoneDefaults.kt`):
  - **resolución** (`[pkp] resolution`, en % de la pantalla), según la GPU (L42–53):
    - 55 con Adreno 830 o más;
    - 50 con Adreno 740 a 829 (35 si el móvil es plegable);
    - 50 con Mali;
    - 40 en el resto;
  - `fps_limit` 30 siempre (L42–53);
  - rutas: `[nvn] shader_cache = shader_cache/spirv`, `[prompts] dir`, `[log] path = $root/logs/pkp.log` y `[album] dir = $root/album` (L76–78, L91 y L116–117);
  - **perfil de memoria baja**, por debajo de 12 GiB de RAM más swap (L22–24 y L97–111; README L279):
    - sombras y texturas más pequeñas;
    - menos resolución;
    - sin SGSR 2;
    - los 5 GB de almacenamiento como memoria.
- **Rutas que escribe la app:** `[fs] exefs`, `romfs`, `romfs_base` y `aoc_dir` ([R] `ui/AppViewModel.kt` L206–216; CONFIG.md L297–300), y el driver en `[gfx] vulkan_driver_dir`.
- **En el juego** (menú de pausa → «Settings») (README L163–178):
  - «Display»: «Frame Rate Limit» (30 por defecto), «Resolution» (del 15 al 100 %) y «Dynamic Resolution» (por tiempo de GPU o por calor);
  - «Performance»: «Upscaler» (SGSR por defecto, SGSR 2 u Off) y «Sharpness».
- **En la app** («Settings»): pantalla, controles táctiles, juego, Link Play y driver ([R] README L163).
  - El idioma del juego se elige ahí (`[tweaks] language`), con «Español (España)» ([R] `ui/SettingsModel.kt` L59–65).
  - La interfaz de la app solo está en inglés: no hay más que `res/values`.
- **Link Play y cooperativo** ([R] README L255; `Coop.kt` L13–14 y L108–109):
  - Link Play: «Same network» o «Internet». En la misma red hay que escribir la dirección del anfitrión, porque el móvil no la encuentra solo;
  - cooperativo: la tarjeta «Recompia: Co-op» de Home.
    - Se entra con una invitación: el código corto `XXX-XXX` (vale 6 h) o el texto largo `PKCOOP1.…`.
    - Admite hasta 4 jugadores.
    - Va por un relé público (`204.216.111.91:47610`);
  - permisos: internet, Wi‑Fi y multicast ([R] `AndroidManifest.xml` L13–21).
- **Controles** ([R] README L156–161):
  - táctiles, con «Edit layout» («Smaller», «Bigger»); se ocultan al conectar un mando. El menú en pantalla lleva «Hide touch controls», «Exit to Recompia» y «Back to the game»;
  - la cámara se gira arrastrando en una zona vacía de la pantalla;
  - mando por USB o Bluetooth; el Steam Controller, por BLE (`BLUETOOTH_CONNECT`, `AndroidManifest.xml` L13–21);
  - el modo «Full (Experimental)», para jugar solo con la pantalla táctil, está en `main` pero aún no se ha publicado (CHANGELOG L6).
- **Actualizador propio** ([R] `update/Releases.kt` L12–16; `update/Updater.kt` L33–39, L63, L216 y L228; `PRIVACY.md` L26):
  - mira GitHub cada 6 h, y se puede apagar;
  - solo coge versiones estables que traigan el APK y `SHA256SUMS.txt`;
  - comprueba el SHA-256 y que la firma sea la de la app instalada;
  - en Android 12 o posterior, instala sin preguntar si fue ella quien instaló la versión que hay.

## Requisitos

- arm64 con Android 11 o posterior y Vulkan 1.3 ([R] README L140; `AndroidManifest.xml` L4; `build.gradle.kts` L45–53).
- Probado en un Snapdragon 8 Gen 3 (Adreno 750). Se recomiendan 12 GB de RAM; con menos, entra el perfil de memoria baja (README L140; `ui_strings.xml` L411).
- **GPU:**
  - Adreno: con el Turnip que trae la app (con el driver del móvil, la imagen sale negra);
  - Mali, Xclipse (Exynos) y otras: usan el driver del móvil y están mucho menos probadas (README L140). Issues abiertos:
    - #944 «Galaxy Tab FE 10+» (Exynos 1580, Xclipse 540, v0.17.7): compila bien, pero el juego se cierra unos 3 s después de pulsar «Play». Un comentario dice que funciona con una ventana más pequeña: renderizaba a 2880×1800;
    - #965 Motorola Edge 40 (Mali-G77, 8 GB): imagen negra y fallos al arrancar. Piden poder cargar PanVK.
- **Espacio:** unos 20 GB libres si el volcado aún no está en el móvil (ver «Preparación»).
- Enchufado y en un sitio fresco durante la preparación.

## Enlaces

- Repositorio: https://github.com/Dittobyte/Recompia · releases: https://github.com/Dittobyte/Recompia/releases
- Instrucciones para Android, en español: https://github.com/Dittobyte/Recompia/blob/main/docs/i18n/README.es.md#android (al día con el README en inglés, en el mismo commit)
- Problemas habituales, en español: https://github.com/Dittobyte/Recompia/blob/main/docs/i18n/README.es.md#problemas-habituales
- Discord: https://discord.gg/VyRcUUQNKH
- Proyecto del que parte: https://github.com/xFractals/pokopia-native ([R] `CREDITS.md` L3)

## Qué hace ya el launcher y qué falta

Lo que hará la primera versión:

- **Instalar y actualizar.**
  - Elige el APK con `^Recompia-.*-android-arm64\.apk$` y comprueba el paquete y la firma `dc0aed26…`, la misma desde v0.17.0. El SHA-256 se puede comprobar contra el `digest` de GitHub o contra `SHA256SUMS.txt`.
  - Sin preliminares: la única que trajo APK (v0.18.0-alpha.1) ya está superada, y el actualizador de la app tampoco las coge.
  - Sale una versión casi cada día (19 con APK en 13 días). versionCode sube siempre: 23010000 es la 0.23.1.
  - **Convive con el actualizador de la app.** Los dos comprueban la misma firma, así que no chocan.
    - Como mucho, cada uno pedirá una confirmación al jugador cuando la versión instalada la haya puesto el otro.
    - La versión instalada se lee por su versionCode, no por quién la instaló.
    - No conviene pedir la propiedad de las actualizaciones (Android 14, `setRequestUpdateOwnership`): Recompia tendría que pedir confirmación en cada una de las suyas.
- **Abrir** la app por su actividad principal (el alias `.MainActivity`), con el paquete declarado en `<queries>`. El juego se lanza con «Play» dentro de la app.
- **Desinstalar, preguntando antes.** Dice que las partidas no se pierden, porque están en `Recompia`. Falta lo del punto 3.
- **Enseñar** los requisitos, los pasos, las partidas (las dos carpetas) y los enlaces.

Pendiente y alcanzable:

1. **Comprobar el móvil antes de instalar** (prioridad alta). Avisar, sin bloquear:
   - arm64 (`Build.SUPPORTED_64_BIT_ABIS`), Android 11 o posterior y Vulkan 1.3 (`PackageManager.FEATURE_VULKAN_HARDWARE_VERSION` ≥ `0x00403000`): Android no lo comprueba al instalar;
   - la GPU: con Adreno, recordar el paso del driver Turnip; con Mali o Xclipse, avisar de que está poco probado (#944, #965);
   - la memoria (`ActivityManager.MemoryInfo.totalMem`): por debajo de 12 GB, avisar del perfil de memoria baja y de los 5 GB más de almacenamiento;
   - el espacio libre: unos 20 GB.
2. **Explicar en castellano el recorrido** (prioridad alta).
   - La app está en inglés.
   - La preparación lleva casi 3 horas (45 min de compilación y de 1,5 a 2 h de shaders), con el móvil enchufado.
   - Los pasos del catálogo lo cubren.
3. **Decir, al desinstalar, lo que sí se pierde** (prioridad alta).
   - Se pierden el juego compilado (otros 45 min para rehacerlo) y el driver.
   - `/sdcard/Recompia` se queda, con las partidas y 6,6 GB de shaders. Para liberar ese espacio, mejor usar «Storage» en la app antes de desinstalar, o borrar la carpeta a mano.
4. **Avisar de «Set up again» al actualizar** (prioridad media). Leer la línea «**Update:**» de las notas de la release; si dice «Set up again», avisar:
   - de que habrá que compilar otra vez;
   - de que en el cooperativo todos necesitan la misma versión.
5. **Partidas con SAF** (prioridad media):
   - pedir `{storage}/Recompia` con `ACTION_OPEN_DOCUMENT_TREE` (`EXTRA_INITIAL_URI` = `primary:Recompia`). Android 11 y posteriores lo admiten porque es una carpeta de la raíz, no la raíz;
   - copiar `save/` y `coop-saves/` con el juego cerrado, sin `*.commit`, `*.journal.*` ni `*.work.*`;
   - restaurar como lo hace la app: mover antes la partida actual a `save-backup-<fecha>`;
   - el formato es el de la carpeta `save` del PC, así que la nube podría cruzarlas con las de escritorio. Condiciones:
     - la misma versión del juego en los dos lados;
     - el móvil no tiene perfiles (hasta #1112).
6. **Leer el estado con la misma carpeta** (prioridad baja):
   - qué leer:
     - `pkp.ini`: qué volcado y qué driver;
     - `shader_cache/setup.json`: si los shaders están completos;
     - `logs/pkp.log`: para informar de un fallo;
   - si el juego está compilado no se puede saber, porque está dentro de la app.
7. **Ayuda desde el launcher de escritorio** (prioridad baja; no es de la app Android): una opción «Preparar para el móvil».
   - Copiaría `nup_dump` (con `aoc`) y `shader_cache`, sin `corpus` ni `pipeline_*`.
   - El destino sería una carpeta o una memoria USB.

No alcanzable:

- **Lanzar el juego directamente:** `.GameActivity` no está exportada («only the app's own Home starts the game»).
- **Pasarle el volcado, un `.nup`, un `.nsp` o un mod:** no acepta VIEW/SEND, y en el móvil no desempaqueta paquetes.
- **Compilar o traducir los shaders desde el launcher:** lo hace `BuildService`, que no está exportado.
- **La zona privada de la app** (juego compilado, toolchain, driver, controles táctiles) y `Android/data/org.recompia.pkp`. No hace falta: lo del jugador está en `/sdcard/Recompia`.
- **Logros:** no hay en Android.
- **Permitir el código de un mod:** solo se puede desde el launcher de PC.
  - Los mods de ficheros (`romfs_mod`) se podrían escribir en `pkp.ini` con SAF, pero están sin probar y no hay catálogo: no se ofrecen.
- **Riesgo de retirada.** Es un juego de Nintendo y The Pokémon Company de 2026, y el repositorio podría desaparecer. Si las releases dejan de estar, el launcher debe dejar la app instalada y decirlo, sin borrarla.

## Fuentes

- Releases: https://github.com/Dittobyte/Recompia/releases (v0.17.0 a v0.23.1, con APK) · lista: `gh api repos/Dittobyte/Recompia/releases` · `SHA256SUMS.txt` de v0.23.1.
- Código (https://github.com/Dittobyte/Recompia/tree/7d59aef7aa999e3fe76970e0bd27d9caecfe469c):
  - Android (`game-build/android/app/`): `build.gradle.kts`, `src/main/AndroidManifest.xml`, `src/main/res/values/ui_strings.xml` y `src/main/res/drawable-nodpi/`;
  - Kotlin (`src/main/java/org/recompia/pkp/`):
    - `Paths.kt`, `Storage.kt`, `GameActivity.kt`, `GameLauncher.kt` y `Coop.kt`;
    - `build/BuildService.kt`, `build/Toolchain.kt`, `build/Copier.kt` y `build/BuildOptions.kt`;
    - `ui/DumpScanner.kt`, `ui/SetupScreen.kt`, `ui/AppViewModel.kt`, `ui/HomeScreen.kt`, `ui/StorageScreen.kt`, `ui/GpuDriver.kt`, `ui/PhoneDefaults.kt` y `ui/SettingsModel.kt`;
    - `update/Releases.kt` y `update/Updater.kt`;
  - toolchain: `tools/android/ondevice/package.sh` y `tools/android/ondevice/driver/recompia_build.py`;
  - runtime:
    - `runtime/docs/CONFIG.md`, `runtime/CMakeLists.txt` y `runtime/src/mods/`;
    - `runtime/src/services/fs_volume.cpp`;
    - `runtime/games/pkp/ui/pkp_options_mods.cpp` y `game-build/src/pkp_main.cpp`;
  - PC: `launcher/src-tauri/src/unpack.rs`, `dump.rs` y `nsp.rs`, y `launcher/src-tauri/carried/community_achievements-0.4.3.pkmod`;
  - documentación: `README.md`, `docs/i18n/README.es.md`, `docs/save-backups.md`, `CHANGELOG.md`, `CREDITS.md`, `PRIVACY.md` y `PROJECT.md`.
- Issues y PR: #944, #965, #1112 (borrador) y #888 (cerrado).
- Catálogo público: ficha `recompia` de recomplauncher.com, leída el 2026-12-06.
