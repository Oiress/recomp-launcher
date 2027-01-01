# Banjo-Kazooie · Banjo: Recompiled

- Repositorio: BanjoRecomp/BanjoRecomp · Licencia: GPL-3.0 · Inspeccionado: 2026-12-10
- Última release: v1.0.2 (2026-07-31) · Fichero de Windows: `BanjoRecompiled-v1.0.2-Windows.zip` (17,8 MB, sha256 `fc34aad48e06681878bedd13b88d5332a2f21f6a98cafc931c94d54892a4dd92`) · `asset`: `^BanjoRecompiled-v[0-9.]+-Windows\.zip$`
- Manifiesto (`recomplauncher.json`): no.
- Las tres releases (v1.0.0, v1.0.1 y v1.0.2) usan el mismo nombre, `BanjoRecompiled-v<versión>-Windows.zip`.
- `main` lleva 2 commits más que v1.0.2, solo en el README (una nota de que el equipo no usa IA generativa).
- Fuentes abreviadas: **[B]** BanjoRecomp en `v1.0.2` (`ec85963`); **[RT]** N64Recomp/N64ModernRuntime en `ca568b6` y **[RF]** N64Recomp/RecompFrontend en `d0d90ba` (sus submódulos en v1.0.2); **[BA]** el port de Android, AurelioB/BanjoRecomp-Android en `android-v0.1.2` (`2966e05`); **[RTA]** AurelioB/N64ModernRuntime en `3fc2e30` (su submódulo); **[L]** este launcher. «L…» son líneas.
- Comparado con Zelda 64: Recompiled (`zelda64recomp.md`): el mismo runtime, con las mismas rutas, partidas y mods. La interfaz y los ajustes salen ahora de RecompFrontend, compartido entre recomps, y cambian algunos valores (ver «Ajustes»).
- El id `banjorecomp` es el mismo que usa el catálogo público de recomplauncher.com para este repositorio, y de ahí salen las imágenes (`art`).

## Qué pone el jugador

- **ROM.** Solo la de N64 de Banjo-Kazooie, versión USA 1.0 (NTSC-U).
  - SHA-1 `1fe1632098865f639e22c11b9a81ee8f29c75d7a` ([B] `BUILDING.md` L39).
  - El juego la reconoce por XXH3-64 `0x1B67585D56E07F8C` y por el nombre interno `Banjo-Kazooie`. Su id es `bk.n64.us.1.0` ([B] `src/main/main.cpp` L376–380).
- **Otras versiones.** No valen la USA 1.1, la europea ni la japonesa ([B] `README.md` L108–111). El issue #254 pide la europea.
- **Formatos.** Un `.n64` o un `.v64` se convierte a `.z64` (README L109). Un `.zip` no vale.
- **Copia guardada.** La ROM validada se guarda en `<datos>\bk.n64.us.1.0.z64` (16 MiB) ([RT] `librecomp/src/recomp.cpp` L63–65 y L408).
  - En cada arranque se vuelve a comprobar. Si no cuadra, el juego borra esa copia y la vuelve a pedir (L198–202 y L230–234).
  - Por eso el launcher podría dejarla preparada, como en Zelda.

## Preparación

