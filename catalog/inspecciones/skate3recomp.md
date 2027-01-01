# Skate 3 · Skate 3 Recomp

> **Aviso de antivirus (2026-12-09).** VirusTotal marcó el zip de la v2.0.2 en 24 de 75 antivirus (#213). El autor dice que en la v2.1.0 quitó lo que lo provocaba. El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: mchughalex/skate3recomp · Licencia: BSD-3-Clause · Inspeccionado: 2026-12-05
- Última release: v2.1.0 (2026-12-02) · Fichero de Windows: `Skate3Recomp-Windows.zip` (29,0 MB, sha256 `18df3359fb14bec9f7ecef74f45516bf7ca46ef2ad8098479e6a5ca812d08790`) · `asset`: `^Skate3Recomp-Windows\.zip$`
- Manifiesto (`recomplauncher.json`): sí, con el formato antiguo.
  - En el primer nivel tiene `game` y `requires: ["start","settings.args"]`, y además `prepare.timeout: 1800`. El esquema no admite ninguna de esas tres claves.
  - Llegó con el PR #211 de elripalda (autor de RecompLauncher), aplicado como commit 95c96d7a.
- El zip trae `Skate3Recomp-Windows/` con `skate3.exe`, `rexruntime.dll`, `recomplauncher.json` y `LICENSE`.
- Motor: el fork de ReXGlue `mchughalex/rexglue-skate3` (submódulo `third_party/rexglue-sdk` en 81d3d22b).

## Qué pone el jugador

- **Imagen de disco.** Una `.iso` de Xbox 360.
  - El manifiesto la pide con la clave antigua `game`: `kind: "iso"` y `check: {"xdvdfs": "default.xex"}`.
  - `normalizeManifest` (`src/main/manifest.ts`) la convierte en el input `game` con formato `file` sin extensiones. El selector no filtra por `.iso` y `check` no se usa.
- **Qué ISO vale.** Tanto la XISO recortada como la ISO completa (`src/skate3_iso_installer.cpp`):
  - busca la firma `MICROSOFT*XBOX*MEDIA` en los desplazamientos 0, 0xFB20, 0x20600, 0x2080000 y 0xFD90000;
  - exige `default.xex` en la raíz;
  - no acepta una carpeta;
  - no comprueba el title ID ni la región.
- **Identificadores.** Title ID `454108E6`; media ID del disco para la TU3: `5C087C2C` (`src/skate3_title_update_installer.cpp`).
- **Title Update 3 (3.0.3.0), obligatoria.**
  - Es el paquete STFS `TU_12K2276_000000C000000.00000000000O3`, de 1.773.568 B (README).
  - El juego la deja en `game\` y comprueba dos ficheros por tamaño y SHA-256:

  | Fichero | Tamaño | SHA-256 |
  |---|---|---|
  | `default.xexp` | 1.701.888 B | `eb9ef9109dfa6d940df2e156e7eaeda4603d2b2319ca6451f324b1c27f2b1f4c` |
  | `data\webkit\EAWebkit.xexp` | 4.096 B | `5d4a308d2a6c768fc27c8b62ccb6661171dc504f8c0011a3e116cf0074e09438` |
- **DLC (opcional).** Paquetes STFS del jugador, de tipo `0x00000002` y title ID 454108E6.
  - Se instalan solos al arrancar (`skate3_auto_install_dlc` vale true por defecto).
  - Los busca, por orden: en la cvar `skate3_dlc_root`, en `{install}\dlc`, en `{install}\game\dlc` y en `%APPDATA%\skate3\dlc`. Esta última carpeta la crea el juego (`src/skate3_app_common.cpp`).
- **Claves y `dumps`.** No necesita claves y el manifiesto no trae `dumps`.

## Preparación

- **Programa y argumentos.** `skate3.exe --skate3_prepare_iso={game}`, con `label` «Game files from your disc».
  - Nuestro `expand()` ya trata `{game}` como `{input:game}` (caso `'game'` en `src/main/manifest.ts`).
  - No tiene `done` ni `keeps_copy`.
- **Qué hace.** `OnConfigurePaths` ve la cvar y ejecuta `std::exit(RunIsoPrepare(iso, raíz))` antes de abrir ninguna ventana (`src/skate3_app_common.cpp`).
  - La raíz es `game_data_root`; si no la hay, `<cwd>\game`; si no, `<carpeta del exe>\game`. Como lanzamos desde `{install}`, queda en `{install}\game\`.
  - Extrae ahí todos los ficheros de la ISO.
- **Qué imprime.** Por stdout, con `fflush` y el formato `progress <fracción> <texto>`:
```
progress 0 Reading the disc
progress 0.00 Extracting game files      (cada 500 ms, %.2f, tope 0.99)
progress 0.99 Extracting game files
progress 1 Game files ready
```
  - La fracción es bytes copiados / suma de los tamaños de los ficheros de la ISO.
  - No imprime nada más; el resto va al log.
- **Errores.** Una sola línea por stderr y código de salida 1; nunca `wrong-input`. Los mensajes son:
  - «Unable to open the selected ISO.» · «The selected file is not a recognized Xbox 360 game ISO.» · «The ISO does not contain default.xex.»
  - «The ISO root directory could not be read.» · «The ISO root directory is invalid.» · «Unable to create the game directory.» · «The ISO contains an unsafe file path.»
  - «Failed to read <ruta> from the ISO.» · «Failed to write <ruta>.» · «Installation completed, but default.xex was not found in the install directory.»
- **Cuánto tarda.** No hay cifra: solo copia ficheros, así que depende del tamaño del disco y de la unidad.
  - El manifiesto prevé `timeout: 1800`, es decir, 30 min.
  - En la #161 (abierta), el asistente del juego se quedó colgado más de 1 h.
- **`done` y «Already built».** No hay `done` y nunca imprime «Already built»: cada ejecución vuelve a extraer la ISO entera.
- **La preparación no instala la TU3.** El primer Play abre el asistente del juego, ventana «Setup», sección «Title Update 3» (`src/skate3_title_update_installer.cpp`):
  - «Download (1.7 MB)» la baja de `https://xboxunity.net/Resources/Lib/TitleUpdate.php?tuid=21774` (cvar `skate3_title_update_url`), con 3 intentos.
  - «Select file...» usa un fichero del jugador.
  - Sin TU3 el juego no arranca.
- **Instalación sin ventana, al arrancar y no al preparar.**
  - `SKATE3_INSTALL_TU=download` o `SKATE3_INSTALL_TU=<paquete STFS o .xexp>`. Si falla, solo queda en el log «Automated title update installation failed: …» y el juego se cierra.
  - `SKATE3_INSTALL_ISO=<iso>`, que el manifiesto pone en `start.env`, solo actúa si falta `game\default.xex`.

## Partidas

- **Carpeta de usuario.** Es `%APPDATA%\skate3`; con un `portable.txt` junto al exe pasa a ser `{install}` (`src/skate3_app_common.cpp`, README «Saves and Portable Mode»).
- **Partidas.** Las sitúa `ContentManager::ResolvePackageRoot` (fork, `src/system/xam/content_manager.cpp`):
  - partida: `%APPDATA%\skate3\<XUID>\454108E6\00000001\<partida>\`
  - cabecera: `%APPDATA%\skate3\<XUID>\454108E6\Headers\00000001\<partida>.header`
  - datos del juego por perfil: `%APPDATA%\skate3\454108E6\profile\<XUID>\`
- **`<XUID>`.** 16 dígitos hex en mayúsculas. Para un perfil local vale `0xB13E000000000000 | (FNV-1a64(id) & 0x3FFFFFFFFFFF)` (`src/skate3_user_settings.cpp`).
  - Los nombres de los ficheros de partida no los he encontrado: los crea el juego.
- **Partidas portátiles.** Si `{install}\saves` existe antes de arrancar, se guardan en `saves\<XUID>\<partida>\` y `saves\<XUID>\Headers\`.
  - No se migran las de `%APPDATA%`.
  - El código lo comenta como pensado para «launcher-managed installs».
- **Perfiles.** `%APPDATA%\skate3\profiles\profiles.toml`, con `selected_profile` y entradas `[[profiles]]` (`id`, `gamertag` —por defecto «Player»—, `xuid`, `signed_in`, `live_signed_in`).
- **Ajustes.** `%APPDATA%\skate3\settings.toml`.
- **Lo que no es partida pero está en la misma carpeta:**
  - DLC instalado en `0000000000000000\454108E6\00000002\<paquete>\` (cabeceras en `...\Headers\00000002\`); la #216 habla de 954 MB en C:.
  - `dlc\`, `cache\` (`nrhi_shaders`, `vfs_big_directory_aliases`) y `logs\`, esta solo si no se puede escribir junto al exe.
- **Manifiesto.**
  - `saves: ["{config}/skate3", "{install}/saves"]`.
  - `folders.saves`: `{install}/saves` si existe; `{install}` si hay `portable.txt`; si no, `{config}/skate3`.

## Ajustes

**`settings.toml`.** Claves planas en el primer nivel, con valores TOML. Lo escribe el menú del juego (Esc, RB+Start o F1) mediante `SaveConfigValues` (fork, `src/ui/overlay/simple_settings_overlay.cpp` y `src/core/cvar.cpp`). Claves útiles:
- **Imagen:** `fullscreen`, `vsync`, `monitor`, `show_fps_counter`.
- **Resolución:** `resolution_scale` con `draw_resolution_scale_x/_y`: 1/2/3 = 720p/1440p/2160p; el primer arranque pone 2.
- **Gráficos:** `gpu_backend` (`"d3d12"`/`"vulkan"`), con `d3d12_adapter` o `vulkan_device`.
- **Renderer:** `skate3_native_render_scene` (nativo o emulado; true por defecto) y `skate3_native_render_scene_msaa` (1/2/4/8).
  - Efectos: `_shadows`, `_ssao`, `_bloom`, `_shafts`, `_haze` y `_shadow_pcss`.
- **Distancia de dibujado:** `skate3_draw_distance_scale` y `skate3_lod_distance_scale` (1/2/3/5); `skate3_draw_distance_stream_probe` (0/100/200/300 m).
- **Fotogramas:** `skate3_guest_fps_cap` y `skate3_guest_fps_cap_auto` (Auto, 60, 90, 120, 144, 165, 240, Unlimited); `d3d12_present_frame_limiter` y `_fps`; `d3d12_allow_variable_refresh_rate_and_tearing`.
- **Panorámico:** `skate3_ultrawide`, `skate3_ultrawide_target_aspect`, `skate3_field_of_view` (40–120; 60 por defecto).
- **Mando:**
  - `input_backend`: `"xinput"` o `"sdl"`; SDL es la opción para mandos de PlayStation o Switch.
  - `menu_chord`: `"rb+start"`, `"lb+rb+start"`, `"back+start"` o `"l3+r3"`.
  - `hid_rumble_enabled`.
- **Ratón y teclado:** `mnk_mode`, `mnk_capture_mouse`, `mnk_sensitivity`.
- **Sonido e idioma:** `audio_mute`, `audio_device_sample_frames` (0/512/1024/2048), `user_language` (1–12; el 5 es español).

**Orden de carga.** Primero `<carpeta del exe>\skate3.toml` (config de desarrollador), luego `settings.toml`. Al final se reaplican las cvars de la línea de órdenes (`--nombre=valor`) y del entorno (`REX_<NOMBRE>`), que ganan (`src/ui/rex_app.cpp`).

**Manifiesto.** Un solo ajuste en `args`, `window`: «Windowed» añade `--fullscreen=false`.

## Mods

- No hay cargador de mods ni carpeta para sustituir ficheros: no lo he encontrado ni en el README ni en el código.
- Lo más parecido son los mapas de la comunidad (ArenaBuilder), que se instalan como un DLC más en `dlc`.
  - v2.1.0 añadió soporte para sus vertex buffers (#114, #130).
  - La #114 sigue abierta sin confirmar.
- La superposición VFS que crea el juego (`cache\vfs_big_directory_aliases`) es interna. La #37 la propone para cargar mapas.
- GameBanana: no encontrado. La API (`Core/List/Like` con «Skate») solo devuelve «Skate.» (id 23602), que es otro juego.
- Fork con mejoras: `dougieprishpreed/skate3recomp-plus`, citado en las notas de v2.1.0.

## Logros

- **No hay.** En el fork que usa v2.1.0, `XGIUserWriteAchievements` (`0x000B0008`) solo escribe un log de depuración y devuelve éxito (`src/kernel/xam/apps/xgi_app.cpp`). No hay `AchievementManager` ni se guarda ningún desbloqueo.
- **ReXGlue oficial sí los guarda** (`rexglue/rexglue-sdk` v0.13.0, `src/xam/achievement_manager.cpp`), en `<carpeta de usuario>\achievements\<TITLEID>.toml`:
  - primera línea: `# Achievement unlock state managed by the ReXGlue runtime`;
  - cada logro es una tabla `[unlocked.<id decimal>]` con `filetime = <FILETIME>`;
  - también lee el formato antiguo, `unlocked = [ids]`.
- **Si el fork lo adopta,** el fichero sería `%APPDATA%\skate3\achievements\454108E6.toml`.
- **RecompAchievements** (elripalda) vigila ese fichero, pero su licencia pide permiso por escrito para launchers y front-ends.
- **El launcher tampoco puede poner los suyos**, leídos de la partida, como hace con otros juegos (2027-01-01): no se ha encontrado ninguna descripción pública de dónde guarda el progreso. El único editor público de sus partidas, [GRInD](https://github.com/l-S4M-l/GRInD), solo cambia la ropa y la tabla.

## Extras

- **Online.** No encontrado. La #140 lo pregunta y no tiene respuesta; el perfil solo simula `live_signed_in`.
- **Requisitos.** Windows x64 con DirectX 12 o Vulkan.
  - Se elige en Settings > Video > Graphics API; por defecto es DX12 (README).
  - Requisitos de hardware: no encontrados.
- **Controles.** Lo principal es un mando de Xbox; el teclado se activa en los ajustes.
  - Esc o RB+Start abren el menú.
  - F5 cambia entre renderer nativo y emulado.
  - F6 guarda una captura en `screenshots/`.
- **Logs.** `{install}\logs\skate3_NNN.log` (fork, `src/ui/rex_app.cpp` y `src/core/logging.cpp`).
  - Rotan a los 5 MB y se guardan 20.
  - Si no se puede escribir junto al exe, van a `%APPDATA%\skate3\logs\`.
  - La cvar `log_file` cambia el destino.
- **Enlaces.** Vídeo: https://youtu.be/ETXCOsip1Uo.
  - Discord: no encontrado.
  - Wiki activada pero vacía (redirige al repo). Discussions activadas; no las he leído.
- **Issues abiertas que afectan al launcher:**
  - #99: queda un `skate3.exe` fantasma al salir.
  - #213: VirusTotal marcó v2.0.2 y RecompLauncher la retiró; v2.1.0 quitó el autoparcheo del icono.
  - #181: Smart App Control bloquea `rexruntime.dll`, que no está firmada.
  - #59: falla la descarga de la TU3 («The content package data is truncated»; xboxunity estaba caído).
  - #216: el DLC ocupa 954 MB en C:.
  - #214 y #215: fallos nuevos de v2.1.0 (tirones, sonido).
  - #199 y #73: no se guardan partidas o ajustes.
  - #161: la ISO se cuelga al instalar.
  - #208: cierre 0xC0000005 enviado desde RecompLauncher 0.90.0-beta.39, con el log `…\logs\skate3_013.log`. La #203 (0xC0000409) tiene el mismo formato de informe.

## Qué debe hacer el launcher

1. **No repetir la extracción en cada actualización.**
   - Sin `done`, `needsPrepare` (`src/main/manifest.ts`) pide preparar otra vez cada vez que cambia la versión.
   - Eso vuelve a extraer la ISO y exige que siga en la ruta guardada. Si no está, falla con «Unable to open the selected ISO.» (código 1).
   - El juego conserva `game\` entre versiones: «installed game files from earlier v2 releases carry over unchanged» (notas de v2.1.0).
   - Propuesta: un `done` sintético `{install}/game/default.xex` y, para este juego, no repreparar por un cambio de versión.
2. **Acotar la copia de partidas.**
   - `{config}/skate3` arrastra el DLC instalado (`0000000000000000\`, unos 954 MB según la #216), `dlc\` y `logs\`, y todo eso sube a la nube.
   - `saves.ts` solo excluye `cache` y los ficheros de más de 64 MB.
   - Copiar solo `settings.toml`, `profiles\`, `<XUID>\454108E6\`, `454108E6\profile\` y `{install}\saves`.
   - El manifiesto manda sobre el catálogo (`saveSpecs`), así que hace falta una exclusión en el propio launcher.
3. **TU3.**
   - Después de preparar, comprobar `{install}\game\default.xexp` (1.701.888 B) y avisar si falta.
   - Aceptar un input opcional con el paquete de la TU y pasarlo en el primer arranque como `SKATE3_INSTALL_TU=<ruta>`.
   - No usar `download` a ciegas: si falla, el juego se cierra sin avisar.
4. **`folders.logs` para los informes de cierre:** `{install}/logs` y, si no, `{config}/skate3/logs`. Falta en el manifiesto; el PR #211 dice que no encontraron el log.
5. **Proceso fantasma (#99).**
   - `waitForGameToClose` (`src/main/launcher.ts`) espera mientras quede algún proceso en `{install}`, así que la sesión, la copia y la nube no terminan nunca.
   - Añadir «Forzar cierre» (taskkill del árbol) o dar la sesión por acabada cuando no quede ninguna ventana.
6. **Ajustes reales.**
   - Una config `toml` con `file: [{"path":"{install}/settings.toml","if":"{install}/portable.txt"},{"path":"{config}/skate3/settings.toml"}]`.
   - Claves: `gpu_backend`, `resolution_scale` (+x/y), `skate3_native_render_scene`, `_msaa`, `vsync`, `skate3_guest_fps_cap`, `skate3_ultrawide`, `skate3_field_of_view`, `input_backend`, `user_language`, `mnk_mode`.
7. **Menores.**
   - Catálogo: `asset` y `exe: ["skate3.exe"]`.
   - Filtro `.iso` en el selector.
   - Acción «Abrir carpeta DLC» (`{install}\dlc`).
   - Opcional: crear `{install}\saves` antes del primer arranque de una instalación nueva.
   - Logros: hoy no hay nada que leer.

## Qué hace ya el launcher y qué falta

Hecho:

- **Una actualización no vuelve a extraer la ISO:** `done` sintético `{install}/game/default.xex` y `keep_on_update`.
- **Copias de partidas** sin el DLC, `dlc\` ni `logs\` (`saves_exclude`). Restaurar no toca lo excluido.
- **Aviso de la TU3** después de preparar (`after`).
- **Carpetas:** registros (`folders.logs`) y DLC.
- **«Forzar cierre»** en la portada, para el proceso que se queda colgado (#99).
- **Ajustes de `settings.toml`:** API gráfica, resolución interna, renderizado, sincronización vertical, ultrapanorámico y campo de visión.
- **Filtro `.iso`** al elegir la copia.

Falta:

- **Comprobar `default.xexp`** (prioridad media): avisar si falta la TU3 después del primer Jugar.
- **La TU3 como input** (prioridad baja): pasarla con `SKATE3_INSTALL_TU`.
- **Cerrar la sesión cuando no quede ninguna ventana** (prioridad baja): hoy hace falta «Forzar cierre».
- **Logros** (prioridad media): si el fork adopta el `AchievementManager` de ReXGlue, leer su fichero (ver «Logros»). Motivo: hoy no guarda nada.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v2.1.1; código en la etiqueta `v2.1.1`, `21e11d3a`, con rexglue-skate3 `8cc12cdc`). Tiene aviso de antivirus: del zip de Linux solo se han mirado el nombre y el tamaño.

### Fichero

- Las once releases traen `Skate3Recomp-Linux.zip`; el de la v2.1.1 pesa 32.888.978 bytes (inspección automática; `gh api repos/mchughalex/skate3recomp/releases/tags/v2.1.1`).
- El launcher lo elige solo: es el único con «Linux» en el nombre. No hace falta `linux.asset`.
- El repositorio no tiene CI: los zip los hace el autor. Lo que lleva dentro solo se sabe por el README: `skate3` y `librexruntime.so` (l. 223-236; `steamdeck/README.md`, l. 12).
  - No se sabe si el de Linux trae `recomplauncher.json`, como el de Windows, ni los ficheros de `steamdeck/`.

### Qué abre y preparación

- El juego es `skate3` (README, l. 40-47). La búsqueda automática lo encuentra; si el zip trajera también `steam-skate3.sh`, habría dos candidatos. Por eso, `linux.exe: ["skate3"]`.
- Se prepara igual que en Windows, con el mismo programa: `skate3 --skate3_prepare_iso=<iso>` extrae los archivos sin abrir ventana, imprime el progreso y sale (`src/skate3_app_common.cpp`, l. 98-100 y 547-553).
  - El `recomplauncher.json` del juego ya lo dice para los dos sistemas: `"program": ["skate3.exe", "skate3"]` (l. 17-36).
  - Si el zip de Linux no lo trae, la preparación del catálogo se queda sin programa, y el launcher la quita en Linux (`src/main/manifest.ts`, l. 61). Por eso va en `linux.manifest.prepare`.
- La Title Update 3 la pide el juego en el primer Jugar, como en Windows. Para elegir ficheros usa el GTK del sistema (`steamdeck/steam-skate3.sh`, l. 16-18).

### Partidas y carpeta de usuario

- Fuera de Windows, la carpeta de usuario es `$XDG_DATA_HOME/skate3`, o `~/.local/share/skate3` (`DefaultRoamingUserRoot` y `ResolveSkate3UserRoot`, `src/skate3_app_common.cpp`, l. 330-372; `GetUserFolder`, rexglue-skate3 `src/core/filesystem_posix.cpp`, l. 113-134). Lo confirma el #57: `/home/deck/.local/share/skate3/settings.toml`.
- `portable.txt` y la carpeta `saves` junto al programa funcionan igual que en Windows (README, l. 85-97).
- `linux.saves`:
  - entrada 0, `{config}/skate3` → `{local}/skate3` (carpeta);
  - entrada 1, `{install}/saves` → la misma.
- El código que guarda es el mismo en los dos sistemas, así que las partidas deberían valer en los dos. No se ha comprobado con una partida.

### Ajustes, mods y logros

- `settings.toml` va en `{local}/skate3`, o en `{install}` con `portable.txt`. Los registros, en `{install}/logs` si se puede escribir ahí y, si no, en `{local}/skate3/logs`. Van en `linux.manifest` (`config` y `folders`).
- «API gráfica» y «Mandos» no valen en Linux: siempre usa Vulkan y siempre SDL (README, l. 68 y 103). Se esconden con `"choices": []`.
- Mods y logros: como en Windows (no tiene cargador de mods, y no guarda logros).

### Requisitos y problemas

- glibc 2.35 y GLIBCXX 3.4.30 como mínimo (notas de la v2.1.0, l. 29) y Vulkan (README, l. 68).
- Para la Steam Deck, la v2.1.0 añadió un lanzador y unos ajustes recomendados, en `steamdeck/` (notas, l. 28; `steamdeck/README.md`, l. 1-20).
- El README avisa: en algunos equipos va mejor la versión de Windows con Proton (l. 27-28).
- El lanzador de la Deck (`steamdeck/steam-skate3.sh`) hace tres cosas que el launcher no hace:
  - quita el `LD_LIBRARY_PATH` de Steam, porque el juego usa el GTK, el Vulkan y el udev del sistema (l. 16-19);
  - mata con `SIGKILL` una copia que se quedó abierta, por ejemplo tras suspender (l. 21-34). El juego no hace caso de `SIGTERM`;
  - impide la suspensión por inactividad mientras se juega, porque al volver se congela y se cierra (l. 36-43).
- Issues abiertos de Linux:
  - #151: los mandos no van en la versión de Linux;
  - #104: limitado a 60 fps (la v2.1.0 añadió el refresco del monitor en Linux, l. 31);
  - #98: se congela y se cierra al poco de cargar (iGPU de AMD);
  - #109: dejó de funcionar;
  - #155: la imagen se congela con Intel Iris Xe;
  - #90: cierres y mandos que se desconectan en Wayland;
  - #93: el menú de ajustes sale cortado;
  - #72: el ultrapanorámico no va;
  - #78: algunas escenas salen en negro;
  - #195: aarch64;
  - #236 (PR): ventana nativa de Wayland.
- La v2.1.1 arregló un cuelgue al arrancar en Linux (notas, l. 25-27).

### Qué hace ya el launcher en Linux y qué falta

- Ya: elige el zip y lo descomprime.
- Hecho (2026-12-19): la entrada `linux`, con `exe`, `saves` y `manifest`.
- Falta, prioridad media: quitar el `LD_LIBRARY_PATH` de Steam al abrir un juego nativo desde el modo juego de la Deck. Hoy el juego lo hereda del launcher (`src/main/launcher.ts`, l. 60-74).
- Falta, prioridad baja: impedir la suspensión mientras se juega, como hace `steam-skate3.sh`.
- Sin probar en un Linux de verdad, y sin ver el zip.

## Fuentes

- Release y notas: https://github.com/mchughalex/skate3recomp/releases/tag/v2.1.0 · manifiesto: https://github.com/mchughalex/skate3recomp/blob/v2.1.0/recomplauncher.json · PR: https://github.com/mchughalex/skate3recomp/pull/211
- README: https://github.com/mchughalex/skate3recomp/blob/main/README.md · submódulo: https://github.com/mchughalex/skate3recomp/blob/v2.1.0/.gitmodules
- Código del juego (https://github.com/mchughalex/skate3recomp/tree/v2.1.0/src): `skate3_iso_installer.cpp`, `skate3_title_update_installer.cpp`, `skate3_app_common.cpp`, `skate3_user_settings.cpp`.
- Fork de ReXGlue (https://github.com/mchughalex/rexglue-skate3/tree/81d3d22bae19673e8af0248713c0a5e99432538c): `src/system/xam/content_manager.cpp`, `src/ui/rex_app.cpp`, `src/core/logging.cpp`, `src/core/cvar.cpp`, `src/ui/overlay/simple_settings_overlay.cpp`, `src/kernel/xam/apps/xgi_app.cpp`.
- Logros: https://github.com/rexglue/rexglue-sdk/blob/v0.13.0/src/xam/achievement_manager.cpp · https://github.com/elripalda/RecompAchievements (README, `docs/adding-it.md`).
- Issues: https://github.com/mchughalex/skate3recomp/issues/ (números citados) · wiki: https://github.com/mchughalex/skate3recomp/wiki (redirige al repo).
- GameBanana: https://api.gamebanana.com/Core/List/Like?itemtype=Game&field=name&match=Skate
- Especificación: https://recomplauncher.com/schema/recomplauncher.json y el `DEVELOPERS.md` de RecompLauncher (la copia del encargo).
- Launcher (`E:\Github\Recomp-Launcher\src\main\`): `manifest.ts` (`normalizeManifest`, `expand`, `needsPrepare`, `saveSpecs`), `launcher.ts` (`runPrepare`, `waitForGameToClose`), `saves.ts`, `installer.ts` (`moveOver` no borra `game\` al actualizar).
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs mchughalex/skate3recomp --linux` (solo el nombre y el tamaño de los ficheros: aviso de antivirus); notas de las releases v2.1.0 y v2.1.1;
  - código en la etiqueta `v2.1.1`: `README.md`, `recomplauncher.json`, `src/skate3_app_common.cpp`, `steamdeck/README.md` y `steamdeck/steam-skate3.sh`; rexglue-skate3 `8cc12cdc`: `src/core/filesystem_posix.cpp`;
  - issues #151, #104, #98, #109, #155, #90, #93, #72, #78, #195, #236 y #57;
  - launcher: `src/main/manifest.ts` (`gameManifest`, `findExecutables`), `manifestmerge.ts`, `launcher.ts`, `saves.ts` y `config.ts`.
