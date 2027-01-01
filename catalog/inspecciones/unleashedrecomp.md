# Sonic Unleashed · Unleashed Recompiled

> **Aviso de antivirus (2026-12-09).** Windows Defender detectaba como troyano el zip de la v1.0.2 (#1166). El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: hedge-dev/UnleashedRecomp · Licencia: GPL-3.0 · Inspeccionado: 2026-12-05
- Última release: v1.0.3 (2025-04-03) · Fichero de Windows: `UnleashedRecomp-Windows.zip` (53,4 MB; GitHub no da sha256 para este asset) · `asset`: `^UnleashedRecomp-Windows\.zip$`
- Manifiesto (`recomplauncher.json`): no.
- Las 4 releases (de v1.0.0 a v1.0.3) usan el mismo nombre de fichero, y la heurística ya lo elige porque descarta `UnleashedRecomp-Flatpak.zip`.
- Fuentes abreviadas: **[U]** hedge-dev/UnleashedRecomp en `v1.0.3`, bajo `UnleashedRecomp/` salvo que se diga otra cosa; **[X]** hedge-dev/XenonRecomp (`main`), `XenonUtils/`; **[H8]** hedge-dev/HedgeModManager (HMM 8); **[L]** este launcher. «L…» son líneas.
- La rama `main` lleva 14 commits más que v1.0.3 (macOS, ARM64, Flatpak y arreglos), sin cambios en las rutas de Windows.

## Qué pone el jugador

- **Su copia de Xbox 360, versión US o EU, volcada desde su consola.** No valen la japonesa ni la de PS3 ([U] `README.md` L410–416).
- **Actualización (title update), obligatoria.** Es el fichero `TU_19KA20I…` de `/Content/Cache/` del disco duro de la consola. Por dentro trae `default.xexp` y una carpeta `work` (`docs/DUMPING-en.md` L60–67).
- **El disco y la actualización deben ser de la misma región** (`README.md` L309).
- **DLC (Adventure Packs), opcionales:** Apotos & Shamar, Chun-nan, Empire City & Adabat, Holoska, Mazuri y Spagonia. Añaden iluminación de alta calidad a todo el juego (`README.md` L60–61; `install/installer.cpp` L21–26).
- **Qué acepta el asistente** (`install/installer.cpp` L52–60):
  - contenedores XContent, reconocidos por la cabecera (`CON `, `LIVE` o `PIRS`) y no por la extensión. Pueden ser STFS o SVOD; un SVOD necesita su carpeta `<fichero>.data` al lado (`install/xcontent_file_system.cpp` L21–23 y L283–351);
  - imágenes `.iso`, con esa extensión y la firma `MICROSOFT*XBOX*MEDIA` en P + 0x10000, con P = 0, 0xFB20, 0x20600, 0x2080000 o 0xFD90000 (`install/iso_file_system.cpp` L30–46);
  - una carpeta con los ficheros ya extraídos.
  - «Add Files» es para contenedores e imágenes; «Add Folder» es para carpetas sueltas y no busca dentro (`README.md` L81–83 y L307).
- **Espacio y requisitos.** 6 GiB sin DLC y 10 GiB con DLC. CPU con AVX y GPU con Direct3D 12.0 (Shader Model 6) o Vulkan 1.2 (`README.md` L30–46).

## Preparación

- **Asistente propio.** Se abre al arrancar si falta alguno de estos ficheros: `game\default.xex`, `update\default.xexp` o `patched\default.xex` (`install/installer.cpp` L315–323; `main.cpp` L324–336).
  - Páginas: idioma, introducción, juego y actualización, DLC, espacio, instalación y resultado (`ui/installer_wizard.cpp` L128 y L354–360).
  - Usa selectores NFD de varios ficheros o carpetas (L1089–1116). Arrastrar y soltar: no encontrado.
  - **No hay argumento para pasarle las rutas**, así que el launcher no puede automatizarlo.
- **Qué deja en la carpeta de instalación** (`install/installer.cpp` L18–31 y L576–731):
  - `game\` (disco), `update\` (actualización, con `default.xexp`) y `dlc\<Pack>\` (un `DLC.xml` por pack);
  - `patched\default.xex`, el XEX ya parcheado con la actualización.
  - Comprueba cada fichero con XXH3 (L100–156).
- **Argumentos** (`main.cpp` L216–235):

  | Argumento | Efecto |
  |---|---|
  | `--install` | fuerza el asistente completo |
  | `--install-dlc` | abre solo la parte de DLC. «Install» en el menú de título reinicia el juego con este argumento (`patches/CTitleStateMenu_patches.cpp` L25–37) |
  | `--install-check` | comprueba la integridad con consola y mensaje, y sale con el código de abajo (L240–290) |
  | `--use-cwd` | no cambia el directorio de trabajo; sin él, el juego se coloca en la carpeta del exe |
  | `--graphics-api-retry` · `--sdl-video-driver <x>` | uso interno tras un fallo de D3D12 · solo para Linux |

- **Códigos de `--install-check`** (`install/installer.h` L22–38): 0 Success, 1 Cancelled, 2 VirtualFileSystemFailed, 3 DirectoryCreationFailed, 4 FileMissing, 5 FileReadFailed, 6 FileHashFailed, 7 FileCreationFailed, 8 FileWriteFailed, 9 ValidationFileMissing, 10 DLCParsingFailed, 11 PatchProcessFailed, 12 PatchReplacementFailed y 13 UnknownDLCType.
- **Salidas en un arranque normal.**
  - Sale con **1**, tras un mensaje, si: no puede reservar memoria (L65), falta `D3D12\D3D12Core.dll`, `dxcompiler.dll` o `dxil.dll` (L36–38 y L293–301), la CPU no tiene AVX (L177–186) o falla el vídeo (L329–331 y L352–354).
  - Sale con **0** al cerrar el asistente (L334–336) o al salir del juego (`app.cpp` L20–29).
- **Contenido del zip** según la CI (el zip publicado no se ha abierto): `UnleashedRecomp.exe`, `dxcompiler.dll`, `dxil.dll` y `D3D12\D3D12Core.dll` (`.github/workflows/validate.yml` L138–152).
  - El launcher actualiza encima con `moveOver`, así que `game\`, `update\`, `dlc\` y `patched\` sobreviven.

## Partidas

- **Carpeta de usuario (`<user>`).** `%APPDATA%\UnleashedRecomp\`, es decir, FOLDERID_RoamingAppData + `UnleashedRecomp` (`user/paths.h` L5; `user/paths.cpp` L12–24).
- **Modo portátil.** Basta un `portable.txt` **junto al exe** (no en el directorio de trabajo) y `<user>` pasa a ser la carpeta del exe (`paths.cpp` L4–15; `README.md` L363).
- **Ficheros en `<user>\save\`** (`user/paths.h` L22–38; `user/persistent_data.h`):
  - `SYS-DATA`: la partida del juego original. Formato no documentado en el repo (no encontrado);
  - `ACH-DATA`: los logros (ver Logros);
  - `EXT-DATA`: `"EXT "`, versión 1, un uint64 reservado y 6 bool de DLC.
- **Redirección por mods** (`mod/mod_loader.cpp` L110–118 y L200–213):
  - con `EnableSaveFileRedirection` en `cpkredir.ini`, la partida va a `<SaveFileFallback>\SYS-DATA`, o a `<user>\mlsave\SYS-DATA` si ese campo está vacío;
  - un mod HMM con `SaveFile` la manda a `<carpeta del mod>\<SaveFile>\SYS-DATA`, y gana el primero;
  - `ACH-DATA` y `EXT-DATA` siguen a la carpeta redirigida y, al leer, caen a `save\` si no existen (`user/achievement_manager.cpp` L112–123; `user/persistent_storage_manager.cpp` L41–46).
- **Copiar** `save`, `mlsave` y `config.toml`. Nunca `game`, `update`, `dlc` ni `patched`: son de 6 a 10 GiB y se rehacen con el asistente.
- **Compartidas con Android** (`crossSave` de `unleashed-android`): solo `save` del modo normal (posición 0), con sus logros y extras. No pasan `mlsave`, los ajustes ni la partida del modo portátil (posición 3), que no tiene pareja en el móvil.
  - Como `config.toml` cambia al salir del juego, el PC puede subir copias nuevas sin haber avanzado, y el móvil las ve como un cambio en la nube. Detalle en [android/unleashed-android.md](android/unleashed-android.md).

## Ajustes

- **Fichero.** `<user>\config.toml`, leído con toml++. Si no existe, se crea con los valores por defecto; si está mal escrito, se usan los valores por defecto (`user/config.cpp` L747–829).
- **El juego lo reescribe entero** al salir y cuando cambia `[Update] LastChecked` (`config.cpp` L831–870; `app.cpp` L20–29; `main.cpp` L306–316).
  - Usa líneas `Nombre = valor`, con los enumerados y textos entre comillas.
  - Pierde comentarios y claves desconocidas, y **nunca escribe las ocultas `[Codes]`** (L845).

| Clave | Por defecto | Valores |
|---|---|---|
| `System/Language` | `"English"` | `English`, `Japanese`, `German`, `French`, `Spanish`, `Italian` (pide reiniciar) |
| `System/VoiceLanguage` | `"English"` | `English`, `Japanese` |
| `System/Subtitles`, `Hints`, `ControlTutorial`, `AchievementNotifications` | `true` | booleano |
| `System/TimeOfDayTransition` · `ShowConsole` | `"Xbox"` · `false` | `Xbox`, `PlayStation` · booleano fuera del menú |
| `Input/HorizontalCamera`, `VerticalCamera` | `"Normal"` | `Normal`, `Reverse` |
| `Input/Vibration` · `AllowBackgroundInput` | `true` · `false` | booleano |
| `Input/ControllerIcons` | `"Auto"` | `Auto`, `Xbox`, `PlayStation` |
| `Audio/MasterVolume`, `MusicVolume`, `EffectsVolume` | 1.0 | de 0,0 a 1,0 (`ui/options_menu.cpp` L754–756 y L1248–1250) |
| `Audio/ChannelConfiguration` | `"Stereo"` | `Stereo`, `Surround` (pide reiniciar, como el idioma: `ui/options_menu.cpp` L1792) |
| `Audio/MusicAttenuation` · `BattleTheme` | `false` · `true` | booleano |
| `Video/GraphicsDevice` · `GraphicsAPI` | `""` · `"Auto"` | nombre del adaptador · `Auto`, `D3D12`, `Vulkan`; los dos fuera del menú |
| `Video/WindowX`, `WindowY` · `WindowWidth`, `WindowHeight` · `WindowState` | centrada · 1280×720 · `"Normal"` | `WindowState`: `Normal`, `Maximised`/`Maximized`; todos fuera del menú |
| `Video/WindowSize` · `Monitor` | -1 · 0 | índice de modo de pantalla · índice de monitor |
| `Video/AspectRatio` | `"Auto"` | `Auto`, `"16:9"`, `"4:3"`, `"Original 4:3"` |
| `Video/ResolutionScale` | 1.0 | de 0,25 a 2,0 |
| `Video/Fullscreen` · `VSync` · `XboxColorCorrection` | `true` · `true` · `false` | booleano |
| `Video/TripleBuffering` | `"Auto"` | `Auto`, `On`, `Off`; fuera del menú |
| `Video/FPS` | 60 | de 15 a 240; 241 o más es sin límite (`user/config.h` L98–99) |
| `Video/ShowFPS` · `MaxFrameLatency` · `AnisotropicFiltering` | `false` · 2 · 16 | fuera del menú |
| `Video/Brightness` | 0.5 | de 0,0 a 1,0 |
| `Video/AntiAliasing` · `TransparencyAntiAliasing` | `"4x MSAA"` · `true` | `None`, `"2x MSAA"`, `"4x MSAA"`, `"8x MSAA"` · booleano |
| `Video/ShadowResolution` | `"4096"` | `Original`, `"512"`, `"1024"`, `"2048"`, `"4096"`, `"8192"` |
| `Video/GITextureFiltering` | `"Bicubic"` | `Bilinear`, `Bicubic` |
| `Video/DepthOfFieldQuality` | `"Auto"` | `Auto`, `Low`, `Medium`, `High`, `Ultra`; fuera del menú |
| `Video/MotionBlur` | `"Original"` | `Off`, `Original`, `Enhanced` |
| `Video/CutsceneAspectRatio` · `UIAlignmentMode` | `"Original"` · `"Edge"` | `Original`, `Unlocked` · `Edge`, `Centre`/`Center` |

(`user/config_def.h` y las listas de valores en `config.cpp` L11–386.)

- **`[Bindings]`.** Fuera del menú. Las 20 teclas usan los nombres de SDL de `config.cpp` L40–290, como `"S"`, `"RETURN"`, `"UP"`, `"LEFT SHIFT"` o `"???"` (sin tecla). Valores por defecto (`config_def.h` L19–38):
  - `Key_A` `S`, `Key_B` `D`, `Key_X` `A`, `Key_Y` `W`, `Key_Start` `RETURN`, `Key_Back` `BACKSPACE`;
  - `Key_LeftTrigger` `1`, `Key_RightTrigger` `3`, `Key_LeftBumper` `Q`, `Key_RightBumper` `E`;
  - `Key_LeftStick{Up,Down,Left,Right}` en las flechas; `Key_DPad*` y `Key_RightStick*` sin tecla.
- **`[Codes]`.** Hay 20 booleanos ocultos (`config_def.h` L78–97): `AllowCancellingUnleash`, `DisableAutoSaveWarning`, `DisableBoostFilter`, `DisableDLCIcon`, `DisableDPadMovement`, `DisableDWMRoundedCorners`, `DisableLowResolutionFontOnCustomUI`, `EnableEventCollisionDebugView`, `EnableGIMipLevelDebugView`, `EnableObjectCollisionDebugView`, `EnableStageCollisionDebugView`, `FixEggmanlandUsingEventGalleryTransition`, `FixUnleashOutOfControlDrain`, `HomingAttackOnJump`, `HUDToggleKey`, `SaveScoreAtCheckpoints`, `SkipIntroLogos`, `UseAlternateTitle`, `UseArrowsForTimeOfDayTransition` y `UseOfficialTitleOnTitleBar`.
  - El juego los lee de `config.toml` pero no los vuelve a escribir. La vía que dura es `ModsDB.ini` `[Codes]`, como hace HMM (`mod/mod_loader.cpp` L220–252).
  - Nombre, categoría, autor y descripción de cada uno: `UnleashedRecompiled.hmm` de hedge-dev/HMMCodes (rama `build`), con líneas `Patch "<nombre>" id "<Id>" in "<categoría>" by "<autor>" does "<descripción>"`.

## Mods

- **Cargador integrado** (`mod/mod_loader.cpp` L94–252). Lee primero `<user>\cpkredir.ini` (normalmente `%APPDATA%\UnleashedRecomp\`) y, si no existe, `<install>\cpkredir.ini`.
  - **`[CPKREDIR]`:** `Enabled` (por defecto, sí), `EnableSaveFileRedirection`, `SaveFileFallback`, `LogType` (`console` abre la consola) y `ModsDbIni`, que es la ruta de `ModsDB.ini` y es obligatoria.
  - **`ModsDB.ini`:** `[Main] ActiveModCount=N`, `ActiveMod0…=<id>` y `[Mods] <id>=<ruta a mod.ini>`. `ActiveMod0` tiene la máxima prioridad y, por cada fichero, gana el primer mod que lo trae. Además, `[Codes] CodeCount` y `Code0…`.
  - **`mod.ini` HMM:** `[Main] IncludeDirCount`, `IncludeDir0="."` (relativa a la carpeta del mod) y `SaveFile`. HMM además lee `[Main] ID` y `[Desc] Title`, `Version`, `Author` y `Description` ([H8] `ModGeneric.cs` L44–96).
  - **`mod.ini` UMM** (`[Details]` o `[Filesystem]`): `Merge` (solo para `.ar` y `.arl`, L68–75), `Read-only` y `Save`.
  - **Formato INI:** comentarios con `;`, comillas opcionales, y un booleano es verdadero si empieza por `t`, `y` o `1` (`mod/ini_file.inl`).
- **Qué trae un mod.** Ficheros que sustituyen a los de la raíz de `game\`, `update\` o `dlc\`, como `Sonic.ar.00` o `Sonic.arl`. Los archivos con prefijo `+` se añaden en vez de sustituir, y hay carpeta `work` (wiki de HMM, Basic-Mod-File-Structure).
  - No hay mods de código en v1.0.3: `DLLFile` y `CodeFile` se ignoran.
  - Los mods que cambian `default.xex` o los shaders no funcionan (`README.md` L215–220).
- **Compatibilidad con HMM 8.** Encuentra el juego por `HKCU\Software\UnleashedRecomp` `ExecutableFilePath`, que el juego escribe en cada arranque (`user/registry.cpp`; `app.cpp` L40; `os/win32/registry_win32.inl` L3).
  - Usa `<carpeta del exe>\cpkredir.ini` y `<carpeta del exe>\mods\ModsDB.ini` ([H8] `ModdableGameLocator.cs` L128–139; `ModdableGameGeneric.cs` L80–110).
  - Escribe `ManifestVersion=1.1` y `ReverseLoadOrder=0`, y regenera los id como GUID en cada guardado, con todos los mods, activos o no, en `[Mods]` ([H8] `ModDatabaseGeneric.cs` L38–87).
- **GameBanana.**
  - Juego **21975** «Unleashed Recompiled» (UR), con 638 mods el 2026-12-05.
  - Categorías raíz: Skins 35453, Other/Misc 35433, Stages 35437, UI 35441, Effects 35444, Cutscenes/FMV 35443, Physics 35446, Enemies 35445, Overhauls & Extensions 35442, Objects 35759, Animations 36087, Translation 40841 y Textures 35590.
  - HMM también asocia el **6559**, «Sonic Unleashed (X360/PS3)» ([H8] `GameBananaAPI.cs` L17–18). Ese juego tiene mods de PS3 y una categoría XEX/EBoot (16905) que aquí no funcionan.

  | Para qué | Llamada (apiv11, sin autenticación) |
  |---|---|
  | Lista | `GET https://gamebanana.com/apiv11/Mod/Index?_nPage=1&_nPerpage=50&_aFilters[Generic_Game]=21975&_sSort=Generic_MostDownloaded` (o `Generic_Newest`, `Generic_MostLiked`, `Generic_LatestUpdated`; `&_aFilters[Generic_Category]=<id>`; como mucho 50 por página; sin recuento de descargas) |
  | Ficha | `GET https://gamebanana.com/apiv11/Mod/<id>/ProfilePage`, con `_nDownloadCount`, `_sText`, `_sLicense`, `_bIsObsolete` y `_aFiles[]` |
  | Fichero | `GET https://gamebanana.com/apiv11/File/<fileId>` (`_aArchiveFileTree`) y `…/File/<fileId>/RawFileList` (lista en texto) |
  | Búsqueda | `GET https://gamebanana.com/apiv11/Util/Search/Results?_sModelName=Mod&_sOrder=best_match&_idGameRow=21975&_sSearchString=<q>&_nPage=1` |
  | Juego | `GET https://gamebanana.com/apiv11/Game/21975/ProfilePage` (`_aModRootCategories`) |

  - Cada elemento de `_aFiles[]` trae `_idRow`, `_sFile`, `_nFilesize`, `_sDownloadUrl` (`https://gamebanana.com/dl/<fileId>`), `_sMd5Checksum`, `_sAnalysisState`, `_sAnalysisResult`, `_sAvState`, `_sAvResult`, `_bIsArchived` y `_aModManagerIntegrations[]`.
  - El enlace de HMM tiene la forma `hedgemmswa:https://gamebanana.com/mmdl/<fileId>,Mod,<modId>`.
  - En los 20 mods más nuevos, todos los ficheros salían `done`/`ok`/`done`/`clean`. Formatos: 12 zip, 5 rar y 3 7z.
  - El launcher no puede abrir RAR: `extractArchive` solo acepta `.zip` y `.7z` (`src/main/archive.ts` L92–96), y el `7za.exe` de 7zip-bin 5.2.0 no lo trae (`7za i`).

## Logros

- **Hay 50** con id 24–29, 31–54 y 64–83 (`user/achievement_manager.cpp` L71–83). Avisos en partida (`AchievementNotifications`) y un menú propio. No sirven para Steam ni RetroAchievements (`README.md` L98–103).
- **Fichero `ACH-DATA`.** Son 816 B en little-endian, en `GetSavePath(true)` (normalmente `<user>\save\`) (`user/achievement_data.h` L5–31; `achievement_manager.h` L21–23):

  | Offset | Campo |
  |---|---|
  | 0 | `"ACH "` (4 bytes) |
  | 4 | uint32 versión. Vale 1 y se acepta si es ≤ 1 |
  | 8 | uint32 suma: XOR de los 800 bytes de registros, un valor de 0 a 255 (`achievement_data.cpp`) |
  | 12 | uint32 reservado |
  | 16 + 16·i | 50 registros empaquetados: uint16 id (0 = libre; se rellenan en orden), int64 `time_t` (segundos Unix UTC al desbloquear) y 3 uint16 reservados |

  - Si el tamaño, la firma, la versión o la suma fallan, esa sesión no guarda logros (L108–215).
  - Se guarda cuando sale el icono de guardado, junto con `EXT-DATA` (`patches/resident_patches.cpp` L106–110).
  - Empezar una partida nueva encima de otra los borra todos (`patches/CTitleStateMenu_patches.cpp` L70–78).
- **Nombres, descripciones, iconos y puntos.** Están en el XDBF de `<install>\patched\default.xex`. El juego no usa otra fuente (`main.cpp` L118–165). Todo va en big-endian:
  1. Cabecera XEX2: `headerSize` en +8, `securityOffset` en +16 y `headerCount` en +20. Después vienen pares `(clave, valor)` de uint32; con las claves `0x2FF` y `0x3FF`, el valor es un offset en el fichero ([X] `xex.h` L76–94 y L240–264).
  2. `0x3FF` (formato): uint32 tamaño, uint16 cifrado y uint16 compresión (0 = ninguna; 1 = básica, en bloques `(dataSize, zeroSize)`). `loadAddress` está en `securityOffset` + 0x110.
  3. `0x2FF`: `Xex2ResourceInfo` es uint32 tamaño, id[8], uint32 VA y uint32 tamaño de datos (`xex.h` L232–238). Sin compresión, el offset es `headerSize + (VA − loadAddress)`; con compresión básica hay que recorrer los bloques.
  4. XDBF (`xdbf.h`): una cabecera de 6 uint32 (`XDBF`, versión, longitud de la tabla, número de entradas, longitud y número de huecos). Le siguen entradas de 18 B (uint16 espacio, uint64 id, uint32 offset y uint32 longitud) y huecos de 8 B. El contenido empieza en `24 + 18·EntryCount + 8·FreeSpaceTableLength` (`xdbf_wrapper.cpp` L11–28).
  5. Logros: espacio 1, id `0x58414348` («XACH»). Una cabecera de 14 B y entradas de 36 B: uint16 id, nombre, descripción desbloqueado y descripción bloqueado; uint32 imagen; uint16 puntos; 2 B, uint32 flags y 16 B.
  6. Textos: espacio 3, id = idioma (1 inglés, 2 japonés, 3 alemán, 4 francés, **5 español**, 6 italiano). Una cabecera de 14 B y entradas de uint16 id, uint16 longitud y UTF-8. Iconos: espacio 2, id = el `ImageID`, en PNG.
  - No usar listas públicas: Koriebonx98/Games.Database numera del 1 al 50 y no tiene licencia.
- **El launcher los enseña:** lee `ACH-DATA`, y la lista, los textos en español, los iconos y los puntos del `patched\default.xex` del jugador ([L] `src/main/xdbf.ts`). No sale nada de fuera de su copia.
  - Sin el juego instalado con sus datos no hay pestaña.
  - El juego los borra todos al empezar una partida nueva encima de otra. El launcher conserva los que ya había visto, con su fecha.
  - Comprobado con un `default.xex` y un `ACH-DATA` hechos a mano (`tests/logros.mjs`), no con los de verdad.

## Extras

- **Registro de Windows:** `HKCU\Software\UnleashedRecomp`, valor `ExecutableFilePath`, escrito en cada arranque. Es como HMM encuentra el juego.
- **Actualizaciones.** Cada 6 h consulta `https://api.github.com/repos/hedge-dev/UnleashedRecomp/releases/latest` y guarda `LastChecked` (`main.cpp` L306–316; `install/update_checker.cpp` L18–19). Cómo lo muestra: no verificado.
- **Se reinicia solo** tras un fallo de D3D12 (`--graphics-api-retry`, `gpu/video.cpp` L1786–1787), en opciones que piden reinicio (`CTitleStateMenu_patches.cpp` L88) y con «Install» del título. `waitForGameToClose` ([L]) ya lo cubre.
- **`GraphicsAPI` `Auto`** manda a Vulkan las GPU Intel y las AMD con drivers anteriores a 31.0.24002.92 (`video.cpp` L1720–1745).
- **Mensajes del juego.** Solo en consola (`ShowConsole` o `LogType=console`); no hay fichero de log (`os/win32/logger_win32.cpp`).

## Qué debe hacer el launcher

1. **Completar la entrada del catálogo:**
   ```json
   "requires": "Tu Sonic Unleashed de Xbox 360 (US o EU; no la japonesa ni la de PS3) volcado de tu consola: el juego (ISO, contenedor o carpeta), la actualización TU_19KA20I… y, si los tienes, los Adventure Packs. 6 GiB libres (10 GiB con DLC).",
   "asset": "^UnleashedRecomp-Windows\\.zip$",
   "exe": ["UnleashedRecomp.exe"],
   "saves": ["{config}/UnleashedRecomp/save", "{config}/UnleashedRecomp/mlsave", "{config}/UnleashedRecomp/config.toml", "{install}/save", "{install}/mlsave", "{install}/config.toml"]
   ```
   - Las tres últimas rutas son del modo portátil. Las partidas que un mod guarda en su propia carpeta (`SaveFile`) no quedan cubiertas.
2. **Estado de la instalación y asistente.**
   - Mostrar «Faltan los datos del juego» mientras no estén los tres ficheros, y listar los DLC presentes mirando `dlc\<Pack>\DLC.xml`.
   - Antes de jugar, explicar qué ficheros pide el asistente.
   - Botones «Añadir DLC» (`--install-dlc`), «Reinstalar datos» (`--install`) y «Comprobar archivos» (`--install-check`), con los textos de los códigos 0–13.
   - Avisar de que desinstalar borra también los 6–10 GiB de datos.
   - `exit_codes`: `"1"`, explicando que falta AVX, faltan DLL, falta memoria o falla la GPU.
3. **Pestaña Logros.** Hecha (ver «Logros»).
   - Leer `ACH-DATA` de `save\` (y de la carpeta redirigida si existe), validando firma, tamaño y suma.
   - Sacar nombre, descripciones, icono PNG y puntos del XDBF de `patched\default.xex`, en español (idioma 5) y con el inglés si falta.
   - Guardar un histórico propio, porque una partida nueva los borra.
4. **Pestaña Mods con GameBanana 21975.**
   - Instalar solo ficheros con `_sAvResult=clean`, `_sAnalysisResult=ok` y sin `_bIsArchived`, en zip, 7z o rar, y comprobar el MD5.
   - Usar `RawFileList` para encontrar cada `mod.ini`. Si un archivo trae varios, son variantes: que elija el jugador.
   - Copiar a `<install>\mods\<nombre>\`.
   - Escribir `<install>\mods\ModsDB.ini` y `<install>\cpkredir.ini` (`Enabled=1`, `ModsDbIni=<ruta absoluta>`), salvo que exista `%APPDATA%\UnleashedRecomp\cpkredir.ini`: ese manda y hay que editar su `ModsDbIni`.
   - El orden de la lista es el de `ActiveMod0…`.
   - Añadir soporte de RAR, porque hoy fallaría 1 de cada 4 mods recientes.
   - Si se ofrece el 6559, ocultar XEX/EBoot y avisar de que puede haber mods de PS3.
5. **Ajustes.** Un manifiesto integrado con `config` `toml` y `file: [{"path":"{install}/config.toml","if":"{install}/portable.txt"},{"path":"{config}/UnleashedRecomp/config.toml"}]`, con claves `Sección/Clave` y textos entre comillas.
   - Merecen fila, porque el juego no los ofrece: `GraphicsAPI`, `TripleBuffering`, `ShowFPS`, `DepthOfFieldQuality`, `AnisotropicFiltering` y `MaxFrameLatency`.
   - `"new": {"System/Language": "\"Spanish\""}`, porque el TOML se escribe tal cual.
   - Los «trucos» `[Codes]`, en `ModsDB.ini [Codes]` (o en `always`, porque el juego los borra al guardar), con las descripciones de HMMCodes.
6. **Carpetas.** Botones para abrir `<user>`, `save`, `mods` y la carpeta de instalación.

## Qué hace ya el launcher y qué falta

Hecho:

- **Entrada completa:** `asset`, `exe`, seis rutas de partidas (normal y portátil) y enlaces a GameBanana y Hedge Mod Manager.
- **Ajustes de `config.toml`** que el juego no ofrece en su menú: API gráfica, triple búfer, profundidad de campo, filtrado anisotrópico, fps y latencia máxima.
- **Herramientas:**
  - «Añadir DLC» (`--install-dlc`);
  - «Reinstalar los datos del juego» (`--install`);
  - «Comprobar los archivos» (`--install-check`), con los códigos 0–13 en español.
- **`exit_codes` 1** y las carpetas de usuario, mods y DLC.
- **Logros** del propio juego, con sus textos y sus iconos de la copia del jugador (ver «Logros»).

Falta:

- **Logros con un `default.xex` de verdad** (prioridad media). El lector está hecho según el código del juego y probado con ficheros hechos a mano.
  - Motivo: hace falta la copia del jugador.
- **Mods de GameBanana** (prioridad media): en la misma tarea que los de Thunderstore (`ModsDB.ini`, `cpkredir.ini` y RAR).
- **Estado de la instalación** (prioridad baja): «Faltan los datos del juego» mientras no estén, y qué DLC hay.
- **Idioma y trucos** (prioridad baja): `System/Language` y `[Codes]`.
- **Aviso al desinstalar** (prioridad baja): también se borran 6–10 GB de datos.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v1.0.3; código en la etiqueta `v1.0.3`). Tiene aviso de antivirus: de sus releases solo se han mirado los nombres de los ficheros, no su contenido.

### Fichero

- Las cuatro releases (v1.0.0 a v1.0.3) traen solo `UnleashedRecomp-Windows.zip` y `UnleashedRecomp-Flatpak.zip` (inspección automática, `report.md`).
- El launcher no instala Flatpak: `pickLinuxAsset` lo descarta (`src/main/platformcore.ts`). Así que en Linux va la versión de Windows con Proton: `mode: "proton"`.
- El Flatpak usa el runtime `org.freedesktop.Platform` 23.08, Wayland con X11 de reserva, todos los dispositivos y toda la carpeta personal (`flatpak/io.github.hedge_dev.unleashedrecomp.json`, l. 3-16).
- Las compilaciones de Linux sin Flatpak solo salen como artefactos de GitHub Actions, en Ubuntu 24.04, y necesitan un repositorio privado del proyecto (`.github/workflows/validate.yml`, l. 14-35 y 77-79). No son releases: el launcher no las ve.
  - El README dice que llegarán cuando se pueda crear el acceso que necesita Hedge Mod Manager (l. 223-225; #451, abierto).

### Qué abre y preparación (con Proton)

- Se instala el zip de Windows y se abre `UnleashedRecomp.exe` (`asset` y `exe` del catálogo), con el script `proton` (`waitforexitandrun`) y un prefijo para el juego (`src/main/platformcore.ts`, l. 280-300).
- No hay preparación del launcher: la primera vez, el propio juego abre su instalador y pide los archivos de tu copia (ver «Preparación»).
- «Añadir DLC», «Reinstalar los datos del juego» y «Comprobar los archivos» nombran `UnleashedRecomp.exe`, y con Proton valen igual: se usa el manifiesto de Windows (`src/main/manifest.ts`, l. 52-56).

### Partidas

- Con Proton, `{config}` es el `AppData\Roaming` del prefijo. Las seis `saves` del catálogo valen tal cual, y las copias van y vienen entre el PC y Linux. No hace falta `linux.saves`.
- La versión de Linux (también la del Flatpak, que ve toda la carpeta personal) guarda en `~/.config/UnleashedRecomp`, o en `~/.UnleashedRecomp` si no existe `~/.config` (`UnleashedRecomp/user/paths.cpp`, l. 25-41; README, l. 346). Con `portable.txt`, junto al programa (l. 7-15).
  - Son los mismos ficheros que en Windows: el proyecto responde así a quien pregunta cómo llevar sus partidas de Windows a la Steam Deck (#575).
  - Quien venga del Flatpak tiene sus partidas ahí, fuera del prefijo: con Proton el juego no las ve, y hay que copiarlas.

### Ajustes, mods y logros

- `config.toml`, en el prefijo (`{config}/UnleashedRecomp/config.toml`), como en Windows.
- «API gráfica» no sirve con Proton. Si el juego ve Wine (busca `wine_get_version` en `ntdll.dll`), usa Vulkan aunque el ajuste diga DirectX 12 (`UnleashedRecomp/gpu/video.cpp`, l. 1313-1317 y 1674). Solo tras un cierre al arrancar prueba la otra (l. 1684-1687).
  - No se puede esconder con `linux.manifest`: con Proton no se aplica (`src/main/manifest.ts`, l. 52-56).
- Mods: el cargador y la carpeta `{install}/mods` son los de Windows. Hedge Mod Manager 8 encuentra el juego por el registro de Windows (ver «Mods»), que con Proton está dentro del prefijo.
- Logros: los del propio juego, como en Windows.
- «Music Attenuation» no existe en la versión de Linux (README, l. 189). Con Proton corre la de Windows: no se sabe si funciona.

### Requisitos y problemas

- CPU con AVX y GPU con Vulkan 1.2 (README, l. 28-34). Con Proton siempre es Vulkan, con el controlador del sistema.
  - El #1328 (cerrado) era el Mesa del runtime de Flatpak, demasiado viejo para una RX 9070. Con Proton no pasa, porque se usa el Mesa del sistema.
- Steam Deck: el README aconseja instalar en el modo escritorio, porque en el modo juego puede no salir el selector de archivos (l. 191-200 y 273-277). Lo dice del Flatpak; con Proton no se ha probado.
- Issues abiertos de Linux, todos de la versión nativa o del Flatpak:
  - #1314: rendimiento irregular. Un comentario del 2026-04-24 dice que la de Windows con el Proton de CachyOS va «un poco más fluida» que la nativa;
  - #1677: fotogramas irregulares en Wayland;
  - #1102: pantalla gris al arrancar;
  - #1673: no arranca en Linux ni en la Deck (un comentario lo arregla con `flatpak update`);
  - #343 (y su PR #1729): «Window Size» lo cierra en el modo escritorio de la Deck;
  - #482: instalar en el modo juego con la Deck en su base;
  - #1750 (PR): acceso al socket de Gamescope en la Deck OLED;
  - #1713: bibliotecas al compilarlo.

### Proton

- El juego distingue Wine y entonces fuerza Vulkan (`video.cpp`, l. 1313-1317 y 1674). El PR #531 (cerrado sin fusionar) quería no forzarlo en macOS con CrossOver.
- No hay documentación del proyecto sobre Proton. El #1654 (cerrado) era Wine en un Mac.

### Qué hace ya el launcher en Linux y qué falta

- Ya: sin fichero de Linux que valga, va a Proton. Instala el zip de Windows, abre `UnleashedRecomp.exe` y copia las partidas y `config.toml` del prefijo con las rutas del catálogo; las herramientas del catálogo valen.
- Hecho (2026-12-19): `linux.mode: "proton"` y una `note` en la entrada. Así, si un día publican un zip de Linux, no se instala sin inspeccionarlo: sus partidas van a otra carpeta.
- Falta, prioridad baja:
  - traer al prefijo las partidas de `~/.config/UnleashedRecomp`, para quien venga del Flatpak;
  - poder esconder con Proton un ajuste que no vale («API gráfica»).
- Sin probar en un Linux de verdad. Dudas: los códigos 0–13 de `--install-check` a través de Proton, y el selector de archivos del instalador con Wine.

## Fuentes

- Releases: https://github.com/hedge-dev/UnleashedRecomp/releases/tag/v1.0.3 · lista: `gh api repos/hedge-dev/UnleashedRecomp/releases`.
- Código (https://github.com/hedge-dev/UnleashedRecomp/tree/v1.0.3/UnleashedRecomp):
  - `main.cpp`, `app.cpp`, `user/paths.h`, `user/paths.cpp`, `user/config.h`, `user/config.cpp`, `user/config_def.h`, `user/registry.cpp`, `user/achievement_data.h`, `.cpp`, `user/achievement_manager.h`, `.cpp`, `user/persistent_data.h`, `user/persistent_storage_manager.cpp`;
  - `install/installer.h`, `.cpp`, `install/xcontent_file_system.cpp`, `install/iso_file_system.cpp`, `install/update_checker.cpp`, `ui/installer_wizard.cpp`, `ui/options_menu.cpp`, `mod/mod_loader.cpp`, `mod/ini_file.inl`, `gpu/video.cpp`;
  - `os/win32/registry_win32.inl`, `os/win32/logger_win32.cpp`, `patches/CTitleStateMenu_patches.cpp`, `patches/resident_patches.cpp`, `patches/misc_patches.cpp`.
- También del repo: `README.md`, `docs/DUMPING-en.md` y `.github/workflows/validate.yml`.
- XenonRecomp: https://github.com/hedge-dev/XenonRecomp/tree/main/XenonUtils (`xex.h`, `xdbf.h`, `xdbf_wrapper.cpp`).
- HMM 8: https://github.com/hedge-dev/HedgeModManager (`ModdableGameLocator.cs`, `ModdableGameGeneric.cs`, `ModLoaderConfiguration.cs`, `ModDatabaseGeneric.cs`, `ModGeneric.cs`, `GameBananaAPI.cs`).
- HMM 7: https://github.com/thesupersonic16/HedgeModManager (`Game.cs` y wiki «Basic-Mod-File-Structure»). Códigos: https://raw.githubusercontent.com/hedge-dev/HMMCodes/build/UnleashedRecompiled.hmm
- GameBanana: las URL de la tabla, consultadas el 2026-12-05 (mods 746024 y 579428, entre otros).
- Launcher (`E:\Github\Recomp-Launcher\src\main\`): `archive.ts`, `saves.ts`, `manifest.ts`, `config.ts`, `launcher.ts`, `installer.ts` (`uninstall`, `moveOver`) y `node_modules/7zip-bin`.
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs hedge-dev/UnleashedRecomp --linux` (solo los nombres de los ficheros: aviso de antivirus);
  - código en la etiqueta `v1.0.3`: `README.md`, `UnleashedRecomp/user/paths.cpp`, `UnleashedRecomp/gpu/video.cpp`, `flatpak/io.github.hedge_dev.unleashedrecomp.json` y `.github/workflows/validate.yml`;
  - issues #1314 (con sus comentarios), #1677, #1102, #1673, #343, #1729, #482, #1750, #1713, #451, #1328, #531, #1654 y #575;
  - launcher: `src/main/platformcore.ts` (`pickLinuxAsset`, `protonCommand`), `platform.ts`, `manifest.ts` (`gameManifest`) y `saves.ts`.
