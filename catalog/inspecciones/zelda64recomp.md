# Zelda: Majora's Mask · Zelda 64: Recompiled

- Repositorio: Zelda64Recomp/Zelda64Recomp · Licencia: GPL-3.0 · Inspeccionado: 2026-12-05
- Última release: v1.2.2 (2025-08-27) · Fichero de Windows: `Zelda64Recompiled-v1.2.2-Windows.zip` (28,9 MB, sha256 `d02b95f1cf5e4d44d6587fa6136c6db521f61aa41ba8700c05f91bea8b0a26d0`) · `asset`: `^Zelda64Recompiled-v[0-9.]+[-_]Windows(-x64)?\.zip$`
- Manifiesto (`recomplauncher.json`): no.
- La expresión cubre los 7 nombres publicados (`…-v1.1.0_Windows.zip`, `…-v1.1.1-Windows-x64.zip` y el resto `…-Windows.zip`). Hoy la heurística de `src/main/releases.ts` ya elige bien el de v1.2.2.
- Fuentes abreviadas: **[Z]** Zelda64Recomp en `v1.2.2`; **[RT]** N64Recomp/N64ModernRuntime en `df7e820` (submódulo `lib/N64ModernRuntime` de v1.2.2); **[L]** este launcher. «L…» son líneas.
- La rama `dev` lleva 6 commits más que v1.2.2, sin cambios de rutas ni de formatos.

## Qué pone el jugador

- **ROM.** Solo la de N64 de Majora's Mask, versión USA (NTSC-U), la normal (no la «descomprimida» que se usa para compilar).
  - SHA-1 `d6133ace5afaa0882cf214cf88daba39e266c078` ([Z] `BUILDING.md` L39 y L77).
  - El juego la reconoce por XXH3-64 `0xEF18B4A9E2386169` y por el nombre interno `ZELDA MAJORA'S MASK` (offset 0x20). Su id es `mm.n64.us.1.0` ([Z] `src/main/main.cpp` L353–356; [RT] `librecomp/src/recomp.cpp` L380–384).
- **Formatos.** Detecta el orden de bytes por los 4 primeros, no por la extensión ([RT] `recomp.cpp` L302–376):
  - `80 37 12 40` es `.z64` y se usa tal cual;
  - `40 12 37 80` (`.n64`, cambiado de 4 en 4) y `37 80 40 12` (`.v64`, de 2 en 2) se convierten a `.z64`;
  - un `.zip` o `.7z` no vale: se lee el fichero en bruto y sale `NotARom`.
- **Errores** ([Z] `src/ui/ui_launcher.cpp` L7–30): `FailedToOpen`, `NotARom`, `IncorrectRom` (otro juego), `IncorrectVersion` (mismo nombre interno, otra región o revisión) y `OtherError`. No admite otras versiones ([Z] `README.md` L127).

## Preparación

- **El juego pide la ROM él mismo.** Su pantalla inicial muestra «Select ROM» (diálogo de ficheros sin filtro) y, con la ROM ya válida, el botón de empezar ([Z] `assets/launcher.rml` L38–42; `src/ui/ui_launcher.cpp` L19).
- **No hay argumento para la ROM.** El único argumento de línea de comandos es `--show-console` ([Z] `src/main/main.cpp` L593–600).
- **Copia guardada.** La ROM validada se guarda ya convertida en `<datos>\mm.n64.us.1.0.z64`, de 32 MiB ([RT] `recomp.cpp` L64).
  - En cada arranque se recalcula el hash. Si no cuadra, el juego borra esa copia y vuelve a pedir la ROM (L185–195).
  - Por eso el launcher puede dejarla preparada: basta escribir ahí la ROM normalizada y verificada.
