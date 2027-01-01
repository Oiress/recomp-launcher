# TriAevum: Echoes of Time (Zelda: Ocarina of Time 3D), con Moonfall Curse (Majora's Mask 3D)

> **Entra en el catálogo porque lo decidiste tú (2026-12-10), sabiendo lo que trae.** El zip de Windows trae el código del juego ya traducido a código de PC. Lleva una DLL del juego ya compilada, `titles/oot3d-eur-project-baseline-16a6b0aa/triaevum_title_aot.dll` (177.372.160 bytes), y su código fuente traducido, `source/titles/oot3d-eur-project-baseline-16a6b0aa-translated.zip` (20.196.090 bytes) ([Z]). El proyecto lo dice tal cual: el paquete lleva «explicitly identified translated title logic» y no hay que describirlo como un paquete sin código del juego ([R] `docs/TRIAEVUM_PRECOMPILED_RELEASE.md` L64–67). Forge no compila nada en tu PC: comprueba tu copia y activa esa DLL (L36–37). Su `LICENSE_SCOPE.md` no da ningún permiso sobre «generated or translated title modules» (L27–31). Moonfall Curse sigue el mismo modelo, con su DLL (130.624.512 bytes) y su fuente traducida (31.198.282 bytes) ([ZM]).
>
> La primera regla de `CLAUDE.md` es que el launcher nunca descarga ficheros del juego: el juego sale siempre de la copia del jugador. Aquí los gráficos, el sonido y los textos sí salen de tu copia, pero el código del juego llega ya traducido con la descarga. Lo viste así y decidiste añadirlo igualmente, con las dos entradas de este informe. No es una excepción general: otro proyecto que haga lo mismo necesita otra vez tu decisión.
>
> Las dos van en `catalog/catalog.json`, en el grupo `fromLauncher` de la 0.5.2: la 0.5.1 y las anteriores no lo leen, y las mezclarían (ver «Dos entradas del mismo repositorio»).

- **Repositorio:** https://github.com/coccofresco/TriAevum. Creado el 2026-09-07, 791 estrellas. No tiene wiki (el repositorio `TriAevum.wiki.git` no existe) ni web propia.
- **Licencia:** GPL-3.0-or-later para lo que es del proyecto. Quedan fuera el módulo de MXAO (iMMERSE, con permiso solo para TriAevum), el de DLSS y los ficheros de SingleScreen. Sobre la DLL del juego y su fuente traducida, TriAevum no da permiso ([R] `LICENSE_SCOPE.md` L25–62, L79–88).
- **Inspeccionado:** 2026-12-10.
- **Última release:** `v0.8.0-beta.2`, preliminar, 2026-11-12 20:36 UTC (commit `fffaba0b`). Las 15 releases del repositorio son preliminares.
- **Fichero de Windows:** `TriAevum-v0.8.0-beta.2-Windows-x64.zip`, 545.377.549 bytes, sha256 `2ea1761b4c00a597bd55bf87a836f831a929d99c940264647d52611b9bab1ddf` (el `digest` de GitHub). 109 ficheros y 1.274.340.649 bytes descomprimido, todo dentro de `TriAevum-v0.8.0-beta.2-Windows-x64/`.
- **`asset`:** `^TriAevum-v[0-9][^/]*-Windows-x64\.zip$`.
- **Manifiesto:** no hay `recomplauncher.json`, ni en el zip ni en el repositorio. El issue #181 se lo pide al proyecto y no tiene respuesta.
- **Nombres de los ficheros:** el zip se llama `TriAevum-v<versión>-Windows-x64.zip` desde v0.6.0-alpha.1 (2026-09-07). La lista de sumas fue `SHA256SUMS.txt` hasta v0.8.0-beta.1.2; en beta.2 es `SHA256SUMS_EchoesOfTime.txt`. v0.6.0-alpha.3 y alpha.3b no traen ficheros; alpha.1c trae además un `-source.zip`. Moonfall Curse sale en el mismo repositorio, con etiquetas `moonfall-curse-v…` y ficheros `Moonfall_Curse-v…-Windows-x64.zip` y `SHA256SUMS_MoonfallCurse.txt`.
- **Fuentes abreviadas:**
  - [R]: TriAevum en la etiqueta `v0.8.0-beta.2` (commit `fffaba0b450baae3dfc0b74c46c64957970122f6`).
  - [M]: en `moonfall-curse-v0.5.0-alpha.1` (commit `e54358f4b16654d3afd141d0a6662e9ca6d01787`), dos commits por detrás de [R]. Esos dos commits solo tocan `forge-core` (`state.rs`, `update.rs`, `update_helper.rs` y una prueba). `docs/TRIAEVUM_PRECOMPILED_RELEASE.md`, `LICENSE_SCOPE.md` y `docs/TRIAEVUM_TOPSCREEN_INSTALLATION.md` son el mismo fichero en las dos etiquetas (mismo blob).
  - [Z] y [ZM]: el índice (directorio central) de los zips de Windows de Echoes y de Moonfall, leído por rangos sin descargarlos, y su `recipes/precompiled-titles.json` (16.965 y 4.116 bytes).
  - [NR] y [NM]: las notas de las dos releases (la de Echoes es [R] `docs/releases/v0.8.0-beta.2.md`).
  - [I]: los issues, leídos el 2026-12-10.
  - [L]: este launcher en `e09b69e`, con los cambios del 2026-12-10.
  - [RLC]: el catálogo público de recomplauncher.com (copia del 2026-12-10).

## Qué trae el paquete

Lo que importa para decidir ([Z]; tamaños descomprimidos):

| Fichero | Bytes | Qué es |
|---|---|---|
| `titles/oot3d-eur-project-baseline-16a6b0aa/triaevum_title_aot.dll` | 177.372.160 | El código del juego traducido y compilado para PC. Una sola DLL para las tres revisiones que acepta: EUR, EUR Rev 1 y USA ([Z] `recipes/precompiled-titles.json`). |
| `source/titles/oot3d-eur-project-baseline-16a6b0aa-translated.zip` | 20.196.090 | El código fuente traducido de esa DLL. |
| `source/titles/oot3d-eur-project-baseline-16a6b0aa-build.zip` | 86.604.206 | Lo necesario para compilarla. |
| `source/TriAevum-source.zip` | 86.606.407 | El código del proyecto. |
| `runtime/TriAevum.exe` | 185.895.936 | El runtime, sin código del juego. Forge lo pone en la raíz como `Echoes_of_Time.exe`. |
| `forge/precomputed/interior-sun.masks` y `scene-lights.json` | 9.690.216 y 142.086 | Resultados de análisis por sala. Según el proyecto, no llevan geometría, texturas, textos, sonido ni código, y solo se aplican si tu RomFS tiene esa sala exacta ([R] `docs/TRIAEVUM_PRECOMPILED_RELEASE.md` L15–27). |
| `forge/shader-corpus/portable.o3ps` | 550.431.156 | El corpus de shaders, más `pipelines-0.json`, `pipelines-1.json` y `qualification.json`. El proyecto lo llama una excepción a su regla de no distribuir cachés privadas (L8–13). |
| `recipes/adapters/oot3d-usa-ef210566-copies.json` | 1.825.834 | La receta que convierte el código de la copia USA en el que espera la DLL: 55.745 operaciones de copia con desplazamientos y longitudes, sin bytes literales ([R] `docs/TRIAEVUM_ROM_INPUT_ADAPTER.md` L27, L35–36). |
| `resources/topscreen/singlescreen-3.0/*` y `singlescreen-3.1/ltn16.qbf` | 131.144, 186.404 y 427.592 | Ficheros del mod SingleScreen, con permiso de su autor ([R] `docs/TRIAEVUM_TOPSCREEN_INSTALLATION.md` L3–8, L20–41). |
| `TriAevumForge.exe`, `forge/triaevum-forge.exe`, `forge/triaevum-update-helper.exe` | 18.673.664, 9.809.408 y 1.719.808 | Forge con ventana, Forge por línea de órdenes y el ayudante de actualizar. |
| `runtime/nvngx_dlss.dll`, `triaevum_dlss.dll`, `triaevum_immerse.dll`, `amd_fidelityfx_vk.dll` | 58.977.904, 259.584, 218.112 y 9.332.432 | DLSS de NVIDIA, MXAO y FidelityFX de AMD. |

`recipes/precompiled-titles.json` ata la DLL a los SHA-256 exactos del código, la ExHeader y la RomFS de la versión europea, y nombra el zip de fuente traducida ([Z]; [R] `docs/TRIAEVUM_PRECOMPILED_RELEASE.md` L69–72). El README dice que no lleva la ROM ni los recursos originales del juego ([R] `README.md` L134–136). Es cierto para los recursos; el código va en la DLL.

## Qué pone el jugador

- **Su propio volcado descifrado** de The Legend of Zelda: Ocarina of Time 3D, en `.3ds` o `.cci` ([R] `README.md` L84–90). Forge mira el contenido, no el nombre. Los recortados (*trimmed*) valen ([R] `docs/TRIAEVUM_SUPPORTED_ROM.md`).
  - Valen la europea y la americana, cada una original o Rev 1. Japón, Corea y Taiwán no ([R] `README.md` L88–90).
  - Un volcado cifrado no vale (`encrypted_input: false`, [R] `forge-core/src/jobs.rs` L30–40). Un `.cia` tampoco: hace falta un lector de CIA que Forge no tiene ([R] `docs/TRIAEVUM_CIA_INPUT_AUDIT.md` L25–33).
  - Forge por línea de órdenes también acepta la carpeta con `code.bin`, `exheader.bin` y `romfs.bin` (`install --extracted`, [R] `forge-cli/src/main.rs`).
- **Huellas** de las imágenes completas descifradas, según No-Intro ([R] `docs/TRIAEVUM_CATALOGUE_ROM_INPUTS.md` L11–14):

  | Revisión | No-Intro | SHA-1 |
  |---|---|---|
  | Europa original | 0004 | `8a1875bd21a47fad2b6de2e20637376563077729` |
  | Europa Rev 1 | 1168 | `43dc87494690361fab8846b5aa2946fb009470f4` |
  | USA original | 0033 | `71d872eecd859b68153edbf12c19edfcead22c18` |
  | USA Rev 1 | 1259 | `50d6b33de7298d397fa9f0dde78f8b0f23256564` |

  La europea original completa: CRC32 `704f766d`, SHA-256 `b14626b70330fe3c700d2472e3fb8377142418ab9e4f255bba5210053a3557fd` ([R] `docs/TRIAEVUM_SUPPORTED_ROM.md` L37–40).