- **No hay paso de preparación.** Se elige la ROM en la pantalla inicial del juego y se juega (README L47).
- **Contenido del zip.** 44 ficheros, 43,1 MB descomprimido, sin carpeta raíz: `BanjoRecompiled.exe`, `SDL2.dll`, `dxcompiler.dll`, `dxil.dll`, `recompcontrollerdb.txt` y `assets\`. Un solo programa.
- **Argumentos.** El único es `--show-console` ([B] `main.cpp` L644–646). No hay forma de saltarse la pantalla inicial (issue #180).
- **Actualizaciones.** El juego no las busca. Las notas de v1.0.2 recuerdan que las partidas están fuera de la carpeta del juego: actualizar encima no las toca.

## Partidas

- **Carpeta de datos (`<datos>`).** `%LOCALAPPDATA%\BanjoRecompiled\` ([RF] `recompui/src/util/file.cpp` L77–85; [B] `include/banjo_config.h` L11; README L103–106).
- **Modo portátil.** Si hay un `portable.txt` en el *directorio de trabajo*, `<datos>` pasa a ser ese directorio ([RF] `file.cpp` L61–65; README L113–114). El launcher arranca el juego con `cwd` = carpeta del exe ([L] `src/main/launcher.ts` L281).
- **Partida.** `<datos>\saves\bk.n64.us.1.0.bin` ([RT] `librecomp/src/pi.cpp` L99–113 y L243–251).
  - Mide 2048 bytes: una EEPROM de 16 Kbit, aunque el juego original usa la de 4 Kbit, para tener sitio para datos nuevos ([B] `main.cpp` L381–382; [RT] `pi.cpp` L209–224).
- **Qué hay dentro** ([B] `patches/save_extension.h`; `patches/save_extensions.c` L32–51):
  - bytes 0 a 511: la EEPROM original;
  - bytes 512 a 1791: 4 bloques de 320 bytes, uno por partida más el de respaldo. Cada uno lleva las notas de 9 niveles (9 × 32 bytes), los jinjos (8 bytes) y 24 bytes de reserva;
  - bytes 1792 a 2047: 256 bytes globales, todos de reserva.
- **Lectura y escritura.**
  - Escribe `<f>.temp`, copia el fichero anterior a `<f>.bak` y sustituye. Al leer, si falla, usa `.bak` ([RT] `librecomp/src/files.cpp` L3–50).
  - Lee hasta 2048 bytes: lo que falte queda a cero y, sin fichero, la partida empieza vacía (`pi.cpp` L226–241).
  - Si no puede escribir, avisa con una ventana que menciona Dropbox (L115–134).
- **Partidas de emulador.** Una `.eep` (512 bytes) renombrada a `bk.n64.us.1.0.bin` funciona (issue #164): el resto se rellena con ceros.
- **Partidas de mods.** Un mod puede cambiar de fichero con `recomp_change_save_file`, que guarda en `<datos>\saves\<mod_id>\<nombre>.bin` ([RT] `librecomp/src/mod_config_api.cpp` L83–91; `pi.cpp` L107–113). Las conversiones totales, como Nostalgia 64 o The Jiggies of Time, pueden llevar la suya.
- **Qué no copiar.** Ni `mods\` (hay packs de texturas de más de 300 MiB) ni `bk.n64.us.1.0.z64`.

### Partida compartida con Android

- **Dónde la guarda el móvil.**
  - El runtime la guarda en `{internal}/data/saves/bk.n64.us.1.0.bin`: la app pone `APP_FOLDER_PATH` = `files/data` ([BA] `android/.../BanjoSDLActivity.java` L95 y L113; [RF] `file.cpp` L86–90; [RTA] `librecomp/src/pi.cpp` L109 y L303). Ahí el launcher no llega.
  - Con una carpeta elegida en el juego (Settings → Save Management → «Choose Save Folder»), el juego guarda además en ella `banjo-kazooie.bin` ([BA] `BanjoSDLActivity.java` L46–48).
- **Cómo usa esa carpeta** ([BA] `BanjoSDLActivity.java`):
  - Al elegirla no puede tener ya una partida: si ve `banjo-kazooie.bin`, `bk.n64.us.1.0.bin` o sus `.bak`, no la acepta y pide importarla (L587–609 y L644–656).
  - Al abrir el juego, esa copia manda. Si mide justo 2048 bytes, sustituye a la interna, y la interna anterior queda como `.pre-external.bak` (L99 y L663–696).
  - Al pasar a segundo plano, el juego la vuelve a escribir con la partida que tiene en memoria (L213–214 y L611–628).
  - Importar o exportar un fichero suelto también exige 2048 bytes ([BA] `src/android/save_storage_manager.cpp` L79–96).
- **Solo cambia el nombre:** `banjo-kazooie.bin` en el móvil y `bk.n64.us.1.0.bin` en el PC. El contenido es el mismo:
  - mismo id `bk.n64.us.1.0` y mismo tipo de EEPROM, la de 16 Kbit ([BA] `src/main/main.cpp` L770–776), con el mismo tamaño ([RTA] `pi.cpp` L259–260);
  - misma escritura segura (`files.cpp` es idéntico);
  - mismo `save_extensions.c` (idéntico) y la misma decompilación debajo (`lib/bk-decomp` en `351ca15` en los dos);
  - `note_saving.c` del PC solo añade funciones para mods y la llamada a los jinjos. Los datos de las notas son los mismos.
- **Versiones.** El PC va por delante: v1.0.2 frente a un port hecho antes de esa versión.
  - v1.0.2 añadió guardar los jinjos (notas de la release). Usan 8 bytes que en Android son reserva: `jinjo_data[8]` y `padding[24]` en el PC, `padding[32]` en el móvil ([B] y [BA] `patches/save_extension.h` L11). El bloque sigue midiendo 320 bytes y todo lo demás está en el mismo sitio.
  - **Del PC al móvil.** Android no usa esos 8 bytes, pero los conserva: copia el bloque entero al cargar y al guardar (`save_extensions.c` L139–155). Los jinjos no se recuerdan en el móvil; allí se juega como en N64.
  - **Del móvil al PC.** El PC lee esos bytes como quedaron y está preparado para partidas sin jinjos guardados ([B] `patches/jinjo_saving.c`):
    - si el jiggy de los jinjos de un nivel ya está cogido, da los cinco por cogidos (L482–520);
    - si se vuelve a coger jinjos de un nivel desde cero, borra lo guardado de ese nivel (L421–427).
  - El fichero no lleva versión y no hay migración. Cada uno lee la partida del otro.
- **`saves` del PC y su sitio en el móvil**, en este orden:

  | Posición | PC (`saves`) | Android (`crossSave`) | Tipo |
  |---|---|---|---|
  | 0 | `{local}/BanjoRecompiled/saves/bk.n64.us.1.0.bin` | `{storage}/Documents/BanjoRecompiled/banjo-kazooie.bin`, con `pcName` `bk.n64.us.1.0.bin` | fichero, **cambia el nombre** |
  | 1 | `{local}/BanjoRecompiled/saves` | — (solo PC: partidas de mods y `.bak`) | carpeta |
  | 2 | `{local}/BanjoRecompiled/*.json` | — (solo PC: ajustes y `mods.json`) | patrón |
  | 3 | `{install}/saves` | — (solo PC: modo portátil) | carpeta |

  - La 1 repite el fichero de la 0 (2 KB). Así se guardan también las partidas de mods sin cambiar cómo se empareja la 0.
  - Al restaurar un `file`, el launcher lo escribe con el nombre de su sitio, sea cual sea el de la copia ([L] `src/main/saves.ts` L330–331).
  - Con `pcName`, el móvil cuenta su fichero con el nombre del PC ([L] `src/android/src/lib/cloud.ts` L318–320). Esa parte de la huella sale igual en los dos lados; la huella entera no, porque el PC guarda más cosas.
- **Avisos:**
  - En el móvil, primero hay que elegir en el juego la carpeta `Documents/BanjoRecompiled`, vacía. Si se restaura antes, el juego ya no la acepta (ve una partida) y hay que usar «Import».
  - Hay que restaurar con el juego cerrado del todo, no en segundo plano. Si no, al volver a segundo plano escribe encima la partida que tenía en memoria.
  - En el PC, también con el juego cerrado: guarda la partida entera desde memoria.
  - Si el jugador eligió otra carpeta en el móvil, o ninguna, el launcher no encuentra la partida. Sin carpeta, desinstalar el juego la borra.
  - En modo portátil del PC (posición 3), la partida no se comparte.
  - No se comparten los ajustes, `controls.json`, `mods.json`, `mod_config\` ni las partidas de mods.

## Ajustes

- **Ficheros.** Un JSON por pestaña en `<datos>`: `general.json`, `graphics.json`, `controls.json` y `sound.json` ([RF] `recompui/include/recompui/config.h` L12, L37, L49, L72 y L90–93).
  - Una clave por opción, en el primer nivel.
  - Los enumerados van como texto, sin distinguir mayúsculas; los números, como número ([RT] `librecomp/src/config.cpp` L377–399 y L464–509).
  - Un texto que no está en la lista vuelve al valor por defecto, y un número escrito como texto también. `jsonSet` ya convierte los números ([L] `src/main/config.ts` L109–122).
- **Diferencias con Zelda:**
  - MSAA llega a 4x: `MSAA8X` no está en la lista y se ignoraría;
  - `hpfb_option` es `Off` por defecto;
  - `hr_option` se escribe `Expand` en vez de `Full`;
  - `rr_manual_value` va de 20 a 240;
  - no hay `autosave_mode`, `targeting_mode`, giroscopio ni ratón ([B] `src/game/config.cpp` L255–258).

**`general.json`** ([B] `src/game/config.cpp` L24–101; [RF] `ui_config_tab_general.cpp` L82–140)

| Clave | Por defecto | Valores |
|---|---|---|
| `note_saving_mode` | `"On"` | `Off`, `Notes`, `Jinjos`, `On` (las dos cosas: se llama `On` para no romper los ajustes de antes de los jinjos, L27–40) |
| `analog_cam_mode` | `"Off"` | `Off`, `On` (L41–51) |
| `analog_camera_sensitivity` | 3 | 1–10, solo con la cámara analógica (L52–62) |
| `third_person_camera_invert_mode` | `"InvertX"` | `InvertNone`, `InvertX`, `InvertY`, `InvertBoth` (L63–75) |
| `first_person_invert_mode` · `flying_and_swimming_invert_mode` | `"InvertY"` · `"InvertY"` | como el anterior (L76–101) |
| `rumble_strength` · `joystick_deadzone` | 25 · 5 | 0–100 |
| `background_input_mode` | `"On"` | `On`, `Off` |
| `debug_mode` | `false` | oculto |

**`graphics.json`** ([RF] `recompui/src/config/ui_config_tab_graphics.cpp` L227–360; listas de valores en L21–95)

| Clave | Por defecto | Valores |
|---|---|---|
| `res_option` | `"Auto"` | `Original`, `Original2x`, `Auto` |
| `ds_option` | 0 | 0, 2, 4 (número). Solo con `Original` u `Original2x` |
| `ar_option` | `"Expand"` | `Original`, `Expand` |
| `wm_option` | `"Windowed"` (`Fullscreen` en Steam Deck) | `Windowed`, `Fullscreen` |
| `rr_option` · `rr_manual_value` | `"Display"` · 60 | `Original`, `Display`, `Manual` · de 20 a 240 |
| `msaa_option` | `"MSAA2X"` | `None`, `MSAA2X`, `MSAA4X`. Se desactiva si la GPU no admite posiciones de muestra programables |
| `hr_option` | `"Clamp16x9"` | `Original`, `Clamp16x9`, `Expand` |
| `api_option` | `"Auto"` | `Auto`, `D3D12`, `Vulkan`. No está en el menú del juego |
| `hpfb_option` | `"Off"` | `Auto`, `On`, `Off`. No está en el menú del juego |
| `developer_mode` | `false` | oculto |
| `cutscene_aspect_ratio_mode` | `"Clamp16x9"` | `Original`, `Clamp16x9`, `Expand` ([B] `config.cpp` L164–178) |

**`sound.json`**: `main_volume` 100 ([RF] `ui_config_tab_sound.cpp` L29–33) y `bgm_volume` 100 ([B] `config.cpp` L147–154).

**`controls.json`**: los perfiles de mando y teclado de RecompFrontend (`ui_config.cpp` L119). No se toca desde el launcher.

## Mods

- **El mismo sistema que Zelda.** Ver `zelda64recomp.md` para el formato del `mod.json`, las dependencias, `mods.json` y `mod_config\`.
  - Carpetas: `<datos>\mods\`, `<datos>\mod_config\` y `<datos>\mods.json` ([RT] `recomp.cpp` L92–98; `librecomp/include/librecomp/mods.hpp` L64–65).
  - Los mods de código son `.nrm` y los packs de texturas, `.rtz`. Su `game_id` es `bk` ([B] `main.cpp` L380).
- **Instalar en el juego.** Se arrastran a la ventana antes de empezar o se usa «Install Mods» en el menú de mods (README L67).
- **Mod retirado.** `bk_recomp_mod_fov_slider` hasta la 1.1.0 está marcado como roto (`main.cpp` L720).
- **Thunderstore.** La comunidad es `banjo-recompiled`. El README dice que ni el gestor de Thunderstore ni r2modman están soportados: se descargan a mano (README L69).
  - La API es la misma que en Zelda (tabla en `zelda64recomp.md`), con `banjo-recompiled` en lugar de `zelda-64-recompiled`.
  - Recuento a 2026-12-10: 72 paquetes, 12 obsoletos y ninguno NSFW. 15 tienen dependencias.
  - De los 60 vigentes: Mods 44, Misc 6, Modpacks 3, Tools 2 y Libraries 2.
  - Cuatro pasan de 64 MiB: GhostlyDark-BK_Reloaded ≈ 375 MiB, Granvillimus-BKHD_Loulof ≈ 265 MiB, Silicon_Graphics_Enjoyers-BKHD_Loulof ≈ 249 MiB y LT_Schmiddy-RecompExternalPython ≈ 208 MiB.
  - Los más descargados: Asset_Expansion_Pak, BK_Reloaded, ExtendedDrawDistance, AlwaysHighPolyBanjo, BKHD_Loulof, BK_Nostalgia_64 y BK_The_Jiggies_of_Time.
- **Para hacer mods** (README L71): la plantilla BKRecompModTemplate, la documentación en hackmd.io, la de packs de texturas de RT64 y el Discord de modding de N64: Recompiled.
- Las notas de v1.0.2 añaden funciones para que los mods usen el guardado de notas.

## Logros

- El juego no tiene: la búsqueda de código no encuentra nada en el repositorio y no hay paquetes de logros en Thunderstore.
- **Los pone el launcher: 24**, en español, con la lista `bk` del catálogo: aventura 8 y colección 16. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `saves\bk.n64.us.1.0.bin`, la memoria del cartucho, que solo se lee (`src/main/savereaders/more.ts`, `bk`): piezas de puzle, notas, panales, calaveras, movimientos, puzles, hechizos y el final. Mira las tres partidas.
  - El formato, de la decompilación ([n64decomp/banjo-kazooie](https://github.com/n64decomp/banjo-kazooie), `savedata.c`, `fileProgress.c` y `save.h`).
- **Comprobado con partidas de verdad** del cartucho, también completas, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`).
- RecompAchievements pide permiso escrito para usarse desde launchers (ver `zelda64recomp.md`).

## Extras

- `--show-console` abre una consola con la salida del juego.
- Solo un jugador (`main.cpp` L743).
- Notas y jinjos que se guardan, cámara analógica, relación de aspecto de las cinemáticas y vibración.
- **Launchers de terceros.** El equipo no los atiende: en el issue #328 piden repetir el fallo con la release oficial antes de informar.

## Requisitos

- GPU con Direct3D 12.0 (Shader Model 6) o Vulkan 1.2. Las más antiguas: GeForce GT 630, Radeon HD 7750 e Intel HD 510 ([B] `README.md` L33–42).
- CPU x86-64 con SSE4.1 (README L40). No hay versión de Windows para ARM64 (issue #204).
- Controladores de la GPU al día. Las notas de v1.0.2 piden bajar los de Intel de su web.
- Los limitadores de fotogramas externos pueden dar tirones (README L61), y los overlays como MSI Afterburner o Wallpaper Engine, problemas de imagen (L122–123).

## Enlaces

- Mods en Thunderstore: https://thunderstore.io/c/banjo-recompiled/
- Discord de N64: Recompiled: https://discord.gg/AWZThJ4dPf (README L6)
- Plantilla de mods: https://github.com/BanjoRecomp/BKRecompModTemplate
- Documentación de mods: https://hackmd.io/fMDiGEJ9TBSjomuZZOgzNg

## Issues abiertos que afectan a jugar (62 abiertos)

- #328: cierre al arrancar en Windows (`CreateResource failed with error code 0x8007000E`, sin memoria de vídeo). Venía de otro launcher.
- #312 y #262: pantalla negra y cierre al arrancar con controladores viejos o especiales (CRT Emudriver, Radeon Vega 3).
- #264: una partida se borró después de la olla del jefe final (macOS, v1.0.1). Sin forma de repetirlo.
- #182: un mando de Xbox One no responde después de usar Escritorio remoto (fallo de Windows en Gaming.Input).
- #237 y #174: el sonido se silencia, y parones breves.
- #242: los jinjos del jefe final pueden atascar la partida (también pasa en la consola).
- #180: no hay argumento para saltarse la pantalla inicial.

## Antivirus

- **VirusTotal** (consultado el 2026-12-10): ningún antivirus marca `BanjoRecompiled-v1.0.2-Windows.zip` de la v1.0.2.
- **banjorecomp.com no es del proyecto.**
  - Según #314 (2026-08), lo que se descarga de allí trae un programa que roba contraseñas.
  - En #327 (2026-11), un zip pedía contraseña al abrirlo, y el equipo contestó que venía de una página de malware que no es suya.
  - El proyecto pide descargarlo solo de sus releases de GitHub. El launcher solo descarga de ahí, y ni el catálogo ni la app Android enlazan a esa página.
- No lleva aviso: ningún fichero de sus releases está marcado.

## Qué debe hacer el launcher

1. **Entrada del catálogo** (`catalog/catalog.json`), como la de Zelda:
   ```json
   {
     "id": "banjorecomp",
     "name": "Banjo-Kazooie",
     "project": "Banjo: Recompiled",
     "repo": "BanjoRecomp/BanjoRecomp",
     "console": "n64",
     "description": "Banjo-Kazooie como juego nativo de PC: panorámico, altas tasas de fotogramas, notas y jinjos que se guardan, cámara analógica y mods.",
     "requires": "Tu ROM de Banjo-Kazooie para N64, versión USA 1.0 (NTSC-U), en .z64, .n64 o .v64 (no dentro de un .zip). No vale la USA 1.1 ni la europea o la japonesa. SHA-1 de la .z64: 1fe1632098865f639e22c11b9a81ee8f29c75d7a. El juego te la pide la primera vez que lo abres.",
     "tags": ["Panorámico", "Alta tasa de fps", "Mods", "Texturas HD"],
     "asset": "^BanjoRecompiled-v[0-9.]+-Windows\\.zip$",
     "exe": ["BanjoRecompiled.exe"],
     "saves": [
       "{local}/BanjoRecompiled/saves/bk.n64.us.1.0.bin",
       "{local}/BanjoRecompiled/saves",
       "{local}/BanjoRecompiled/*.json",
       "{install}/saves"
     ],
     "links": [
       { "label": "Mods en Thunderstore", "url": "https://thunderstore.io/c/banjo-recompiled/" },
       { "label": "Discord de N64: Recompiled", "url": "https://discord.gg/AWZThJ4dPf" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-banjorecomp-cover-7494ba55.jpg",
       "hero": "https://recomplauncher.com/media/pc-banjorecomp-hero_web-ed2fef19.jpg",
       "logo": "https://recomplauncher.com/media/pc-banjorecomp-logo-f4acf5ec.png",
       "icon": "https://recomplauncher.com/media/pc-banjorecomp-icon-9574d3b2.png"
     },
     "manifest": {
       "folders": {
         "data": [{ "path": "{install}", "if": "{install}/portable.txt" }, { "path": "{local}/BanjoRecompiled" }],
         "mods": [{ "path": "{install}/mods", "if": "{install}/portable.txt" }, { "path": "{local}/BanjoRecompiled/mods" }]
       },
       "config": [
         {
           "id": "graphics",
           "format": "json",
           "file": [{ "path": "{install}/graphics.json", "if": "{install}/portable.txt" }, { "path": "{local}/BanjoRecompiled/graphics.json" }]
         },
         {
           "id": "general",
           "format": "json",
           "file": [{ "path": "{install}/general.json", "if": "{install}/portable.txt" }, { "path": "{local}/BanjoRecompiled/general.json" }]
         }
       ],
       "settings": [
         {
           "id": "api_option",
           "label": "API gráfica",
           "in": "graphics",
           "group": "Gráficos",
           "help": "El juego no la ofrece en su menú. Vulkan puede ir mejor con algunas tarjetas.",
           "defaults": { "api_option": "Auto" },
           "choices": [
             { "label": "Automática", "set": { "api_option": "Auto" } },
             { "label": "Direct3D 12", "set": { "api_option": "D3D12" } },
             { "label": "Vulkan", "set": { "api_option": "Vulkan" } }
           ]
         },
         {
           "id": "msaa_option",
           "label": "Antialiasing (MSAA)",
           "in": "graphics",
           "group": "Gráficos",
           "defaults": { "msaa_option": "MSAA2X" },
           "choices": [
             { "label": "No", "set": { "msaa_option": "None" } },
             { "label": "2x", "set": { "msaa_option": "MSAA2X" } },
             { "label": "4x", "set": { "msaa_option": "MSAA4X" } }
           ]
         },
         {
           "id": "rr_option",
           "label": "Fotogramas por segundo",
           "in": "graphics",
           "group": "Gráficos",
           "defaults": { "rr_option": "Display" },
           "choices": [
             { "label": "Como la consola", "set": { "rr_option": "Original" } },
             { "label": "Los de la pantalla", "set": { "rr_option": "Display" } },
             { "label": "60", "set": { "rr_option": "Manual", "rr_manual_value": "60" } },
             { "label": "120", "set": { "rr_option": "Manual", "rr_manual_value": "120" } },
             { "label": "144", "set": { "rr_option": "Manual", "rr_manual_value": "144" } },
             { "label": "165", "set": { "rr_option": "Manual", "rr_manual_value": "165" } },
             { "label": "240", "set": { "rr_option": "Manual", "rr_manual_value": "240" } }
           ]
         },
         {
           "id": "hpfb_option",
           "label": "Framebuffer de alta precisión",
           "in": "graphics",
           "group": "Gráficos",
           "advanced": true,
           "help": "El juego no lo ofrece en su menú.",
           "defaults": { "hpfb_option": "Off" },
           "choices": [
             { "label": "No", "set": { "hpfb_option": "Off" } },
             { "label": "Automático", "set": { "hpfb_option": "Auto" } },
             { "label": "Sí", "set": { "hpfb_option": "On" } }
           ]
         },
         {
           "id": "note_saving_mode",
           "label": "Guardar notas y jinjos",
           "in": "general",
           "group": "Juego",
           "help": "Como en la versión de Xbox 360: lo que coges no hay que volver a cogerlo al volver al nivel. Cuenta al entrar o salir de un nivel.",
           "defaults": { "note_saving_mode": "On" },
           "choices": [
             { "label": "Notas y jinjos", "set": { "note_saving_mode": "On" } },
             { "label": "Solo notas", "set": { "note_saving_mode": "Notes" } },
             { "label": "Solo jinjos", "set": { "note_saving_mode": "Jinjos" } },
             { "label": "No, como en N64", "set": { "note_saving_mode": "Off" } }
           ]
         },
         {
           "id": "analog_cam_mode",
           "label": "Cámara con el stick derecho",
           "in": "general",
           "group": "Juego",
           "defaults": { "analog_cam_mode": "Off" },
           "choices": [
             { "label": "No", "set": { "analog_cam_mode": "Off" } },
             { "label": "Sí", "set": { "analog_cam_mode": "On" } }
           ]
         }
       ]
     }
   }
   ```
   - Las posiciones de `saves` no se deben cambiar después: las copias y la partida compartida van por posición.
   - No usar `{install}/*.json`: también cogería `.recomp-launcher.json` (como en Zelda).
2. **Partida compartida con Android.** En la entrada `banjorecomp` de `catalog/android.json`:
   ```json
   "crossSave": {
     "pc": "banjorecomp",
     "entries": [
       { "index": 0, "path": "{storage}/Documents/BanjoRecompiled/banjo-kazooie.bin", "kind": "file", "pcName": "bk.n64.us.1.0.bin" }
     ],
     "note": "Primero elige en el juego la carpeta Documents/BanjoRecompiled, vacía (Settings → Save Management → «Choose Save Folder»), y restaura con el juego cerrado del todo. En el móvil los jinjos no se recuerdan, pero la partida no los pierde: al volver al PC siguen ahí."
   }
   ```
3. **Mods de Thunderstore** (prioridad alta). Es la misma tarea que en Zelda, con la comunidad `banjo-recompiled`.
4. **Poner la ROM antes del primer arranque.** Comprobar el SHA-1 y escribir `bk.n64.us.1.0.z64` en `<datos>`, ya en `.z64`.
5. **`--show-console`** como ajuste avanzado de argumentos.

## Prueba en una copia aislada (paso 6)

Hecha el 2026-12-10, igual que la de `2ship.md`: el launcher 0.5.0 (`02fcead`) compilado aparte, un perfil de prueba con la nube apagada y la biblioteca en una carpeta temporal, con el catálogo de `main` (el de la 0.5.0). Además, `LOCALAPPDATA` apuntaba a otra carpeta temporal, para que `{local}` no llegara al `%LOCALAPPDATA%\BanjoRecompiled` de verdad. No se abrió el juego ni se puso ninguna ROM.

- **Instalar.** Eligió `BanjoRecompiled-v1.0.2-Windows.zip` (18 669 475 bytes).
  - El SHA-256 del fichero descargado es `fc34aad4…4dd92`: el `digest` de GitHub y el de este informe.
  - La carpeta queda con los 44 ficheros del zip, `BanjoRecompiled.exe` entre ellos, y la marca.
  - Sale «Jugar»: no hay preparación.
- **Partidas.** La ficha enseña las cuatro rutas de `saves`, en su orden.
  - Con ficheros falsos, la copia lleva la partida (`e0`), la carpeta `saves` con la partida y su `.bak` (`e1`), y `general.json`, `graphics.json` y `mods.json` (`e2`).
  - Deja fuera una ROM falsa, `bk.n64.us.1.0.z64`, puesta en `<datos>`. Sin modo portátil, `{install}/saves` no existe y no aporta nada.
- **Ajustes.** Salen los seis, con «Framebuffer de alta precisión» en los avanzados. Cambiados «Fotogramas por segundo» a 60 y «Guardar notas y jinjos» a «Solo notas», el launcher crea `<datos>` y escribe:
  - `graphics.json`: `{"rr_option": "Manual", "rr_manual_value": 60}`, con el 60 como número;
  - `general.json`: `{"note_saving_mode": "Notes"}`.
- **Gestionar.** Carpetas Juego, Datos y Mods, y los dos enlaces.

## Qué hace ya el launcher y qué falta

Con su entrada en el catálogo:

- **Probado en una copia aislada** (paso 6, 2026-12-10): instalar, partidas, copia y ajustes. Ver «Prueba en una copia aislada».
- **Instalar y actualizar** desde las releases.
- **Copias de la partida**, de las partidas de mods y de los ajustes, también en modo portátil, sin la ROM ni los mods.
- **Partida compartida con Android** (posición 0, con cambio de nombre). El port numera sus versiones a su manera (0.1.2 frente a 1.0.2), así que entre los dos no se avisa de la versión (`versions: "own"`).
- **Carpetas** de datos y de mods, con su variante portátil.
- **Ajustes:** API gráfica, MSAA, fotogramas por segundo, framebuffer de alta precisión, guardar notas y jinjos, y cámara analógica.
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»).

Falta:

- **Mods de Thunderstore** (prioridad alta), junto con Zelda.
- **Poner la ROM desde el launcher** (prioridad media).
- **Avisar en el móvil** si no hay `banjo-kazooie.bin` en `Documents/BanjoRecompiled` (prioridad media): sin esa carpeta elegida en el juego, la partida no se puede compartir.

## No comprobado

- No se ha abierto el juego. El zip sí se ha descargado entero en la prueba del paso 6, y trae los 44 ficheros de la lista.
- Que el port de Android lea de verdad una partida de v1.0.2: se deduce del código, que es el mismo salvo esos 8 bytes. No se ha probado en un móvil.
- Que el juego del móvil acepte un `banjo-kazooie.bin` escrito por otra app en la carpeta elegida. Lo busca por nombre cada vez, así que debería.

## Linux

- Inspeccionado para Linux: 2026-12-18 · Release mirada: `v1.0.2` (2026-07-31) · Modo: **native** (la release trae el juego compilado para Linux x86_64, y el README lo da por bueno en Linux y en la Steam Deck).
- Fuentes abreviadas: **[B]** BanjoRecomp en `v1.0.2` (`ec85963`); **[RT]** N64ModernRuntime en `ca568b6`; **[RF]** RecompFrontend en `d0d90ba`; **[SDL]** libsdl-org/SDL en `release-2.30.3`; **[S2C]** libsdl-org/sdl2-compat en `70eb2f9` (`main`, 2026-12-17); **[R]** el `.tar.gz` de Linux de la v1.0.2, descargado y leído sin ejecutar nada (su lista y, del programa, sus bibliotecas, su glibc y sus símbolos); **[I]** la inspección automática con `--linux`; **[L]** este launcher. «L…» son líneas.
- Es la misma familia que Zelda (ver «Linux» en `zelda64recomp.md`): el mismo runtime, el mismo cuadro de ficheros y las mismas rutas. Aquí va lo que cambia.

### Fichero

- La v1.0.2 trae para Linux `BanjoRecompiled-v1.0.2-Linux-X64.tar.gz` (8 380 240 bytes, sha256 `a34a4d361221171ea638e0165301fff817c53b9cd46167c5affd37867cfc7ad0`, el mismo que publica GitHub), otro de ARM64 y un Flatpak (`…-Linux-Flatpak-X64.zip`) [I]; [R].
- El launcher elige el de x86_64: el Flatpak queda fuera y ARM64 pierde [L] `src/main/platformcore.ts` L100–125. No hace falta `linux.asset`.
- La v1.0.0 y la v1.0.1 lo traían en un `.zip` (`…-Linux-X64.zip`), que el launcher también elige. No se ha mirado por dentro.
- La CI lo compila en Ubuntu 22.04, sin contenedor, con clang 15. Compila e instala SDL2 2.30.3 en esa máquina, pero no lo mete en el tar: el juego usa el SDL2 del sistema [B] `.github/workflows/validate.yml` L5–8, L22–23, L48, L56–61, L94 y L99.

### Qué trae y qué se abre

- 41 entradas, sin carpeta raíz: el programa `BanjoRecompiled` (21 316 648 bytes, con permiso de ejecución), `assets/` y `recompcontrollerdb.txt` [R]; [B] `validate.yml` L99.
- No trae `recomplauncher.json`. `BanjoRecompiled` es el único ELF, y la búsqueda automática lo abre: no hace falta `linux.exe` [L] `src/main/launcher.ts` L254–261; `src/main/manifest.ts` L205.
- Busca `assets/` y `recompcontrollerdb.txt` en el directorio de trabajo [RF] `recompui/src/util/file.cpp` L117–125; [B] `src/main/main.cpp` L703. Abierto desde otro sitio no carga las fuentes y se cierra (#188, cerrado). El launcher lo abre con `cwd` en su carpeta [L] `launcher.ts` L288.
- Sin argumentos en Linux: `--show-console` es solo de Windows [B] `main.cpp` L639 y L646.

### Preparación

- No tiene, como en Windows: el juego pide la ROM con «Load ROM» y la guarda convertida en su carpeta de datos, como `bk.n64.us.1.0.z64` [RT] `librecomp/src/recomp.cpp` L63–65 y L408.
- El cuadro es el de nativefiledialog-extended con GTK 3 ([R] el programa pide `libgtk-3.so.0`). Aquí `NFD_Init()` sí se llama en Linux [B] `main.cpp` L688–689 (issue #61, cerrado el 2026-01-10). El mismo cuadro sale al instalar mods [RF] `recompui/src/composites/ui_mod_menu.cpp` L307.
- En algunos escritorios Wayland, «Load ROM» cierra el juego (#138, abierto):
  - Moudoux: con `SDL_VIDEODRIVER=x11` funciona (2026-01-25);
  - DarioSamo, del proyecto: con el modo portátil (`portable.txt`) y la ROM `.z64` al lado, llamada `bk.n64.us.1.0.z64`, no hace falta el cuadro (2026-01-25);
  - el Flatpak va bien en Fedora 43 con Wayland (2026-01-25), y otro jugador lo arregló compilando nativefiledialog-extended con GTK 4 y sin libdecor (2026-01-28).
- Como en Zelda, `SDL_VIDEODRIVER=x11` vale con el SDL2 de verdad y con sdl2-compat [S2C] `src/sdl2_compat.c` L706 y L957–963, y SDL 2 ya prueba X11 antes que Wayland [SDL] `src/video/SDL_video.c` L67–77.

### Partidas

- En Linux, la carpeta de datos es `$HOME/.config/BanjoRecompiled`, tal cual: no mira `XDG_CONFIG_HOME` [RF] `recompui/src/util/file.cpp` L99–111; [B] `include/banjo_config.h` L11; `README.md` L103–106.
  - `APP_FOLDER_PATH` manda sobre ella ([RF] `file.cpp` L86–90). El launcher no la pone.
  - Con `portable.txt` en el directorio de trabajo, es ese directorio ([RF] `file.cpp` L62–65; README L113–114). Vale `{install}/portable.txt`, como en Windows.
- Sin `linux.saves`, el launcher la buscaría en `~/.local/share/BanjoRecompiled` (`{local}` en Linux), donde el juego no escribe [L] `src/main/platformcore.ts` L29; `src/main/saves.ts` L57–97.
- Los ficheros son los mismos: `saves/bk.n64.us.1.0.bin` (2048 bytes) con su `.bak`, los JSON de ajustes y `mods.json`, escritos por el mismo runtime (ver «Partidas»). Las copias van y vienen entre Windows y Linux, por posición [L] `saves.ts` L68–81.
- La posición 0 es la que se comparte con el móvil (`crossSave`). Una copia hecha en Linux lleva esa posición con la entrada del PC, así que el móvil debería poder restaurarla [L] `saves.ts` L74.

  | index | PC | Linux | kind |
  | --- | --- | --- | --- |
  | 0 | `{local}/BanjoRecompiled/saves/bk.n64.us.1.0.bin` | `{home}/.config/BanjoRecompiled/saves/bk.n64.us.1.0.bin` | file |
  | 1 | `{local}/BanjoRecompiled/saves` | `{home}/.config/BanjoRecompiled/saves` | dir |
  | 2 | `{local}/BanjoRecompiled/*.json` | `{home}/.config/BanjoRecompiled/*.json` | glob |
  | 3 | `{install}/saves` | `{install}/saves` | dir |

### Ajustes, mods y logros

- Los mismos JSON, en la carpeta de datos. `linux.manifest` cambia las `folders` y los `config` del catálogo a `{home}/.config/BanjoRecompiled`, con su variante portátil [L] `src/main/manifestmerge.ts` L17–23, L35 y L38.
- `api_option`: en Linux el juego solo conoce «Auto» y «Vulkan», y no lo enseña en su menú [RF] `recompui/src/config/ui_config_tab_graphics.cpp` L44–65 y L344–351.
  - Un valor que no conoce, como el `D3D12` de una copia de Windows, vuelve a «Auto» [RT] `librecomp/src/config.cpp` L476–487. Aquí no rompe nada, a diferencia de Zelda.
  - En Linux el ajuste no sirve (las dos opciones son Vulkan): `linux.manifest` lo esconde con `"choices": []` [L] `manifestmerge.ts` L39; `src/main/config.ts` L218.
- Steam Deck: el juego la reconoce (placa de Valve o `SteamDeck=1`) y arranca a pantalla completa [RF] `recompui/src/util/steam_deck.cpp` L6–28; `ui_config_tab_graphics.cpp` L17–19.
- Mods: los mismos `.nrm` y `.rtz`, en `~/.config/BanjoRecompiled/mods`.
  - En Linux, el código nativo es una `.so` (o `.so.N`) [RF] `recompui/src/composites/ui_mod_installer.cpp` L11–17; [RT] `librecomp/src/mods.cpp` L173–182. «Open Mods Folder» usa `xdg-open` [RF] `ui_mod_menu.cpp` L296.
  - Un paquete de Thunderstore que solo traiga `.dll` no carga su parte nativa.
- Logros: los del launcher, de la misma partida (`~/.config/BanjoRecompiled/saves`).

### Requisitos y problemas

- Bibliotecas del sistema [R]: SDL2 (`libSDL2-2.0.so.0`), GTK 3 (con GDK, Pango, Cairo, ATK, GdkPixbuf y GLib), FreeType, HarfBuzz y `libatomic.so.1`. No pide `libstdc++.so.6`: el C++ va dentro.
- **glibc 2.35** o más nueva, la de Ubuntu 22.04, donde se compila [R]; [B] `validate.yml` L23. Pide más que Zelda (2.27).
- **SDL2 2.26 o más nueva**: usa `SDL_GetJoystickGUIDInfo` y `SDL_GetWindowSizeInPixels`, que llegaron en la 2.26.0 [R]; [SDL] `WhatsNew.txt` L41–50.
  - En una Steam Deck con SteamOS 3.4.8 se cerraba con «undefined symbol: SDL_GetJoystickGUIDInfo» (#216). Reonu, del proyecto, lo cerró porque esa versión de SteamOS es de mayo de 2023, y pidió reabrirlo si pasa con una actual (2026-01-28).
  - Ubuntu 22.04 tiene la glibc que pide, pero su SDL2 es la 2.0.20 (packages.ubuntu.com): tampoco arranca, como Zelda. Debian 12 trae la 2.26.5 (packages.debian.org).
  - Duda, como en Zelda: el 127 de `exit_codes` es lo que hace el cargador de glibc; no se ha visto con este juego.
- CPU x86-64 con SSE4.1 [B] `README.md` L40. En #143 (cerrado) no arrancaba en un Core 2 Quad Q6700, tampoco con la versión de Windows por Steam.
- Sin ningún dispositivo de sonido no arranca: sale con 1 [B] `main.cpp` L695–700. No va en `exit_codes`: no se ha comprobado que sea el único caso que sale con 1.
- Una gráfica con Vulkan 1.2 [B] `README.md` L33–37.
- Issues de Linux abiertos (consultados el 2026-12-18):
  - #138: «Load ROM» lo cierra en algunos Wayland (ver «Preparación»);
  - #161: Steam Input no llega a la versión de Linux; con la de Windows por Proton, sí;
  - #149: ruido fuerte al cambiar de salida de sonido o al volver de la suspensión, también en la Deck;
  - #317: en el modo juego de la Deck se abre el teclado virtual de Steam al arrancar;
  - #326: el Flatpak se cierra al arrancar (el launcher no usa el Flatpak).
- Steam Deck: el README explica cómo añadir el programa a Steam desde el modo escritorio [B] `README.md` L87–90.

### Proton

- No hace falta: va en «native».
- Con la versión de Windows por Proton, Steam Input sí llega (#161). Con Proton, la partida iría donde en Windows, dentro del prefijo [L] `saves.ts` L66–67.
- Como en Zelda, sería la salida con un SDL2 anterior a la 2.26 o una glibc anterior a la 2.35. Pero el jugador no puede elegir Proton para un juego con versión de Linux: solo el catálogo, con `linux.mode`.

### Entrada `linux` del catálogo

```json
{
  "saves": [
    { "index": 0, "spec": "{local}/BanjoRecompiled/saves/bk.n64.us.1.0.bin", "path": "{home}/.config/BanjoRecompiled/saves/bk.n64.us.1.0.bin", "kind": "file" },
    { "index": 1, "spec": "{local}/BanjoRecompiled/saves", "path": "{home}/.config/BanjoRecompiled/saves", "kind": "dir" },
    { "index": 2, "spec": "{local}/BanjoRecompiled/*.json", "path": "{home}/.config/BanjoRecompiled/*.json", "kind": "glob" },
    { "index": 3, "spec": "{install}/saves", "path": "{install}/saves", "kind": "dir" }
  ],
  "manifest": {
    "start": { "env": { "SDL_VIDEODRIVER": "x11" } },
    "folders": {
      "data": [{ "path": "{install}", "if": "{install}/portable.txt" }, { "path": "{home}/.config/BanjoRecompiled" }],
      "mods": [{ "path": "{install}/mods", "if": "{install}/portable.txt" }, { "path": "{home}/.config/BanjoRecompiled/mods" }]
    },
    "config": [
      { "id": "graphics", "format": "json", "file": [{ "path": "{install}/graphics.json", "if": "{install}/portable.txt" }, { "path": "{home}/.config/BanjoRecompiled/graphics.json" }] },
      { "id": "general", "format": "json", "file": [{ "path": "{install}/general.json", "if": "{install}/portable.txt" }, { "path": "{home}/.config/BanjoRecompiled/general.json" }] }
    ],
    "settings": [{ "id": "api_option", "choices": [] }],
    "exit_codes": {
      "127": "El juego no ha podido arrancar en este Linux: falta una biblioteca del sistema o es demasiado vieja. Pide glibc 2.35 y SDL2 2.26 o más nuevas (Ubuntu 22.04 trae la 2.0.20 de SDL2), GTK 3, FreeType y HarfBuzz."
    }
  },
  "note": "En Linux guarda en ~/.config/BanjoRecompiled y pide glibc 2.35 y SDL2 2.26 o más nuevas (Ubuntu 22.04 no llega), GTK 3, una CPU con SSE4.1 y una gráfica con Vulkan 1.2. Se abre con X11 (XWayland), porque en algunos escritorios Wayland el cuadro para cargar la ROM lo cierra."
}
```

### Fuentes

- Código en https://github.com/BanjoRecomp/BanjoRecomp/tree/v1.0.2: `src/main/main.cpp`, `include/banjo_config.h`, `README.md` y `.github/workflows/validate.yml`.
- RecompFrontend en https://github.com/N64Recomp/RecompFrontend/tree/d0d90ba: `recompui/src/util/file.cpp`, `recompui/src/util/steam_deck.cpp`, `recompui/src/config/ui_config_tab_graphics.cpp`, `recompui/src/composites/ui_mod_installer.cpp` y `ui_mod_menu.cpp`. Runtime en https://github.com/N64Recomp/N64ModernRuntime/tree/ca568b6: `librecomp/src/config.cpp`, `mods.cpp` y `recomp.cpp`.
- SDL: https://github.com/libsdl-org/SDL/tree/release-2.30.3 (`WhatsNew.txt`, `src/video/SDL_video.c`) y https://github.com/libsdl-org/sdl2-compat (`src/sdl2_compat.c`, en `70eb2f9`). Versiones de SDL2: https://packages.ubuntu.com/jammy/libsdl2-2.0-0 y https://packages.debian.org/bookworm/libsdl2-2.0-0.
- Release https://github.com/BanjoRecomp/BanjoRecomp/releases/tag/v1.0.2: el `.tar.gz` de Linux, descargado y leído sin ejecutar nada, y la inspección automática con `--linux`.
- Issues https://github.com/BanjoRecomp/BanjoRecomp/issues/138, /161, /149, /317, /326, /216, /188, /143 y /61, consultados el 2026-12-18.
- Launcher: `src/main/platformcore.ts` (`xdgDirs`, `pickLinuxAsset`), `manifest.ts` (`gameManifest`, `findExecutables`), `manifestmerge.ts`, `config.ts`, `saves.ts` (`saveTargets`) y `launcher.ts` (`play`).

### Qué hace ya el launcher en Linux y qué falta

- Hecho:
  - baja el `.tar.gz` de x86_64 y abre `BanjoRecompiled` desde su carpeta, que es lo que necesita para cargar `assets/` (#188);
  - el modo portátil funciona igual, porque el juego se abre desde su carpeta;
  - con la entrada `linux` del catálogo (2026-12-19), las partidas, las carpetas y los ajustes en `~/.config/BanjoRecompiled`, `SDL_VIDEODRIVER=x11`, el ajuste de la API escondido y el aviso del código 127.
- Falta:
  - **Poner la ROM desde el launcher** (prioridad alta en Linux; media en Windows): escribir `bk.n64.us.1.0.z64` en `~/.config/BanjoRecompiled` se salta el cuadro que lo cierra en algunos Wayland (#138). Es lo que propone el proyecto, en modo portátil.
  - **Probar el `SDL_VIDEODRIVER=x11`** (prioridad media), como en Zelda: en GNOME con Wayland, en KDE y en la Deck.
  - **Mods de Thunderstore en Linux** (prioridad media, con la tarea de Zelda): las `.so` en vez de las `.dll`.
  - **Mirar las bibliotecas antes de instalar** (prioridad baja, launcher): glibc 2.35 y SDL2 2.26.