- **Contenido del zip** según la CI (no se ha abierto el zip publicado): `Zelda64Recompiled.exe`, `SDL2.dll`, `dxcompiler.dll`, `dxil.dll`, `assets\` y `recompcontrollerdb.txt` ([Z] `.github/workflows/validate.yml` L318–335).
- **Requisitos.** GPU con Direct3D 12.0 (Shader Model 6) o Vulkan 1.2 ([Z] `README.md` L38).
- **Otros.** Lee `recompcontrollerdb.txt` junto al exe (`main.cpp` L646) y fuerza `SDL_AUDIODRIVER=wasapi` (L630).

## Partidas

- **Carpeta de datos (`<datos>`).** `%LOCALAPPDATA%\Zelda64Recompiled\`, es decir, FOLDERID_LocalAppData + `Zelda64Recompiled` ([Z] `src/game/config.cpp` L134–157; `include/zelda_config.h` L10; `README.md` L122).
- **Modo portátil.** Si hay un `portable.txt` en el *directorio de trabajo*, `<datos>` pasa a ser ese directorio (`config.cpp` L135–138; `README.md` L135).
  - El launcher arranca el juego con `cwd` = carpeta del exe ([L] `src/main/launcher.ts` L226), así que un `portable.txt` junto al exe funciona.
- **Partida.** `<datos>\saves\mm.n64.us.1.0.bin`, una imagen FlashRAM en bruto de 0x20000 bytes (128 KiB) ([RT] `librecomp/src/pi.cpp` L99–112 y L213; `flash.cpp` L11).
- **Escritura segura.** Escribe `<f>.temp`, copia el fichero anterior a `<f>.bak` y sustituye. Al leer, si falla, usa `.bak` ([RT] `librecomp/src/files.cpp` L3–45). Los JSON de ajustes se escriben igual.
- **Partidas de mods.** Un mod puede cambiar de fichero con `recomp_change_save_file`, que guarda en `<datos>\saves\<mod_id>\<nombre>.bin` ([RT] `librecomp/src/mod_config_api.cpp` L77–84; `pi.cpp` L107–112).
- **Guardado rápido.** Desactivado en v1.2.2 (`#if 0` en [Z] `src/game/quicksaving.cpp`).
- **Qué no copiar.** Ni `mods\` ni `mm.n64.us.1.0.z64`. La ROM pesa 32 MiB, por debajo del límite de 64 MB de `saves.ts`, así que entraría si se copiase `<datos>` entero.

## Ajustes

Son cuatro JSON en `<datos>` ([Z] `config.cpp` L21–24). Los enumerados van como texto. Conviene tocarlos con el juego cerrado, porque el juego los reescribe desde su menú.

**`general.json`** (`config.cpp` L234–260; enumerados en `include/zelda_config.h`; menú en `assets/config_menu/general.rml`)

| Clave | Por defecto | Valores |
|---|---|---|
| `targeting_mode` | `"Switch"` | `Switch`, `Hold` |
| `background_input_mode` | `"On"` | `On`, `Off` |
| `rumble_strength` · `gyro_sensitivity` | 25 · 50 | 0–100 |
| `mouse_sensitivity` · `joystick_deadzone` | 0 (50 en Steam Deck) · 5 | 0–100 |
| `autosave_mode` | `"On"` | `On`, `Off` |
| `camera_invert_mode` | `"InvertY"` | `InvertNone`, `InvertX`, `InvertY`, `InvertBoth` |
| `analog_cam_mode` | `"Off"` | `On`, `Off` |
| `analog_camera_invert_mode` | `"InvertNone"` | como `camera_invert_mode` |
| `debug_mode` | `false` | muestra la pestaña Debug: ir a escena/zona/entrada, día 0–7, hora 0–23, minuto 0–59 (`src/ui/ui_config.cpp` L953 y L991–999; `assets/config_menu/debug.rml` L62–89) |

**`graphics.json`** (`config.cpp` L94–119; valores en [RT] `ultramodern/include/ultramodern/config.hpp` L83–130; menú en `assets/config_menu/graphics.rml`)

| Clave | Por defecto | Valores |
|---|---|---|
| `res_option` | `"Auto"` | `Original`, `Original2x`, `Auto` |
| `wm_option` | `"Windowed"` (`Fullscreen` en Steam Deck) | `Windowed`, `Fullscreen` |
| `hr_option` | `"Clamp16x9"` | `Original`, `Clamp16x9` (menú: «16:9»), `Full` (menú: «Expand») |
| `api_option` | `"Auto"` | `Auto`, `D3D12`, `Vulkan`, `Metal`. No está en el menú del juego |
| `ds_option` | 1 | el menú ofrece 1, 2 y 4 |
| `ar_option` | `"Expand"` | `Original`, `Expand`, `Manual` (este último no está en el menú) |
| `msaa_option` | `"MSAA2X"` | `None`, `MSAA2X`, `MSAA4X`, `MSAA8X` (el menú llega a 4x) |
| `rr_option` · `rr_manual_value` | `"Display"` · 60 | `Original`, `Display`, `Manual` · deslizador de 20 a 360 |
| `hpfb_option` | `"Auto"` | `Auto`, `On`, `Off`. No está en el menú |
| `developer_mode` | `false` | oculto |

**`sound.json`** (`config.cpp` L460–476; valores por defecto en `src/ui/ui_config.cpp` L364–370): `main_volume` 100 y `bgm_volume` 100 (de 0 a 100), y `low_health_beeps` `true`.

**`controls.json`** (`config.cpp` L387–451):
- Forma: `{"keyboard": {NOMBRE: [{"input_type": n, "input_id": n}, …]}, "controller": {…}}`, con un máximo de 2 asignaciones por acción (`include/recomp_input.h` L154).
- Nombres: `A`, `B`, `Z`, `START`, `L`, `R`, `C_UP`, `C_LEFT`, `C_DOWN`, `C_RIGHT`, `DPAD_UP`, `DPAD_RIGHT`, `DPAD_DOWN`, `DPAD_LEFT`, `Y_AXIS_POS`, `Y_AXIS_NEG`, `X_AXIS_NEG`, `X_AXIS_POS`, `TOGGLE_MENU`, `ACCEPT_MENU` y `APPLY_MENU` (`include/recomp_input.h` L21–45).
- `input_type` (`src/game/input.cpp` L52–58):
  - 0: ninguno;
  - 1: teclado, con `input_id` = SDL_Scancode;
  - 2: ratón;
  - 3: botón de mando;
  - 4: eje de mando, con eje SDL + 1 y en negativo para la dirección negativa.
- No sigue el formato «una acción por línea», así que el editor `bindings` del launcher no encaja.

## Mods

- **Carpetas.** Al arrancar, el juego crea `<datos>\mods\` y `<datos>\mod_config\` y usa `<datos>\mods.json` ([RT] `recomp.cpp` L87–102). Hay mods desde v1.2.0, que también añadió los packs de texturas (notas de la release v1.2.0).
- **Qué se carga.** Solo el primer nivel de `mods\`, sin entrar en subcarpetas ([RT] `librecomp/src/mods.cpp` L808–840; [Z] `main.cpp` L721–732):
  - ficheros `.nrm`: un zip con `mod.json`;
  - ficheros `.rtz`: packs de texturas RT64, un zip con `rt64.json` y `mod.json` opcional;
  - cada subcarpeta se trata como un mod desempaquetado y necesita su `mod.json`;
  - el resto se ignora.
- **Bibliotecas nativas.** Las `.dll` van junto al `.nrm`, como `mods\<nombre>.dll`, y se declaran en `native_libraries` (`mods.cpp` L306–308). Un `.offline.nrm` es solo para desarrolladores (L2297–2300).
- **`mod.json` dentro del `.nrm`** ([RT] `librecomp/src/mod_manifest.cpp` L174–186 y L324–334):
  - obligatorias: `game_id` (= `mm`), `id`, `display_name`, `version` y `authors`;
  - opcionales: `description`, `short_description`, `minimum_recomp_version`, `enabled_by_default` (por defecto `true`), `dependencies` y `optional_dependencies` (`"id"` o `"id:x.y.z"`), y `native_libraries` (`{"lib": ["export", …]}`);
  - `config_schema.options[]` con `id`, `name`, `description`, `type` (`Enum`, `Number` o `String`), `options`, `default`, `min`, `max`, `step`, `precision` y `percent`;
  - miniatura: `thumb.dds` o `thumb.png` (L853–859); código: `mod_binary.bin` y `mod_syms.bin` (`mods.cpp` L253–254).
- **Activar y ordenar.** `mods.json` es `{"enabled_mods": ["id", …], "mod_order": ["id", …]}` (`mods.cpp` L691–720).
  - Un mod nuevo se activa si tiene `enabled_by_default`.
  - Las dependencias obligatorias se activan solas y no se guardan en `enabled_mods`.
  - Si falta una dependencia da `MissingDependency`; si su versión es menor de la pedida, `WrongDependencyVersion`.
  - Los mods con dependencias no se pueden activar ni desactivar con la partida en marcha; los packs de texturas sí (`allow_runtime_toggle`, [Z] `main.cpp` L724).
- **Ajustes por mod.** Van en `mod_config\<mod_id>.json`: `{"mod_id", "mod_version", "recomp_version", "storage": {"<option_id>": valor}}` (`mods.cpp` L652–656 y L784).
  - `Enum` se guarda como el texto de la opción, `Number` como double y `String` como texto.
  - Si `mod_id` no coincide, el fichero se ignora.
- **Mod integrado.** `mm_recomp_dpad_builtin` (cruceta). Un `.nrm` con el mismo id en `mods\` lo sustituye ([Z] `main.cpp` L658; `mods/BUILTIN_MODS.md`).
- **Instalador del propio juego.** Se arrastra a la ventana o se usa «Install Mods», con «Refresh» y «Open Mods Folder» al lado ([Z] `src/ui/ui_mod_menu.cpp` L261–285 y L688–699). Lo que hace ([Z] `src/ui/ui_mod_installer.cpp` L6–215 y L290–312):
  - un `.nrm` o `.rtz` suelto se copia a `mods\<nombre>`;
  - en un zip extrae cada entrada `.nrm` o `.rtz` a `mods\<ruta dentro del zip>`, así que falla si va dentro de una carpeta;
  - las `.dll` del zip las asocia al primer `.nrm`;
  - escribe `.new`, renombra el viejo a `.old` y sustituye;
  - rechaza las `.dll` sueltas.
  - Las notas de v1.2.0 avisan de que arrastrar mods en el menú principal puede desactivarlos.
- **Packs de texturas (`.rtz`).** Son un zip con `rt64.json`, texturas DDS o PNG y una caché de mipmaps. Por defecto vienen comprimidos con zstd, aunque `--deflate` y `--store` son opcionales. Se cargan sin extraer (rt64/rt64 `TEXTURE-PACKS.md` L200–222).
  - yauzl solo lee los métodos 0 y 8 (`node_modules/yauzl/index.js` L573–577), así que el launcher debe copiar el `.rtz` sin abrirlo.
- **Thunderstore.** La comunidad es `zelda-64-recompiled`. El README dice que ni el gestor de Thunderstore ni r2modman están soportados: hay que usar «Manual Download» ([Z] `README.md` L72).

  | Para qué | Llamada (sin autenticación) |
  |---|---|
  | Todo | `GET https://thunderstore.io/c/zelda-64-recompiled/api/v1/package/` |
  | Categorías | `GET https://thunderstore.io/api/experimental/community/zelda-64-recompiled/category/` |
  | Búsqueda por páginas | `GET https://thunderstore.io/api/cyberstorm/listing/zelda-64-recompiled/?ordering=most-downloaded\|top-rated\|newest\|last-updated&page=N&q=…` |
  | Ficha | `GET https://thunderstore.io/api/experimental/package/{ns}/{name}/` |
  | README y changelog (Markdown) | `…/api/experimental/package/{ns}/{name}/{ver}/readme/` y `…/changelog/` |
  | Métricas | `GET https://thunderstore.io/api/v1/package-metrics/{ns}/{name}/` |
  | Descarga | `https://thunderstore.io/package/download/{ns}/{name}/{ver}/` → 302 a `https://ccdn.thunderstore.io/live/repository/packages/{ns}-{name}-{ver}.zip` |

  - El listado v1 trae, por paquete, `full_name`, `owner`, `categories`, `is_deprecated`, `has_nsfw_content`, `rating_score`, `date_updated` y `versions[]` con `version_number`, `dependencies`, `download_url`, `downloads`, `file_size`, `icon` y `description`.
  - No da hashes, solo `file_size`.
  - Recuento a 2026-12-05: 218 paquetes, de los que 25 están obsoletos y 2 son NSFW. 80 tienen dependencias (`Owner-Name-x.y.z`), y todas se resuelven dentro de la comunidad.
  - Categorías: Mods 185, Libraries 21, Misc 8, Audio 7, Tools 4 y Modpacks 2.
  - Seis pasan de 64 MiB: GhostlyDark-MM_Reloaded ≈ 4,2 GiB, Nerrel-MMN64HD ≈ 3,3 GiB, tres bandas sonoras de 233 a 394 MiB y LT_Schmiddy-RecompExternalPython ≈ 207 MiB.
  - No se ha comprobado la estructura interna de los zip: no se han descargado paquetes.