- **Lo que comprueba Forge:** el código descomprimido (4.567.040 bytes, SHA-256 `16a6b0aa…`), la ExHeader y la RomFS (479.260.672 bytes, `a3ad05dc…`) de la europea ([Z] `recipes/precompiled-titles.json`). La americana se adapta: se ejecuta el código europeo con los recursos americanos ([R] `docs/TRIAEVUM_SUPPORTED_ROM.md` L83–88; `docs/TRIAEVUM_CONTENT_FAMILY_IMPORT.md`).
- **Ni actualización, ni DLC, ni claves:** el volcado es la única entrada ([R] `docs/TRIAEVUM_PRECOMPILED_RELEASE.md` L35).
- **Idioma del juego:** se elige al preparar (`--game-language`) y se guarda en `data/config/game_language.json` ([R] `docs/TRIAEVUM_USER_DATA.md` L40–60).

## Preparación

- **Dos formas:**
  - Con ventana: `TriAevumForge.exe` → Inicio → elegir el volcado → idioma → «Preparar» → «Jugar» ([R] `docs/USER_GUIDE.md` L36–54; `README.md` L94–107).
  - Por línea de órdenes: `forge\triaevum-forge.exe install --rom <fichero> [--game-language <idioma>]` ([R] `forge-cli/src/main.rs`).
- **Qué imprime la línea de órdenes:**
  - cada etapa en stderr, como `[etapa] mensaje` (L271, L519);
  - al acabar bien, un objeto JSON en stdout y código 0 (L476–479);
  - si falla, una línea «título: qué hacer» en stderr, `{"status": "error", "error": "…"}` en stdout y código 1 (L417, L481–483). La explicación sale en español con `TRIAEVUM_FORGE_LANGUAGE=es` (L410–431); el JSON, siempre en inglés;
  - el JSON va con sangría de dos espacios, una línea por miembro, en el orden en que se escribe (`PYTHON_RESULT`, L35; `preserve_order` en `Cargo.toml`).
- **Etapas, en orden** ([R] `forge-core/src/install.rs` L335–448):
  - `preflight`: comprueba el runtime, la longitud de la ruta, que se pueda escribir y el espacio libre;
  - `extract`, `verify` y `adapt` (este último, solo con la copia USA);
  - `prepare` y `activate`;
  - dentro de `activate`: `assets`, `topscreen`, `water`, `scene_lights`, `mods`, `shaders` e `interior-sun`;
  - `pipelines`, con «Preparing GPU pipelines: n/m» ([R] `forge-native/src/desktop.rs` L183);
  - `ready`.
- **No imprime `progress <0..1>`**, y sus líneas no empiezan por `[n/m]`. El launcher lee stderr ([L] `launcher.ts` L545) y saca la barra del «n/m» de `[pipelines]` ([L] `build.ts`, `COUNT`); en las demás etapas va sin cifra.
- **Qué escribe:**
  - todo bajo `data\`, dentro de la carpeta del juego;
  - `data/config/TriAevum.json` con los valores por defecto, solo si no existe ([R] `forge-native/src/product.rs` L292–303);
  - `topscreen_ui.json` y `savedata/` ([R] `forge-core/src/publish.rs` L372–400);
  - una copia de la DLL en `private-plugins/<sha256>/` ([R] `publish.rs` L352);
  - el perfil de arranque `data/Echoes_of_Time.launch.json` ([R] `install.rs` L158–166);
  - una copia de `runtime/TriAevum.exe` como `Echoes_of_Time.exe` en la raíz; un `TriAevum.exe` antiguo se borra ([R] `forge-catalog/src/platform.rs` L15–45; `forge-core/src/layout.rs` L388–417).
- **Qué descarga:**
  - **La línea de órdenes, nada.** Solo usa un paquete HD que ya esté guardado.
  - **Forge con ventana** descarga por defecto el paquete de interfaz HD, «OoT3D Vanilla UI/HUD» 3.2 de chubbycubby:
    - de `https://gamebanana.com/dl/1857740` ([R] `forge-mods/src/catalog.rs` L58);
    - fichero `oot3d_vanilla_ui_hud_32.zip`, 451.655.008 bytes, sha256 `5ff478db312c3f57f54263cd84f4caef15bbb391fd1dda3bdd3c25c4917938a1` ([R] `tools/triaevum_release/supported_revisions.json` L27–31);
    - está encendido si no hay preferencia guardada ([R] `forge-core/src/enhancements.rs` L52–56; `forge-desktop/src/app.rs` L327–328);
    - **no pregunta**: Inicio solo avisa de que las texturas HD (con sus MB) se descargan al preparar, y que se cambia en «Mejoras» ([R] `forge-desktop/src/texts/en.rs` L108–113; `forge-desktop/src/install.rs` L197–226);
    - si la descarga falla, prepara con las texturas originales ([R] `texts/en.rs` L203).
  - **El mod «Vanilla+ Link Remodel» 1.9** (6.861.936 bytes, de `https://gamebanana.com/dl/1827260`) solo se descarga si el jugador lo activa. Sin `romfs_mods.json` no hay ninguno activo ([R] `forge-mods/src/romfs_mods.rs` L37–40). Su réplica en GitHub está apagada (`VANILLA_PLUS_LINK_MIRROR_APPROVED = false`, `catalog.rs` L51–58).
  - **Las texturas de TopScreen no se descargan desde el 2026-10-17.** Van en el paquete, con permiso de su autor ([R] `docs/TRIAEVUM_TOPSCREEN_INSTALLATION.md` L1–18, L46–53). Las únicas direcciones de descarga del código de Forge son las dos de GameBanana y la réplica apagada.
    - `docs/TRIAEVUM_PRECOMPILED_RELEASE.md` L38–41 aún dice que TopScreen descarga su archivo si no lo tiene. En esta etiqueta, esa línea está anticuada.
  - **La nota de [RLC]**, «Setup can download the HD font pack with your OK», no es exacta. La fuente HD va en el paquete (`resources/topscreen/singlescreen-3.1/ltn16.qbf`) y se prepara con la fuente de tu copia ([R] `docs/TRIAEVUM_TOPSCREEN_INSTALLATION.md` L55–58). Lo que se descarga es el paquete de interfaz HD, y sin preguntar.
  - **Para no descargar nada**, hay tres maneras:
    - apagar «Usar el paquete de interfaz HD» en «Mejoras» antes de «Preparar» ([R] `texts/es.rs` L193);
    - preparar con la línea de órdenes;
    - elegir un zip ya guardado con «Seleccionar .zip…».
- **¿Pasa el testigo a otro programa?** La línea de órdenes espera hasta acabar. La preparación de los *pipelines* de la GPU la hace el propio juego, lanzado por Forge sin abrir partida (`--pipeline-prepare`, [Z] `recipes/precompiled-titles.json`). Si eso falla, el juego queda jugable ([R] `install.rs`).
- **Cuánto tarda:**
  - Forge: 12–27 s en el PC del autor, con el paquete HD ya guardado (medido en la época alpha, [R] `docs/TRIAEVUM_CATALOGUE_ROM_INPUTS.md` L88–91);
  - shaders y *pipelines*: «unos minutos» la primera vez en cada PC ([R] `README.md` L137; `docs/USER_GUIDE.md` L33–34);
  - en beta.2, el primer arranque es rápido ([NR] L34–37);
  - la descarga del paquete HD (451 MB) va aparte.
- **Disco:**
  - el paquete ocupa 1,27 GB descomprimido ([Z]);
  - antes de preparar, Forge pide libres lo que ocupan los datos de tu copia, más el corpus de shaders (550 MB) y 512 MiB de margen ([R] `forge-core/src/preflight.rs` L26, L66–68, L97–106, L122–126);
  - guarda en `data/sources/` el código, la ExHeader y la RomFS de tu copia (~484 MB la europea). Así se actualiza y se repara sin la ROM ([R] `docs/TRIAEVUM_USER_DATA.md` L67–81).
- **Ruta corta:** Windows sigue con el límite de 259 caracteres. Forge dice cuántos sobran ([R] `README.md` L109–111).
- **Actualizar:**
  - Se descomprime el zip nuevo encima y se abre Forge, que ofrece «Actualizar» ([R] `README.md` L113–116).
  - Forge ve entonces `update_available` ([R] `forge-core/src/state.rs` L178–184). Su `refresh` ata el paquete nuevo al juego ya preparado, sin la ROM ([R] `forge-core/src/refresh.rs` L1–40, L230–268).
  - En la línea de órdenes, `triaevum-forge refresh`.
  - «Actualizar desde un ZIP» de Forge exige un paquete firmado por el autor ([R] `docs/TRIAEVUM_UPDATE_SIGNING.md`). Mientras dura una actualización, el juego no arranca.

## Partidas

