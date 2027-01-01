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

- El juego no tiene: no se ha encontrado código de logros en [Z] ni en [RT], ni ningún paquete de logros en Thunderstore.
- **Los pone el launcher: 32** de los 33 de la lista `mm` del catálogo, en español, la misma de 2 Ship 2 Harkinian. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `saves\mm.n64.us.1.0.bin`, la memoria del cartucho, que solo se lee (`src/main/savereaders/zelda.ts`, `mm64`): de las dos partidas, la del principio del ciclo y la de la estatua, con la suma de control de cada una. Si una está mal, mira su copia de seguridad.
  - Falta el de terminar la aventura: la partida no lo apunta.
  - El formato, de la decompilación ([zeldaret/mm](https://github.com/zeldaret/mm), `z64save.h`), que también usa 2 Ship 2 Harkinian.
- **Comprobado con partidas de verdad**, también completas, y con partidas hechas a mano (`tests/logros-partidas.mjs`).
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
5. **Logros.** El juego no tiene: los pone el launcher, con lo que dice la partida (ver «Logros»).
6. **Carpetas.** Botones para abrir `<datos>`, `mods` y `saves`, con su variante portátil.

## Qué hace ya el launcher y qué falta

Hecho:

- **Entrada completa:** `asset`, `exe`, partidas (también en modo portátil) y enlace a Thunderstore.
- **Ajustes sin manifiesto del juego.**
  - Ficheros: `graphics.json` y `general.json`, en la carpeta del juego (modo portátil) o en `%LOCALAPPDATA%`.
  - Ajustes: API gráfica, MSAA, fotogramas por segundo, framebuffer de alta precisión y pestaña de depuración.
- **Carpetas de datos y de mods**, con su variante portátil.
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»).

Falta:

- **Mods de Thunderstore** (prioridad alta). Está propuesto como tarea aparte: descarga, dependencias, colocación en `mods\`, `mods.json` y ajustes por mod.
- **Preparar la ROM** (prioridad media): pedirla, corregir el orden de bytes, comprobar el SHA-1 y dejarla donde la busca el juego.
  - Motivo: hoy la pide el propio juego en su primera pantalla, así que no bloquea.
- **Deslizadores** (prioridad baja): `rr_manual_value` de 20 a 360.
  - Motivo: el editor de ajustes aún no tiene deslizadores.

## Linux

- Inspeccionado para Linux: 2026-12-18 · Release mirada: `v1.2.2` (2025-08-27) · Modo: **native** (la release trae el juego compilado para Linux x86_64, y el README lo da por bueno en Linux y en la Steam Deck).
- Fuentes abreviadas: **[Z]** Zelda64Recomp en `v1.2.2` (`54950a1`); **[RT]** N64ModernRuntime en `df7e820`; **[RT64]** rt64/rt64 en `23cab60` (submódulo `lib/rt64`); **[NFD]** btzy/nativefiledialog-extended en `17b6e8c` (submódulo de RT64); **[SDL]** libsdl-org/SDL en `release-2.30.3`; **[S2C]** libsdl-org/sdl2-compat en `70eb2f9` (`main`, 2026-12-17); **[R]** el zip de Linux de la v1.2.2, descargado y leído sin ejecutar nada (la lista del tar y, del programa, sus bibliotecas, su glibc y sus símbolos); **[I]** la inspección automática con `--linux`; **[L]** este launcher. «L…» son líneas.

### Fichero

- La v1.2.2 trae para Linux `Zelda64Recompiled-v1.2.2-Linux-X64.zip` (18 638 525 bytes, sha256 `de8b19cdb4e3ad0c10fd6d8127f7a6cc2a9eba106d89c753439178b718887c42`, el mismo que publica GitHub), otro de ARM64 y un Flatpak (`…-Linux-Flatpak-X64.zip`) [I]; [R].
- El launcher elige el de x86_64: el Flatpak queda fuera y ARM64 pierde [L] `src/main/platformcore.ts` L100–125 (`scoreLinuxAsset`, `pickLinuxAsset`). En las releases de 2024 gana el `.tar.gz` al AppImage. No hace falta `linux.asset`.
- Desde la v1.2.0 no se publica el AppImage, «por problemas con el selector de ficheros» (notas de la v1.2.0). La CI lo sigue haciendo [Z] `.github/workflows/validate.yml` L102–109.
- La CI lo compila en un contenedor de Ubuntu 18.04 (`dcvz/n64recomp:ubuntu-18.04`) con clang 17, y lo empaqueta con `tar -czf Zelda64Recompiled.tar.gz Zelda64Recompiled assets/ recompcontrollerdb.txt` [Z] `validate.yml` L24–27, L90 y L96.

### Qué trae y qué se abre

- El zip lleva un solo fichero, `Zelda64Recompiled.tar.gz`. Dentro, sin carpeta raíz (45 entradas): el programa `Zelda64Recompiled`, con permiso de ejecución, `assets/` y `recompcontrollerdb.txt` [R].
- Al instalar, el launcher saca ese tar, lo borra y marca los ejecutables [L] `src/main/archive.ts` L147 y L170–177; `src/main/installer.ts` L148–150.
- No trae `recomplauncher.json`. `Zelda64Recompiled` es el único ELF, y la búsqueda automática lo abre: no hace falta `linux.exe` [L] `src/main/launcher.ts` L254–261; `src/main/manifest.ts` L205 (`findExecutables`).
- Busca `assets/` y `recompcontrollerdb.txt` en el directorio de trabajo: en Linux, `get_program_path()` es una ruta vacía, salvo en el Flatpak [Z] `src/main/support.cpp` L48–60; `src/main/main.cpp` L646. El launcher lo abre con `cwd` en la carpeta del juego, así que los encuentra [L] `launcher.ts` L288.
- No tiene argumentos en Linux: `--show-console` solo existe en Windows [Z] `main.cpp` L589–608.

### Preparación

- No tiene, como en Windows. La primera vez el juego pide la ROM («Select ROM») y la guarda ya convertida en su carpeta de datos, como `mm.n64.us.1.0.z64`. En cada arranque solo la comprueba [RT] `librecomp/src/recomp.cpp` L63–64, L185–195 y L396.
- En Linux el cuadro es el de nativefiledialog-extended con GTK 3, sin el portal de XDG (`NFD_PORTAL` viene apagado) [NFD] `CMakeLists.txt` L15–24; [R] el programa pide `libgtk-3.so.0`. El mismo cuadro sale en «Install Mods» [Z] `src/ui/ui_mod_menu.cpp` L278.
- En la v1.2.2, `NFD_Init()` solo se llama en Windows [Z] `main.cpp` L589 y L613–614. En Banjo lo corrigieron (issue #61 de BanjoRecomp).
- En algunos escritorios Wayland, pulsar «Select ROM» cierra el juego (#584, abierto). Lo que cuentan en el issue:
  - con `SDL_VIDEO_DRIVER=X11` funciona (comentarios del 2025-05-05, del 2026-01-01 en Arch con GNOME 49 y del 2026-02-04 en Bazzite con GNOME 49);
  - también abriéndolo desde Steam con «Steam Linux Runtime 3.0 (sniper)», o compilándolo con `-DNFD_PORTAL=ON` (2026-06-10, Fedora 44);
  - a DarioSamo, del proyecto, le funciona en Wayland: no pasa en todos los sistemas (2025-05-05).
- `SDL_VIDEO_DRIVER` es el nombre de SDL 3 (libsdl-org/SDL en `release-3.2.0`, `include/SDL3/SDL_hints.h` L3304). El de SDL 2 es `SDL_VIDEODRIVER`, y sdl2-compat (el SDL 2 que va sobre SDL 3) lo pasa a SDL 3 [S2C] `src/sdl2_compat.c` L706 y L957–963. Con `SDL_VIDEODRIVER=x11` vale en los dos.
- SDL 2 ya prueba X11 antes que Wayland [SDL] `src/video/SDL_video.c` L67–77. Forzar X11 deja el juego como lo abre ese SDL 2: por XWayland.

### Partidas

- En Linux, la carpeta de datos es `$HOME/.config/Zelda64Recompiled`, tal cual: no mira `XDG_CONFIG_HOME` [Z] `src/game/config.cpp` L172–184; `README.md` L130–133. Por eso va `{home}/.config/…` y no `{config}`.
  - `APP_FOLDER_PATH` manda sobre ella (L160–163). El launcher no la pone.
  - Con `portable.txt` en el directorio de trabajo, es ese directorio (L135–138), como en Windows. El launcher abre el juego desde su carpeta, así que vale `{install}/portable.txt`.
- Sin `linux.saves`, el launcher buscaría la partida en `{local}/Zelda64Recompiled`, que en Linux es `~/.local/share/Zelda64Recompiled`, donde el juego no escribe [L] `src/main/platformcore.ts` L29 (`xdgDirs`); `src/main/saves.ts` L57–97.
- Los ficheros son los mismos que en Windows: `saves/mm.n64.us.1.0.bin` (la FlashRAM en bruto, 128 KiB) con su `.bak`, los JSON de ajustes y `mods.json`. Los escribe el mismo runtime, y el formato no depende del sistema (ver «Partidas»). Las copias van y vienen entre Windows y Linux, por posición [L] `saves.ts` L68–81.

  | index | PC | Linux | kind |
  | --- | --- | --- | --- |
  | 0 | `{local}/Zelda64Recompiled/saves` | `{home}/.config/Zelda64Recompiled/saves` | dir |
  | 1 | `{local}/Zelda64Recompiled/*.json` | `{home}/.config/Zelda64Recompiled/*.json` | glob |
  | 2 | `{install}/saves` | `{install}/saves` | dir |

- Ojo con la posición 1: los ajustes viajan con la partida. Un `graphics.json` de Windows con `"api_option": "D3D12"` no deja arrancar el juego en Linux (ver el apartado siguiente).

### Ajustes, mods y logros

- Los mismos cuatro JSON, en la carpeta de datos (ver «Ajustes»). Las `folders` y los `config` del catálogo apuntan a `{local}/Zelda64Recompiled`. `linux.manifest` los cambia a `{home}/.config/Zelda64Recompiled`, con su variante portátil: la mezcla sustituye `folders` entero y cada `config` por su id [L] `src/main/manifestmerge.ts` L17–23, L35 y L38.
- `api_option`: en Linux solo hay Vulkan, y «Auto» es Vulkan. Con `D3D12` el juego no arranca: RT64 no lo tiene fuera de Windows, y el runtime avisa de que esa API «is not supported on this platform» y se cierra [RT64] `src/hle/rt64_application.cpp` L133–140; [RT] `ultramodern/src/events.cpp` L578–603.
  - El valor `D3D12` se lee igual en Linux [RT] `ultramodern/include/ultramodern/config.hpp` L100–104, y el menú del juego no tiene este ajuste: no se arregla desde el juego.
  - `linux.manifest` deja en el launcher solo «Automática» y «Vulkan», con una ayuda que lo explica [L] `manifestmerge.ts` L39.
- Steam Deck: el juego la reconoce (placa de Valve o `SteamDeck=1`) y arranca a pantalla completa, con el ratón a 50 para apuntar con el giroscopio [Z] `config.cpp` L37–62, L254 y L481; `README.md` L123–124. En Linux la pantalla completa es la «de escritorio» de SDL [Z] `main.cpp` L148–155.
- Mods: los mismos `.nrm` y `.rtz`, en `~/.config/Zelda64Recompiled/mods`.
  - En Linux, el código nativo de un mod es una `.so`, no una `.dll` [RT] `librecomp/src/mods.cpp` L172–181. El instalador del juego acepta `.so` [Z] `src/ui/ui_mod_installer.cpp` L12–17, y «Open Mods Folder» usa `xdg-open` (`ui_mod_menu.cpp` L261–267).
  - Un paquete de Thunderstore que solo traiga `.dll` no carga su parte nativa en Linux.
- Logros: los del launcher, de la misma partida (`~/.config/Zelda64Recompiled/saves`).

### Requisitos y problemas

- Bibliotecas del sistema [R]: SDL2 (`libSDL2-2.0.so.0`), GTK 3 (con GDK, Pango, Cairo, ATK, GdkPixbuf y GLib), FreeType y `libatomic.so.1`. El C++ va dentro (`-static-libstdc++`) [Z] `CMakeLists.txt` L310–340. Vulkan no va enlazado: lo carga SDL al abrir la ventana.
- glibc 2.27 o más nueva, la de Ubuntu 18.04, donde se compila [R]; [Z] `validate.yml` L27.
- **SDL2 2.26 o más nueva**: usa `SDL_GetWindowSizeInPixels`, que llegó en la 2.26.0 [R]; [SDL] `WhatsNew.txt` L41–46.
  - Ubuntu 22.04 (y Linux Mint 21) trae la 2.0.20 (packages.ubuntu.com), y el juego se cierra con «undefined symbol: SDL_GetWindowSizeInPixels» (#148, cerrado). Mr-Wiseguy, del proyecto: hay que poner un SDL2 más nuevo, actualizar la distribución o abrirlo con el runtime de Steam (comentario del 2024-12-27).
  - Debian 12 trae la 2.26.5 (packages.debian.org) y Ubuntu 24.04 la 2.30.0 (#148, comentario del 2025-01-04).
  - El cargador de glibc sale con 127 cuando falta una biblioteca o un símbolo: `linux.manifest.exit_codes` lo explica. Duda: no se ha visto ese código con este juego.
- Una gráfica con Vulkan 1.2 [Z] `README.md` L47.
- Issues de Linux abiertos (consultados el 2026-12-18):
  - #584: «Select ROM» lo cierra en algunos Wayland (ver «Preparación»);
  - #280: los cuadros de mensaje, también los de error, no salen en algunas distribuciones;
  - #742: con escalado en Wayland, la resolución interna queda por debajo de la de la pantalla;
  - #739: el ratón no queda capturado;
  - #709: con el método de entrada IBus no funciona casi ninguna tecla;
  - #727: en CachyOS no llega Steam Input;
  - #721: en el modo juego de la Deck se abre el teclado virtual de Steam al arrancar;
  - #689: tirones en la Steam Deck, que salen igual con la versión de Windows por Proton;
  - #28 (Ubuntu 22.04), #200 (Linux Mint 21.3) y #285 son de 2024, con versiones anteriores. #521 es del AppImage, que ya no se publica.
- Steam Deck: el README dice que se juega en ella, y explica cómo añadir el programa a Steam desde el modo escritorio [Z] `README.md` L105–108.

### Proton

- No hace falta: va en «native».
- La versión de Windows arranca con Proton: en #689 los tirones de la Deck salen igual con ella. Con Proton, la partida iría donde en Windows, dentro del prefijo [L] `saves.ts` L66–67.
- Sería la salida en una distribución con un SDL2 anterior a la 2.26. Pero el jugador no puede elegir Proton para un juego que trae versión de Linux: solo el catálogo, con `linux.mode`.

### Entrada `linux` del catálogo

```json
{
  "saves": [
    { "index": 0, "spec": "{local}/Zelda64Recompiled/saves", "path": "{home}/.config/Zelda64Recompiled/saves", "kind": "dir" },
    { "index": 1, "spec": "{local}/Zelda64Recompiled/*.json", "path": "{home}/.config/Zelda64Recompiled/*.json", "kind": "glob" },
    { "index": 2, "spec": "{install}/saves", "path": "{install}/saves", "kind": "dir" }
  ],
  "manifest": {
    "start": { "env": { "SDL_VIDEODRIVER": "x11" } },
    "folders": {
      "data": [{ "path": "{install}", "if": "{install}/portable.txt" }, { "path": "{home}/.config/Zelda64Recompiled" }],
      "mods": [{ "path": "{install}/mods", "if": "{install}/portable.txt" }, { "path": "{home}/.config/Zelda64Recompiled/mods" }]
    },
    "config": [
      { "id": "graphics", "format": "json", "file": [{ "path": "{install}/graphics.json", "if": "{install}/portable.txt" }, { "path": "{home}/.config/Zelda64Recompiled/graphics.json" }] },
      { "id": "general", "format": "json", "file": [{ "path": "{install}/general.json", "if": "{install}/portable.txt" }, { "path": "{home}/.config/Zelda64Recompiled/general.json" }] }
    ],
    "settings": [
      {
        "id": "api_option",
        "help": "En Linux solo hay Vulkan, y «Automática» es Vulkan. Si una copia de Windows trae Direct3D 12, el juego no arranca: elige «Automática».",
        "choices": [
          { "label": "Automática", "set": { "api_option": "Auto" } },
          { "label": "Vulkan", "set": { "api_option": "Vulkan" } }
        ]
      }
    ],
    "exit_codes": {
      "127": "El juego no ha podido arrancar en este Linux: falta una biblioteca del sistema o es demasiado vieja. Pide SDL2 2.26 o más nueva (Ubuntu 22.04 trae la 2.0.20), GTK 3 y FreeType."
    }
  },
  "note": "En Linux guarda en ~/.config/Zelda64Recompiled y pide SDL2 2.26 o más nueva (Ubuntu 22.04 no llega), GTK 3 y una gráfica con Vulkan 1.2. Se abre con X11 (XWayland), porque en algunos escritorios Wayland el cuadro para elegir la ROM lo cierra."
}
```

### Qué hace ya el launcher en Linux y qué falta

- Hecho:
  - baja el zip de x86_64, saca el tar de dentro y abre `Zelda64Recompiled` desde su carpeta, que es donde busca `assets/`;
  - el modo portátil (`portable.txt` en la carpeta del juego) funciona igual, porque el juego se abre desde ella;
  - con la entrada `linux` del catálogo (2026-12-19), las partidas, las carpetas y los ajustes en `~/.config/Zelda64Recompiled`, `SDL_VIDEODRIVER=x11`, la API gráfica solo con «Automática» y «Vulkan» y el aviso del código 127.
- Falta:
  - **Poner la ROM desde el launcher** (prioridad alta en Linux; media en Windows): escribir `mm.n64.us.1.0.z64` en `~/.config/Zelda64Recompiled` (o en la carpeta del juego, en modo portátil) se salta el cuadro de GTK que lo cierra en algunos Wayland (#584).
  - **Probar el `SDL_VIDEODRIVER=x11`** (prioridad media): en GNOME con Wayland (Fedora, Arch o Bazzite), en KDE y en la Deck. Si da problemas (un escritorio sin XWayland, imagen borrosa con escalado fraccionario), quitarlo y quedarse con poner la ROM desde el launcher.
  - **Mods de Thunderstore en Linux** (prioridad media, con la tarea de Windows): copiar las `.so` en vez de las `.dll`, y avisar de los paquetes que solo traen `.dll`.
  - **Mirar las bibliotecas antes de instalar** (prioridad baja, launcher): SDL2 2.26 o más nueva; si no la hay, explicarlo antes de jugar.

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
- Linux (2026-12-18):
  - código en https://github.com/Zelda64Recomp/Zelda64Recomp/tree/v1.2.2: `src/game/config.cpp`, `src/main/main.cpp`, `src/main/support.cpp`, `src/ui/ui_mod_menu.cpp`, `src/ui/ui_mod_installer.cpp`, `CMakeLists.txt`, `README.md`, `.gitmodules` y `.github/workflows/validate.yml`;
  - runtime en `df7e820`: `librecomp/src/recomp.cpp`, `librecomp/src/mods.cpp`, `ultramodern/src/events.cpp` y `ultramodern/include/ultramodern/config.hpp`. RT64 en https://github.com/rt64/rt64/tree/23cab60 (`src/hle/rt64_application.cpp`) y nativefiledialog-extended en https://github.com/btzy/nativefiledialog-extended/tree/17b6e8c (`CMakeLists.txt`);
  - SDL: https://github.com/libsdl-org/SDL/tree/release-2.30.3 (`WhatsNew.txt`, `src/video/SDL_video.c`), `release-3.2.0` (`include/SDL3/SDL_hints.h`) y https://github.com/libsdl-org/sdl2-compat (`src/sdl2_compat.c`, en `70eb2f9`). Versiones de SDL2: https://packages.ubuntu.com/jammy/libsdl2-2.0-0 y https://packages.debian.org/bookworm/libsdl2-2.0-0;
  - release https://github.com/Zelda64Recomp/Zelda64Recomp/releases/tag/v1.2.2: el zip de Linux, descargado y leído sin ejecutar nada (la lista del tar y la cabecera ELF del programa), sus notas y las de la v1.2.0, y la inspección automática con `--linux`;
  - issues https://github.com/Zelda64Recomp/Zelda64Recomp/issues/584, /148, /280, /285, /742, /739, /709, /727, /721, /689, /521, /28 y /200, y https://github.com/BanjoRecomp/BanjoRecomp/issues/61;
  - launcher: `src/main/platformcore.ts` (`xdgDirs`, `scoreLinuxAsset`, `pickLinuxAsset`), `archive.ts` (`unwrapInnerTar`, `markExecutables`), `installer.ts`, `manifest.ts` (`gameManifest`, `findExecutables`), `manifestmerge.ts`, `saves.ts` (`saveTargets`) y `launcher.ts` (`play`).