## Logros

- No tiene: no se ha encontrado código de logros en [Z] ni en [RT], ni ningún paquete de logros en Thunderstore.
- RecompAchievements (elripalda/RecompAchievements) pide permiso escrito para usarse desde launchers (su README).

## Extras

- `--show-console` abre una consola y le manda stdout y stderr (`main.cpp` L596–603). Fichero de log: no encontrado en el código revisado.
- No tiene comprobador de actualizaciones (no se ha encontrado en [Z]). Las partidas viven fuera de la carpeta del juego, así que actualizar encima no las toca (notas de v1.2.2).
- Apuntado con giroscopio (DualShock 4, DualSense, Switch Pro) y con ratón ([Z] `README.md` L79–82 y L115).
- El aleatorizador es un mod, MMRecompRando, que se descarga de sus releases de GitHub ([Z] `README.md` L132).
- `config_example.cheats.json` está en el repo pero ningún código de `src/` lo lee.

## Qué debe hacer el launcher

1. **Completar la entrada del catálogo** (`catalog/catalog.json`):
   ```json
   "requires": "Tu ROM de The Legend of Zelda: Majora's Mask para N64, versión USA, en .z64, .n64 o .v64 (no dentro de un .zip).",
   "asset": "^Zelda64Recompiled-v[0-9.]+[-_]Windows(-x64)?\\.zip$",
   "exe": ["Zelda64Recompiled.exe"],
   "saves": ["{local}/Zelda64Recompiled/saves", "{local}/Zelda64Recompiled/*.json", "{install}/saves"]
   ```
   - `{install}/saves` cubre el modo portátil. `saveTargets` se salta lo que no existe y las copias van por posición, así que no conviene cambiar el orden después.
   - No usar `{install}/*.json`: el comodín de `saves.ts` también cogería `.recomp-launcher.json`.
