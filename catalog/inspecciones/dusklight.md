# Zelda: Twilight Princess · Dusklight

> **Aviso de antivirus (2026-12-10).** Con Smart App Control de Windows 11, la v2.0.1 no abría: Windows bloqueaba sus DLL con «Bad Image» (0xc0e90002; #2559). Antes había pasado con `dxcompiler.dll` de la v1.3.0 (#1816) y con la v1.4.1 (#2136). El equipo lo achaca a Windows Defender. El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: TwilitRealm/dusklight · Licencia: CC0-1.0 (`LICENSE.md`) · Inspeccionado: 2026-12-10
  - Es una reimplementación del juego hecha por ingeniería inversa a partir de la decompilación zeldaret/tp ([R] `README.md` L13 y L34–35). Es código fuente propio, no una recompilación del ejecutable.
  - Lleva dos bibliotecas como submódulos: borealis (plataforma, carpeta de datos, línea de órdenes, informes de fallos, avisos de versión y lectura del disco) y aurora (gráficos con Dawn y tarjeta de memoria) ([R] `.gitmodules`).
  - 6 655 estrellas, 386 issues y 65 pull requests abiertos (API de GitHub, 2026-12-10). `main` va 24 commits por delante de v2.0.3.
- Última release: v2.0.3 (2026-09-30) · Fichero de Windows: `Dusklight-v2.0.3-win32-x86_64.zip` (53,4 MiB; 56 037 777 bytes; sha256 `ac63514eeb13cd4e9bd22be02dabee4952d1331a78f0496326bba2b577b12caf`; 59 ficheros, 125,6 MiB descomprimido, sin carpeta raíz) · `asset`: `^Dusk(light)?-v.+-win32-x86_64\.zip$`
- Manifiesto (`recomplauncher.json`): no, ni en el zip ni en el repositorio.
- **Releases.** Hay 24, todas estables, de v0.4.1 (2026-04-24) a v2.0.3. Es una sola serie, con etiquetas `v<x.y.z>`. La única candidata, `v1.0.0-rc.1`, salió como estable el mismo día que la v1.0.0. No publica nocturnas como release.
  - Hasta v1.0.1 se llamaban `Dusk-v<versión>-win32-x86_64.zip`, con carpeta raíz y `dusk.exe`. Desde v1.1.1, `Dusklight-v<versión>-win32-x86_64.zip`, con `dusklight.exe`. Hasta v1.3.0 llevaban carpeta raíz; desde v1.4.0, no.
  - Desde v1.3.0 hay también `Dusklight-v<versión>-win32-arm64.zip`, para Windows en ARM.
  - La expresión de `asset` casa con el zip de Windows x86-64 de las 24 releases y deja fuera el de ARM64.
  - **Sin `releaseTag`.** No hace falta: no hay nocturnas, ni etiquetas que se muevan, ni otro juego en el repositorio. El propio juego busca la versión nueva en `/releases/latest`, que tampoco ve las preliminares ([B] `src/update/github.cpp` L50–55). Ver «Dudas» en «No comprobado».
- **Fuentes abreviadas:**
  - **[R]** TwilitRealm/dusklight en `v2.0.3` (`40457c6`, 2026-09-30);
  - **[B]** encounter/borealis en `4ac5e70` y **[AU]** encounter/aurora en `3227d76`, los submódulos de v2.0.3;
  - **[RZ]** TwilitRealm/dusklight-randomizer en `1f24e81`, el aleatorizador que viene dentro (submódulo `mods/randomizer`);
  - **[Z]** el zip de v2.0.3, leído por rangos (solo su directorio central, sin descargarlo);
  - **[I]** issues, leídos el 2026-12-10;
  - **[W]** twilitrealm.dev (guía de instalación, FAQ y API de mods) y docs.twilitrealm.dev, consultados el 2026-12-10;
  - **[A]** `catalog/inspecciones/android/dusklight.md`, el informe de la versión de Android;
  - **[L]** este launcher.

## Qué pone el jugador

- **Su disco de Twilight Princess**, volcado por él. El juego no trae nada del original ([R] `README.md` L22–23 y L28–32). Los discos admitidos, con el XXH3-128 del disco entero que comprueba el juego ([R] `src/dusk/iso_validate.cpp` L30–63):

  | Disco | Consola y región | XXH3-128 |
  |---|---|---|
  | GZ2E01 | GameCube, Norteamérica | `14e886f08e548a000afde98a3195e788` |
  | GZ2P01 | GameCube, Europa | `9ef597588b0035ca9e91b333fa9a8a7e` |
  | GZ2J01 | GameCube, Japón | `5967dc7a6a553652f4d2050aeef6f368` |
  | RZDE01, revisión 0 | Wii, Norteamérica | `b3d91fbea59e5c66934d04c01566728e` |
  | RZDE01, revisión 2 | Wii, Norteamérica | `c3ec420921a1b36d6ae43f576491d25c` |
  | RZDP01 | Wii, Europa | `6095a924a57e5fb4294ac96fb85a09a1` |
  | RZDJ01 | Wii, Japón | `d3866821c7fc6999e6e8bbef8b6875aa` |

  - La versión coreana de Wii (RZDK01) la reconoce, pero no la admite ([R] `iso_validate.cpp` L30–63; `ui/prelaunch.cpp` L253–254).
  - Con un disco de Wii se juega con la interfaz y algunos detalles de la versión de GameCube ([R] `README.md` L34–35).
- **Formatos:** `.iso`, `.gcm`, `.ciso`, `.gcz`, `.nfs`, `.rvz`, `.wbfs`, `.wia` y `.tgc` ([R] `ui/prelaunch.cpp` L87–90). El README propone pasarlo a `.rvz` con Dolphin o nodtool para que ocupe menos (L30).
- Sin actualizaciones, DLC ni claves.
- **El disco no se copia.** El juego guarda su ruta en `backend.isoPath` y lo lee de ahí en cada arranque ([R] `ui/prelaunch.cpp` L266–278). Si el fichero ya no está, borra la ruta y lo vuelve a pedir ([R] `m_Do/m_Do_main.cpp` L766–788).
- **El idioma de los textos depende del disco** ([R] `src/dusk/language.cpp` L8–39):
  - europeo: inglés, alemán, francés, español e italiano;
  - Wii de Norteamérica, revisión 2: inglés, francés y español;
  - japonés: solo japonés;
  - los demás de Norteamérica (GameCube y Wii revisión 0): solo inglés.

## Preparación

No hay paso de preparación: todo pasa dentro del juego, en su primer arranque.

1. **Informes de fallos.** La release de Windows se compila con Sentry ([R] `.github/workflows/build.yml` L22; `CMakePresets.json` L35; [B] `CMakeLists.txt` L29 y L205–229). Antes de enviar nada pregunta («Send Crash Reports») ([R] `m_Do/m_Do_main.cpp` L949–953; [B] `src/sentry.cpp` L115 y L151–178).
   - Explica qué se envía: versión del sistema, arquitectura, GPU y su controlador, rutas que pueden llevar el nombre de usuario y la pila del fallo ([R] `ui/reporting.cpp` L16–58).
2. **Ajustes iniciales.** «Welcome to Dusklight» ofrece dos ([R] `ui/preset.cpp` L13–58 y L62–118; `m_Do_main.cpp` L955–957):
   - «Dusklight»: mejoras de comodidad, fotogramas sin límite (`game.enableFrameInterpolation` = 2), resolución de la ventana, sombras ×4 y autoguardado;
   - «Classic»: imagen 4:3, resolución original (×1), sombras ×1 y sin avisos de logros.
3. **El disco.** «Select Disc Image» abre el selector de ficheros. Al elegirlo, «Verifying disc image» calcula el XXH3-128 del disco entero ([R] `ui/prelaunch.cpp` L341–360 y L502–511; [B] `src/disc.cpp` L280–339).
   - Si no coincide, avisa («Disc verification warning») y deja seguir con «Continue anyway» ([R] `ui/prelaunch.cpp` L693–727).
   - Un disco que no es el juego, o el coreano, no lo acepta (L243–264).
   - En los arranques siguientes no lo vuelve a calcular: usa el resultado guardado en `backend.isoVerification` (L636–670).
4. **«Play».** Con el aleatorizador de serie hay varias modalidades (partida normal, Speedrun y aleatorizador), y la pantalla inicial deja elegirla ([R] `ui/prelaunch.cpp` L502–511; `m_Do_main.cpp` L935–947).

Además:

- **Sombreadores.** La release trae la caché de pipelines entera, `initial_pipeline_cache.db` (11,1 MB) ([Z]; [I] #2352, respuesta del equipo). Lo que compila después va a `pipeline_cache.db` y `dawn_cache.db`, en la carpeta de caché ([AU] `lib/gfx/pipeline_cache.cpp` L38 y L722; `lib/webgpu/gpu_cache.cpp` L39).
- **Conexiones del juego.**
  - En la pantalla inicial pregunta a la API de GitHub por la última release, si `backend.checkForUpdates` está activo ([R] `ui/prelaunch.cpp` L198–206; [B] `src/update/github.cpp` L50–55). Si hay una, enseña «Update available!» y un botón «Download <versión>» que abre su página en el navegador (L226–241, L860–879 y L1136–1150).
  - Busca actualizaciones de los mods en twilitrealm.dev, si `backend.checkForModUpdates` está activo ([R] `mods/catalog.cpp` L24 y L471–485).
  - No descarga nada del juego.
- **Reinicios.** Cambiar de disco, de carpeta de datos, de API gráfica o de idioma pide reiniciar («Restart now» o «Restart later») ([R] `ui/prelaunch.cpp` L803–815 y L965–990). En Windows, «Restart now» abre un proceso nuevo con la misma línea de órdenes y cierra el viejo ([R] `src/dusk/main.cpp` L35–56 y L162–170).
- **Espacio.** 125,6 MiB descomprimido ([Z]), más las cachés y los mods. El volcado se queda donde lo tenga el jugador.
- **Línea de órdenes** ([R] `m_Do/m_Do_main.cpp` L386–436 y L561–572; [B] `src/cli.cpp` L39–55):
  - `--dvd <fichero>` (o el fichero sin opción): abre ese disco sin pasar por la pantalla inicial. Lo guarda en `backend.isoPath`, deja la verificación sin hacer y no deja elegir modalidad ([R] L795–820);
  - `--mods <carpeta>`: sustituye la carpeta de mods del jugador ([R] L927–933);
  - `--backend auto|d3d12|d3d11|vulkan|metal|null`: si no lo conoce, sale con error (L389–394);
  - `--cvar clave=valor`: cambia un ajuste solo en esa sesión. Esa clave no se guarda, y desaparece del `config.json` la siguiente vez que el juego lo escribe ([R] `config_var.hpp` L37–60; `config.cpp` L538–567);
  - `--user-dir <carpeta>`: otra carpeta de datos para esa sesión ([B] `src/data.cpp` L724–735); `--log-dir` y `-L`/`--log-level`;
  - `--console` (o la variable `DUSK_CONSOLE=1`): abre una consola con el registro ([R] `src/dusk/main.cpp` L116–160);
  - `--develop`, `--load-save 1-3` y `--stage`: depuración.
- El juego no lee las variables `RECOMPLAUNCHER_*` que pone el launcher (búsqueda en [R], [B] y [AU]).

## Partidas

- **Carpeta de datos.** De serie, `%APPDATA%\TwilitRealm\Dusklight\`: la de `SDL_GetPrefPath("TwilitRealm", "Dusklight")` ([R] `src/dusk/app_info.hpp` L7–13; [B] `src/data.cpp` L418–429 y L649–662). En el launcher, `{config}` es `%APPDATA%` ([L] `src/main/manifest.ts` L78–80).
  - **Modo portátil** (Settings → Prelaunch → Data Folder → «Portable Mode», solo en Windows): `<carpeta del juego>\data\` ([R] `src/dusk/data.cpp` L88; `ui/settings.cpp` L558–564; [B] `src/data.cpp` L649–662).
  - **Otra carpeta** («Change Data Folder»): la elegida, tal cual, sin subcarpeta ([R] `ui/settings.cpp` L547–557; [B] L649–662).
  - Dónde está se apunta en `data_location.json` ([B] L32 y L406–416), junto al juego, en `%APPDATA%\TwilitRealm\Dusklight` o en los dos ([B] L502–530). No sirve para saber si está en modo portátil: al salir de él puede quedarse junto al juego con otro modo.
  - **Al cambiar de carpeta**, el juego muda al reiniciar solo algunas cosas, y no pisa lo que ya haya en la nueva ([R] `src/dusk/data.cpp` L93–123; [B] `src/data.cpp` L80–115, L191–221 y L265–360):
    - `USA/`, `EUR/`, `JAP/`, `texture_replacements/` y las carpetas `MemoryCard*.raw.mods`;
    - `achievements.json`, `config.json`, `controller_ports.dat`, `gamecontrollerdb.txt`, `imgui.ini`, `keyboard_bindings.dat` y `states.json`;
    - los `.gci`, `.controller` y `MemoryCard*.raw` sueltos.
    - **`mods/` y `mod_data/` se quedan en la carpeta vieja.**
  - La carpeta de caché es siempre `%APPDATA%\TwilitRealm\Dusklight\`, también en modo portátil ([B] `src/data.cpp` L723; [R] `m_Do_main.cpp` L630–633).
  - Hasta v1.0.1 era `%APPDATA%\TwilitRealm\Dusk`. El juego lo muda solo, en cada arranque ([R] `src/dusk/data.cpp` L89–92; [B] `src/data.cpp` L767–776).
- **Qué hay dentro:**

  | Ruta dentro de la carpeta de datos | Qué es | Fuente |
  |---|---|---|
  | `USA/Card A/01-GZ2E-gczelda2.gci` | partida normal (tres ranuras), en tarjeta de memoria en carpeta GCI. Disco europeo: `EUR/Card A/01-GZ2P-…`; japonés: `JAP/Card A/01-GZ2J-…`. Los de Wii, `01-RZDE-…`, `01-RZDP-…` y `01-RZDJ-…`, en las mismas carpetas | [AU] `lib/dolphin/card.cpp` L23–36 y L57–71; `lib/card/CardGciFolder.cpp` L29–42; [R] `m_Do/m_Do_MemCard.cpp` L84–92 y L970–981 |
  | `…/Card A/01-GZ2E-gczelda2-speedrun.gci` | modalidad Speedrun | [R] `src/dusk/speedrun.cpp` L26–28 |
  | `…/Card A/01-GZ2E-randomizer.gci` | aleatorizador | [RZ] `src/session.cpp` L513–515 |
  | `…/Card A/<nombre>.mods/<id del mod>.json` | lo que guarda cada mod con esa partida; el aleatorizador, el `seed_hash` de su semilla | [R] `src/dusk/mods/svc/save.cpp` L69–105; [RZ] `session.cpp` L40 y L388–432 |
  | `…/Card A/backups/<nombre>-<fecha UTC>.dusksave` | copias del gestor de partidas, hasta 10 por partida | [R] `src/dusk/save_manager.cpp` L163–172 y L642–697; `save_manager.hpp` L15 |
  | `MemoryCardA.USA.raw` (o `EUR`, `JAP`; o `B`) y su carpeta `.mods` | la tarjeta entera, si se elige «Save File Type» → «Card Image» | [AU] `card.cpp` L57–71; [R] `ui/settings.cpp` L644–673 |
  | `achievements.json` | logros | [R] `src/dusk/achievements.cpp` L53 y L1195–1243 |
  | `mod_data/<id del mod>/` | datos de cada mod. El aleatorizador guarda ahí `seeds/`, `presets/`, `settings.yaml` y `preferences.yaml` | [R] `mods/svc/host.cpp` L77–110; [RZ] `src/paths.cpp` L7–30 |
  | `config.json` | ajustes (ver «Ajustes») | [R] `src/dusk/config.cpp` L27 y L145–163 |
  | `mods/` | mods del jugador; `mods/.cache/` se vacía en cada arranque | [R] `m_Do_main.cpp` L927–933; `mods/loader/loader.cpp` L356–363 |
  | `texture_replacements/` | packs de texturas | [R] `src/dusk/texture_replacements.cpp` L22 |
  | `controller_ports.dat`, `keyboard_bindings.dat`, `*.controller`, `gamecontrollerdb.txt`, `imgui.ini` y `states.json` | mandos, teclado, ventanas de las herramientas de depuración | [R] `src/dusk/data.cpp` L108–118; `imgui/ImGuiStateShare.cpp` L41; `m_Do_main.cpp` L658–671 |
  | `logs/`, `sentry/`, `pipeline_cache.db` y `dawn_cache.db` | en la carpeta de caché: registros, informes de fallos y cachés de sombreadores | [R] `src/dusk/logging.cpp` L44; `m_Do_main.cpp` L644–653; [AU] (ver «Preparación») |

- **Cómo escribe.**
  - Los `.gci`, con un temporal (`<fichero>.tmp-<n>`) que luego renombra ([AU] `CardGciFolder.cpp` L196 y L288; `lib/io.cpp` L252).
  - `config.json`, con `.config.json.tmp` ([R] `config.cpp` L145–163).
  - `achievements.json`, de una vez, sin temporal ([R] `achievements.cpp` L1225–1243).
- **Desde v2.0.1 solo carga los `.gci` con su nombre exacto** ([AU] `CardGciFolder.cpp` L44–51). Uno copiado con otro nombre no sale: hay que importarlo con el gestor de partidas ([I] #2485, respuesta de un colaborador).
- **Gestor de partidas** (Settings → Prelaunch → Save Files, desde v2.0.0) ([R] `ui/settings.cpp` L674; [A], de las notas de v2.0.0):
  - importa y exporta `.gci`, `.raw` y `.dusksave`. Un `.dusksave` es un zip con `save.json`, el `.gci` y los datos de los mods ([R] `save_manager.cpp` L221–260);
  - hace copias («Create Backup») y las restaura ([R] `ui/saves_window.cpp` L683–686);
  - al importar, cambia la región o la consola de la partida ([R] `save_manager.cpp` L699–720).
- **Dolphin:** las partidas de GameCube son las mismas (`01-GZ2*-gczelda2.gci`); las de Wii no son compatibles [W FAQ].

### Partida compartida con Android

- **La app de Android** es `dusklight` en `catalog/android.json`: el mismo repositorio, las mismas etiquetas (v2.0.3 en los dos) y el mismo código ([A]).
- **El mismo fichero.** El móvil usa la misma estructura dentro de su carpeta de datos: `USA/Card A/01-GZ2E-gczelda2.gci` y las demás ([A] «Partidas»; [W FAQ]). El formato y los nombres salen del mismo código ([AU] `card.cpp`; [R] `m_Do_MemCard.cpp`).
- **Dónde la guarda el móvil.**
  - De serie, en la carpeta interna de la app (`{internal}`), donde el launcher no llega ([A] «Partidas»).
  - Con Settings → Prelaunch → Data Folder → «Change Data Folder» se mueve a una carpeta del almacenamiento compartido, y el juego pide «Acceso a todos los archivos» ([A]; [B] `BorealisActivity.java` L340–424). La carpeta elegida es la carpeta de datos, sin subcarpeta ([B] `src/data.cpp` L649–662). Eligiendo `Dusklight` en la raíz, la partida queda en `{storage}/Dusklight/USA/Card A/`.
- **`saves` del PC y su sitio en el móvil**, en este orden:

  | Posición | PC (`saves`) | Android (`crossSave`) | Tipo |
  |---|---|---|---|
  | 0 | `{config}/TwilitRealm/Dusklight/USA/Card A` | `{storage}/Dusklight/USA/Card A` | carpeta |
  | 1 | `{config}/TwilitRealm/Dusklight/EUR/Card A` | `{storage}/Dusklight/EUR/Card A` | carpeta |
  | 2 | `{config}/TwilitRealm/Dusklight/JAP/Card A` | `{storage}/Dusklight/JAP/Card A` | carpeta |
  | 3 | `{config}/TwilitRealm/Dusklight/achievements.json` | `{storage}/Dusklight/achievements.json` | fichero |
  | 4 | `{config}/TwilitRealm/Dusklight/mod_data` | `{storage}/Dusklight/mod_data` | carpeta |
  | 5 | `{config}/TwilitRealm/Dusklight/MemoryCard*.raw` | `{storage}/Dusklight/MemoryCard*.raw` | patrón |
  | 6–11 | lo mismo en `{install}/data/…` | — (solo PC: modo portátil) | |

  - Con las tres carpetas `Card A` viajan también las partidas de Speedrun y del aleatorizador, y los datos de los mods de cada partida (`<nombre>.mods/`). Las copias del gestor (`backups/`) y los temporales se quedan fuera (`saves_exclude`).
  - **Las de Wii** (`01-RZDE-gczelda2.gci` y las demás) van en las mismas carpetas de región, así que viajan igual. No son las de Wii de Dolphin, que no son compatibles [W FAQ].
- **Versiones.** Las dos apps salen de la misma release y llevan el mismo número, así que el aviso de versión del launcher sirve tal cual: no hace falta `versions: "own"`. `SAVEDATA_VERSION` es 6 en v2.0.3 ([R] `include/m_Do/m_Do_MemCard.h` L8–12).
- **Avisos:**
  - Al mover la carpeta en el móvil, `mods/` y `mod_data/` se quedan en la interna ([R] `src/dusk/data.cpp` L93–123). Las semillas del aleatorizador de antes no llegan a la nueva.
  - **El mismo disco en los dos.** El nombre del fichero lleva el código del disco (`GZ2E`, `RZDE`…), y la carpeta, su región. Una partida de GameCube no la ve un móvil con el disco de Wii, ni una de `USA` uno con el disco europeo. Se pasa de una a otra con el gestor de partidas ([R] `save_manager.cpp` L699–720).
  - **Aleatorizador.** Necesita su semilla (posición 4) y la misma versión del aleatorizador en los dos: si el formato de la semilla cambia, hay que generarla otra vez ([RZ] `src/randomizer_context.cpp` L269–283). En #2738, exportar una partida del aleatorizador con el gestor e importarla en otro PC la dejó inservible. Copiar los ficheros, como hace el launcher, no se ha probado.
  - **Logros.** `achievements.json` se cambia entero: al restaurar una copia, lo que se desbloqueó en este equipo y no está en ella se pierde.
  - **Con el juego cerrado.** El juego escribe la partida y `achievements.json` mientras se juega. En el móvil, cerrado del todo.
  - En modo portátil del PC (posiciones 6 a 11), o con otra carpeta elegida en el PC, la partida no se comparte.
  - **No se comparten:** `config.json` (lleva la ruta del disco de cada equipo y su API gráfica), `mods/`, `texture_replacements/` ni los mandos.
  - La entrada de Android tiene hoy `saves` en `{internal}`. Con la carpeta movida, no está en esas rutas.

## Ajustes

- **Fichero:** `config.json` en la carpeta de datos: `%APPDATA%\TwilitRealm\Dusklight\config.json`, o `<juego>\data\config.json` en modo portátil ([R] `config.cpp` L145–163).
  - Es un JSON plano: las claves llevan puntos en el nombre (`video.enableVsync`), no son objetos anidados.
  - Solo guarda las claves que el jugador ha cambiado alguna vez. Las demás no salen y valen lo de serie ([R] `config.cpp` L538–567; `config_var.hpp` L37–60 y L336–340).
  - Una clave desconocida se conserva tal cual (L488–496 y L556–558). Un valor del tipo equivocado se ignora y queda el de serie (L498–502). Los enumerados van como números, y uno fuera de rango se corrige (L165–178).
  - Lo escribe con 4 espacios y renombrando un temporal (L560–563).
- **Claves útiles** ([R] `src/dusk/settings.cpp`, línea de cada una; menús en `ui/settings.cpp`):

  | Clave | De serie | Valores | En el juego |
  |---|---|---|---|
  | `backend.graphicsBackend` (L179) | `"auto"` | `"auto"`, `"d3d12"`, `"d3d11"` y `"vulkan"` en Windows. Si la elegida no está, usa la automática ([R] `m_Do_main.cpp` L395–408; `ui/settings.cpp` L124–163) | Prelaunch → Graphics Backend; pide reiniciar (L621–643) |
  | `video.enableFullscreen` (L15) | `false` | `true`, `false` | Video → Toggle Fullscreen (L684–694); F11 ([R] `src/dusk/hotkeys.h`) |
  | `video.enableVsync` (L16) | `true` | `true`, `false` | Video → Enable VSync (L699–704) |
  | `video.lockAspectRatio` (L17) | `false` | `true` = 4:3, como el original | Video → Lock 4:3 Aspect Ratio (L705–714) |
  | `game.enableFrameInterpolation` (L82) | `0` | `0` Off (30 fps, como el original), `1` Capped, `2` Unlimited ([R] `settings.h` L45–49) | Video → Unlock Framerate (L840–871) |
  | `video.maxFrameRate` (L20) | `240` | 30–540; solo cuenta con `1` | Video → Framerate Cap (L872–875) |
  | `game.internalResolutionScale` (L83) | `0` | `0` = los píxeles de la ventana; `1`–`12` = n veces la resolución original ([AU] `lib/window.cpp` L446–473; [R] `ui/graphics_tuner.cpp` L143–160) | Video → Resolution → Internal Resolution (L793–801) |
  | `game.shadowResolutionMultiplier` (L84) | `1` | 1–8 | Video → Resolution → Shadow Resolution (L803) |
  | `video.uiScale` (L24) | `100` | 50–200 | Video (L788–791) |
  | `audio.masterVolume` (L29) | `60` | | Audio |
  | `game.language` (L39) | `0` | `0` inglés, `1` alemán, `2` francés, `3` español, `4` italiano, `6` japonés ([R] `settings.h` L30–37; [AU] `include/dolphin/os/OSRtc.h` L24–28) | Prelaunch → Language; pide reiniciar (L578–620) |
  | `game.enableAchievementToasts` (L71) | `true` | | Interface |
  | `game.enableDiscordPresence` (L73) | `true` | | Interface (L1590–1602) |
  | `backend.checkForUpdates` (L183) | `true` | | Interface → Check for Dusklight Updates (L1584–1589) |
  | `backend.checkForModUpdates` (L184) | `true` | | buscador de mods ([R] `ui/online_mods.cpp` L230–241) |
  | `backend.skipPreLaunchUI` (L180) | `false` | | Interface → Skip Dusklight Main Menu (L1571–1578) |
  | `backend.cardFileType` (L185) | `1` | `1` carpeta GCI, `0` tarjeta entera (`.raw`) | Prelaunch → Save File Type (L644–673) |
  | `backend.isoPath` y `backend.isoVerification` (L177–178) | `""` y `0` | ruta del disco; `0` sin comprobar, `1` bien, `2` no coincide ([R] `settings.h` L39–43) | Prelaunch → Disc Image |
  | `backend.wasPresetChosen` (L182) | `false` | si ya se eligió el ajuste inicial | |
  | `mod.<id>.enabled` | `true` | `.` del id → `_`, `_` → `__` ([R] `mods/loader/loader.cpp` L87–108 y L182–183) | Mods |

- **Lo que el launcher no debe tocar:** `backend.isoPath` y `backend.isoVerification` (los pone el juego al verificar), y `backend.skipPreLaunchUI`: no hace nada si hay más de una modalidad, y el aleatorizador de serie añade una ([R] `m_Do_main.cpp` L935–947).
- **El ajuste inicial pisa varias claves** la primera vez ([R] `ui/preset.cpp` L13–58): «Classic» pone 4:3, resolución ×1 y sin avisos de logros; «Dusklight», fotogramas sin límite, resolución de la ventana y sombras ×4. Lo que se elija en el launcher antes del primer arranque puede quedar cambiado.
- **Más de 30 fps.** El juego sigue avanzando 30 veces por segundo y dibuja los fotogramas de en medio por interpolación [W FAQ]. Su propia ayuda avisa de pequeños fallos de imagen o de animación ([R] `ui/settings.cpp` L342–344 y L870). Ver #2717 en «Issues».
- **No usar `--cvar` para los ajustes del launcher:** la clave cambiada así desaparece del `config.json` del jugador (ver «Preparación»). Se escriben en el fichero.

## Mods

- **Formato** ([R] `docs/modding.md` L1–12 y L30–53): paquetes `.dusk`, que son zips con un `mod.json`. Lleva `id` (obligatorio, en forma de dominio al revés) y, si quiere, `name`, `version`, `author`, `description`, `icon` y `banner`.
- **Tres tipos** ([R] `docs/modding.md` L57–127 y L188–196):
  - solo datos: `res/`, `overlay/` y `textures/`;
  - código nativo: `lib/windows-amd64/mod.dll` (o `windows-arm64`), con acceso completo al juego y ganchos ([R] `mods/loader/natives.cpp` L25–35 y L127–140);
  - scripts Luau, que solo usan los servicios que da el juego.
  - Entre esos servicios hay de red: `http`, `net` y `websocket` ([R] `src/dusk/mods/svc/`; [W] docs.twilitrealm.dev).
- **Carpetas**, por orden ([R] `m_Do_main.cpp` L493–541 y L927–933):
  - la del jugador: `<datos>/mods` (`%APPDATA%\TwilitRealm\Dusklight\mods`), o la de `--mods`;
  - `mods/` junto a `dusklight.exe`, con los tres de serie: `randomizer.dusk`, `luau_runtime.dusk` y `cosmetics.dusk` ([Z]).
  - Una carpeta que no existe se salta ([R] `mods/loader/packages.cpp` L52).
  - Las librerías nativas se sacan a `<primera carpeta>/.cache/<id>/data`, que se vacía en cada arranque ([R] `loader/loader.cpp` L356–363; `natives.cpp` L394–397).
- **Activar y desactivar:** botón «Mods» de la pantalla inicial ([R] `ui/prelaunch.cpp` L950–957). Cada mod tiene su clave `mod.<id>.enabled` en `config.json`, **activada de serie** ([R] `loader/loader.cpp` L87–108 y L182–183). Un `.dusk` que aparece en la carpeta se carga en el siguiente arranque.
- **Buscador dentro del juego:** el catálogo de twilitrealm.dev (`https://twilitrealm.dev/api/v1/games/dusklight`). Descarga por https y comprueba SHA-256 y tamaño ([R] `mods/catalog.cpp` L24, L91–111 y L604–606). Busca actualizaciones de los mods instalados (L471–485).
  - Arrastrar un `.dusk` a la ventana pregunta «Install mods?» y avisa de instalar solo mods de autores de confianza ([R] `ui/drop_install_modal.cpp` L93–110).
- **Comunidad** (twilitrealm.dev/mods, 2026-12-10) [W]:
  - 91 mods: Gameplay 29, Models 29, UI 13, Utility 10, Graphics 9 y Audio 1;
  - 61 llevan código nativo; 90 sirven en Windows x86-64;
  - el más descargado, Twilit Essentials (`com.dusklight.twilit_essentials`, 197 290 descargas).
- **Documentación:** https://docs.twilitrealm.dev/ (estructura, mods de datos, nativos y de scripts, y cada servicio). En `main`, `docs/modding.md` ya solo remite allí (commit `e31c49c`, 2026-12-01). Plantilla: https://github.com/TwilitRealm/mod-template.
- **Packs de texturas:** en `texture_replacements/`, con `game.enableTextureReplacements` (de serie, activo) ([R] `texture_replacements.cpp` L22; `settings.cpp` L81).
- **Problemas conocidos:** mods que cierran el juego al abrir (#2673 y #2850; el equipo pide borrar `mods` y `pipeline_cache.db`). #2240 pide un «modo seguro». #1898 (abierto, de un miembro del equipo) pide pasar AMSI a los mods nativos antes de sacarlos al disco.

## Logros

- **50 propios** ([R] `src/dusk/achievements.cpp`): Challenge 9, Collection 8, Minigame 10, Misc 11 y Glitched 12.
- Solo cuentan en la partida normal y en Speedrun ([R] L1305–1311). Se ven en la pestaña «Achievements» del menú del juego ([R] `ui/menu_bar.cpp` L85), con aviso al desbloquear si `game.enableAchievementToasts` está activo (L1288–1298).
- **Fichero:** `<datos>/achievements.json` ([R] L53 y L1195–1243): `{"<clave>": {"progress": n, "unlocked": true|false, "extra": …}}`, escrito entero, sin temporal. No dice cuándo se consiguió cada uno.
- Los nombres y las descripciones solo están en el código (`achievements.h` L13–30; `achievements.cpp`), bajo CC0.
- No usa RecompAchievements.
- **El launcher los enseña**, con lo que llevas de los que van por pasos. Los textos, en inglés, salen del código del juego, leídos de su repositorio en la versión instalada, sin copiarlos aquí.
  - La fecha es la del fichero cuando el launcher ve uno nuevo. Los que ya estaban la primera vez que lo lee salen sin fecha.
  - Comprobado con la lista de verdad y un fichero hecho a mano (`tests/logros.mjs`), no jugando.

## Extras

- **Gestor de partidas** (ver «Partidas»).
- **Speedrun:** modalidad aparte, con su partida, y conexión a LiveSplit por `tcp://127.0.0.1:16834` con `game.liveSplitEnabled` ([R] `src/dusk/livesplit.cpp` L23; `ui/settings.cpp` L1325–1335; `speedrun.cpp`).
- **Aleatorizador de serie** (`mods/randomizer.dusk`, id `dev.twilitrealm.randomizer`) ([RZ] `mod.json.in`; [Z]).
- **Discord:** estado en el perfil, con `game.enableDiscordPresence` ([B] `CMakeLists.txt` L23–27).
- **Teclas:** F11, pantalla completa; Ctrl+R, reiniciar; F2–F10, herramientas de depuración ([R] `src/dusk/hotkeys.h`).
- Pestañas de mejoras (Gameplay), trucos (Cheats) y herramientas (Tools) ([R] `ui/settings.cpp` L1203, L1348 y L1671).

## Requisitos

- **GPU** con Direct3D 12 o Vulkan 1.1. Con Direct3D 11 funciona «best-effort», sin toda la precisión ni el rendimiento ([R] `README.md` L25–26). En Windows, Dawn trae Direct3D 12, Direct3D 11 y Vulkan, no OpenGL ([AU] `cmake/AuroraDawnProvider.cmake` L15–22).
- **Windows** x86-64 o ARM64, cada uno con su zip [W install]. Se compila con MSVC ([R] `.github/workflows/build.yml` L229–295). No hay opciones `/arch:AVX` ni `-march` en su CMake: no pide AVX.
- **Windows 10 1903 o más nuevo**, o un `icu.dll` compatible. Es de la lista de comprobaciones del equipo ([I] #1070, 2026-05-12), que también pide el último Visual C++ redistribuible, no sacar el `.exe` de su carpeta, desconectar el mando y cerrar Steam. #863: en Windows 10 1809 falta `icu.dll`.
- No ponerlo en una carpeta de OneDrive ([I] #1070, miembro del equipo).
- Memoria: el proyecto no da una cifra.
- Disco: 125,6 MiB, más las cachés y los mods.

## Enlaces

- Web oficial: https://twilitrealm.dev (README L5; la única oficial, L17–18)
- Guía de instalación: https://twilitrealm.dev/install/
- Preguntas frecuentes: https://twilitrealm.dev/faq/
- Mods: https://twilitrealm.dev/mods/
- Documentación de mods: https://docs.twilitrealm.dev/
- Plantilla de mods: https://github.com/TwilitRealm/mod-template
- Discord: https://discord.gg/6NpMhefCK9 (README L7)

## Issues abiertos que afectan a jugar (386 abiertos)

- **Al abrir, en Windows:**
  - #2831 (v2.0.3, Windows 11): ventana negra que se cierra. Su registro dice que el disco no pasa la verificación, y el equipo pide volcarlo otra vez. Borrar `dawn_cache.db`, `pipeline_cache.db` y los mods no lo arregló.
  - #2633 (v2.0.2): pantalla negra con sonido en una GPU Intel antigua, que acaba en Direct3D 11. Quien lo cuenta sospecha que Windows usaba el «Microsoft Basic Render Driver».
  - #2673 (v2.0.3): se cierra al abrir después de descargar mods.
  - #2630 (v2.0.2, D3D12): `EXCEPTION_ACCESS_VIOLATION` en el FIFO de gráficos de aurora.
- **Partidas:**
  - #2485 (2.0): las partidas de 1.4.1 no salen. Desde 2.0.1 solo se leen los `.gci` con su nombre exacto; se arregla importándolas con el gestor.
  - #2738 (v2.0.3): exportar una partida del aleatorizador e importarla en otro PC la deja inservible («callback failed 1»).
  - #2688 (v2.0.2): no guardaba hasta que el jugador cambió el nombre del fichero a su región; el autoguardado no recuerda dónde estaba Link (otro jugador dice que es lo normal).
- **Imagen y fotogramas:**
  - #2717 (v2.0.3): pantalla negra en Ordon al negarle la espada de madera al niño. Un miembro del equipo lo relaciona con pasar de 30 fps.
  - #2620 (v2.0.2): tirones y mal reparto de los fotogramas. #1758: tirones tras actualizar (el equipo cree que ya se arregló).
  - #2352: precompilar todos los sombreadores. El equipo responde que la release de PC ya trae la caché entera.
- **Mods:** #2850 (Linux, v2.0.3) y #2240 (ver «Mods»).
- **Cierres en sitios concretos con v2.0.3:** en Windows, #2852 (al pulsar Start, con un volcado verificado), #2851 (aleatorizador, al entrar en Hyrule Field), #2835, #2786, #2759, #2756 (teletransporte con la resolución al máximo), #2698 y #2679; en Linux, #2869, #2803, #2801 y #2692.
- **Otros:** #1947 pide el aviso de versión nueva aunque se salte la pantalla inicial.

## Antivirus

- **VirusTotal** (2026-12-10, buscado por el SHA-256 de GitHub, sin subir ni descargar nada): 0 de 65 antivirus marcan el zip `win32-x86_64` de la v2.0.3, con el último análisis del día anterior, y 0 de 67 el de `win32-arm64`, con el último de hacía un mes. https://www.virustotal.com/gui/file/ac63514eeb13cd4e9bd22be02dabee4952d1331a78f0496326bba2b577b12caf
  - Yo no lo he abierto. `catalog/candidatos.md` apunta, del 2026-12-10: 0 de 65 en este zip y 0 de 67 en el de ARM64.
- **#2559 (v2.0.1, cerrado el 2026-09-27):** con Smart App Control de Windows 11 encendido, `dusklight.exe` no abría.
  - Windows enseñaba «Bad Image» con una de sus DLL: la primera vez `libpng16.dll`, luego `bz2.dll`. Error 0xc0e90002.
  - El registro de Code Integrity apuntaba los eventos 3118 («Smart App Control Block Details») y 3077.
  - Según quien lo cuenta, `dusklight.exe` y las DLL de terceros no van firmadas; solo las de Microsoft. La v1.4.1 abría en el mismo PC.
  - Un miembro del equipo lo cerró: dice que es un choque entre la API de mods y Windows Defender, y que basta con reiniciar el PC.
  - El flujo de compilación de Windows no tiene ningún paso de firma ([R] `.github/workflows/build.yml` L229–295).
- **#1816 (v1.3.0, cerrado):** «Bad Image» con `dxcompiler.dll`, error 0xc0e90002, en Windows 11 25H2. Ponerlo en las exclusiones de Defender no sirvió; con el `dxcompiler.dll` de la v1.2.0, sí. El equipo lo cerró «porque Defender lo bloqueaba».
- **#2136 (v1.4.1, cerrado sin arreglo):** error 0x0e90002 al abrir en Windows 11 (con captura). Un colaborador: «casi seguro, un problema de Windows Defender».
- **#980 (mayo de 2026, cerrado):** a un jugador se le borraba el ejecutable en cada reinicio del PC. El equipo lo atribuyó a su antivirus, sin decir cuál.
- **No son detecciones:** en #1898 (abierto), un miembro del equipo pide pasar AMSI, la interfaz de Windows para antivirus, a los mods nativos antes de sacarlos al disco. Avisa del riesgo: Avast y AVG llegaron a cerrar un juego suyo a través de esa interfaz. No habla de ninguna detección de Dusklight. #1786 trata del dominio `twilightrealm.dev`; #1610, de la cuarentena de macOS. En #1070 y #863, Defender sale porque los jugadores lo apagaron o pusieron exclusiones al buscar el fallo.
- **Búsqueda** en los issues abiertos y cerrados (2026-12-10): virus, trojan, smartscreen y virustotal, 0; antivirus, 1 (#980); defender, 8 (los de arriba, #1070, #863, y tres que hablan de un mando llamado «Defender»); «smart app control», 1 (#2559); malware, 2 (#891 y #1786); quarantine, 1 (#1610); «bad image», 2 (#2559 y #1816); avast, 1 (#1898).
- La guía de instalación solo avisa de Google Play Protect, en Android [W install].
- **Lleva aviso**, aunque el equipo lo achaque a Defender (ver el aviso de arriba y [antivirus.md](../antivirus.md)).
- Ningún fichero de las releases se ha descargado, instalado ni ejecutado: el zip se ha leído por rangos.

## Qué debe hacer el launcher

1. **Añadir la entrada al catálogo** (`catalog/catalog.json`, en `recomps`):
   ```json
   {
     "id": "dusklight",
     "name": "Zelda: Twilight Princess",
     "project": "Dusklight",
     "repo": "TwilitRealm/dusklight",
     "console": "gc",
     "description": "Twilight Princess como juego nativo de PC, rehecho a partir de su decompilación: panorámico, más de 30 fps, resolución alta, logros, gestor de partidas, aleatorizador y mods.",
     "requires": "Tu disco de Zelda: Twilight Princess de GameCube (GZ2E01, GZ2P01 o GZ2J01) o de Wii (RZDE01 revisión 0 o 2, RZDP01 o RZDJ01; la coreana no), volcado por ti en .iso, .gcm, .ciso, .gcz, .nfs, .rvz, .wbfs, .wia o .tgc. El juego te lo pide la primera vez que lo abres y comprueba su XXH3-128. Una tarjeta gráfica con Direct3D 12 o Vulkan 1.1 (con Direct3D 11 va, pero peor) y Windows 10 1903 o más nuevo.",
     "tags": ["Panorámico", "Alta tasa de fps", "Mods", "Logros", "Randomizer", "Texturas HD"],
     "asset": "^Dusk(light)?-v.+-win32-x86_64\\.zip$",
     "exe": ["dusklight.exe"],
     "saves": [
       "{config}/TwilitRealm/Dusklight/USA/Card A",
       "{config}/TwilitRealm/Dusklight/EUR/Card A",
       "{config}/TwilitRealm/Dusklight/JAP/Card A",
       "{config}/TwilitRealm/Dusklight/achievements.json",
       "{config}/TwilitRealm/Dusklight/mod_data",
       "{config}/TwilitRealm/Dusklight/MemoryCard*.raw",
       "{install}/data/USA/Card A",
       "{install}/data/EUR/Card A",
       "{install}/data/JAP/Card A",
       "{install}/data/achievements.json",
       "{install}/data/mod_data",
       "{install}/data/MemoryCard*.raw"
     ],
     "links": [
       {"label": "Web oficial", "url": "https://twilitrealm.dev"},
       {"label": "Guía de instalación", "url": "https://twilitrealm.dev/install/"},
       {"label": "Preguntas frecuentes", "url": "https://twilitrealm.dev/faq/"},
       {"label": "Mods", "url": "https://twilitrealm.dev/mods/"},
       {"label": "Documentación de mods", "url": "https://docs.twilitrealm.dev/"},
       {"label": "Discord", "url": "https://discord.gg/6NpMhefCK9"}
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-dusklight-cover-c58ce17f.jpg",
       "hero": "https://recomplauncher.com/media/pc-dusklight-hero_web-279eabec.jpg",
       "logo": "https://recomplauncher.com/media/pc-dusklight-logo-fb061ad1.png",
       "icon": "https://recomplauncher.com/media/pc-dusklight-icon-2abff11b.png"
     },
     "manifest": {
       "saves_exclude": ["backups", "*.tmp", "*.tmp-*"],
       "folders": {
         "data": [{"path": "{install}/data", "if": "{install}/data/config.json"}, {"path": "{config}/TwilitRealm/Dusklight"}],
         "mods": [{"path": "{install}/data/mods", "if": "{install}/data/config.json"}, {"path": "{config}/TwilitRealm/Dusklight/mods"}],
         "texturas": [{"path": "{install}/data/texture_replacements", "if": "{install}/data/config.json"}, {"path": "{config}/TwilitRealm/Dusklight/texture_replacements"}],
         "logs": "{config}/TwilitRealm/Dusklight/logs"
       },
       "config": [
         {
           "id": "main",
           "format": "json",
           "file": [
             {"path": "{install}/data/config.json", "if": "{install}/data/config.json"},
             {"path": "{config}/TwilitRealm/Dusklight/config.json"}
           ]
         }
       ],
       "settings": [
         {
           "id": "backend",
           "label": "API gráfica",
           "in": "main",
           "group": "Gráficos",
           "help": "Direct3D 11 es para tarjetas antiguas: según el proyecto, no da toda la precisión ni el rendimiento. Si la elegida no está disponible, el juego usa la automática.",
           "defaults": {"backend.graphicsBackend": "auto"},
           "choices": [
             {"label": "Automática", "set": {"backend.graphicsBackend": "auto"}},
             {"label": "Direct3D 12", "set": {"backend.graphicsBackend": "d3d12"}},
             {"label": "Vulkan", "set": {"backend.graphicsBackend": "vulkan"}},
             {"label": "Direct3D 11", "set": {"backend.graphicsBackend": "d3d11"}}
           ]
         },
         {
           "id": "fullscreen",
           "label": "Pantalla completa al abrir",
           "in": "main",
           "group": "Gráficos",
           "help": "En el juego, F11 la pone y la quita.",
           "defaults": {"video.enableFullscreen": "false"},
           "choices": [
             {"label": "No", "set": {"video.enableFullscreen": "false"}},
             {"label": "Sí", "set": {"video.enableFullscreen": "true"}}
           ]
         },
         {
           "id": "vsync",
           "label": "Sincronización vertical",
           "in": "main",
           "group": "Gráficos",
           "defaults": {"video.enableVsync": "true"},
           "choices": [
             {"label": "Sí", "set": {"video.enableVsync": "true"}},
             {"label": "No", "set": {"video.enableVsync": "false"}}
           ]
         },
         {
           "id": "fps",
           "label": "Fotogramas por segundo",
           "in": "main",
           "group": "Gráficos",
           "help": "El juego sigue avanzando 30 veces por segundo; por encima, se inventa los fotogramas de en medio y puede haber pequeños fallos de imagen. El ajuste inicial «Dusklight» lo deja sin límite.",
           "defaults": {"game.enableFrameInterpolation": "0", "video.maxFrameRate": "240"},
           "choices": [
             {"label": "30, como el original", "set": {"game.enableFrameInterpolation": "0"}},
             {"label": "Sin límite", "set": {"game.enableFrameInterpolation": "2"}},
             {"label": "60", "set": {"game.enableFrameInterpolation": "1", "video.maxFrameRate": "60"}},
             {"label": "120", "set": {"game.enableFrameInterpolation": "1", "video.maxFrameRate": "120"}},
             {"label": "144", "set": {"game.enableFrameInterpolation": "1", "video.maxFrameRate": "144"}},
             {"label": "165", "set": {"game.enableFrameInterpolation": "1", "video.maxFrameRate": "165"}},
             {"label": "240", "set": {"game.enableFrameInterpolation": "1", "video.maxFrameRate": "240"}}
           ]
         },
         {
           "id": "resolution",
           "label": "Resolución interna",
           "in": "main",
           "group": "Gráficos",
           "help": "«La de la ventana» dibuja con los píxeles de la ventana; las demás multiplican la resolución de la consola.",
           "defaults": {"game.internalResolutionScale": "0"},
           "choices": [
             {"label": "La de la ventana", "set": {"game.internalResolutionScale": "0"}},
             {"label": "Original (×1)", "set": {"game.internalResolutionScale": "1"}},
             {"label": "×2", "set": {"game.internalResolutionScale": "2"}},
             {"label": "×3", "set": {"game.internalResolutionScale": "3"}},
             {"label": "×4", "set": {"game.internalResolutionScale": "4"}},
             {"label": "×6", "set": {"game.internalResolutionScale": "6"}},
             {"label": "×8", "set": {"game.internalResolutionScale": "8"}}
           ]
         },
         {
           "id": "aspect",
           "label": "Imagen",
           "in": "main",
           "group": "Gráficos",
           "defaults": {"video.lockAspectRatio": "false"},
           "choices": [
             {"label": "Panorámica", "set": {"video.lockAspectRatio": "false"}},
             {"label": "4:3, como el original", "set": {"video.lockAspectRatio": "true"}}
           ]
         },
         {
           "id": "language",
           "label": "Idioma de los textos",
           "in": "main",
           "group": "Juego",
           "help": "Depende del disco: el europeo trae inglés, alemán, francés, español e italiano; el de Wii de Norteamérica revisión 2, inglés, francés y español; el japonés, solo japonés; los demás, solo inglés. Si el disco no tiene el elegido, el juego pone el primero que tenga y avisa.",
           "defaults": {"game.language": "0"},
           "choices": [
             {"label": "Inglés", "set": {"game.language": "0"}},
             {"label": "Español", "set": {"game.language": "3"}},
             {"label": "Francés", "set": {"game.language": "2"}},
             {"label": "Alemán", "set": {"game.language": "1"}},
             {"label": "Italiano", "set": {"game.language": "4"}},
             {"label": "Japonés", "set": {"game.language": "6"}}
           ]
         },
         {
           "id": "update_check",
           "label": "Avisar de versiones nuevas en el juego",
           "in": "main",
           "group": "Juego",
           "help": "Al abrir, el juego pregunta a GitHub si hay una versión nueva y ofrece abrir su página. El launcher ya avisa de ellas y las instala.",
           "defaults": {"backend.checkForUpdates": "true"},
           "choices": [
             {"label": "Sí", "set": {"backend.checkForUpdates": "true"}},
             {"label": "No", "set": {"backend.checkForUpdates": "false"}}
           ]
         },
         {
           "id": "discord",
           "label": "Estado en Discord",
           "in": "main",
           "group": "Juego",
           "help": "Enseña en tu perfil de Discord a qué juegas.",
           "defaults": {"game.enableDiscordPresence": "true"},
           "choices": [
             {"label": "Sí", "set": {"game.enableDiscordPresence": "true"}},
             {"label": "No", "set": {"game.enableDiscordPresence": "false"}}
           ]
         },
         {
           "id": "console",
           "label": "Ventana de registro",
           "group": "Juego",
           "in": "args",
           "advanced": true,
           "help": "Abre una consola con lo que va contando el juego. El registro se guarda igualmente en la carpeta Registros.",
           "choices": [
             {"label": "No", "args": []},
             {"label": "Sí", "args": ["--console"]}
           ]
         }
       ],
       "actions": [
         {
           "id": "sin-mods",
           "label": "Jugar sin tus mods",
           "help": "Abre el juego solo con los mods que trae de serie (aleatorizador, Cosmetics y Luau), sin los de tu carpeta. Sirve si se cierra al abrir por culpa de un mod. No borra nada ni cambia qué mods tienes activados. Lo que instales en esa sesión desde su buscador irá a otra carpeta.",
           "run": {"args": ["--mods", "{data}/sin-mods"]}
         }
       ]
     }
   }
   ```
   - **`saves`**: las posiciones no pueden cambiar (las copias y la app Android las cuentan por posición). La 0 es la que abre el botón «Partidas» ([L] `src/main/ipc.ts` L188–192): los de Europa y Japón tienen su carpeta en «Datos».
   - **Exclusiones, probadas con `excludeRe` y `wildcard` del launcher** (Node, `src/shared/savesync.ts`): quedan fuera `backups/…dusksave`, `….gci.tmp-3` y `….tmp`; entran los `.gci`, las carpetas `<nombre>.mods/` y las semillas de `mod_data`. `MemoryCard*.raw` coge `MemoryCardA.USA.raw` y no `MemoryCardA.USA.raw.mods` (esa carpeta, del modo «Card Image», no viaja).
   - **`{install}/data/config.json`** marca el modo portátil: al cambiar de modo, el juego lo muda de una carpeta a la otra ([R] `src/dusk/data.cpp` L108–117). `data_location.json` no sirve de marca (ver «Partidas»).
   - **Ajustes:** claves y valores comprobados en el código (ver «Ajustes»). Al escribir, el launcher pasa `"true"`, `"false"` y los números a JSON de verdad, y deja `"auto"` o `"d3d12"` como texto ([L] `src/main/config.ts` L109–122), que es lo que el juego lee ([R] `config.cpp` L257–276).
   - **«Jugar sin tus mods»**: `--mods` sustituye la carpeta del jugador; una que no existe se salta, y los de serie se cargan igual ([R] `m_Do_main.cpp` L493–541 y L927–933; `mods/loader/packages.cpp` L52). Las claves `mod.<id>.enabled` de los mods que no se cargan se conservan en `config.json` ([R] `config.cpp` L488–496 y L556–558). La carpeta `{data}/sin-mods` es `<juego>/recompdata/sin-mods` ([L] `src/main/manifest.ts` L61–63 y L72–73).
   - **Sin `inputs` ni `prepare`.** El disco lo pide el propio juego, con su verificación y su «Continue anyway». Pasárselo con `--dvd` se saltaría la pantalla inicial y la elección de modalidad ([R] `m_Do_main.cpp` L795–820).
2. **`crossSave` en la entrada de Android** (`dusklight` en `catalog/android.json`):
   ```json
   "crossSave": {
     "pc": "dusklight",
     "entries": [
       {"index": 0, "path": "{storage}/Dusklight/USA/Card A", "kind": "dir", "exclude": ["backups", "*.tmp", "*.tmp-*"]},
       {"index": 1, "path": "{storage}/Dusklight/EUR/Card A", "kind": "dir", "exclude": ["backups", "*.tmp", "*.tmp-*"]},
       {"index": 2, "path": "{storage}/Dusklight/JAP/Card A", "kind": "dir", "exclude": ["backups", "*.tmp", "*.tmp-*"]},
       {"index": 3, "path": "{storage}/Dusklight/achievements.json", "kind": "file"},
       {"index": 4, "path": "{storage}/Dusklight/mod_data", "kind": "dir", "exclude": ["*.tmp", "*.tmp-*"]},
       {"index": 5, "path": "{storage}/Dusklight/MemoryCard*.raw", "kind": "glob"}
     ],
     "note": "Solo si el juego guarda en la carpeta Dusklight de la memoria interna: en Dusklight, Settings → Prelaunch → Data Folder → «Change Data Folder», elige o crea esa carpeta y dale «Acceso a todos los archivos». Los mods y sus datos (las semillas del aleatorizador) no se mudan solos. Usa la misma versión y el mismo disco (consola y región) en el PC y en el móvil, y cambia de partida con el juego cerrado del todo. Los ajustes no se comparten."
   }
   ```
   Y quizá cambiar sus `saves` (hoy en `{internal}`) o su texto `data`, para que diga lo de mover la carpeta. Está por decidir.
3. **Mods `.dusk`** en la pestaña Mods (ver «Falta»).
4. **Logros** leídos de `achievements.json` (ver «Logros»).

## Prueba en una copia aislada (paso 6)

**Hecha (2026-12-10), sin instalarlo: tiene aviso de antivirus.** En la copia aislada, con el catálogo nuevo, se miró solo el aviso:
- la marca en la carátula, la portada (también a 1366×768) y Descubrir, también en big picture;
- el «qué pones tú» y el aviso ya no se meten debajo de la barra de arriba (`.needs__text`).

Lo demás sigue pendiente. Por el aviso de antivirus, `CLAUDE.md` no deja descargar, instalar ni ejecutar el zip de verdad, así que la prueba tendría que hacerse con un repositorio falso:

- un Gitea falso en 127.0.0.1 con releases que imiten los nombres reales (`Dusk-v1.0.1-win32-x86_64.zip`, `Dusklight-v2.0.3-win32-x86_64.zip` y `…-win32-arm64.zip`), para ver que elige el x86_64;
- un zip falso con la misma lista de ficheros y un `dusklight.exe` de prueba, para ver la instalación, «Jugar», los botones de carpetas, los ajustes escritos en `config.json` y la acción «Jugar sin tus mods» (los argumentos que recibe).
- **Cuidado con `{config}`:** es el `%APPDATA%` de verdad ([L] `src/main/manifest.ts` L78–80). En el PC de pruebas no existe `%APPDATA%\TwilitRealm` (2026-12-10). Si en la prueba aparece, es de la prueba y se borra al acabar. Para no tocarlo, se puede probar todo en modo portátil, con un `config.json` falso en `<juego>\data\`.

## Qué hace ya el launcher y qué falta

Con la entrada de arriba, sin probar todavía:

- **Instalar y actualizar** desde las releases, comprobando el SHA-256 que publica GitHub. Antes de actualizar y antes de desinstalar hace una copia de las partidas, también de las del modo portátil ([L] `src/main/installer.ts` L89–92 y L246–263).
- **Al actualizar**, sustituye fichero a fichero y deja lo que creó el juego, como `data\` en modo portátil ([L] `src/main/archive.ts` L122–149).
- **Partidas** en la nube (12 posiciones) y compartidas con Android (0 a 5), con el aviso de versión.
- **Ajustes:** API gráfica, pantalla completa, sincronización vertical, fotogramas, resolución, imagen, idioma, aviso de versiones, Discord y ventana de registro.
- **Carpetas:** datos, partidas, mods, texturas y registros, con su variante portátil.
- **Acción** «Jugar sin tus mods».
- **El reinicio del juego** («Restart now») abre otro `dusklight.exe` en la misma carpeta. El launcher espera a todos los programas de la carpeta del juego, así que debería seguir la sesión ([L] `src/main/launcher.ts` L92–104 y L147–154). No probado.
- **Logros** del propio juego (ver «Logros»).
- **Sin pestaña Mods:** la de hoy es solo para Modtopia ([L] `src/main/modtopia.ts`).

Falta:

- **Prueba en una copia aislada** (prioridad alta, paso 6): con un repositorio falso, por el aviso de antivirus.
- **Mods `.dusk`** (prioridad media). Listar los `.dusk` de la carpeta de mods con su `mod.json` y su clave `mod.<id>.enabled`, y dejar activarlos o desactivarlos.
  - Motivo: el juego ya tiene su buscador y su ventana de mods, así que no es imprescindible.
  - Un `.dusk` que aparece en la carpeta se activa solo en el juego. El launcher nunca debe copiar mods por su cuenta, y activar uno con código nativo es siempre una acción del jugador.
- **Borrar las cachés de sombreadores** (prioridad baja). El equipo lo recomienda cuando el juego no abre (#2831, #2850).
  - Motivo: `clear` solo vacía carpetas, y `pipeline_cache.db` y `dawn_cache.db` son ficheros sueltos de la carpeta de datos ([L] `src/main/ipc.ts` L160–186).
- **Otra carpeta de datos elegida en el juego** (prioridad baja). Leer `data_location.json` (`"mode": "custom"` y su ruta) para encontrar las partidas.
  - Motivo: hoy hay que cambiar a mano las rutas de partidas de la ficha.
- **Pantalla completa en big picture** (prioridad baja). El juego no lee `RECOMPLAUNCHER_MODE`, y `--cvar video.enableFullscreen=true` borraría la preferencia del jugador de `config.json`.
- **Windows en ARM** (prioridad baja): hay zip `win32-arm64`, pero el launcher es x64 y se queda con el de x86_64.
- **Avisar de partidas con otro nombre** (prioridad baja): un `.gci` que no se llama `01-<disco>-gczelda2.gci` (o `-speedrun`, `randomizer`) no lo ve el juego desde la v2.0.1 (#2485).

## No comprobado

- **El juego no se ha abierto ni el zip se ha descargado**, por el aviso de antivirus. La lista de ficheros sale del directorio central del zip, leído por rangos.
- **Smart App Control con lo que instala el launcher.** No se sabe si bloquea igual unas DLL descargadas por el launcher (sin la marca de «descargado de internet»), ni si las de la v2.0.3 tienen ya reputación. #2559 es de la v2.0.1.
- Cuánto tarda la verificación del disco.
- Si `crashpad_handler.exe` se queda abierto al salir: el launcher espera a todos los programas de la carpeta del juego.
- Que el launcher siga la sesión cuando el juego se reinicia solo.
- Si la app Android del launcher lee bien la partida en `{storage}/Dusklight` después de moverla en el juego, y si las semillas del aleatorizador sirven igual en el móvil.
- Si una partida del aleatorizador copiada fichero a fichero a otro equipo carga bien (#2738 es con exportar e importar).
- El tamaño de `mod_data/` con muchos mods (el launcher no copia ficheros de más de 64 MiB).
- Dónde se guarda el consentimiento de los informes de fallos. Lo lleva la biblioteca de Sentry, que trabaja en la carpeta `sentry/` de la caché ([R] `m_Do_main.cpp` L644–653); seguramente está ahí.
- La memoria que pide.
- **Dudas sobre `asset`:**
  - Si el proyecto renombrara el zip (por ejemplo, `windows-x86_64`), la expresión no casaría y la heurística elegiría sola. Hoy elegiría también el x86_64 ([L] `src/main/assetpick.ts`).
  - Si algún día publicara una candidata como estable (como `v1.0.0-rc.1`), el launcher la instalaría. Con `"releaseTag": "^v\\d+\\.\\d+\\.\\d+$"` no lo haría, pero el juego, que mira `/releases/latest`, avisaría igual de ella.
  - Instalar desde «Versiones» una anterior a v1.1.1 (`dusk.exe`) dejaría también el `dusklight.exe` de la nueva, y «Jugar» abriría ese. Esas versiones, además, guardaban en `TwilitRealm\Dusk`.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v2.0.4, publicada ese día; código en la etiqueta `v2.0.4`, con borealis `4ac5e705`). Tiene aviso de antivirus: del AppImage solo se han mirado el nombre y el tamaño.

### Fichero

- `Dusklight-v2.0.4-linux-x86_64.AppImage` (41,0 MB), y otro para `linux-arm64` (inspección automática, `report.md`).
- El launcher elige solo el de x86_64. No hace falta `linux.asset`.
- Se hace en Ubuntu 24.04 con linuxdeploy («continuous»), que mete dentro `libusb` (`.github/workflows/build.yml`, l. 25-81; `ci/build-appimage.sh`, l. 1-27).

### Qué abre y preparación

- El launcher deja el AppImage con su nombre, lo marca como ejecutable y lo abre: es el único programa de la carpeta (`src/main/manifest.ts`, `findExecutables`). Al actualizar, borra el anterior (`src/main/installer.ts`, l. 133-136 y 155-156).
  - Sin ese permiso, el escritorio lo abre como una imagen de disco (#1188, cerrado). La página de instalación pide `chmod +x` (twilitrealm.dev/install).
- No hay preparación, como en Windows: el juego pide el disco al abrirse (ver «Preparación»).
- Cuando el juego se reinicia solo (al cambiar algunas opciones), en Linux lo hace con `execv` sobre `/proc/self/exe`, en el mismo proceso (`src/dusk/main.cpp`, l. 35-112). El launcher no lo pierde de vista.

### Partidas y carpeta de datos

- La carpeta de datos es la de SDL: `$XDG_DATA_HOME/TwilitRealm/Dusklight`, o `~/.local/share/TwilitRealm/Dusklight` (`src/dusk/app_info.hpp`, l. 7-13; borealis `src/data.cpp`, l. 418-433).
  - Lo dicen también la FAQ del proyecto (twilitrealm.dev/faq) y un miembro del equipo en el #2850.
- En Linux no hay modo portátil: el botón «Portable Mode» solo sale en Windows (`src/dusk/ui/settings.cpp`, l. 558-564), y dentro del AppImage no se puede escribir (#968, cerrado). Las entradas 6-11 del PC (`{install}/data/...`) no tienen sitio.
- `linux.saves`, entradas 0-5: las del PC con `{local}` en vez de `{config}` (`USA/Card A`, `EUR/Card A`, `JAP/Card A`, `achievements.json`, `mod_data` y `MemoryCard*.raw`).
- Son los mismos ficheros y el mismo código en los dos sistemas, así que las copias valen en los dos.
- «Change Data Folder» también está en Linux (`src/dusk/ui/settings.cpp`, l. 527-557). Con otra carpeta elegida, el launcher no encuentra las partidas, como en Windows (ver «Qué hace ya el launcher y qué falta»).

### Ajustes, mods y logros

- `config.json`, `mods/`, `texture_replacements/` y `logs/` van en esa carpeta (#2599, #2850). `linux.manifest` cambia `folders` y `config`.
- «Jugar sin tus mods» (`--mods {data}/sin-mods`) vale en Linux: `--mods` se lee en todos los sistemas (`src/m_Do/m_Do_main.cpp`, l. 563-575 y 929-934). Con la carpeta `data` de Linux, va a `~/.local/share/TwilitRealm/Dusklight/sin-mods`.
- «Ventana de registro» (`--console`) no hace nada en Linux: solo se mira en Windows (`src/dusk/main.cpp`, l. 115-129). Se esconde con `"choices": []`.
- «API gráfica»: en Linux no hay Direct3D. Quedan «Automática» y «Vulkan».
  - El juego solo enseña las que trae cada compilación (`src/dusk/ui/settings.cpp`, l. 210-222). Un jugador de Linux tenía OpenGL ES (`opengles`) en la 2.0.2, y el equipo le dijo que la cambiara por Vulkan en `config.json` (#2619, cerrado). Puede que la de Linux la traiga, pero no se ha podido comprobar: no va en las opciones.
- Logros: `achievements.json`, en la carpeta de datos (entrada 3).
- Los mods que usan WebSocket no van en Linux: el CI no compila ese soporte (#2629, abierto).

### Requisitos y problemas

- Vulkan 1.1 o más nuevo; OpenGL ES solo se da como apaño para equipos viejos (README, l. 26).
- Se compila para Ubuntu 24.04. En Deepin 25 (glibc 2.38) no arranca, y el equipo no piensa bajar ese mínimo (#2414, abierto).
- Si no puede montarlo, el launcher lo abre con `APPIMAGE_EXTRACT_AND_RUN=1`. Para montarlo hace falta `/dev/fuse`, un `fusermount` o `fusermount3` con setuid y, con el runtime antiguo, libfuse2 (`appImageMounts`, `src/main/platform.ts`).
- La página de instalación da el AppImage de x86_64 para casi todos los PC con Linux, también la Steam Deck (twilitrealm.dev/install).
- El adaptador de mandos de GameCube necesita reglas de udev (#2267, cerrado). En la Deck vuelve a preparar los *pipelines* en cada arranque, y es lo previsto (#2473, cerrado).
- Issues abiertos de Linux:
  - #1677: se cierra al cambiar el tamaño de la ventana o la pantalla completa;
  - #1058: falta de memoria de Vulkan al abrir el mapa;
  - #928: con Debian 13 y un Intel N150 se cuelga todo el sistema;
  - #2850: se cierra al preparar sombreadores con mods; el equipo manda borrar `mods` y `pipeline_cache.db`;
  - #1961: el Steam Controller no va dentro del juego;
  - #2629 (WebSocket) y #2414 (glibc).

### Qué hace ya el launcher en Linux y qué falta

- Ya: elige el AppImage, lo instala, lo abre (montado o descomprimido, según lo que pida su runtime) y borra el viejo al actualizar.
- Hecho (2026-12-19): la entrada `linux` del catálogo (partidas, carpetas, `config.json` y ajustes).
- Hecho (2026-12-19), en el launcher: las acciones con `run` y sin programa ya no se quitan en Linux, que se abren con el de jugar. Así sale «Jugar sin tus mods».
- Falta, prioridad baja: leer `data_location.json` para seguir otra carpeta de datos elegida en el juego. También falta en Windows.
- Sin probar en un Linux de verdad. Duda: si la de Linux trae OpenGL ES (#2619). El runtime del AppImage ya da igual: el launcher mira cuál es.

## Fuentes

- **Releases:**
  - https://github.com/TwilitRealm/dusklight/releases/tag/v2.0.3;
  - lista: `gh api repos/TwilitRealm/dusklight/releases`;
  - inspección: `node scripts/inspect-repo.mjs TwilitRealm/dusklight`, que lee el zip por rangos. Los zips de v1.0.1, v1.1.1, v1.2.0, v1.3.0, v1.4.0, v1.4.1 y v2.0.0, también por rangos, para ver sus nombres y su carpeta raíz.
- **Código del juego** (https://github.com/TwilitRealm/dusklight/tree/v2.0.3):
  - `README.md`, `LICENSE.md`, `.gitmodules`, `CMakePresets.json`, `.github/workflows/build.yml` y `docs/modding.md`;
  - `src/m_Do/m_Do_main.cpp`, `src/m_Do/m_Do_MemCard.cpp`, `include/m_Do/m_Do_MemCard.h`;
  - `src/dusk/`: `main.cpp`, `main.h`, `data.cpp`, `app_info.hpp`, `config.cpp`, `config_var.hpp`, `settings.cpp`, `settings.h`, `language.cpp`, `iso_validate.cpp`, `achievements.cpp`, `achievements.h`, `save_manager.cpp`, `save_manager.hpp`, `speedrun.cpp`, `game_mode.cpp`, `livesplit.cpp`, `logging.cpp`, `hotkeys.h`, `texture_replacements.cpp` e `imgui/ImGuiStateShare.cpp`;
  - `src/dusk/ui/`: `prelaunch.cpp`, `settings.cpp`, `preset.cpp`, `reporting.cpp`, `graphics_tuner.cpp`, `saves_window.cpp`, `menu_bar.cpp`, `online_mods.cpp` y `drop_install_modal.cpp`;
  - `src/dusk/mods/`: `catalog.cpp`, `loader/loader.cpp`, `loader/natives.cpp`, `loader/packages.cpp`, `svc/host.cpp` y `svc/save.cpp`.
- **borealis** (https://github.com/encounter/borealis/tree/4ac5e7052a8c49a122f8d57f626b5c75c5ca6968): `src/data.cpp`, `src/cli.cpp`, `src/disc.cpp`, `src/sentry.cpp`, `src/update/github.cpp`, `CMakeLists.txt` y `platforms/android/java/dev/encounter/borealis/BorealisActivity.java`.
- **aurora** (https://github.com/encounter/aurora/tree/3227d76c60e1e782ca576610bce61c9e7744d8be): `lib/dolphin/card.cpp`, `lib/card/CardGciFolder.cpp`, `lib/io.cpp`, `lib/window.cpp`, `lib/gfx/pipeline_cache.cpp`, `lib/webgpu/gpu_cache.cpp`, `include/dolphin/os/OSRtc.h` y `cmake/AuroraDawnProvider.cmake`.
- **Aleatorizador** (https://github.com/TwilitRealm/dusklight-randomizer/tree/1f24e81303536db4b77f49d057a8ec1f11162000): `src/session.cpp`, `src/paths.cpp`, `src/randomizer_context.cpp` y `mod.json.in`.
- **Web:** https://twilitrealm.dev/install/ y https://twilitrealm.dev/faq/; API de mods: `https://twilitrealm.dev/api/v1/games/dusklight/mods`; https://docs.twilitrealm.dev/. Consultadas el 2026-12-10.
- **Issues:** https://github.com/TwilitRealm/dusklight/issues (#2559, #1816, #2136, #980, #1898, #1786, #1610, #1070, #863, #2485, #2738, #2688, #2717, #2831, #2633, #2673, #2630, #2850, #2240, #2352, #2620, #1758, #1947 y los de cierres en sitios concretos; consultados el 2026-12-10).
- **Catálogo público:** https://recomplauncher.com/pc-catalog-web.json (id `dusklight`), de donde salen las imágenes.
- **Informe de Android:** `catalog/inspecciones/android/dusklight.md`, y la entrada `dusklight` de `catalog/android.json`.
- **Launcher** (`src/main/`):
  - `manifest.ts` (`expand`, `saveSpecs`, `findExecutables`) y `launcher.ts` (programa, argumentos y espera al cerrar);
  - `config.ts` (`jsonGet`, `jsonSet`, `readGameSettings` y `writeGameSetting`), `saves.ts` (`saveTargets`) e `ipc.ts` (`clearTarget` y `savesFolder`);
  - `installer.ts` y `archive.ts` (actualizar y desinstalar), `releases.ts` y `assetpick.ts` (`latestRelease`, `releasesOfEntry` y la heurística);
  - `src/shared/types.ts`, `src/shared/android.ts` (`AndroidCrossSave`) y `src/shared/savesync.ts` (`excludeRe`);
  - `src/renderer/src/components/GameSheet.tsx` (nombres de las carpetas).
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs TwilitRealm/dusklight --linux` (solo el nombre y el tamaño de los ficheros: aviso de antivirus);
  - código en la etiqueta `v2.0.4`: `README.md`, `src/dusk/main.cpp`, `src/dusk/app_info.hpp`, `src/dusk/data.cpp`, `src/dusk/settings.cpp`, `src/dusk/ui/settings.cpp`, `src/m_Do/m_Do_main.cpp`, `ci/build-appimage.sh`, `CMakePresets.json` y `.github/workflows/build.yml`; borealis `4ac5e705`: `src/data.cpp`;
  - https://twilitrealm.dev/install/ y https://twilitrealm.dev/faq/;
  - issues #2414, #2629, #1677, #1058, #2850, #1961, #928 y #2599 (abiertos), y #968, #1188, #2473, #2267 y #2619 (cerrados);
  - launcher: `src/main/manifest.ts` (`gameManifest`, `findExecutables`), `installer.ts`, `launcher.ts`, `platform.ts`, `saves.ts` y `config.ts`.
