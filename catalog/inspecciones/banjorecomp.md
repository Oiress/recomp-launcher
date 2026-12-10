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

- No tiene: la búsqueda de código no encuentra nada en el repositorio y no hay paquetes de logros en Thunderstore.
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
- **Sin pestaña Logros:** el juego no tiene.

Falta:

- **Mods de Thunderstore** (prioridad alta), junto con Zelda.
- **Poner la ROM desde el launcher** (prioridad media).
- **Avisar en el móvil** si no hay `banjo-kazooie.bin` en `Documents/BanjoRecompiled` (prioridad media): sin esa carpeta elegida en el juego, la partida no se puede compartir.

## No comprobado

- No se ha abierto el juego. El zip sí se ha descargado entero en la prueba del paso 6, y trae los 44 ficheros de la lista.
- Que el port de Android lea de verdad una partida de v1.0.2: se deduce del código, que es el mismo salvo esos 8 bytes. No se ha probado en un móvil.
- Que el juego del móvil acepte un `banjo-kazooie.bin` escrito por otra app en la carpeta elegida. Lo busca por nombre cada vez, así que debería.