2. **Pestaña Mods con Thunderstore** (la carencia más visible):
   - **Origen.** Una sola llamada v1 con caché. Ocultar `is_deprecated` y NSFW; filtrar por `categories`.
   - **Dependencias.** Resolverlas de forma recursiva.
   - **Descarga.** Comprobar el tamaño contra `file_size` y que el zip abre, porque no hay hash.
   - **Colocación.** Copiar cada `.nrm`, `.rtz` y `.dll` del zip al primer nivel de `<datos>\mods\`, por nombre de fichero, sin subcarpetas: el juego trataría cada carpeta como un mod roto. Ignorar `manifest.json`, `README.md`, `icon.png` y lo demás.
   - **Seguridad.** Escribir `.new` y renombrar, y solo con el juego cerrado. Avisar cuando el paquete trae `.dll`, porque es código nativo.
   - **Paquetes grandes.** `MAX_PACKAGE` (64 MiB, `src/main/mods.ts`) es para Modtopia. Thunderstore necesita su propio camino: descarga en streaming y comprobación de espacio libre (hasta ≈ 4,2 GiB).
   - **Lista y orden.** Leer el `mod.json` de cada `.nrm` y escribir `mods.json` (`enabled_mods` y `mod_order`). Un `.rtz` sin `mod.json` usa el nombre del fichero como id.
   - **Ajustes por mod.** Un formulario a partir de `config_schema` que escriba `mod_config\<id>.json`.
   - **Otros.** Un botón «Abrir carpeta de mods». No ofrecer mods a versiones anteriores a 1.2.0.
3. **Preparar la ROM antes del primer arranque.**
   - Pedirla con filtro `.z64;.n64;.v64`.
   - Normalizar el orden de bytes según la cabecera y comprobar el SHA-1 `d6133ace…`.
   - Escribirla en `%LOCALAPPDATA%\Zelda64Recompiled\mm.n64.us.1.0.z64`, o en `{install}\` si existe `portable.txt`.
   - Explicar en castellano qué pasa: no es una ROM, es otro juego o es otra versión.
4. **Ajustes en el launcher.** Hace falta un manifiesto integrado de respaldo (por ejemplo, que `loadManifest` lo busque por id de catálogo), porque la release no trae ninguno.
   - Cuatro `config` en formato `json`, cada uno con `file: [{"path":"{install}/graphics.json","if":"{install}/portable.txt"},{"path":"{local}/Zelda64Recompiled/graphics.json"}]`.
   - `jsonSet` ya convierte números y booleanos.
   - Merecen fila, porque el juego no los ofrece: `api_option` (`Auto`, `D3D12`, `Vulkan`), `hpfb_option` y `msaa_option=MSAA8X`. También `rr_option` con `rr_manual_value` como deslizador de 20 a 360.
   - Opciones avanzadas: `debug_mode` y un ajuste de argumentos con `--show-console`.
5. **Logros.** Decir que el juego no tiene logros, u ocultar la pestaña.
6. **Carpetas.** Botones para abrir `<datos>`, `mods` y `saves`, con su variante portátil.

## Qué hace ya el launcher y qué falta

Hecho:

- **Entrada completa:** `asset`, `exe`, partidas (también en modo portátil) y enlace a Thunderstore.
- **Ajustes sin manifiesto del juego.**
  - Ficheros: `graphics.json` y `general.json`, en la carpeta del juego (modo portátil) o en `%LOCALAPPDATA%`.
  - Ajustes: API gráfica, MSAA, fotogramas por segundo, framebuffer de alta precisión y pestaña de depuración.
- **Carpetas de datos y de mods**, con su variante portátil.
- **Sin pestaña Logros:** el juego no tiene.

Falta:

- **Mods de Thunderstore** (prioridad alta). Está propuesto como tarea aparte: descarga, dependencias, colocación en `mods\`, `mods.json` y ajustes por mod.
- **Preparar la ROM** (prioridad media): pedirla, corregir el orden de bytes, comprobar el SHA-1 y dejarla donde la busca el juego.
  - Motivo: hoy la pide el propio juego en su primera pantalla, así que no bloquea.
- **Deslizadores** (prioridad baja): `rr_manual_value` de 20 a 360.
  - Motivo: el editor de ajustes aún no tiene deslizadores.

## Fuentes

- Releases: https://github.com/Zelda64Recomp/Zelda64Recomp/releases/tag/v1.2.2 · https://github.com/Zelda64Recomp/Zelda64Recomp/releases/tag/v1.2.0 · lista: `gh api repos/Zelda64Recomp/Zelda64Recomp/releases`.
- Código del juego (https://github.com/Zelda64Recomp/Zelda64Recomp/tree/v1.2.2):
  - `src/main/main.cpp`, `src/game/config.cpp`, `src/game/input.cpp`, `src/game/controls.cpp`, `src/game/quicksaving.cpp`;
  - `src/ui/ui_launcher.cpp`, `ui_config.cpp`, `ui_mod_menu.cpp`, `ui_mod_installer.cpp`;
  - `include/zelda_config.h`, `include/recomp_input.h`, `assets/launcher.rml`, `assets/config_menu/*.rml`;
  - `mods/BUILTIN_MODS.md`, `README.md`, `BUILDING.md`, `.gitmodules`, `.github/workflows/validate.yml`.
- Runtime (https://github.com/N64Recomp/N64ModernRuntime/tree/df7e820d8c55e4fcb4616c210cbb2c01b25cd48c):
  - `librecomp/src/recomp.cpp`, `pi.cpp`, `flash.cpp`, `files.cpp`, `mods.cpp`, `mod_manifest.cpp`, `mod_config_api.cpp`;
  - `ultramodern/include/ultramodern/config.hpp`.
- Texturas: https://github.com/rt64/rt64/blob/main/TEXTURE-PACKS.md
- Thunderstore: las URL de la tabla, consultadas el 2026-12-05. La redirección de descarga se comprobó solo con cabeceras (HEAD a `Zuke/Frog_CT/1.0.2`).
- Logros: https://github.com/elripalda/RecompAchievements (README).
- Launcher (`E:\Github\Recomp-Launcher\src\main\`): `launcher.ts` (`cwd`), `saves.ts` (`saveTargets`, `wildcard`), `manifest.ts` (`loadManifest`, `resolvePathEntries`), `config.ts` (`jsonSet`), `mods.ts` (`MAX_PACKAGE`), `releases.ts` (`scoreAsset`) y `archive.ts`.