Todo va en la carpeta del juego, en `data\` (modo portátil, sin AppData) ([R] `docs/TRIAEVUM_USER_DATA.md` L40–60; `docs/USER_GUIDE.md` L56–76).

| Qué | Dónde | Notas |
|---|---|---|
| Partidas | `{install}/data/savedata/` | `save00.bin`… (5.340 bytes por ranura) y `system.dat` (34 bytes) ([R] `docs/TRIAEVUM_NATIVE_SAVE_VERIFICATION.md` L17–19). |
| Estados guardados | `{install}/data/savestates/`, o la carpeta que diga `savestates.json` | De 23 a 78 MB cada uno ([R] `docs/TRIAEVUM_SAVESTATES.md` L27–37). Uno guardado con otra frecuencia se rechaza (L44). |
| Ajustes | `{install}/data/config/` | `TriAevum.json`, `topscreen_ui.json`, `oot3d_controls.json`, `game_language.json`, `romfs_mods.json`, `savestates.json`, `migrations.json`, `environments/` y `forge.json`. |
| Ventana de F1 | `{install}/data/imgui.ini` | |
| No se copian | `data/sources`, `titles`, `cache`, `shader-seeds`, `interior-sun`, `translator-cache`, `logs`, `downloads`, `mods`, `textures/dump`, `backups` | Lo que sale de tu copia no se comparte ([R] `docs/TRIAEVUM_USER_DATA.md` L67–126). |

- **Copias propias:** la página «Datos y copias» de Forge, o `triaevum-forge backup <zip>` y `restore`, con formato `triaevum_backup_v1` ([R] `docs/TRIAEVUM_USER_DATA.md` L220–247).
- **Mover la carpeta:** la guía dice que funciona. El issue #124 cuenta que, al moverla, partes del juego dejan de ir.
- **Partidas antiguas:** antes, los informes de fallos iban a `data/savedata/crashes/` y se quedan donde estén ([R] `docs/TRIAEVUM_USER_DATA.md` L90).

## Ajustes

- **Fichero:** `{install}/data/config/TriAevum.json`, en JSON ([R] `tools/oot3d/native_game_runtime/triaevum_runtime_layout.cpp` L194–196).
- **Cuándo existe:** Forge lo crea al preparar con los valores por defecto, y solo si no existe. Un fichero roto da error y no se sustituye ([R] `forge-native/src/product.rs` L292–303; `tools/oot3d/native_game_runtime/triaevum_product_info.cpp` L15–68).
- **Qué lleva:**
  - un bloque `Graphics`, con `SchemaVersion` 15;
  - un bloque `Audio` ([R] `runtime/three_ds_recomp/src/ship/audio/Audio.cpp` L16–17).
- **Cómo se leen:** el juego lee cada campo por separado. `Preset` es solo la etiqueta que enseña su menú; cambiarla sola no cambia nada ([R] `graphics_settings_persistence.cpp` L1843–1952).
- **Valores por defecto en PC:** el preajuste «Enhanced» y una ventana de 1280×720 ([R] `graphics_settings.cpp` L197–257; `graphics_settings.h` L470–472).

Claves con «/» como las escribe el launcher. P = [R] `runtime/three_ds_recomp/src/fast/extension/graphics_settings_persistence.cpp`.

| Clave | Valores | Por defecto | Fuente |
|---|---|---|---|
| `Graphics/Preset` | `Authentic`, `Enhanced`, `Toon`, `Custom` | `Enhanced` | P L68–74 |
| `Graphics/Window/Mode` | `Windowed`, `Borderless`, `ExclusiveFullscreen` | `Windowed` | P L75–79; `graphics_settings.h` L24, L375–404 |
| `Graphics/Output/Width`, `Height`, `RefreshRate` | números | 1280, 720, 60 | `WindowExtentPolicy.h` L29 |
| `Graphics/Output/Aspect` | `Native3ds`, `Wide16x9`, `Ultrawide21x9`, `Free` | `Wide16x9` | P L80–85 |
| `Graphics/RenderScale` | de 0.5 a 2.0 | 1.0 | `graphics_settings.cpp` L347–348 |
| `Graphics/AA/Mode` | `Off`, `FXAA`, `SMAA1x`, `MSAA`, `TAA`, `Upscaler` | `Off` | P L90–97 |
| `Graphics/AA/Upscaler/Provider` | `NIS`, `FSR`, `XeSS`, `DLSS` (solo con `AA/Mode` = `Upscaler`) | `DLSS` | P L187–192 |
| `Graphics/AA/Upscaler/Quality` | `Native`, `UltraQuality`, `Quality`, `Balanced`, `Performance`, `UltraPerformance` | `UltraPerformance` | P L198–205 |
| `Graphics/FrameRate/Mode` | `Original30`, `Interpolated2x`, `Interpolated3x`, `Uncapped` (`Fixed60` se lee como `Interpolated2x`) | `Interpolated2x` | P L98–104 |
| `Graphics/Presentation/VSync` | `true`, `false` | `true` | `graphics_settings.h` L402 |
| `Graphics/Camera/FovMultiplier`, `ExtendedDrawDistance` | número, `true`/`false` | 1.1, `true` | P L1277–1540 |
| `Graphics/Textures/Anisotropy` | 1, 2, 4, 8, 16 | 4 | `graphics_settings.cpp` L975–980 |
| `Graphics/Effects/SurfaceLighting` | `Native`, `PerPixel`, `PerPixelPBR`, `NativePBR` | `PerPixelPBR` | P L155–160 |
| `Graphics/Effects/DirectionalShadows/Mode` | `Off`, `VirtualShadowMaps` | `VirtualShadowMaps` (2048) | P L109–112 |
| `Graphics/Effects/PointShadows/Mode` | `Off`, `CubeMaps` | `CubeMaps` | P L105–108 |
| `Graphics/Effects/AO/Mode` | `Off`, `GTAO`, `CACAO`, `MXAO` | `MXAO` | P L122–127 |
| `Graphics/Effects/GlobalIllumination/Mode` | `Off`, `BrixelizerGI`, `ScreenSpaceGI` | `Off` | P L113–117 |
| `Graphics/Effects/Reflections/Mode` | `Off`, `HiZ`, `FidelityFXSSSR` | `Off` | P L145–149 |
| `Graphics/Effects/Toon/Mode` | `Off`, `PostProcessPreview`, `PicaMaterial` | `Off` | P L150–154 |
| `Graphics/TexturePacks/Azahar/LoadCustomTextures`, `DumpTextures`, `LoadDirectory`, `DumpDirectory` | | | P L1611–1625 |

- **Lo que el launcher no puede cambiar:** el perfil de arranque fija `--renderer nri`, `--gameplay-timing native30_interpolated`, `--presentation-rate 60` y `--width 1280 --height 720` ([R] `forge-core/src/publish.rs` L407–433). El juego va a 30 Hz por dentro y presenta interpolado.
- **Menús del juego:**
  - Esc o R3 abre el menú (Vídeo, Gráficos, Controles, Modo foto, Juego, Ayuda y carpetas);
  - F1 o L3+R3, todos los ajustes;
  - F11, pantalla completa;
  - F5 y F8, guardar y cargar estado;
  - F6, cámara de fotos ([R] `docs/USER_GUIDE.md` L350–389).
- **Otros ficheros:**
  - `topscreen_ui.json`: la disposición del HUD;
  - `romfs_mods.json`: `{"format":"triaevum_romfs_mods_v1","enabled":[…]}` ([R] `romfs_mods.rs` L22, L72);
  - `forge.json`: la elección del paquete HD (`hd_interface_pack`) y el idioma de Forge.

## Mods

- **Mods del catálogo de Forge**, los dos de GameBanana con licencia CC BY-NC-ND 4.0 ([R] `forge-mods/src/catalog.rs`):
  - el paquete de interfaz HD «OoT3D Vanilla UI/HUD» 3.2, de chubbycubby (https://gamebanana.com/mods/701929). Va encendido;
  - «Vanilla+ – Link Remodel And HD Item Models» 1.9, de HugAMuffin (https://gamebanana.com/mods/705890). Va apagado.

  Forge los baja de GameBanana, comprueba cada fichero por su SHA-256 y los aplica sobre los datos de tu copia.
- **RomFS propia:** `data/mods/custom-romfs/`. No tiene soporte oficial ([R] `docs/USER_GUIDE.md` L391–416).
- **Paquetes de texturas** en el formato de Azahar ([R] `docs/TRIAEVUM_USER_DATA.md` L128–167):
  - van en `data/textures/load/<title id>/`, con `0004000000033600` para la europea y `0004000000033500` para la americana;
  - o en la carpeta de Azahar, `%APPDATA%\Azahar\load\textures\<title id>\`;
  - se encienden en F1 → Materiales → Paquetes de texturas.
- **Peticiones abiertas:** más mods de RomFS (#107, #100), modelos (#63) y Ocarina Reframed (#70).

## Logros

- Los dos juegos no tienen: no hay rastro de logros ni trofeos en el código ni en los docs de [R].
- **Los pone el launcher**, en español. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - **TriAevum: 41** de los 42 de la lista `oot` del catálogo, la misma de Ship of Harkinian. Salen de `data\savedata\save0?.bin` (`src/main/savereaders/zelda.ts`, `oot3d`). Falta el de terminar la aventura: no se ha encontrado dónde lo apunta la partida.
  - **Moonfall Curse: 32** de los 33 de la lista `mm`, la misma de 2 Ship 2 Harkinian. Salen de `data\savedata\*.bin` (`mm3d`): delante de la partida van ocho bytes, `MJR\x08` y lo que ocupa el fichero. Falta el mismo, por lo mismo.
  - Las partidas solo se leen. Las máscaras, las botellas y las mejoras van como en las de Nintendo 64, en otros sitios.
  - El formato, de las cabeceras de otros proyectos: [zeldaret/oot3d](https://github.com/zeldaret/oot3d) (`z3Dsave.hpp`) y [OoT3D_Randomizer](https://github.com/gamestabled/OoT3D_Randomizer) (`z3D.h`), y [project-restoration](https://github.com/leoetlino/project-restoration) (`common_data.h`) y [mm3dr](https://github.com/PhlexPlexico/mm3dr) (`savefile.cpp`). Los datos, no su código.
- **Comprobado con partidas de verdad**, y con partidas hechas a mano (`tests/logros-partidas.mjs`): las de Moonfall Curse, de este port y una completa de la consola; las de TriAevum, dos de la consola, una de ellas completa, publicadas en GitHub por quien las hizo. La [documentación pública de la partida de Ocarina of Time 3D](https://cloudmodding.com/zelda/oot3dsave) da los mismos sitios.

## Extras

- Modo foto, estados guardados, copias de seguridad en Forge y disposiciones del HUD, como la de Ocarina Reframed ([R] `README.md`).
- Vibración y botones que siguen al mando que uses ([NR] L69–85).

## Requisitos

- **Sistema y gráficos:** Windows o Linux de 64 bits, y una tarjeta con Vulkan y controladores al día ([R] `README.md` L84–86; [NR] L87–99).
- **Runtime de C++:** va con el juego. El escalado de FidelityFX usa el de Visual C++ si está instalado ([NR] L38–42).
- **RAM, CPU y AVX2:** el proyecto no los dice.
- **Disco:** ver «Preparación».
- **Problemas por tarjeta** ([I]):
  - GT 710 (#148, #157);
  - RX 6600 (#118, #126);
  - RX 580 y RX 570 lentas (#146, #132);
  - Intel Arc lenta (#159);
  - la VRAM crece hasta el cierre (#98);
  - cierre en AMD por `vkAllocateMemory` (#160).

## Enlaces

- Repositorio: https://github.com/coccofresco/TriAevum.
- Guía de uso: https://github.com/coccofresco/TriAevum/blob/main/docs/USER_GUIDE.md.
- Páginas de los mods que usa Forge: https://gamebanana.com/mods/701929 (interfaz HD), https://gamebanana.com/mods/705890 (Link Vanilla+) y https://gamebanana.com/mods/695893 (SingleScreen).
- No tiene Discord: el issue #38 lo pide.

## Issues abiertos que afectan a jugar

Hay 170 abiertos, sin contar los PR ([I]).

- **Preparación:**
  - #189: los *pipelines* no acaban, por un fichero temporal que falta;
  - #138, #125, #120, #84, #78: fallos al preparar los *pipelines*;
  - #110: «Acceso denegado» tras los shaders;
  - #103 y #53: fallos al instalar;
  - #136 y #111: la ventana de Forge no cabe en pantallas pequeñas.
- **Al arrancar:**
  - #199 y #194: «raw PICA copy samples cannot be resolved»;
  - #178, #164, #153, #119, #117 y #94: cierres al abrir.
- **Jugando:**
  - #195: «clamp-to-border», cierre;
  - #154, #149 y #160: cierres tras un rato;
  - #69: se congela al guardar o al cambiar de zona;
  - #104: cierre en la escena final;
  - #49 y #48: cierres en escenas concretas;
  - #105: pantalla negra en el patio del castillo;
  - #45: bloqueo en el Templo del Tiempo.
- **Gráficos:**
  - #96: parpadeos con 60 fps interpolados y la iluminación original;
  - #99 y #95: la iluminación y las sombras cambian al pulsar A;
  - #68: los ajustes de luces y sombras no se guardan;
  - #87 y #65: cierre al cambiar la resolución o la pantalla;
  - #180 y #186: texturas HD que no se aplican;
  - #55: tirones con 60 fps en una RX 6600.
- **Controles:**
  - #187: Steam Input en la Steam Deck;
  - #184 y #183: apuntar con el ratón;
  - #129 y #123: la cruceta y WASD.
- **Carpeta:** #124, mover la carpeta rompe partes del juego.

## Antivirus

- **Búsqueda en GitHub**, en issues y comentarios, abiertos y cerrados (2026-12-10). Los términos «virus», «antivirus», «defender», «trojan», «smartscreen», «smart app control», «malware», «virustotal», «quarantine», «false positive», «windows protected» y «unrecognized app» dan 0 resultados. `inspect-repo` no encontró nada entre 200 issues.
- **En el PC del autor:** su antivirus (no dice cuál) rechazó dos ejecutables de prueba al enlazarlos, y él lo llama falso positivo. Esos ejecutables no van en la release ([R] `docs/releases/v0.8.0-beta.2-qualification.md` L53–54).
- **VirusTotal** (2026-12-10, buscado por el SHA-256 que da GitHub, sin subir ni descargar nada):
  - Echoes: 0 de 44 motores; el último análisis era de hacía 6 días. https://www.virustotal.com/gui/file/2ea1761b4c00a597bd55bf87a836f831a929d99c940264647d52611b9bab1ddf
  - Moonfall: 0 de 42; de hacía 10 días. https://www.virustotal.com/gui/file/7bebaa57ef18284bc5700fd156c036957ab9c0871123b30e1c4606ecea3dd13f
- **Aviso propuesto para la lista `antivirus`:** ninguno.

## Moonfall Curse (Majora's Mask 3D)

- **Release:** `moonfall-curse-v0.5.0-alpha.1`, preliminar, 2026-11-12 20:32 UTC.
  - Fichero: `Moonfall_Curse-v0.5.0-alpha.1-Windows-x64.zip`, 568.369.897 bytes, sha256 `7bebaa57ef18284bc5700fd156c036957ab9c0871123b30e1c4606ecea3dd13f`, con `SHA256SUMS_MoonfallCurse.txt`.
  - Ocupa 1.332.328.895 bytes descomprimido, todo dentro de `Moonfall_Curse-v0.5.0-alpha.1-Windows-x64/` ([ZM]).
  - No está en [RLC].
- **Qué trae** ([ZM]):
  - `titles/mm3d-eur-local-6eec27b1/triaevum_title_aot.dll` (130.624.512 bytes);
  - su fuente traducida, `source/titles/mm3d-eur-local-6eec27b1-translated.zip` (31.198.282 bytes), y `-build.zip` (86.604.670 bytes);
  - `runtime/TriAevum.exe` (205.821.440 bytes);
  - el corpus de shaders `portable.o3ps` (611.776.352 bytes);
  - la receta y los parches BPS de las disposiciones de Project Restoration (`resources/mm3d/project-restoration/`). Forge reconstruye esas disposiciones con tu copia: el paquete solo lleva la receta ([NM]);
  - no trae tablas de análisis por sala.
- **Qué pone el jugador** ([M] `docs/MOONFALL_CURSE.md` L18–43; [NM]):
  - un volcado propio y descifrado del cartucho europeo, `CTR-P-AJRP` (programa `0004000000125600`);
  - el código es la versión 1.1.0, y su `code.bin` descomprimido tiene el SHA-256 `6eec27b1827eab2c87744ac38066d569ffe6fe75790b1eb3300bd91f5099038d`;
  - las demás regiones no valen;
  - #198 cuenta que la «Rev 1» europea (3DS1627) se rechaza, y #150 que no encuentra ningún volcado que valga.
- **Preparación:**
  - Forge es el mismo programa, compilado para este juego. Pone `Moonfall_Curse.exe` en la raíz ([M] `forge-catalog/src/platform.rs` L15–24; `titles/mm3d/product.json`);
  - sus *pipelines* van en `nri_pipeline_cache.mm3d.bin`.
- **Partidas y ajustes:**
  - la misma carpeta `data\`; los registros van en `data\logs` ([NM]);
  - el fichero de ajustes también se llama `TriAevum.json` ([R] `publish.rs` L375; `triaevum_runtime_layout.cpp` L194–196);
  - los ajustes se cambian en F1 ([M] `docs/MOONFALL_CURSE.md` L29–30).
- **Mods:** su zip no trae las notas de licencia de los dos mods de GameBanana de Ocarina; esos mods son de Ocarina ([ZM]; [R] `forge-mods/src/catalog.rs`). Lleva integrados mm3d-dekui y Project Restoration ([NM]).
- **Issues propios:**
  - #201: las fotos salen negras;
  - #198 y #150: el volcado no se reconoce;
  - #182 y #163: cierre al coger la ocarina;
  - #177: cierre al amanecer, a las 5:35;
  - #173: cierre con F11;
  - #151: «clamp-to-border».

## Dos entradas del mismo repositorio

- **El launcher no las separa bien hoy:**
  - `latestRelease` mira las 15 releases más nuevas y se queda con la primera que trae un fichero que encaje ([L] `src/main/releases.ts`);
  - pero si el `asset` no encaja con ningún fichero, `pickAssetDetail` no deja la release: elige el mejor zip de Windows por su cuenta ([L] `src/main/assetpick.ts`).
- **Lo simulado**, con `assetpick.ts` y las releases reales:
  - **Echoes:** hoy sale bien, `v0.8.0-beta.2`. Pero en su lista de versiones aparece la release de Moonfall, con el zip de Moonfall.
  - **Moonfall:** `latestRelease` devuelve `v0.8.0-beta.2` y el zip de Echoes. La entrada de Moonfall instalaría Echoes of Time.
  - **A futuro:** una release de Moonfall más nueva que la última de Echoes se ofrecería como actualización de Echoes y se instalaría encima.
- **Arreglado (2026-12-10):** el catálogo admite ahora `releaseTag`, una expresión para las etiquetas de las releases de cada juego. Con ella el launcher solo mira las releases cuya etiqueta encaja, y pide 50 en vez de 15, así que los dos juegos ya no se quitan sitio ([L] `releasesOfEntry` en `src/main/assetpick.ts`, usada por `latestRelease` y `releaseList`). Las entradas de abajo llevan `^v\d` (Echoes) y `^moonfall-curse-v` (Moonfall).
  - Probado con Node y las releases reales: Moonfall elige `moonfall-curse-v0.5.0-alpha.1` y su zip, y Echoes, `v0.8.0-beta.2` y el suyo.
  - Un launcher anterior a este cambio no conoce el campo y seguiría mezclándolas. Por eso las dos entradas van en el grupo `fromLauncher` de la 0.5.2 ([L] `src/shared/catalog.ts`): la 0.5.1 y las anteriores solo leen `recomps`, así que no las ven.
- **Versión que se enseña:** `versionFromTag` deja `moonfall-curse-v0.5.0-alpha.1` entera ([L] `src/main/util.ts`), y entonces se compara por fecha.
- **Sumas:**
  - `findSums` solo reconoce `sha256sums` y `checksums`, con `.txt` o `.sha256` ([L] `src/main/checksums.ts`). `SHA256SUMS_EchoesOfTime.txt` y `SHA256SUMS_MoonfallCurse.txt` no se leen.
  - Hoy da igual: GitHub publica el `digest` de cada fichero y el launcher lo comprueba al descargar.
  - La firma del proyecto no vale como `sumsKey`: es Ed25519 sobre `docs/release-manifest.json`, dentro del zip ([R] `docs/TRIAEVUM_UPDATE_SIGNING.md`).

## Qué debe hacer el launcher

**Hecho (2026-12-10)**, con las dos entradas de abajo, en el grupo `fromLauncher` de la 0.5.2.

- **Preparar:**
  - con `forge/triaevum-forge.exe install --rom {input:game}`, que no descarga nada y acaba con 0 o 1;
  - `done`: `Echoes_of_Time.exe` y `data/active-title.json`;
  - textos en español con `texts`, para sus etapas `[etapa] mensaje`. La barra solo avanza en `[pipelines]`, con su «n/m»;
  - `TRIAEVUM_FORGE_LANGUAGE=es` en el `env` del paso: así Forge escribe en español la explicación de un fallo («título: qué hacer», en stderr; [R] `forge-cli/src/main.rs` L410–431, `forge-core/src/explain/es.rs`);
  - `wrong_input` marca el volcado cuando esa explicación dice que no está descifrado o que no es una revisión que valga, en español o en inglés;
  - el resultado que Forge imprime al acabar es JSON con sangría, una línea por miembro ([R] `forge-cli/src/main.rs` L35 y L476–483; `forge-base/src/legacy_json.rs`). Sus líneas se traducen a «»: no se enseñan, pero quedan en el registro. La del motivo de un fallo (`"error": "…"`) sale como «Forge dice: …».
- **Jugar:** `Echoes_of_Time.exe` en la raíz. Lee solo su perfil de arranque (`platform.rs` L38–45).
- **Partidas:** `data/savedata` y `data/config`. Los estados guardados se quedan fuera: pesan de 23 a 78 MB cada uno.
- **Ajustes:** los de la tabla, con sus claves reales, en `data/config/TriAevum.json`. Sin `Preset`.

```json
{
  "id": "triaevum",
  "name": "Zelda: Ocarina of Time 3D",
  "project": "TriAevum: Echoes of Time",
  "repo": "coccofresco/TriAevum",
  "console": "3ds",
  "description": "Ocarina of Time 3D como juego nativo de PC, en una sola pantalla, con un renderizador Vulkan nuevo, sombras, iluminación por píxel y oclusión ambiental.",
  "requires": "Tu propio volcado descifrado de The Legend of Zelda: Ocarina of Time 3D, europeo o americano (original o Rev 1), en .3ds o .cci. No valen el japonés, el coreano ni el taiwanés, ni un .cia. Tarjeta gráfica con Vulkan y unos 3 GB libres.",
  "tags": ["Panorámico", "Alta tasa de fps", "Texturas HD", "Mods", "Pantalla única"],
  "asset": "^TriAevum-v[0-9][^/]*-Windows-x64\\.zip$",
  "releaseTag": "^v\\d",
  "prerelease": true,
  "exe": ["Echoes_of_Time.exe"],
  "saves": ["{install}/data/savedata", "{install}/data/config"],
  "links": [
    {"label": "Guía de uso", "url": "https://github.com/coccofresco/TriAevum/blob/main/docs/USER_GUIDE.md"},
    {"label": "Interfaz HD en GameBanana", "url": "https://gamebanana.com/mods/701929"},
    {"label": "Link Vanilla+ en GameBanana", "url": "https://gamebanana.com/mods/705890"}
  ],
  "art": {
    "cover": "https://recomplauncher.com/media/pc-triaevum-cover-ef99f42d.jpg",
    "hero": "https://recomplauncher.com/media/pc-triaevum-hero_web-4a765d71.jpg",
    "logo": "https://recomplauncher.com/media/pc-triaevum-logo-313f43f9.png",
    "icon": "https://recomplauncher.com/media/pc-triaevum-icon-edcdbd34.png"
  },
  "manifest": {
    "inputs": [
      {
        "id": "game",
        "label": "Tu volcado de Ocarina of Time 3D",
        "help": "Descifrado, en .3ds o .cci, europeo o americano. Forge mira el contenido, no el nombre.",
        "formats": [{"type": "file", "extensions": ["3ds", "cci"]}]
      }
    ],
    "prepare": {
      "program": "forge/triaevum-forge.exe",
      "args": ["install", "--rom", "{input:game}"],
      "env": {"TRIAEVUM_FORGE_LANGUAGE": "es"},
      "done": ["{install}/Echoes_of_Time.exe", "{install}/data/active-title.json"],
      "min_free_gb": 2,
      "texts": {
        "/^\\[preflight\\].*/": "Comprobando el paquete y el espacio libre",
        "/^\\[extract\\].*/": "Leyendo tu copia",
        "/^\\[verify\\].*/": "Comprobando tu copia",
        "/^\\[adapt\\].*/": "Adaptando la copia americana",
        "/^\\[(prepare|activate)\\].*/": "Instalando el juego preparado",
        "/^\\[(assets|topscreen|water|scene_lights|mods|ui_textures)\\].*/": "Preparando texturas, agua y luces",
        "/^\\[shaders\\].*/": "Preparando los shaders",
        "/^\\[interior-sun\\].*/": "Preparando las sombras de interiores",
        "/^\\[pipelines\\] Preparing GPU pipelines: (\\d+)\\/(\\d+).*/": "Preparando la tarjeta gráfica: $1 de $2",
        "/^\\[pipelines\\].*/": "Preparando la tarjeta gráfica",
        "/^\\[ready\\].*/": "Listo para jugar",
        "/^\"error\": \"(.+)\"$/": "Forge dice: $1",
        "/^\"[^\"]+\": .*$/": "",
        "/^(\"[^\"]*\"|-?\\d[\\d.eE+-]*|true|false|null),?$/": "",
        "/^[\\[\\]{}],?$/": ""
      },
      "wrong_input": [
        {
          "match": "(Esta entrada no se pudo leer como datos de juego descifrados|This input could not be read as decrypted game data)",
          "input": "game",
          "reason": "Ese fichero no se puede leer como un volcado descifrado. Elige tu copia descifrada, en .3ds o .cci (un .cia no vale)."
        },
        {
          "match": "(Esta revisión del juego no es compatible|This game revision is not supported|Este paquete no admite esta revisión de la ROM|This ROM revision is not supported by this package)",
          "input": "game",
          "reason": "Esa copia no es una de las que valen: tiene que ser la europea o la americana, original o Rev 1. La japonesa, la coreana y la taiwanesa no valen."
        }
      ],
      "exit_codes": {
        "1": "Forge no ha podido preparar el juego. Debajo está el motivo; TriAevumForge.exe lo explica con más detalle."
      }
    },
    "folders": {"data": "{install}/data", "mods": "{install}/data/mods"},
    "config": [{"id": "game", "format": "json", "file": "{install}/data/config/TriAevum.json"}],
    "settings": [
      {
        "id": "window",
        "label": "Ventana",
        "in": "game",
        "group": "Pantalla",
        "help": "En el juego, F11 cambia a pantalla completa.",
        "defaults": {"Graphics/Window/Mode": "Windowed"},
        "choices": [
          {"label": "En ventana", "set": {"Graphics/Window/Mode": "Windowed"}},
          {"label": "Sin bordes", "set": {"Graphics/Window/Mode": "Borderless"}},
          {"label": "Pantalla completa", "set": {"Graphics/Window/Mode": "ExclusiveFullscreen"}}
        ]
      },
      {
        "id": "framerate",
        "label": "Fotogramas",
        "in": "game",
        "group": "Pantalla",
        "help": "El juego va a 30 por dentro; lo demás es interpolado. Con 60 y la iluminación original hay parpadeos (#96).",
        "defaults": {"Graphics/FrameRate/Mode": "Interpolated2x"},
        "choices": [
          {"label": "30 (original)", "set": {"Graphics/FrameRate/Mode": "Original30"}},
          {"label": "60 interpolados", "set": {"Graphics/FrameRate/Mode": "Interpolated2x"}},
          {"label": "90 interpolados", "set": {"Graphics/FrameRate/Mode": "Interpolated3x"}},
          {"label": "Sin límite", "set": {"Graphics/FrameRate/Mode": "Uncapped"}}
        ]
      },
      {
        "id": "vsync",
        "label": "Sincronización vertical",
        "in": "game",
        "group": "Pantalla",
        "defaults": {"Graphics/Presentation/VSync": "true"},
        "choices": [
          {"label": "Sí", "set": {"Graphics/Presentation/VSync": "true"}},
          {"label": "No", "set": {"Graphics/Presentation/VSync": "false"}}
        ]
      },
      {
        "id": "aspect",
        "label": "Proporción",
        "in": "game",
        "group": "Pantalla",
        "defaults": {"Graphics/Output/Aspect": "Wide16x9"},
        "choices": [
          {"label": "16:9", "set": {"Graphics/Output/Aspect": "Wide16x9"}},
          {"label": "21:9", "set": {"Graphics/Output/Aspect": "Ultrawide21x9"}},
          {"label": "Original (5:3)", "set": {"Graphics/Output/Aspect": "Native3ds"}},
          {"label": "Libre", "set": {"Graphics/Output/Aspect": "Free"}}
        ]
      },
      {
        "id": "renderscale",
        "label": "Resolución interna",
        "in": "game",
        "group": "Gráficos",
        "help": "Sobre el tamaño de la ventana. El juego acepta de 0,5 a 2.",
        "defaults": {"Graphics/RenderScale": "1.0"},
        "choices": [
          {"label": "50 %", "set": {"Graphics/RenderScale": "0.5"}},
          {"label": "75 %", "set": {"Graphics/RenderScale": "0.75"}},
          {"label": "100 %", "set": {"Graphics/RenderScale": "1.0"}},
          {"label": "150 %", "set": {"Graphics/RenderScale": "1.5"}},
          {"label": "200 %", "set": {"Graphics/RenderScale": "2.0"}}
        ]
      },
      {
        "id": "lighting",
        "label": "Iluminación",
        "in": "game",
        "group": "Gráficos",
        "defaults": {"Graphics/Effects/SurfaceLighting": "PerPixelPBR"},
        "choices": [
          {"label": "Original", "set": {"Graphics/Effects/SurfaceLighting": "Native"}},
          {"label": "Por píxel", "set": {"Graphics/Effects/SurfaceLighting": "PerPixel"}},
          {"label": "Por píxel con materiales", "set": {"Graphics/Effects/SurfaceLighting": "PerPixelPBR"}},
          {"label": "Original con materiales", "set": {"Graphics/Effects/SurfaceLighting": "NativePBR"}}
        ]
      },
      {
        "id": "shadows",
        "label": "Sombras",
        "in": "game",
        "group": "Gráficos",
        "defaults": {
          "Graphics/Effects/DirectionalShadows/Mode": "VirtualShadowMaps",
          "Graphics/Effects/PointShadows/Mode": "CubeMaps"
        },
        "choices": [
          {
            "label": "Del sol y de las luces",
            "set": {
              "Graphics/Effects/DirectionalShadows/Mode": "VirtualShadowMaps",
              "Graphics/Effects/PointShadows/Mode": "CubeMaps"
            }
          },
          {
            "label": "Solo del sol",
            "set": {"Graphics/Effects/DirectionalShadows/Mode": "VirtualShadowMaps", "Graphics/Effects/PointShadows/Mode": "Off"}
          },
          {"label": "No", "set": {"Graphics/Effects/DirectionalShadows/Mode": "Off", "Graphics/Effects/PointShadows/Mode": "Off"}}
        ]
      },
      {
        "id": "ao",
        "label": "Oclusión ambiental",
        "in": "game",
        "group": "Gráficos",
        "defaults": {"Graphics/Effects/AO/Mode": "MXAO"},
        "choices": [
          {"label": "No", "set": {"Graphics/Effects/AO/Mode": "Off"}},
          {"label": "GTAO", "set": {"Graphics/Effects/AO/Mode": "GTAO"}},
          {"label": "CACAO", "set": {"Graphics/Effects/AO/Mode": "CACAO"}},
          {"label": "MXAO", "set": {"Graphics/Effects/AO/Mode": "MXAO"}}
        ]
      },
      {
        "id": "anisotropy",
        "label": "Filtrado anisótropo",
        "in": "game",
        "group": "Gráficos",
        "advanced": true,
        "defaults": {"Graphics/Textures/Anisotropy": "4"},
        "choices": [
          {"label": "No", "set": {"Graphics/Textures/Anisotropy": "1"}},
          {"label": "2x", "set": {"Graphics/Textures/Anisotropy": "2"}},
          {"label": "4x", "set": {"Graphics/Textures/Anisotropy": "4"}},
          {"label": "8x", "set": {"Graphics/Textures/Anisotropy": "8"}},
          {"label": "16x", "set": {"Graphics/Textures/Anisotropy": "16"}}
        ]
      },
      {
        "id": "aa",
        "label": "Antialiasing",
        "in": "game",
        "group": "Gráficos",
        "advanced": true,
        "help": "El escalado con DLSS, FSR, XeSS o NIS se elige en el menú del juego.",
        "defaults": {"Graphics/AA/Mode": "Off"},
        "choices": [
          {"label": "No", "set": {"Graphics/AA/Mode": "Off"}},
          {"label": "FXAA", "set": {"Graphics/AA/Mode": "FXAA"}},
          {"label": "SMAA", "set": {"Graphics/AA/Mode": "SMAA1x"}},
          {"label": "TAA", "set": {"Graphics/AA/Mode": "TAA"}}
        ]
      }
    ]
  }
}
```

```json
{
  "id": "moonfall-curse",
  "name": "Zelda: Majora's Mask 3D",
  "project": "TriAevum: Moonfall Curse",
  "repo": "coccofresco/TriAevum",
  "console": "3ds",
  "description": "Majora's Mask 3D como juego nativo de PC, en una sola pantalla con la interfaz de mm3d-dekui, Project Restoration y el renderizador de Echoes of Time.",
  "requires": "Tu propio volcado descifrado de The Legend of Zelda: Majora's Mask 3D del cartucho europeo (CTR-P-AJRP), en .3ds o .cci. Las demás regiones no valen. Tarjeta gráfica con Vulkan y unos 3 GB libres.",
  "tags": ["Panorámico", "Alta tasa de fps", "Pantalla única"],
  "asset": "^Moonfall_Curse-v[0-9][^/]*-Windows-x64\\.zip$",
  "releaseTag": "^moonfall-curse-v",
  "prerelease": true,
  "exe": ["Moonfall_Curse.exe"],
  "saves": ["{install}/data/savedata", "{install}/data/config"],
  "links": [{"label": "Notas del proyecto", "url": "https://github.com/coccofresco/TriAevum/blob/main/docs/MOONFALL_CURSE.md"}],
  "art": {
    "cover": "https://recomplauncher.com/media/pc-mm3d-dekui-cover-615a0df9.jpg",
    "hero": "https://raw.githubusercontent.com/coccofresco/TriAevum/moonfall-curse-v0.5.0-alpha.1/titles/mm3d/branding/masters/forge_background.jpg",
    "logo": "https://recomplauncher.com/media/pc-mm3d-dekui-logo-e9ae26fb.png",
    "icon": "https://raw.githubusercontent.com/coccofresco/TriAevum/moonfall-curse-v0.5.0-alpha.1/titles/mm3d/branding/linux/hicolor/256x256/apps/io.github.coccofresco.TriAevum.MM3D.png"
  },
  "manifest": {
    "inputs": [
      {
        "id": "game",
        "label": "Tu volcado de Majora's Mask 3D",
        "help": "Descifrado, en .3ds o .cci, del cartucho europeo.",
        "formats": [{"type": "file", "extensions": ["3ds", "cci"]}]
      }
    ],
    "prepare": {
      "program": "forge/triaevum-forge.exe",
      "args": ["install", "--rom", "{input:game}"],
      "env": {"TRIAEVUM_FORGE_LANGUAGE": "es"},
      "done": ["{install}/Moonfall_Curse.exe", "{install}/data/active-title.json"],
      "min_free_gb": 2,
      "texts": {
        "/^\\[preflight\\].*/": "Comprobando el paquete y el espacio libre",
        "/^\\[extract\\].*/": "Leyendo tu copia",
        "/^\\[verify\\].*/": "Comprobando tu copia",
        "/^\\[(prepare|activate)\\].*/": "Instalando el juego preparado",
        "/^\\[(assets|topscreen|water|scene_lights|mods|ui_textures)\\].*/": "Preparando texturas, agua y luces",
        "/^\\[shaders\\].*/": "Preparando los shaders",
        "/^\\[interior-sun\\].*/": "Preparando las sombras de interiores",
        "/^\\[pipelines\\] Preparing GPU pipelines: (\\d+)\\/(\\d+).*/": "Preparando la tarjeta gráfica: $1 de $2",
        "/^\\[pipelines\\].*/": "Preparando la tarjeta gráfica",
        "/^\\[ready\\].*/": "Listo para jugar",
        "/^\"error\": \"(.+)\"$/": "Forge dice: $1",
        "/^\"[^\"]+\": .*$/": "",
        "/^(\"[^\"]*\"|-?\\d[\\d.eE+-]*|true|false|null),?$/": "",
        "/^[\\[\\]{}],?$/": ""
      },
      "wrong_input": [
        {
          "match": "(Esta entrada no se pudo leer como datos de juego descifrados|This input could not be read as decrypted game data)",
          "input": "game",
          "reason": "Ese fichero no se puede leer como un volcado descifrado. Elige tu copia descifrada, en .3ds o .cci (un .cia no vale)."
        },
        {
          "match": "(Esta revisión del juego no es compatible|This game revision is not supported|Este paquete no admite esta revisión de la ROM|This ROM revision is not supported by this package)",
          "input": "game",
          "reason": "Esa copia no es la que vale: solo sirve el cartucho europeo (CTR-P-AJRP), con el código de la versión 1.1.0. Las demás regiones no valen."
        }
      ],
      "exit_codes": {
        "1": "Forge no ha podido preparar el juego. Debajo está el motivo; TriAevumForge.exe lo explica con más detalle."
      }
    },
    "folders": {"data": "{install}/data"},
    "config": [{"id": "game", "format": "json", "file": "{install}/data/config/TriAevum.json"}],
    "settings": [
      {
        "id": "window",
        "label": "Ventana",
        "in": "game",
        "group": "Pantalla",
        "help": "En el juego, F11 cambia a pantalla completa.",
        "defaults": {"Graphics/Window/Mode": "Windowed"},
        "choices": [
          {"label": "En ventana", "set": {"Graphics/Window/Mode": "Windowed"}},
          {"label": "Sin bordes", "set": {"Graphics/Window/Mode": "Borderless"}},
          {"label": "Pantalla completa", "set": {"Graphics/Window/Mode": "ExclusiveFullscreen"}}
        ]
      },
      {
        "id": "framerate",
        "label": "Fotogramas",
        "in": "game",
        "group": "Pantalla",
        "help": "El juego va a 30 por dentro; lo demás es interpolado. Con 60 y la iluminación original hay parpadeos (#96).",
        "defaults": {"Graphics/FrameRate/Mode": "Interpolated2x"},
        "choices": [
          {"label": "30 (original)", "set": {"Graphics/FrameRate/Mode": "Original30"}},
          {"label": "60 interpolados", "set": {"Graphics/FrameRate/Mode": "Interpolated2x"}},
          {"label": "90 interpolados", "set": {"Graphics/FrameRate/Mode": "Interpolated3x"}},
          {"label": "Sin límite", "set": {"Graphics/FrameRate/Mode": "Uncapped"}}
        ]
      },
      {
        "id": "vsync",
        "label": "Sincronización vertical",
        "in": "game",
        "group": "Pantalla",
        "defaults": {"Graphics/Presentation/VSync": "true"},
        "choices": [
          {"label": "Sí", "set": {"Graphics/Presentation/VSync": "true"}},
          {"label": "No", "set": {"Graphics/Presentation/VSync": "false"}}
        ]
      },
      {
        "id": "ao",
        "label": "Oclusión ambiental",
        "in": "game",
        "group": "Gráficos",
        "defaults": {"Graphics/Effects/AO/Mode": "MXAO"},
        "choices": [
          {"label": "No", "set": {"Graphics/Effects/AO/Mode": "Off"}},
          {"label": "GTAO", "set": {"Graphics/Effects/AO/Mode": "GTAO"}},
          {"label": "CACAO", "set": {"Graphics/Effects/AO/Mode": "CACAO"}},
          {"label": "MXAO", "set": {"Graphics/Effects/AO/Mode": "MXAO"}}
        ]
      }
    ]
  }
}
```

Moonfall lleva cuatro ajustes de Echoes: ventana, fotogramas, sincronización vertical y oclusión ambiental. El runtime es el mismo, lee el mismo `TriAevum.json` y parte de los mismos valores (`kProductDefaultGraphicsPreset`, [R] `graphics_settings.h` L472, para los dos títulos). Le falta la carátula, porque [RLC] no la tiene.

## Prueba en una copia aislada

Hecha el 2026-12-10 con el launcher de estos cambios, en una copia aparte: su propio perfil, la nube apagada y la biblioteca en una carpeta de prueba.

- **Qué release elige cada una:**
  - con las releases de verdad, Echoes elige `v0.8.0-beta.2` y su zip, y Moonfall `moonfall-curse-v0.5.0-alpha.1` y el suyo;
  - «Versiones» de Echoes enseña solo las 14 de Echoes (dos, sin fichero), y la de Moonfall solo la suya;
  - en un Gitea falso, con una release de Moonfall más nueva que la de Echoes, cada entrada coge la suya, y Echoes no la ve como actualización. Ninguna de sus 19 peticiones llevó credenciales.
- **Qué versión del launcher las ve:** como 0.5.1, ni estas dos ni Savage Wind salen; como 0.5.2, sí, con su release.
- **Instalar:** el zip de verdad de Echoes (0 de 44 en VirusTotal) se instaló sin su carpeta de arriba, comprobado con el `digest` de GitHub: 1,2 GB, en «Falta preparar». No se ejecutó nada de él, y se borró después. El de Moonfall no se descargó: su índice ([ZM]) tiene la misma forma.
- **Preparar**, con un Forge falso que escribe como el de verdad: las etapas en stderr, la explicación en español y el resultado en JSON con sangría en stdout, y sale con 0 o 1.
  - Sin volcado, el launcher no lo lanza y marca el campo.
  - Con uno que no vale: código 1 y el campo marcado con el motivo de `wrong_input`. Debajo, las etapas en español, la explicación de Forge y «Forge dice: …». El JSON no se ve.
  - Con uno bueno: los textos en español, la barra con el «n de m» de `[pipelines]` y «Instalado». Forge recibe `install --rom <ruta>` y `TRIAEVUM_FORGE_LANGUAGE=es`, y arranca en la carpeta del juego.
  - Moonfall, con un `.cci`: igual. Con uno que no vale, sale su propio motivo (solo el cartucho europeo).
- **Ajustes:**
  - antes de preparar salen los valores por defecto;
  - «Sin bordes» crea `data/config/TriAevum.json` con solo `Graphics.Window.Mode`. Forge deja como está un fichero que ya existe ([R] `forge-native/src/product.rs` L290–305), y el juego completa lo que falte ([R] `graphics_settings_persistence.cpp`);
  - tras preparar, el `1.0` de `RenderScale` sale como «100 %», y «200 %» escribe `2`.
- **Capturas:** la portada, la ventana de preparar y la pestaña de ajustes.
- **Queda:** arrancar el juego de verdad, actualizar a una release nueva y llevar y traer las partidas de `data/savedata`. En la prueba no se ejecuta lo descargado.

## Qué hace ya el launcher y qué falta

**Ya hace:**

- instalar el zip (`unwrapRoot` quita la carpeta de arriba) y comprobar el `digest` de GitHub;
- preparar con un programa, sus argumentos y sus ficheros `done`;
- traducir las líneas con `texts` ([L] `build.ts` L310–345), y leer stdout y stderr;
- volver a preparar tras actualizar, con la misma copia (`prepareAfterUpdate`);
- escribir ajustes en JSON con claves anidadas por «/», donde `"true"` y los números se guardan como tales ([L] `config.ts` L99–123);
- copiar las partidas;
- separar dos juegos del mismo repositorio con `releaseTag` (desde el 2026-12-10; ver «Dos entradas del mismo repositorio»);
- desde el 2026-12-10, también:
  - dejar fuera de las versiones publicadas las entradas que necesitan una más nueva (`fromLauncher`);
  - traducir con `texts` la línea que se ve debajo de la barra, y no enseñar las que se traducen a «» ([L] `build.ts`);
  - leer como la misma opción un número escrito de otra manera: el `1.0` del fichero es la opción «1.0» ([L] `sameValue`, en `config.ts`).
- las dos entradas, desde la 0.5.2 del launcher (publicada el 2026-12-10);
- la carátula y el logo de Moonfall (2026-12-10). El proyecto no publica carátula y recomplauncher.com no tiene a Moonfall Curse: son las de DekUI (`mm3d-dekui`), otro proyecto de Majora's Mask 3D en esa web. Se eligió su carátula morada y no la oficial (la de ReMasked, `dekui-fork`) porque la oficial es casi igual que la de 2 Ship 2 Harkinian, que sale a su lado en la biblioteca. El fondo y el icono siguen siendo los del propio proyecto;
- los logros de los dos juegos, con la lista del launcher y lo que dicen las partidas (ver «Logros»).

**Falta:**

- **Media:** terminar la prueba con el juego de verdad: arrancarlo, actualizarlo y las partidas.
- **Media:** la barra de Forge. Solo avanza en `[pipelines]`; en las demás etapas no hay cifra. Haría falta que el proyecto imprimiera líneas `progress` o un `recomplauncher.json` (el issue #181 ya se lo pide).
- **Media:** actualizar sin la ROM. Forge sabe hacerlo con `refresh`. El launcher vuelve a lanzar `install` con la copia guardada: si esa copia ya no está, pide elegirla aunque no haría falta. Haría falta un paso de preparación propio para después de actualizar.
- **Media:** `findSums` no reconoce `SHA256SUMS_<nombre>.txt`. Hoy no afecta, porque GitHub da el `digest`.
- **Media:** la versión de las etiquetas `moonfall-curse-v…` se enseña entera.
- **Baja:** los estados guardados (de 23 a 78 MB cada uno), fuera de la nube. Y la carpeta vieja `data/savedata/crashes/`, fuera también (`saves_exclude`).
- **Baja:** los dos mods de GameBanana como mods del launcher, con su licencia y la descarga por acción del usuario.

## No comprobado

- Con el juego de verdad: arrancarlo, actualizarlo y las partidas (ver «Prueba en una copia aislada»).
- Qué hay exactamente en `forge/shader-corpus/portable.o3ps` y en las tablas de análisis, más allá de lo que dice el proyecto.
- Si `install` sobre una instalación ya preparada, tras sobrescribir el paquete, equivale a `refresh`.
- Si el `Echoes_of_Time.exe` viejo arranca con el paquete nuevo encima sin pasar por Forge. Forge lo ve como `update_available` y no lo cambia hasta `refresh`.
- Cuánto ocupa todo una vez preparado.
- La RAM, la CPU y si hace falta AVX2.
- Qué fichero de controles lee el runtime publicado. La guía de datos dice `oot3d_controls.json`; el código del runtime busca `controls.json` si no se le dice otro ([R] `triaevum_runtime_layout.cpp` L197–203). Copiar toda `data/config` cubre los dos.
- Si el menú del juego sigue llamando «Enhanced» a unos ajustes que se han cambiado desde fuera.
- En Moonfall: si su Forge descarga algo, sus valores por defecto, los nombres de sus ficheros de partida y si acepta la Rev 1 europea (#198 dice que no).

## Linux

Inspeccionado para Linux: 2026-12-18 (releases `v0.8.0-beta.2` y `moonfall-curse-v0.5.0-alpha.1`, las dos del 2026-11-12; código en [R] y [M]). En este apartado, las líneas de [L] son las del launcher del 2026-12-18. Vale para Echoes of Time y para Moonfall Curse; lo que cambia en Moonfall se dice en cada punto. De los AppImage solo se han mirado el nombre y el tamaño.

### Fichero

- Echoes: `TriAevum-v0.8.0-beta.2-Linux-x86_64.AppImage` (450.992.632 bytes) y un `.flatpak` (287.403.440). Moonfall: `Moonfall_Curse-v0.5.0-alpha.1-Linux-x86_64.AppImage` (491.461.112) y su `.flatpak` (302.174.960) (lista de ficheros de las dos releases).
- Con el `releaseTag` de cada entrada, el launcher elige solo el AppImage de su juego y descarta el Flatpak ([L] `src/main/platformcore.ts`, l. 82-92 y 125-146; probado con los nombres de las dos releases). No hace falta `linux.asset`.
- El proyecto cambió el Flatpak por un AppImage el 2026-09-14 ([R] `docs/TRIAEVUM_APPIMAGE.md`, l. 3-5). Lleva un runtime tipo 2 fijado por el autor (l. 87-97) y va firmado, como el zip ([NR] l. 83-84).

### Qué abre y preparación

- El AppImage es el único programa de la carpeta, y el launcher lo abre. Su `AppRun` ejecuta `TriAevumForge --play` con los argumentos que reciba ([R] `tools/triaevum_release/appimage/AppRun`, l. 25-31).
- `--play` solo acepta `--forge`. Con otra opción sale con «Usage» y el código 2 ([R] `forge-desktop/src/launch.rs`, l. 170-184): las opciones de arranque que el jugador ponga en el launcher lo rompen.
- Qué hace `--play` (l. 185-207; [R] `docs/TRIAEVUM_APPIMAGE.md`, l. 14-25 y 35-38):
  - sin juego preparado, o con `--forge`, abre Forge;
  - con un paquete nuevo (tras actualizar el AppImage), abre Forge, que ofrece «Actualizar» sin pedir la ROM;
  - si no, abre el juego (`Echoes_of_Time` o `Moonfall_Curse`, [M] `forge-catalog/src/platform.rs`, l. 25-32), espera a que se cierre y devuelve su código. El launcher lo sigue todo como un solo juego.
- El juego corre desde una copia fija en su carpeta de datos, que se renueva al cambiar el AppImage ([NR] l. 73-76).
- Preparación:
  - la del catálogo (`forge/triaevum-forge.exe install --rom`) es de Windows, y en Linux se quita ([L] `src/main/manifest.ts`, l. 61);
  - la hace Forge, en su ventana, la primera vez que se pulsa «Jugar»: pide el volcado (`.3ds` o `.cci`) y lo prepara ([R] `README.md`, l. 122-126). La barra es la de Forge, no la del launcher;
  - Forge con ventana descarga el paquete de interfaz HD (451 MB) si no se apaga en «Mejoras» (ver «Preparación»). En Linux lo guarda en `~/.local/share/TriAevum/data/downloads` ([R] `docs/TRIAEVUM_APPIMAGE.md`, l. 40-50);
  - Forge habla en el idioma que se elija en su página «Acerca de» o, si no, en el del sistema. `TRIAEVUM_FORGE_LANGUAGE` manda sobre el del sistema ([R] `forge-desktop/src/texts/mod.rs`, l. 915-926; `forge-desktop/src/app.rs`, l. 338-341 y 486-493). `start.env` lo pone en `es`, como la preparación de Windows.

### Partidas y carpeta de datos

- Con el AppImage, todo va a la carpeta de activación, `$XDG_DATA_HOME/TriAevum` o `~/.local/share/TriAevum`, y los datos a su `data/` ([R] `docs/TRIAEVUM_USER_DATA.md`, l. 13-31; `forge-core/src/layout.rs`, l. 92-106). No cambia con el nombre ni el sitio del AppImage ([R] `docs/TRIAEVUM_APPIMAGE.md`, l. 59-64).
- Moonfall Curse usa `TriAevum-MM3D` en vez de `TriAevum` ([M] `forge-catalog/src/title.rs`, l. 61, 79 y 102-105; su `layout.rs` es igual).
- `linux.saves`: la entrada 0 (`{install}/data/savedata`) va a `{local}/TriAevum/data/savedata`, y la 1 (`{install}/data/config`), a `{local}/TriAevum/data/config`. En Moonfall, con `TriAevum-MM3D`.
- Son las mismas carpetas y los mismos ficheros en Windows y en Linux ([R] `docs/TRIAEVUM_USER_DATA.md`, l. 38-53): las copias valen en los dos.
- Los datos del Flatpak viejo (`~/.var/app/io.github.coccofresco.TriAevum/...`) no se mueven solos (l. 27; [R] `docs/TRIAEVUM_APPIMAGE.md`, l. 68-73).
- Al desinstalar se quedan los datos: las partidas y lo que Forge saca de tu copia (solo `data/sources` son unos 484 MB; ver «Preparación»).

### Ajustes, mods y logros

- `TriAevum.json`, en `data/config` de esa carpeta ([R] `docs/TRIAEVUM_USER_DATA.md`, l. 46). Los ajustes del catálogo valen; `linux.manifest` cambia el fichero de `config` y las carpetas `data` y `mods` (l. 59). En Moonfall, solo `data`: su entrada no tiene carpeta de mods.
- Acción «Abrir Forge», con `--forge`, como la del menú de su icono ([R] `tools/triaevum_release/appimage/io.github.coccofresco.TriAevum.desktop`, l. 9-18). Hoy el launcher la quitaría en Linux (ver «Qué falta»).
- Logros: los del launcher, de las mismas partidas (ver «Logros»).

### Requisitos y problemas

- Linux x86-64 y una gráfica con Vulkan y controladores al día ([R] `README.md`, l. 84-86). Probado en un PC con AMD (Mesa RADV); las betas anteriores, con NVIDIA (l. 119-120).
- glibc: la alpha.2c pedía la 2.38, y el candidato de septiembre se quedó en ese techo ([R] `docs/TRIAEVUM_APPIMAGE.md`, l. 99-101 y 169-172). Ubuntu 22.04 (2.35) y Debian 12 (2.36) seguramente no valen. Para la beta.2 no está escrito.
- `libstdc++`: `AppRun` usa la que trae solo si la del sistema es más vieja ([R] `AppRun`, l. 8-24).
- Sin FUSE: `--appimage-extract-and-run` ([R] `README.md`, l. 125). El launcher lo abre así si no puede montarlo: sin `/dev/fuse`, sin un `fusermount` o `fusermount3` con setuid o, con el runtime antiguo, sin libfuse2 ([L] `appImageMounts`, `src/main/platform.ts`). Son de 430 a 470 MB que se descomprimen en cada arranque.
- Steam Deck: se prepara en el modo escritorio, y luego el AppImage se añade a Steam, sin Proton y con la plantilla «Gamepad with Mouse Trackpad» para manejar Forge ([R] `README.md`, l. 131-134; `docs/TRIAEVUM_APPIMAGE.md`, l. 9-38). El autor no lo ha probado en una Deck.
- Proton: no hace falta, y el proyecto pide no forzarlo con el AppImage ([R] `docs/TRIAEVUM_APPIMAGE.md`, l. 14-17). El zip de Windows se probó con Proton en NVIDIA ([NR] l. 135-136; [NM] l. 92).
- Issues abiertos de Linux ([I], 2026-12-18):
  - #79 y #133: el sonido en la Deck. Las notas de Moonfall dicen que lo arreglan ([NM] l. 67-69);
  - #187, con su PR #188: en la Deck no ve el mando virtual de Steam Input;
  - #72, #141 y #174: gráficas Intel con Mesa (ANV): sin memoria, texturas rotas o cuelgues;
  - #136 y #111: la ventana de Forge no cabe en pantallas pequeñas; con la escala al 100 %, sí;
  - #147: en Wayland con Hyprland, el selector de ficheros falla por variables de Qt;
  - #36 (ARM64) y #29 (Flatpak), peticiones;
  - #66, #86 y #61 siguen abiertos, pero el autor dice que están arreglados (#66, en la beta.1b).

### Qué hace ya el launcher en Linux y qué falta

- Ya: con `releaseTag`, elige el AppImage de cada juego, lo instala y lo abre. Forge prepara la primera vez, y el launcher sigue a Forge y al juego como un solo proceso.
- Hecho (2026-12-19): la entrada `linux` de las dos (partidas, carpetas, ajustes e idioma de Forge).
- Hecho (2026-12-19), en el launcher: las acciones con `run` y sin programa ya no se quitan en Linux, que se abren con el de jugar, así que sale «Abrir Forge»; y un AppImage con el runtime nuevo se monta si hay un `fusermount` o `fusermount3` con setuid, sin descomprimirlo en cada arranque.
- Falta, prioridad baja:
  - avisar al desinstalar de que quedan los datos de `~/.local/share/TriAevum` (o `TriAevum-MM3D`);
  - avisar de que las opciones de arranque rompen `--play`.
- Sin probar en un Linux de verdad.

## Fuentes

- [R] TriAevum en `v0.8.0-beta.2` (`fffaba0b`):
  - `README.md`, `LICENSE_SCOPE.md`;
  - en `docs/`: `TRIAEVUM_PRECOMPILED_RELEASE.md`, `TRIAEVUM_TOPSCREEN_INSTALLATION.md`, `TRIAEVUM_USER_DATA.md`, `USER_GUIDE.md`, `TRIAEVUM_SUPPORTED_ROM.md`, `TRIAEVUM_CATALOGUE_ROM_INPUTS.md`, `TRIAEVUM_CONTENT_FAMILY_IMPORT.md`, `TRIAEVUM_CIA_INPUT_AUDIT.md`, `TRIAEVUM_ROM_INPUT_ADAPTER.md`, `TRIAEVUM_NATIVE_SAVE_VERIFICATION.md`, `TRIAEVUM_SAVESTATES.md`, `TRIAEVUM_UPDATE_SIGNING.md`, `OOT3D_F1_SETTINGS_AUDIT.md`, `releases/v0.8.0-beta.2.md` y `releases/v0.8.0-beta.2-qualification.md`;
  - `tools/triaevum_release/supported_revisions.json`;
  - en `tools/triaevum_forge/crates/`: `forge-cli/src/main.rs`; de `forge-core/src/`, `install.rs`, `publish.rs`, `preflight.rs`, `state.rs`, `refresh.rs`, `enhancements.rs` y `jobs.rs`; `forge-catalog/src/platform.rs`; `forge-native/src/product.rs`; de `forge-mods/src/`, `catalog.rs`, `ui_pack.rs` y `romfs_mods.rs`; de `forge-desktop/src/`, `app.rs`, `install.rs`, `texts/en.rs` y `texts/es.rs`;
  - en `tools/oot3d/native_game_runtime/`: `triaevum_product_info.cpp` y `triaevum_runtime_layout.cpp`;
  - en `runtime/three_ds_recomp/`: `include/fast/extension/graphics_settings.h`, y en `src/fast/extension/`, `graphics_settings.cpp` y `graphics_settings_persistence.cpp`;
  - `titles/oot3d/product.json` y `titles/mm3d/product.json`.
- [M] en `moonfall-curse-v0.5.0-alpha.1` (`e54358f4`): `docs/MOONFALL_CURSE.md`.
- [Z] y [ZM]: el índice de `TriAevum-v0.8.0-beta.2-Windows-x64.zip` y de `Moonfall_Curse-v0.5.0-alpha.1-Windows-x64.zip`, y su `recipes/precompiled-titles.json`.
- [NR] y [NM]: las notas de las releases `v0.8.0-beta.2` y `moonfall-curse-v0.5.0-alpha.1`.
- [I]: los 170 issues abiertos y la búsqueda de antivirus del 2026-12-10.
- [L]: `src/main/releases.ts`, `assetpick.ts`, `checksums.ts`, `util.ts`, `config.ts`, `build.ts` y `launcher.ts`, y `src/shared/catalog.ts`.
- [RLC]: la entrada `triaevum` del catálogo público de recomplauncher.com.
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs coccofresco/TriAevum --linux` y la lista de ficheros de las dos releases, sin descargar ningún AppImage;
  - [R]: `README.md`, `docs/TRIAEVUM_APPIMAGE.md`, `docs/TRIAEVUM_USER_DATA.md`, `docs/TRIAEVUM_LINUX_FORGE.md`, `tools/triaevum_release/appimage/AppRun`, `io.github.coccofresco.TriAevum.desktop` y `package.py`; en `tools/triaevum_forge/crates/`, `forge-desktop/src/launch.rs`, `app.rs` y `texts/mod.rs`, y `forge-core/src/layout.rs`;
  - [M]: `forge-catalog/src/title.rs` y `platform.rs`, `forge-core/src/layout.rs` y `titles/mm3d/linux/appimage/io.github.coccofresco.TriAevum.MM3D.desktop`;
  - [NR] y [NM]: las notas de las dos releases;
  - [I]: #79, #133, #187, #188, #72, #141, #174, #136, #111, #147, #36, #29, #66, #86 y #61;
  - [L]: `src/main/platformcore.ts` (`pickLinuxAsset`), `installer.ts`, `manifest.ts` (`gameManifest`), `manifestmerge.ts`, `launcher.ts`, `platform.ts` y `saves.ts`.
