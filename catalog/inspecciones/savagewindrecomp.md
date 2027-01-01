# Zelda: Breath of the Wild · Savage Wind

> **La entrada va en el catálogo, para la próxima versión del launcher (2026-12-10).** Está en `catalog.json`, en el grupo `fromLauncher` de la 0.5.2, que solo leen los launchers que ya saben usar `releaseTag`. El catálogo llega a todos los launchers desde `main`, y hasta la 0.5.1 no conocen ese campo: con `prerelease: true` instalarían la nocturna, y como su etiqueta no cambia nunca, no ofrecerían actualizaciones. Esas versiones solo leen `recomps`, así que no la ven. Su aviso de antivirus va en la lista `antivirus` y ya sale en Descubrir.

> **Aviso de antivirus (2026-12-10).** En VirusTotal, 1 de 57 antivirus (Zillya) marca como troyano el zip de Windows de la 0.7.1-beta.1 (`Trojan.Stealer.Win64.2764`). Ningún issue del proyecto cuenta que un antivirus marque sus ficheros. El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: Revivedx/SavageWindRecomp · Licencia: MIT para su código y el de LAS Recomp, en el que se basa. No cubre el juego, el código que se genera desde tu copia ni `third_party/` ([S] `LICENSE` L1–26; GitHub: NOASSERTION) · Inspeccionado: 2026-12-10
- Última release: `v0.7.1-beta.1` (2026-12-09), preliminar como todas · Fichero de Windows: `SavageWind-0.7.1-beta.1-windows.zip` (123,4 MB, sha256 `293353465b5aa458b77aa010e5cc15513dbfacb992967cde0286aec5de566e87`; 185 ficheros en 22 carpetas, 319,8 MB descomprimido, todo dentro de `Savage Wind/`) · `asset`: `^SavageWind-\d+\.\d+\.\d+(-[a-z]+\.\d+)?-windows\.zip$`, con `releaseTag` `^v\d` y `prerelease: true` (ver «Qué debe hacer el launcher»).
- Manifiesto (`recomplauncher.json`): sí, en el zip (`Savage Wind/recomplauncher.json`) y en la raíz del repositorio. Son iguales el de la 0.7.1-beta.1, el de la nocturna y el del repositorio en la etiqueta.
- **Releases.** Hay 14, todas preliminares ([GH]):
  - 13 con número, de `v0.1.0-alpha.1` (2026-10-17) a `v0.7.1-beta.1`. El zip de Windows se ha llamado siempre `SavageWind-<versión>-windows.zip`, de 84,9 MB a 123,4 MB.
  - Una nocturna, `nightly`, que se vuelve a publicar varias veces al día con la misma etiqueta. Su zip lleva la hora: el de hoy, `SavageWind-0.7.1-beta.1-nightly.202612101359-windows.zip` (122,7 MB, sha256 `21cad2dbc450d4b6133db923e13430ab6a8433d830526aa76283d210daa166d2`, publicado a las 14:10 UTC).
  - Desde la `v0.5.1-alpha.5`, cada fichero lleva su firma (`.sig`, ver «Actualizaciones del juego»). Hay AppImage para Linux desde la 0.3.0 y `.dmg` para Mac desde la 0.7.0.

  | Etiqueta | Fecha | Fichero de Windows | Tamaño | `.sig` |
  |---|---|---|---|---|
  | `nightly` | 2026-12-10 | `SavageWind-0.7.1-beta.1-nightly.202612101359-windows.zip` | 122,7 MB | sí |
  | `v0.7.1-beta.1` | 2026-12-09 | `SavageWind-0.7.1-beta.1-windows.zip` | 123,4 MB | sí |
  | `v0.7.0-beta.1` | 2026-11-28 | `SavageWind-0.7.0-beta.1-windows.zip` | 122,0 MB | sí |
  | `v0.6.0-alpha.6` | 2026-11-16 | `SavageWind-0.6.0-alpha.6-windows.zip` | 120,1 MB | sí |
  | `v0.5.3-alpha.5` | 2026-11-12 | `SavageWind-0.5.3-alpha.5-windows.zip` | 89,6 MB | sí |
  | `v0.5.2-alpha.5` | 2026-11-12 | `SavageWind-0.5.2-alpha.5-windows.zip` | 89,6 MB | sí |
  | `v0.5.1-alpha.5` | 2026-11-11 | `SavageWind-0.5.1-alpha.5-windows.zip` | 89,5 MB | sí |
  | `v0.5.0-alpha.5` | 2026-11-09 | `SavageWind-0.5.0-alpha.5-windows.zip` | 89,2 MB | no |
  | `v0.4.1-alpha.4` | 2026-11-01 | `SavageWind-0.4.1-alpha.4-windows.zip` | 88,1 MB | no |
  | `v0.4.0-alpha.4` | 2026-11-01 | `SavageWind-0.4.0-alpha.4-windows.zip` | 88,1 MB | no |
  | `v0.3.1-alpha.3` | 2026-10-25 | `SavageWind-0.3.1-alpha.3-windows.zip` | 86,0 MB | no |
  | `v0.3.0-alpha.3` | 2026-10-24 | `SavageWind-0.3.0-alpha.3-windows.zip` | 86,0 MB | no |
  | `v0.2.0-alpha.2` | 2026-10-22 | `SavageWind-0.2.0-alpha.2-windows.zip` | 85,6 MB | no |
  | `v0.1.0-alpha.1` | 2026-10-17 | `SavageWind-0.1.0-alpha.1-windows.zip` | 84,9 MB | no |
- **IA.** El README dice que casi todo el código, las herramientas y la documentación los escribe una IA (Claude, con Claude Code), dirigida, probada y revisada por una persona ([S] `README.md` L32–36).
- **«RecompLauncher», en los issues y en el código del juego, es otro launcher** (`elripalda/RecompLauncher`, [S] `runtime/update_core.c` L377–378), no este. Los dos leen `recomplauncher.json` (su `$schema` está en recomplauncher.com) y ponen `RECOMPLAUNCHER=1` al abrir un juego.
- El id `savagewindrecomp` es el mismo que usa el catálogo público de recomplauncher.com para este repositorio, y de ahí salen las imágenes (`art`).
- **Fuentes abreviadas:**
  - **[S]** Revivedx/SavageWindRecomp en `v0.7.1-beta.1` (`28ddccbc`, 2026-12-08);
  - **[Z]** la lista de ficheros del zip de la 0.7.1-beta.1 (se descargó antes del aviso de antivirus y se borró; ver «Antivirus»);
  - **[I]** `node scripts/inspect-repo.mjs Revivedx/SavageWindRecomp`, que leyó por rangos el zip de la nocturna;
  - **[GH]** la API de GitHub (releases, issues y búsquedas), el 2026-12-10;
  - **[L]** este launcher, en el árbol de trabajo del 2026-12-10, con `releaseTag` aún sin publicar en una versión.

  «L…» son líneas.

## Qué pone el jugador

- **Breath of the Wild de Switch con la actualización 1.9.0**, la última, sacado de su propia consola ([S] `README.md` L26–30; `docs/game-files.md` L5–10). Una carpeta con:
  - `exefs/`: `main`, `main.npdm`, `rtld`, `sdk` y `subsdk0`, de la 1.9.0. `main` tiene que estar extraído y descifrado (un NSO);
  - `romfs/`: la RomFS con la actualización aplicada sobre el juego base, 41 062 ficheros ([S] `docs/game-files.md` L17–25; `docs/FAQ.md` L55–57).
- **Solo vale la 1.9.0.** La reconoce por el build id de `main` (los 8 primeros bytes: `cd57b23fa4bbad65`), y exige una RomFS de al menos 41 062 ficheros y 15 129 626 830 bytes ([S] `runtime/game_versions.h` L13–14).
- **Lo que comprueba al prepararlo** ([S] `runtime/ui/launcher.mm`):
  - busca `exefs` y `romfs` hasta cuatro carpetas por debajo de la elegida. Un `.xci`, `.nsp`, `.nca`, `.nsz` o `.xcz` no vale: «Those files can't be used» (L440–460 y L364–380);
  - la versión de `main`, antes de copiar nada (L947–964);
  - que `romfs/System/Version.txt` diga 1.9.0, con el número de ficheros y el tamaño de arriba (`check_romfs`, L245–276). #1439 (abierto) pide aflojarlo: rechazó una RomFS de 15 115 052 333 bytes;
  - que los DLC no estén mezclados dentro de `romfs/` (L300–303 y L351–356). Con ellos dentro, la pantalla de carga al subir a una Bestia Divina no acaba nunca ([S] `docs/FAQ.md` L59–63; #438 y #570).
- **DLC, opcional.** Los dos, en su versión 3.0, cada RomFS en su carpeta: `aoc1/` (unos 7 000 ficheros, 1,4 GB) y `aoc2/` (un solo fichero, `System/AocVersion.txt`) ([S] `docs/game-files.md` L21–24 y L30–63).
  - Con uno solo, el juego va como sin DLC (L52–62).
  - Van en la misma carpeta que `exefs/` y `romfs/`, o se añaden luego desde Savage Wind Configuration, sin volver a compilar (L42–45).
- **No pide keys ni firmware**, y el proyecto no da herramientas ni instrucciones para sacar el juego (README L26–30).
- **No da hashes de ficheros**: solo el build id, el número de ficheros y el tamaño de la RomFS. Uno de `Pack/Dungeon065.pack` con otro SHA-256 hizo cerrarse el juego en #1544.
- **Un `.nup` no vale.** #1557 (abierto) lo pide, junto con la Switch 2 Edition.
- **Tu copia no se cambia** (README L87–88). Después de prepararlo, el juego ya no la necesita, ni para actualizarse ([S] `docs/FAQ.md` L81–84).

## Preparación

- **La línea del launcher:** `savagewind.exe --prepare --game <tu carpeta>`, del `prepare` del manifiesto ([S] `docs/game-files.md` L65–76; `runtime/main.c` L514–520). Sin carpeta sale con 1 («--prepare needs --game <folder…>»). `--game` sola es la entrada de Steam: va directa al juego.
- **Qué hace** (`launcher_prepare`, [S] `runtime/ui/launcher.mm` L2543–2576, que ejecuta `extract_thread`, L908–1049):
  1. Busca y comprueba tu copia (ver «Qué pone el jugador»).
  2. Borra lo que hubiera en `extracted/` y copia `exefs`, `romfs` y los DLC («Copying the game files...», L1001).
     - **En el mismo volumen NTFS hace enlaces duros** (`CreateHardLinkA`): es instantáneo y no ocupa otra vez el espacio ([S] `runtime/romfs_build.c` L272–312). Lo que cambies después en tu copia cambia también la suya, y borrar tu copia no borra la suya.
     - En otro disco copia byte a byte y comprueba el tamaño de cada fichero.
  3. **Recompila el código del juego desde tu copia, siempre** (`build_game_code`, L1011), con los compiladores del zip: `zig\zig.exe` (181 MB) y `swgen\` (hecho con PyInstaller) ([Z]).
     - Antes pide 5 GB libres; el pico medido es de 1,5 GB (`room_for_build`, L508–519).
     - Usa tantos hilos como núcleos, sin pasar de los GB de RAM menos 2 (L522–538).
     - Escribe `extracted\swgame.dll` y `swgame.dll.id` ([S] `runtime/gamebuild.c` L489–493).
  4. Traduce los shaders, con `precompile_shaders` encendido (viene así) o en una versión nueva (L1017–1018). Sin ventana no crea los pipelines: se hacen al jugar ([S] `runtime/nvn/precompile.h` L25–27; `docs/game-files.md` L74–75).
  5. Apunta la versión preparada en `cache\last-version.txt` (`post_update_finish`, L1020).
  6. **Descarga NVIDIA DLSS o Intel XeSS**, si la gráfica es de esa marca y `dlss_download` o `xess_download` están encendidos, como vienen (L1021–1024).
     - DLSS se ofrece si existe la clave `HKLM\SOFTWARE\NVIDIA Corporation\Global\NGXCore`, que pone el controlador de NVIDIA ([S] `runtime/dlss_fetch.c` L28–34); XeSS, si hay una gráfica de Intel (`VEN_8086`, `runtime/xess_fetch.c` L20–29).
     - Vienen de los GitHub de NVIDIA (DLSS 310.9.16, unos 66 MB) y de Intel (XeSS 3.0.2, unos 78 MB), con el tamaño y el SHA-256 fijados en el código. Quedan junto al exe: `nvngx_dlss.dll`, `nvngx_dlssg.dll` y `NVIDIA-DLSS-LICENSE.txt`, o `libxess.dll` e `INTEL-XeSS-LICENSE.txt` ([S] `runtime/dlss_fetch.h`; `runtime/xess_fetch.h`; launcher.mm L591–656).
     - Si no se pueden descargar, el juego va igual: el fallo no cambia el resultado de la preparación (L639, L649 y L1038).
  7. Sale con 0 si los archivos del juego están listos, y con 1 si algo falló (L2574–2575).
- **No pasa el testigo.** `zig` y `swgen` son hijos suyos, y espera a que acaben antes de seguir (L1011–1020).
- **Qué imprime.** Una línea `progress <0..1> <paso>` cada vez que cambia el paso o el porcentaje, mirando cada medio segundo (L2555–2570).
  - La copia ocupa el primer 10 % de la barra y la compilación el resto, sin pasar de 0,99 hasta terminar (L462–477).
  - El paso va en el idioma del menú del juego, que de entrada es el de Windows ([S] `runtime/language.c` L104). En un Windows en español ya sale casi todo en español ([S] `runtime/ui/i18n/es.inc`), salvo «Reading the game code...», «Recompiling...» y «Finishing...», que no tienen traducción ([S] `runtime/gamebuild.c` L685, L694 y L761).
  - Cada fallo sale además por la salida de errores, siempre en inglés: `[launcher] FAILED: <titular> | <qué hacer>` (L341–348). La excepción es el de la RomFS, que se traduce antes (L387–395).
  - El resto del registro (`[paths] data: …`, `[launcher] romfs: …`) también va por la salida de errores. Con una tubería no escribe `savagewind.log` ([S] `runtime/platform/windows.c` L377–413).

  | Paso (inglés) | En el juego en español |
  |---|---|
  | Looking for the game files... | Buscando los archivos del juego... |
  | Checking the game files... | Comprobando los archivos del juego... |
  | Copying the game files... | Copiando los archivos del juego... |
  | Setting up the downloadable content... | Configurando el contenido descargable... |
  | Reading the game code... / Recompiling... / Finishing... | (sin traducir) |
  | Precompiling shaders... | Precompilando shaders... |
  | Downloading NVIDIA DLSS... / Downloading Intel XeSS... | Descargando NVIDIA DLSS... / Descargando Intel XeSS... |
  | Game files ready. | Archivos del juego listos. |

- **Fallos y lo que dicen** (L341–398 y L486–519):
  - de tu copia: «No game files found in that folder», «Those files can't be used», «The game's main module can't be read», «Game files incomplete», «Not version %s», «Version %s isn't supported yet», «The RomFS isn't version %s with the update applied», «The game files are set up wrong» (DLC mezclados) y «That folder is inside Savage Wind's game files»;
  - del PC: «Setup didn't finish» (la copia), «Not enough free disk space» y «The game code didn't build». Este último explica el motivo: disco lleno (libera 5 GB), memoria, `zig` o `swgen` que faltan o que bloqueó el antivirus, acceso denegado (pide una exclusión en el antivirus) o `exefs` dañado.
- **Cuánto tarda.** Unos 15 minutos con un procesador de 12 hilos; una Steam Deck tarda unos 15 solo en el código ([S] `README.md` L87–88; `docs/FAQ.md` L76–79). Aquí no se ha medido.
- **Cuánto disco.** El proyecto pide unos 20 GB libres ([S] `README.md` L72–75; `docs/FAQ.md` L65–74 y L102–106). Del código sale:
  - la copia de la RomFS, 15,1 GB (y 1,4 GB más con los DLC), solo si la biblioteca está en otro volumen que tu copia: en el mismo, son enlaces duros;
  - 5 GB libres para compilar, con un pico de 1,5 GB;
  - las cachés de shaders, en `cache\`;
  - tu propia copia, aparte.

  La cifra de 35 GB del catálogo de recomplauncher.com no sale del proyecto (ver «No comprobado»).
- **Qué escribe**, todo en la carpeta del juego:
  - `extracted\`: `exefs`, `romfs`, `aoc1`, `aoc2`, `swgame.dll`, `swgame.dll.id` y `.gamebuild` ([S] `runtime/game_files.h` L5);
  - `cache\`: shaders traducidos y `last-version.txt`;
  - las DLL de DLSS o XeSS, junto al exe.

  El launcher, además, pone `TEMP` en `.recomplauncher-tmp\` (y lo borra al acabar) y guarda la salida en `<id>-preparacion.log` ([L] `src/main/launcher.ts` L432–456).
- **La primera partida.** Con `--game`, si los shaders no están precompilados para esa gráfica y ese controlador, el juego los precompila antes de entrar, en su ventana. Esc o B lo paran, y lo hecho se queda ([S] `runtime/main.c` L545–561). Si no, la primera partida da tirones ([S] `docs/FAQ.md` L95–100).
- **Al actualizar** ([S] `docs/FAQ.md` L81–93):
  - El primer arranque de una versión nueva vacía las cachés de shaders y abre Savage Wind Configuration, aunque se pida `--game` ([S] `runtime/main.c` L534–544).
  - Configuration comprueba la RomFS y vuelve a compilar el código solo si esa versión lo necesita, sin tu copia ([S] `runtime/ui/launcher.mm` L919–931 y L2636–2671). Lo sabe por el `.id` de `swgame.dll` ([S] `runtime/gamelib.c` L191–197).
  - Luego precompila los shaders, y el jugador pulsa Play (L2761–2766).
  - En cambio, si el launcher vuelve a lanzar `--prepare --game <carpeta>`, se borra y se copia todo otra vez, y se recompila siempre (L933–1011). Además, hace falta que tu copia siga donde estaba. Por eso la entrada lleva `keep_on_update` (ver «Qué debe hacer el launcher»).

## Actualizaciones del juego (SW Update)

- **`SW Update.exe`** (208 896 bytes, [Z]) es el actualizador del proyecto ([S] `runtime/platform/windows_update.c` L1–20):
  1. busca en las releases de `Revivedx/SavageWindRecomp` (L44–47);
  2. descarga el zip y su `.sig`, y comprueba la firma (L287–308);
  3. lo descomprime en `update\staging` y comprueba cada fichero contra `sw-manifest.txt`, la lista de los 184 ficheros del zip con su SHA-256 ([Z]);
  4. aparta los ficheros viejos a `update\backup`, con un diario, y prueba la versión nueva con `--update-health` (sale con 73);
  5. abre Configuration.

  Nunca toca `extracted\`, `save\`, `cache\`, `savagewind.ini` ni los mods.
- **Firma.** ECDSA P-256 sobre el SHA-256 del zip. El `.sig` es el hexadecimal de r‖s (64 bytes) más un salto de línea ([S] `tools/sign_update.py`). Hay dos claves públicas: una para las releases y otra para la nocturna ([S] `runtime/platform/sw_update_key.h`).
- **`Savage Wind Configuration.exe`** (83 456 bytes) abre `savagewind.exe --config` en la misma carpeta. Antes, si quedó una actualización a medias (`update\journal.txt`), llama a `SW Update.exe --recover` ([S] `runtime/platform/windows_config.c`).
- **Quién lo ofrece.** Savage Wind Configuration (README L91–93), con canal estable o nocturno (`update_channel`: `auto`, `stable` o `nightly`; [S] `runtime/post_update.c` L435–451).
- **Desde un launcher no busca.** `update_check_start` no hace nada si reconoce un launcher ([S] `runtime/post_update.c` L462–463; L406–433). Lo reconoce así ([S] `runtime/update_core.c` L371–393):
  - RecompLauncher, por `RECOMPLAUNCHER` (que no esté vacía ni sea `0`);
  - Quiver, por `.quiver-version`;
  - GitHub Launcher, por `version.txt`;
  - o una ruta que contenga `/recomp library/`.

  Este launcher pone `RECOMPLAUNCHER=1` al jugar, al preparar y en sus acciones ([L] `src/main/launcher.ts` L55–68). Así que, abierto desde él, el juego no busca actualizaciones.
- **El choque.** Si se abre fuera del launcher (desde el Explorador, con `Savage Wind Configuration.exe` o desde Steam con «Add to Steam»), el juego no ve ninguna de esas marcas en `…\Recomps\savagewindrecomp`.
  - Con `check_updates = 1`, que viene así, Configuration ofrece actualizar en esa misma carpeta, y también cambiar a la nocturna.
  - Si el jugador acepta, el launcher sigue creyendo que tiene la versión de antes (`.recomp-launcher.json` y su biblioteca). Ofrecerá como nueva una versión que ya tiene, o enseñará la versión equivocada.
  - No se pierde nada: los dos respetan las partidas, los ajustes y `extracted\`.
  - Arreglos posibles, en «Qué hace ya el launcher y qué falta».

## Partidas

- **La carpeta de datos es la del exe**, en Windows ([S] `runtime/paths.c` L82–105; `docs/data-folder.md` L3–27). Si no se puede escribir en ella, el juego no arranca (L129–138). `SAVAGEWIND_DATA_ROOT` la cambia.

  | Qué | Dónde (`{install}` es la carpeta del exe) |
  |---|---|
  | Partidas del perfil Default | `save\`: `save_0\`, con las ranuras `0` a `5`, `tracker` y `option.sav` |
  | Otros perfiles | `save-profiles\<nombre>\save\` |
  | Perfil en uso | `save_profile.txt` |
  | Copias automáticas | `save-backups\auto-<fecha>\` (guarda 5), y `save-profiles\<nombre>\save-backups\` en cada perfil |
  | Bloqueo mientras juega | `save.lock`, junto a cada carpeta `save` |
  | Ajustes | `savagewind.ini`, y `launch-flags.txt` con las opciones de arranque |
  | Logros | `achievements.txt` y `achievement-rewards.txt` |
  | Registros | `savagewind.log` y `savagewind.prev.log` |
  | Mods | `mods\` y `mods.txt` |
  | Archivos del juego y cachés | `extracted\` y `cache\` |

  Fuentes: [S] `docs/saves.md` L5–24; `docs/save-profiles.md` L39–49; `runtime/save_backup.c` L1–6 y L54; `runtime/save_convert.c` L1173–1177; `runtime/platform/windows.c` L377–413; `docs/ACHIEVEMENTS.md` L54–56 y L118–124.
- **Las copias automáticas** solo se hacen con `save_backups` encendido. Las que hace el jugador (`save-backups\save-*`) no se borran nunca ([S] `runtime/save_backup.c` L1–6).
- **Otra carpeta de partidas.** El juego deja elegirla (README L60; `save_dir` en el `.ini`, [S] `runtime/settings.c` L1183). `SAVAGEWIND_SAVE_DIR`, una variable para pruebas, también la cambia y apaga los perfiles ([S] `docs/save-profiles.md` L55–56). En los dos casos, el launcher no las sigue.
- **Modo portátil:** en Windows lo es siempre. Todo va junto al exe.
- **Lo que copia el launcher** (las `saves` del manifiesto): `{install}/save`, `{install}/save-profiles` y `{install}/save_profile.txt`. Las rutas de Mac y Linux (`{local}/local.savagewind/…` y `{local}/savagewind/…`) no existen en Windows y no cuentan ([L] `src/main/saves.ts` L50–75). Además, `{install}/achievements.txt`, por el catálogo (`saves_add`).
  - Hay que dejar fuera `save-backups` (las copias de cada perfil) y `*.lock` (`saves_exclude`).
  - `save-backups\` del perfil Default ya queda fuera: está junto a `save\`, no dentro.
- **Importar de Wii U o Cemu:** lo hace Savage Wind Configuration, y antes guarda las partidas de ahora ([S] `docs/saves.md` L22–24).
- **OneDrive y los antivirus** pueden retener los ficheros de la partida y hacer que el juego se cierre al guardar ([S] `docs/FAQ.md` L146–149).
- **Al desinstalar borrando los ficheros**, se va también `save\`. El launcher hace antes una copia de las partidas ([L] `src/main/installer.ts` L246–263). Los enlaces duros de `extracted\` se borran sin tocar tu copia.

## Ajustes

- **Fichero:** `savagewind.ini`, en la carpeta de datos (`{install}\savagewind.ini`) ([S] `runtime/settings.c` L18–22).
  - Sin secciones: `clave = valor`, con comentarios `#` (L395–401).
  - Lo escribe entero cada vez, con `settings_version = 6` (L157 y L934 en adelante).
  - `savagewind settings set <clave> <valor>` rechaza los valores que no acepta ([S] `docs/cli.md` L15).
- **Los 10 ajustes del manifiesto**, comprobados contra `settings.c`:

  | Ajuste | Claves | Valores | Por defecto |
  |---|---|---|---|
  | `window` | `fullscreen` y `fullscreen_mode` | `0`; o `1` con `auto`, `borderless` o `exclusive` | `0`, `auto` |
  | `frame_rate` | `frame_rate` | `30`, `60`, `90`, `120`, `144`, `165`, `240`, `360`, `display` (la de la pantalla), `off` (sin límite) | `60` |
  | `vsync` | `vsync` | `fast`, `on`, `adaptive`, `off` | `fast` |
  | `render_scale` | `render_scale` | `50`, `75`, `100`, `125`, `150`, `200` (%) | `100` |
  | `upscaler` | `upscaler` | `off`, `fsr1` | `off` |
  | `antialias` | `antialias` | `off`, `smaa`, `taa` | `off` |
  | `anisotropy` | `anisotropy` | `game`, `2x`, `4x`, `8x`, `16x` | `2x` |
  | `hdr` | `hdr` | `auto`, `on`, `off` | `auto` |
  | `button_icons` | `button_icons` | `auto`, `keyboard`, `xbox`, `playstation`, `nintendo`, `steamdeck` | `auto` |
  | `perf_overlay` | `perf_overlay` | `off`, `fps`, `full` | `off` |

  - `frame_rate` admite también `72` y `80` (`FPS_CHOICES`), que el manifiesto no ofrece.
  - `upscaler` admite también `fsr3`, `dlss`, `fsr4`, `xess` y `metalfx` (L934 en adelante). El manifiesto solo ofrece apagado o FSR 1. Si el jugador elige DLSS en el juego, el launcher no encuentra su opción.
  - Las etiquetas y las ayudas del manifiesto están en inglés. La entrada las traduce; las opciones se quedan en inglés (ver «Falta»).
- **Otras claves** que importan al launcher, con su valor por defecto (L24–128 y L1010–1183):
  - `check_updates = 1` y `update_channel = auto` (ver «Actualizaciones del juego»);
  - `precompile_shaders = 1`, `dlss_download = 1` y `xess_download = 1` (ver «Preparación»);
  - `start_in_config = 1`: un arranque normal abre Configuration; con `--game`, no;
  - `achievements = 0` y `discord_rpc = 0`;
  - `save_backups` y `save_dir` (ver «Partidas»);
  - `swmm_mods = 1` (ver «Mods»).
- **Un `.ini` sin `settings_version` se lee como de la versión 1** (L848–875):
  - un `upscaler = fsr1` pasa a `off` (L860–865);
  - unos logros encendidos se apagan (L871–874);
  - no sale el aviso del primer arranque (L875).

  Pasaría si el jugador cambia un ajuste en el launcher antes de abrir el juego por primera vez: el launcher crearía el fichero solo con esa clave ([L] `src/main/config.ts` L253–270). Sin fichero, el juego no lo escribe al arrancar (L380–390).
- **Consola.** Un PC de mano (Steam Deck, por ejemplo) recibe sus propios ajustes la primera vez, solo si no hay `.ini` (`handheld_first_setup`, L244–254 y L384–389).

## Mods

- **Formato:** cada mod en su carpeta dentro de `mods\`, junto al exe: `mods\<nombre>\romfs\…` o `mods\<nombre>\Actor\…` directamente ([S] `docs/FAQ.md` L552–558).
  - Se encienden en la pestaña Mods (en los ajustes de la pantalla de inicio, o F1 dentro del juego), que también pone el orden y enseña los conflictos. Hace falta reiniciar.
  - El orden y si están encendidos van en `mods.txt`: `1 <id>` encendido, `0 <id>` apagado, y arriba los de más prioridad ([S] `runtime/mods.c` L937–941). Cada mod puede traer un `info.json` o un `meta.json`.
  - Solo son datos (ficheros de la RomFS): no hay mods de código.
  - Los que mejor van son los de la versión de Switch 1.9.0; los de Wii U y Cemu hay que adaptarlos.
- **SWMM+** (`Revivedx/SWMMPlus`), del mismo autor, es un gestor aparte. Porta a la 1.9.0 los mods de Wii U y de Switch 1.6.0 ([S] `README.md` L63–64).
  - El juego carga lo que despliega si `swmm_mods` está encendido ([S] `runtime/ui/launcher.mm` L1339–1532).
  - Al lanzar el juego, SWMM+ pone `SWMM_LAUNCHED=1`, y el juego entra directo ([S] `runtime/main.c` L458–463).
- **Comunidad:** el proyecto no enlaza ninguna web de mods. Los fallos con mods van a los issues de SWMM+ ([S] `docs/FAQ.md` L560–568).
- **Lo que el proyecto deja claro:** las releases nunca traen mods, y un mod no puede llevar ficheros del juego (#645 y #647). `savagewind.log` dice qué mods cargó en cada partida.
- **Idiomas del menú:** `lang\<idioma>.txt` en la carpeta de datos, por encima de las traducciones de serie (L570–571).

## Logros

- **67 en la v0.7.3-beta.1** (64 y tres extras). Fueron 85 en la primera versión ([S] `CHANGELOG.md` L859). Están apagados de entrada desde la 0.7.1 (`achievements = 0`, ajustes versión 6) y se encienden en las opciones del juego (Options > Gameplay > Achievements) ([S] `docs/ACHIEVEMENTS.md` L1–6; `README.md` L65; `runtime/achievements_defs.c` L149).
- **Cómo los cuenta:** lee `game_data.sav` de la partida cada 2 segundos y lee la memoria del juego ([S] `docs/ACHIEVEMENTS.md` L1–6).
- **Qué fichero escribe:** `achievements.txt`, en la carpeta de datos (L54–56; [S] `runtime/achievements.c` L442–455).
  - Una línea `@<tab><fichero de la partida><tab><hora>` por partida, y debajo `<id><tab><hora unix>` por cada logro que tiene.
  - Los que ya valen para todas las partidas, como el de vencer a Ganon en el Modo Experto, van en un registro aparte, `@<tab>*` (L45–53).
- **Recompensas** (los objetos que solo dan los amiibo): se dan una vez por partida y se apuntan en `achievement-rewards.txt` (`<partida><tab><id>`). Lo que manda son las marcas de la propia partida ([S] `docs/ACHIEVEMENTS.md` L118–124; `runtime/achievements_rewards.c` L1–14).
- **Recomp Achievements.** Lo pedían #1477 y #1596. Ahora el juego también puede mandarlos a RecompLauncher por `RL_SESSION`, apagado de entrada ([S] `docs/LAUNCHER-ACHIEVEMENTS.md`). Este launcher no usa ese canal: pide permiso por escrito (`CLAUDE.md`).
- **El launcher los enseña:** lee `achievements.txt`, que escribe el propio juego, y la lista de su código (`runtime/achievements_defs.c`, con los textos en español de `runtime/ui/i18n/es.inc`), de su repositorio en la versión instalada, sin copiarla aquí.
  - Junta los de todas las partidas, con la fecha más antigua de cada uno.
  - La ficha dice que vienen apagados y dónde se encienden. El launcher no los enciende.
  - Son los mismos que el juego puede mandar a RecompLauncher. Enseñarlos lo decidió el usuario (2027-01-01; ver «Límites que no se cruzan», en `CLAUDE.md`).
  - `achievements.txt` va también en las copias de las partidas (`saves_add`): está fuera de `save\`, y los que valen para todas las partidas solo están ahí.
  - Comprobado con la lista de verdad y un fichero hecho a mano (`tests/logros.mjs`), no jugando.

## Extras

- **Savage Wind Configuration** (`savagewind.exe --config`): todos los ajustes, la pestaña Mods, los perfiles de partida, importar de Wii U o Cemu, y la página de los archivos del juego, para añadir los DLC más tarde o borrarlos.
- **Línea de órdenes** ([S] `docs/cli.md` L8–26): `savagewind status` (0 si está listo), `verify` (lo comprueba todo, byte a byte), `delete --yes`, `settings`, `saves`, `paths`, `shaders`, `log`, `add-to-steam`… Casi todas admiten `--json`.
- **Add to Steam** y Steam Deck ([S] `README.md` L61).
- **Modo foto, filtros de color, accesibilidad, trucos y teletransporte**; los trucos y las órdenes de desarrollo, con `-dev` ([S] `README.md` L66–67; `runtime/main.c` L416–418).
- **Discord Rich Presence**, apagado de entrada (README L68).
- **amiibo:** un lector virtual para las copias de tus figuras; el juego no trae datos de figuras ([S] `docs/FAQ.md` L573–576).
- **Big picture.** El juego solo lee `RECOMPLAUNCHER`, no `RECOMPLAUNCHER_MODE` ni `RECOMPLAUNCHER_PAD`: abre en ventana o a pantalla completa según su propio ajuste (`window`).

## Requisitos

- Windows 10 o posterior en x86-64, gráfica con Vulkan 1.3, 8 GB de RAM (16 con gráfica integrada), procesador de 4 hilos con SSE4.2 y unos 20 GB libres ([S] `README.md` L72–75; `docs/FAQ.md` L263–266).
  - Sin AVX2 ni FMA, el código del juego va en un modo compatible más lento; con 2 hilos, va a tirones.
  - El juego usa unos 4,5 GB de RAM y pide unos 6,5 GB a Windows: hay que dejar encendido el archivo de paginación (L102–106).
  - Una gráfica con Vulkan 1.2 y ciertas extensiones podría valer, pero es nuevo en la rama `test` y nadie lo ha confirmado (L268–271).
- Linux en x86-64 (AppImage; en ARM, muy experimental) y Mac con Apple Silicon y macOS 15 (`.dmg`, experimental). Wine y Proton no se admiten ([S] `docs/FAQ.md` L597–600; #366).
- Las gráficas integradas y las Intel antiguas dan problemas (#589, #1502, #1554 y #1579).

## Enlaces

- Repositorio: https://github.com/Revivedx/SavageWindRecomp
- Preguntas frecuentes: https://github.com/Revivedx/SavageWindRecomp/blob/main/docs/FAQ.md
- Qué archivos del juego hacen falta: https://github.com/Revivedx/SavageWindRecomp/blob/main/docs/game-files.md
- Gestor de mods SWMM+: https://github.com/Revivedx/SWMMPlus
- El proyecto no tiene web, Discord ni wiki ([GH]: `has_wiki` falso y sin `homepage`).

## Issues abiertos que afectan a jugar (55 abiertos, sin contar pull requests)

Varios se arreglan en la nocturna, según contesta el responsable. La entrada no la instala (ver «Qué debe hacer el launcher»).

- **Prioridad del proyecto:** #425 (mecánicas que fallan por encima de 30 fps: físicas, puertas, plataformas), #589 (gráficas integradas o antiguas) y #328 (aviso de la Beta 1).
- **Gráficas Intel:**
  - #1502: con una Intel UHD integrada, la caché de shaders no se llega a rehacer (24 comentarios). El responsable remite a la nocturna `202612101225`;
  - #1554: cierre en `igvk64.dll` con una HD 530. Nocturna `202612100628` y `SAVAGEWIND_VK_RENDER_LOCK=1`;
  - #1579: en la 0.7.1-beta.1, una Iris Xe va mucho peor, con más RAM y tirones. Arreglado en la nocturna.
- **Cierres:**
  - #1584, #1587 y #1592, con el código -1073740791. #1592 venía de RecompLauncher 0.95.0-beta.1, con una Radeon de 512 MB. Arreglado en la nocturna `202612101359`;
  - #1583, al usar la cámara, Stasis o Magnesis (sin reproducir);
  - #1513, en una escena de La balada de los Elegidos;
  - #1544, en Keh Namut: un `Pack/Dungeon065.pack` dañado;
  - #1534 (excepción c0000005);
  - #1586: con trazado de rayos, «Device Lost» en el santuario Rohta Chigah. Arreglado en la nocturna.
- **Imagen:** #1556 (falta geometría; nocturna `202612101359`), #1574 (rayas; nocturna), #1470 (el desierto), #1244 (parpadeo de píxeles con DLAA), #1479 (ultrapanorámico: el HUD) y #1546, #1551 y #1552 (16:10: el HUD).
- **Rendimiento:** #1580 (tirones en un disco duro), #1582 (pantallas de 59,95 Hz con V-Sync On: un tirón por segundo; arreglado en la nocturna), #1595 (se ralentiza al salir el aviso de un objeto nuevo) y #1588 (Steam Deck).
- **Juego:** #1530 (el ajuste de gasto de resistencia la deja infinita; arreglado según el proyecto), #1581 (control de Magnesis) y #1590 (en la bolera de Pondo cae un bolo al empezar).
- **Tu copia:** #1439 (la comprobación de tamaño de la RomFS es demasiado estricta), #1384 (una RomFS traducida da un falso «DLC mezclado»), #1594 (un mensaje más claro si hay una RomFS dentro de `exefs/`) y #1557 (`.nup` sin cifrar).
- **Otros launchers:** #1541 y #1304 (los usuarios de RecompLauncher piden `check.nup_build_id` y `dumps` en el manifiesto), #1367 y #1596 (logros, ver «Logros»).
- **Linux:** #1589 (cierre al salir).

## Antivirus

- **VirusTotal** (consultado el 2026-12-10 por el SHA-256, sin subir el fichero): 1 de 57 antivirus marca `SavageWind-0.7.1-beta.1-windows.zip` de la 0.7.1-beta.1. Es Zillya, como `Trojan.Stealer.Win64.2764`, y VirusTotal lo resume como `trojan.stealer`. El análisis era de unas 10 horas antes. https://www.virustotal.com/gui/file/293353465b5aa458b77aa010e5cc15513dbfacb992967cde0286aec5de566e87/detection
- **La nocturna:** VirusTotal, pendiente de mirar (https://www.virustotal.com/gui/file/21cad2dbc450d4b6133db923e13430ab6a8433d830526aa76283d210daa166d2).
- **Issues.** Se buscaron, abiertos y cerrados: virus, antivirus, defender, trojan, smartscreen, «smart app control», malware, virustotal, quarantine, stealer, zillya, «false positive», bitdefender, avast, kaspersky, norton, mcafee, eset y wacatac. Ninguno cuenta que un antivirus marque un fichero de una release.
  - Los que hablan de antivirus cuentan que puede poner en cuarentena el compilador, frenar la compilación o retener las partidas (#43, #567, #568, #755, #839, #1023 y #1084). El propio juego pide una exclusión cuando le niegan el acceso ([S] `runtime/ui/launcher.mm` L486–505; `docs/FAQ.md` L65–74 y L146–149).
  - En #411, lo que seguía en marcha al cerrar el juego era Malwarebytes, que analizaba sus ficheros. No habla de ninguna detección.
- **Comentarios de spam.** Se publicaron comentarios que pedían pegar una orden de PowerShell que descarga un script y lo ejecuta: en #1565, #1566 y #1567 (según el PR #1568) y en #1581, #1582 y #1584. Desde el PR #1568, unido el 2026-12-09, un flujo del proyecto los borra solo y avisa de no ejecutar órdenes que no vengan del equipo.
- **`savagewindrecomp/savagewind-recomp` no es del proyecto** ([GH] `repos/savagewindrecomp/savagewind-recomp`, consultado el 2026-12-10):
  - se creó el 2026-12-04, y es el único repositorio de su cuenta (creada el 2025-12-06, sin nombre ni descripción);
  - su descripción copia la del proyecto;
  - su web (`homepage`) apunta directamente al zip de su única release, `v0.7.0-beta.1`, de 110 MB. No se ha descargado ni abierto;
  - ningún issue del proyecto lo nombra.
  - El launcher solo descarga de `Revivedx/SavageWindRecomp`, y nada del catálogo enlaza a ese repositorio.
- **El zip de la 0.7.1-beta.1 se descargó antes del aviso**, solo para listar sus ficheros y leer los de texto. Se borró después y no se ejecutó nada de él. Coincidía con el SHA-256 de GitHub.
- **Lleva aviso** (ver el de arriba y [antivirus.md](../antivirus.md)).

## Qué debe hacer el launcher

1. **Añadir la entrada al catálogo** (`catalog/catalog.json`, en el grupo `fromLauncher` de la 0.5.2; ver el punto 3). Hecho el 2026-12-10:
   ```json
   {
     "id": "savagewindrecomp",
     "name": "Zelda: Breath of the Wild",
     "project": "Savage Wind",
     "repo": "Revivedx/SavageWindRecomp",
     "console": "switch",
     "description": "Breath of the Wild de Switch recompilado a un juego nativo de Windows a partir de tu copia (en beta): de 30 a 360 fps, ultrapanorámico, DLSS, FSR o XeSS, HDR, mods y logros.",
     "requires": "Tu Zelda: Breath of the Wild de Switch con la actualización 1.9.0, extraído en una carpeta con exefs (main descifrado) y romfs con la actualización aplicada (sin XCI, NSP, NCA ni keys). Los dos DLC 3.0 son opcionales: cada RomFS en su carpeta, aoc1 y aoc2, nunca dentro de romfs. Gráfica con Vulkan 1.3, 8 GB de RAM (16 con gráfica integrada), procesador de 4 hilos con SSE4.2 y unos 20 GB libres.",
     "tags": ["Hasta 360 fps", "Ultrapanorámico", "DLSS / FSR / XeSS", "HDR", "Mods", "Logros"],
     "asset": "^SavageWind-\\d+\\.\\d+\\.\\d+(-[a-z]+\\.\\d+)?-windows\\.zip$",
     "prerelease": true,
     "releaseTag": "^v\\d",
     "links": [
       { "label": "Preguntas frecuentes", "url": "https://github.com/Revivedx/SavageWindRecomp/blob/main/docs/FAQ.md" },
       { "label": "Qué archivos del juego hacen falta", "url": "https://github.com/Revivedx/SavageWindRecomp/blob/main/docs/game-files.md" },
       { "label": "Gestor de mods SWMM+", "url": "https://github.com/Revivedx/SWMMPlus" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-savagewindrecomp-cover-8fd580f8.jpg",
       "hero": "https://recomplauncher.com/media/pc-savagewindrecomp-hero_web-b1161c40.jpg",
       "logo": "https://recomplauncher.com/media/pc-savagewindrecomp-logo-0e0d718b.png",
       "icon": "https://recomplauncher.com/media/pc-savagewindrecomp-icon-03502040.png"
     },
     "manifest": {
       "inputs": [
         {
           "id": "game",
           "label": "Tu Breath of the Wild 1.9.0, extraído",
           "help": "La carpeta con exefs y romfs (la RomFS con la actualización 1.9.0 aplicada) y, si los tienes, los DLC en aoc1 y aoc2. No valen .xci, .nsp, .nca, .nsz ni .xcz. Tu copia no se cambia.",
           "check": { "file": "exefs/main", "nup_build_id": "cd57b23fa4bbad65" },
           "versions": { "cd57b23fa4bbad65": "1.9.0" }
         }
       ],
       "prepare": {
         "label": "Copiando tu juego y compilando su código",
         "done": ["{install}/extracted/swgame.dll"],
         "keep_on_update": true,
         "min_free_gb": 20,
         "texts": {
           "Looking for the game files...": "Buscando los archivos del juego…",
           "Checking the game files...": "Comprobando los archivos del juego…",
           "Copying the game files...": "Copiando los archivos del juego…",
           "Setting up the downloadable content...": "Preparando los DLC…",
           "Reading the game code...": "Leyendo el código del juego…",
           "Recompiling...": "Recompilando el código del juego…",
           "Finishing...": "Terminando…",
           "Precompiling shaders...": "Preparando los shaders…",
           "Shaders precompiled.": "Shaders preparados.",
           "Downloading NVIDIA DLSS...": "Descargando NVIDIA DLSS…",
           "Downloading Intel XeSS...": "Descargando Intel XeSS…",
           "Game files ready.": "Archivos del juego listos.",
           "No game files found in that folder": "En esa carpeta no están los archivos del juego",
           "Those files can't be used": "Esos archivos no valen: hace falta el juego extraído, no un paquete",
           "Setup didn't finish": "La copia no ha terminado",
           "The game's main module can't be read": "No se puede leer exefs/main",
           "Game files incomplete": "Faltan archivos del juego",
           "The game code didn't build": "El código del juego no se ha podido compilar",
           "Not enough free disk space": "No hay espacio libre suficiente",
           "The game files are set up wrong": "Los DLC están mezclados dentro de romfs",
           "That folder is inside Savage Wind's game files": "Esa carpeta está dentro de lo que ya preparó Savage Wind",
           "/^Not version (.+)$/": "No es la versión $1",
           "/^Game files aren't version (.+)$/": "Los archivos del juego no son de la versión $1",
           "/^Version (.+) isn't supported yet$/": "La versión $1 todavía no es compatible",
           "/^The RomFS isn't version (.+) with the update applied$/": "La RomFS no es la de la $1 con la actualización aplicada"
         },
         "wrong_input": [
           { "match": "FAILED: (No game files found in that folder|Those files can't be used)", "input": "game", "reason": "En esa carpeta no están exefs y romfs extraídos. Elige la carpeta que los tiene: un .xci, .nsp, .nca, .nsz o .xcz no vale." },
           { "match": "FAILED: (The game's main module can't be read|Not version|Game files aren't version|Version .* isn't supported yet)", "input": "game", "reason": "Esa copia no es la 1.9.0: exefs/main tiene que ser el de la 1.9.0, extraído y descifrado." },
           { "match": "FAILED: (The RomFS isn't version|El RomFS no es)", "input": "game", "reason": "La RomFS no es la de la 1.9.0 con la actualización aplicada sobre el juego base. Vuelve a extraerla así." },
           { "match": "FAILED: Game files incomplete", "input": "game", "reason": "Faltan ficheros en esa carpeta. Vuelve a extraer el juego." },
           { "match": "FAILED: The game files are set up wrong", "input": "game", "reason": "Los DLC están mezclados dentro de romfs. Extrae el juego con su actualización y cada DLC en su carpeta (aoc1 y aoc2)." },
           { "match": "FAILED: That folder is inside Savage Wind's game files", "input": "game", "reason": "Esa carpeta está dentro de lo que ya preparó Savage Wind. Elige tu propia copia extraída." }
         ],
         "exit_codes": {
           "1": "Savage Wind no ha podido preparar el juego. El motivo está en la línea «FAILED» del registro de la preparación."
         },
         "after": "La primera vez que juegues puede tardar: antes de entrar, Savage Wind precompila los shaders para tu gráfica. Esc o B lo paran, y lo hecho se queda."
       },
       "saves_exclude": ["save-backups", "*.lock"],
       "folders": { "mods": "{install}/mods" },
       "settings": [
         { "id": "window", "label": "Ventana", "group": "Pantalla", "help": "En ventana o a pantalla completa. Borderless (sin bordes) no cambia el modo de la pantalla; Exclusive se la queda entera para el juego." },
         { "id": "frame_rate", "label": "Fotogramas por segundo", "group": "Pantalla", "help": "El juego se hizo para 30. Por encima de 30 fallan algunas mecánicas y escenas: si una se queda parada, pásala a 30." },
         { "id": "vsync", "label": "Sincronización vertical", "group": "Pantalla", "help": "Fast enseña el fotograma más nuevo en cada refresco, sin cortes. On espera a la pantalla. Adaptive deja salir enseguida un fotograma que llega tarde. Off los enseña todos al momento y puede cortar la imagen." },
         { "id": "render_scale", "label": "Escala de la imagen 3D", "group": "Gráficos", "help": "El tamaño al que se dibuja la imagen 3D, en porcentaje de la ventana. Por encima de 100 % se ve más nítida y va más lenta; por debajo, al revés." },
         { "id": "upscaler", "label": "Escalado", "group": "Gráficos", "help": "AMD FSR 1 dibuja la imagen 3D más pequeña y la amplía: va más rápido en una gráfica modesta. Su calidad, y DLSS, XeSS, FSR 3 y FSR 4, están en las opciones de vídeo del juego." },
         { "id": "antialias", "label": "Antialiasing", "group": "Gráficos", "help": "Suaviza los bordes en escalera. SMAA es el más nítido; TAA, más suave y algo menos nítido." },
         { "id": "anisotropy", "label": "Filtrado de texturas", "group": "Gráficos", "help": "Mantiene nítidos el suelo y las paredes vistos de lado. En casi todas las gráficas cuesta poco." },
         { "id": "hdr", "label": "HDR", "group": "Gráficos", "help": "Auto usa HDR cuando Windows lo tiene encendido en esa pantalla. On lo pide siempre. Off se queda en SDR." },
         { "id": "button_icons", "label": "Botones en pantalla", "group": "Interfaz", "help": "Los botones que enseñan los avisos del juego. Auto sigue al mando o al teclado que estés usando." },
         { "id": "perf_overlay", "label": "Mostrar los fps", "group": "Interfaz", "help": "Los fps en una esquina (FPS), o el panel de rendimiento entero (Full)." }
       ],
       "actions": [
         { "id": "saves", "label": "Partidas", "help": "Tus ranuras de partida y tus perfiles." },
         { "id": "logs", "label": "Registros", "help": "savagewind.log, el que se adjunta a un informe de fallo." },
         { "id": "mods", "label": "Mods", "help": "Cada mod va en su propia carpeta dentro de mods. Se encienden y se ordenan en la pestaña Mods de Savage Wind, y valen al volver a abrir el juego.", "open": "mods" },
         { "id": "configuration", "label": "Configuración de Savage Wind", "help": "La ventana de ajustes del propio juego (Savage Wind Configuration): todos los ajustes, los mods, tus perfiles de partida y los archivos del juego, también para añadir los DLC más tarde. Desde ella también se puede jugar.", "run": { "args": ["--config"] } }
       ]
     }
   }
   ```
   - **`releaseTag: "^v\\d"`.** Las 14 releases son preliminares: sin `prerelease: true` no se instala ninguna. Con él, la más nueva es la nocturna. Si `asset` no encaja con ningún fichero de una release, `pickAssetDetail` elige uno por su cuenta ([L] `src/main/assetpick.ts` L86), así que la expresión sola no la deja fuera.
     - Probado con las releases de verdad, repitiendo `latestRelease`: sin `releaseTag` sale `nightly → SavageWind-0.7.1-beta.1-nightly.202612101359-windows.zip`; con `^v\d`, `v0.7.1-beta.1 → SavageWind-0.7.1-beta.1-windows.zip`.
     - Con él, «Versiones» tampoco ofrece la nocturna ([L] `src/main/releases.ts` L108–121).
     - La nocturna, además, conserva su etiqueta al rehacerse: el launcher nunca vería que hay otra más nueva (`compareReleases` da 0 con la misma etiqueta; [L] `src/main/util.ts` L95–106).
   - **`asset`** coge los 13 zips con número y no el de la nocturna. Va aparte de `releaseTag`: si un día la nocturna saliera con otra etiqueta, tampoco la cogería.
   - **La copia:** se añaden `nup_build_id` y `versions` al `check` del manifiesto, que solo mira `exefs/main` ([L] `src/main/copycheck.ts` L44–54). Así el launcher avisa de otra versión antes de empezar. El `check` del catálogo sustituye entero al del juego, por eso repite `file`.
   - **`done` y `keep_on_update`.** Sin `done`, el launcher vuelve a preparar tras cada actualización ([L] `src/main/manifest.ts` L170–183; `src/main/launcher.ts` L703–716), y eso copia y compila otra vez todo (ver «Preparación»). Con ellos, la actualización la remata el propio juego al abrirlo, sin tu copia. Hay que confirmarlo en el paso 6.
     - `keeps_copy` no vale: sin tu carpeta, `--prepare` sale con 1.
     - `swgame.dll` se escribe en cada preparación. `exefs/main` no sirve de testigo: con enlaces duros conserva la fecha de tu copia.
   - **`min_free_gb: 20`** es la cifra del proyecto. Con la biblioteca en el mismo volumen que tu copia bastaría con menos, porque no se copia.
   - **`wrong_input`** mira la línea `FAILED`, que sale en inglés en cualquier idioma, salvo la de la RomFS: por eso esa también se busca en español.
   - **Los ajustes** solo se traducen: las opciones y sus valores son los del juego.
   - Sin `exe` ni `saves`: los trae el manifiesto.
2. **Añadir el aviso de antivirus** a la lista `antivirus` de `catalog/catalog.json`:
   ```json
   {
     "repo": "Revivedx/SavageWindRecomp",
     "name": "Savage Wind",
     "reason": "En VirusTotal, 1 de 57 antivirus (Zillya) marca como troyano el zip de Windows de la 0.7.1-beta.1 (Trojan.Stealer.Win64.2764).",
     "url": "https://www.virustotal.com/gui/file/293353465b5aa458b77aa010e5cc15513dbfacb992967cde0286aec5de566e87/detection",
     "date": "2026-12-10"
   }
   ```
3. **Que solo la vean los launchers que leen `releaseTag`.** El catálogo viaja desde `main` a todos los launchers: la 0.5.1 y las anteriores no leen `releaseTag` e instalarían la nocturna. Por eso va en `fromLauncher`, con la 0.5.2: esas versiones no leen ese grupo ([L] `src/shared/catalog.ts`). Probado en una copia aislada: como 0.5.1 no sale; como 0.5.2 sale, con `v0.7.1-beta.1` y su zip.

## Qué hace ya el launcher y qué falta

Hecho, con su entrada en el catálogo:

- **`releaseTag`** (añadido al launcher el 2026-12-10, aún sin publicar en una versión): `latestRelease` y `releaseList` solo miran las releases cuya etiqueta encaja, y con él `latestRelease` pide 50 en vez de 15 ([L] `src/shared/types.ts` L46–51; `src/main/assetpick.ts` L19–32; `src/main/releases.ts` L85–121). Las versiones hasta la 0.5.1 no lo leen: con `prerelease: true` siguen eligiendo la nocturna.
- **Instalar y actualizar** desde las releases con número, comprobando el SHA-256 que publica GitHub. Al actualizar hace antes una copia de seguridad y sustituye fichero a fichero. `extracted\`, `save\`, `cache\`, `mods\` y `savagewind.ini` se quedan ([L] `src/main/installer.ts` L47–165; `src/main/archive.ts` L104–147). Quita la carpeta `Savage Wind/` del zip (`unwrapRoot`).
- **Preparar con tu copia**, con barra de progreso (las líneas `progress`), los pasos en español, el aviso de copia equivocada y el build id comprobado antes de empezar ([L] `src/main/launcher.ts` L322–663; `src/main/build.ts` L310–340).
- **Jugar** con `savagewind.exe --game`, directo al juego, sin que el juego busque actualizaciones (`RECOMPLAUNCHER=1`).
- **Partidas** en la nube: `save`, `save-profiles` y `save_profile.txt`, sin las copias automáticas ni los bloqueos.
- **Los 10 ajustes** del manifiesto, traducidos, y las carpetas de partidas, registros y mods.
- **Configuración de Savage Wind**, como acción: abierta desde el launcher, tampoco ofrece actualizar.
- **Logros** del propio juego (ver «Logros»), y su `achievements.txt` en las copias.

Falta:

- **Probarlo en una copia aislada** (prioridad alta, paso 6 de la regla). Hay que ver:
  - la preparación de verdad: tiempo, disco, si hace enlaces duros, los textos y la barra (y si hace falta `eta_span`);
  - la ventana de shaders en la primera partida;
  - una actualización entre dos versiones con número, con `keep_on_update`: que abra Configuration, se rehaga sola y deje jugar;
  - qué pasa si `extracted\` falta o está incompleto.

  Ojo: el zip de la 0.7.1-beta.1 tiene el aviso de antivirus.
- **Publicar la versión del launcher que lee `fromLauncher` y `releaseTag`** (prioridad alta). Hasta entonces, ningún launcher ve la entrada: la 0.5.1 no lee ese grupo, porque instalaría la nocturna y no la actualizaría nunca.
- **SW Update fuera del launcher** (prioridad media). Abierto desde el Explorador o desde Steam, el juego ofrece actualizar en la carpeta del launcher. Hay dos arreglos:
  - pedir al proyecto que reconozca `.recomp-launcher.json` en la carpeta del juego, como ya hace con Quiver y GitHub Launcher ([S] `runtime/update_core.c` L371–393);
  - o un ajuste que decida el jugador, sin tocar nada por su cuenta:

    ```json
    { "id": "rl_check_updates", "label": "Buscar actualizaciones en Savage Wind", "group": "Más ajustes", "help": "Las versiones nuevas ya las instala el launcher. Si Savage Wind Configuration también las busca, al abrirlo fuera del launcher puede actualizarlo sin que el launcher lo sepa.", "defaults": { "check_updates": "1" }, "choices": [ { "label": "Sí", "set": { "check_updates": "1" } }, { "label": "No, ya lo hace el launcher", "set": { "check_updates": "0" } } ] }
    ```

    Sin probar: falta ver que el juego lee `0`, y tiene el problema del `.ini` sin `settings_version` (ver abajo).
- **Comprobar la firma `.sig`** (prioridad media). Sería una comprobación más, además del SHA-256 de GitHub: ECDSA P-256 sobre el SHA-256 del zip, con la clave de las releases de `sw_update_key.h`. Motivo: `sumsKey` solo entiende un `SHA256SUMS` firmado ([L] `src/main/checksums.ts`).
- **El `.ini` sin `settings_version`** (prioridad baja). Si el jugador cambia un ajuste en el launcher antes de la primera partida, el juego quita FSR 1. Arreglos posibles:
  - no crear el `.ini` hasta que exista;
  - o pedir al proyecto que un `.ini` sin versión y con pocas claves cuente como nuevo.

  Poner `settings_version` en `new` no sirve: el launcher crearía el fichero al jugar, y el juego se saltaría los ajustes de los PC de mano.
- **Otra carpeta de partidas** (prioridad baja): con `save_dir` o `SAVAGEWIND_SAVE_DIR`, el launcher no sigue las partidas. Habría que leer `save_dir` del `.ini`, o avisar.
- **Mods** (prioridad baja): enseñar y encender los de `mods.txt` desde el launcher. Hoy se abre la carpeta y se ordenan en el juego.
- **Big picture** (prioridad baja): el juego no mira `RECOMPLAUNCHER_MODE`. La pantalla completa la decide el ajuste «Ventana».
- **DLSS y XeSS** (prioridad baja): la preparación los descarga sola, con sus licencias, si la gráfica es de esa marca. El launcher podría avisar antes o dejar elegirlo. No hay argumento para eso, solo `dlss_download` y `xess_download` en el `.ini`.
- **Opciones de los ajustes en inglés** (prioridad baja): `mergeManifest` sustituye la lista entera de opciones. Para traducirlas sin repetir sus valores, haría falta una regla nueva ([L] `src/main/manifestmerge.ts` L14–43).
- **Una estable sin sufijo** (prioridad baja): si un día sale `0.7.1` después de `0.7.1-beta.1`, `compareVersions` la da por más vieja y no la ofrece ([L] `src/main/util.ts` L63–79). Hoy no pasa: cada versión lleva un número nuevo.
- **Comprobar los archivos** (prioridad baja): `savagewind verify` como acción, con sus códigos de salida. Lee los 15 GB de la RomFS sin enseñar nada mientras tanto.

## No comprobado

- No se ha ejecutado nada del juego. El tiempo, el disco, los enlaces duros y la salida real de la preparación salen del código y de la documentación.
- Que `savagewind.exe`, un programa de ventana, mande bien su salida por la tubería del launcher. El código lo prevé ([S] `runtime/platform/windows.c` L377–413).
- Cuánto tarda la traducción de shaders dentro de `--prepare`.
- La primera partida después de una actualización con `keep_on_update`.
- La cifra de 35 GB libres del catálogo de recomplauncher.com («about 35 GB free»). El proyecto dice unos 20.
- VirusTotal de la nocturna y de las versiones anteriores a la 0.7.1-beta.1.
- Si molesta un fichero que una versión nueva ya no trae (en `gamelib-src\`, por ejemplo). El launcher no borra los viejos ([L] `src/main/archive.ts` L128–147); SW Update se guía por `sw-manifest.txt`.
- Si los logros de cada partida valen tal cual en otro PC: `achievements.txt` los apunta por la ruta de su `game_data.sav` ([S] `runtime/achievements.c` L349–362 y L469). Los que valen para todas no llevan ruta, y los demás el juego los vuelve a sacar de las partidas (`docs/ACHIEVEMENTS.md`).
- Qué sale en la barra con Windows en otros idiomas: `texts` solo traduce del inglés.
- La versión Linux, la de Mac y la de ARM.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v0.7.1-beta.1; código en la etiqueta `v0.7.1-beta.1`). Tiene aviso de antivirus: del AppImage solo se han mirado el nombre y el tamaño.

### Fichero

- Cada release trae `Savage_Wind-<versión>-x86_64.AppImage` y el de aarch64, cada uno con su `.sig` (inspección automática, `report.md`).
- Con el `releaseTag` del catálogo (`^v\d`), el launcher se queda con la v0.7.1-beta.1 y elige solo `Savage_Wind-0.7.1-beta.1-x86_64.AppImage` (106,6 MB). No hace falta `linux.asset`.
- Se hace en un contenedor de Ubuntu 22.04, para que valga desde glibc 2.35 (`tools/linux/appimage.sh`, l. 1-6), con appimagetool 1.9.1 y el runtime tipo 2 `20251108` (`tools/linux/package.sh`, l. 92-103).
  - Lleva zig, `swgen` y el código con el que se compila el juego en tu PC, pero nada del juego (l. 1-8 y 55-59).
- Lleva su `recomplauncher.json` dentro (l. 54: «RecompLauncher reads /recomplauncher.json from inside the AppImage»). Este launcher no lo lee, porque solo mira `{install}/recomplauncher.json` (`src/main/manifest.ts`, l. 19-29).
  - Además, ese manifiesto nombra `Savage_Wind-x86_64.AppImage`, sin la versión, y el launcher deja el fichero con el nombre de la release (`src/main/installer.ts`, l. 133-136).

### Qué abre y preparación

- El programa es el AppImage, el único de la carpeta: la búsqueda automática lo encuentra.
- `mode: "native"`: el proyecto dice que Wine y Proton no están soportados, y que el AppImage existe para no necesitarlos (`docs/FAQ.md`, l. 597-600). Con Wine, zig falla al bloquear su caché (#366, cerrado).
- El launcher no puede prepararlo:
  - la preparación del juego (`--prepare --game <carpeta>`) va por el nombre del AppImage sin versión, que no casa;
  - la del catálogo no tiene programa, así que en Linux se quita (`src/main/manifest.ts`, l. 61).
- No hace falta: la primera vez, el propio juego pide la carpeta de tu copia, la prepara y luego entra (`docs/linux.md`, l. 15-19; `runtime/main.c`, l. 534). Tarda unos 15 minutos, también en la Deck, y necesita unos 20 GB (`docs/FAQ.md`, l. 66-80).
- `start.args: ["--game"]`, como en su manifiesto: con la copia preparada, entra directo en el juego. La primera vez tras una actualización abre antes su configuración, que termina de ponerla al día (`runtime/main.c`, l. 442-445 y 533-544).
- «Configuración de Savage Wind» (`--config`) también existe en Linux (`docs/linux.md`, l. 16-18; `runtime/main.c`, l. 441). Hoy el launcher la quita en Linux, por no llevar programa (ver «Qué falta»).
- No se actualiza solo: con `RECOMPLAUNCHER=1` sabe que lo instaló un launcher (`runtime/update_core.c`, l. 371-383; `runtime/post_update.c`, l. 406-426 y 462-463).

### Partidas y carpeta de datos

- En Linux todo va a `$XDG_DATA_HOME/savagewind`, o a `~/.local/share/savagewind`: los archivos del juego (`extracted/`), las partidas, `savagewind.ini`, las cachés y el registro (`runtime/paths.c`, l. 83-99; `docs/linux.md`, l. 21-25; `docs/saves.md`, l. 5-14). En Windows, junto a `savagewind.exe`.
- `linux.saves`: las entradas 0-2 del PC (`{install}/save`, `{install}/save-profiles` y `{install}/save_profile.txt`) → las mismas en `{local}/savagewind`.
  - Las entradas 6-8 de su manifiesto ya son esas rutas, pero en otra posición. Con el mapa, las copias valen en los dos sistemas.
- Son los mismos ficheros: para llevar las partidas a otra instalación basta copiar la carpeta `save` entera (`docs/saves.md`, l. 16-17).
- `SAVAGEWIND_DATA_ROOT` cambia la carpeta (`docs/data-folder.md`, l. 3-5 y 50-64). Con `{install}` en `start.env` quedaría todo como en Windows, pero se apartaría de lo que documenta el proyecto, y quien ya lo usaba tendría que prepararlo otra vez. No se propone.

### Ajustes, mods y logros

- `savagewind.ini`, `mods/` y `mods.txt` van en la carpeta de datos (`runtime/mods.c`, l. 554-556 y 598-603). `linux.manifest` pone `config`, `folders` (partidas, registros y mods) y las acciones «Partidas» y «Registros».
- Los ajustes del catálogo solo traducen los del juego. Sin su manifiesto, en Linux se quedarían sin opciones: `linux.manifest` repite las opciones y los valores de su `recomplauncher.json`.
- HDR: en Linux, solo con Wayland (`docs/linux.md`, l. 187-195).
- DLSS: la configuración baja la biblioteca de NVIDIA a la carpeta de datos (`docs/linux.md`, l. 172-185). FSR 4 no viene para Linux: solo va si pones tú la biblioteca de AMD (`docs/FAQ.md`, l. 213-215). La generación de fotogramas no se ha probado ni en Linux ni en la Deck (l. 217-220).
- Logros: `achievements.txt`, en la carpeta de datos (ver «Logros»).

### Requisitos y problemas

- glibc 2.35, Vulkan 1.3 (o 1.2 con algunas extensiones) y SSE4.2 (`docs/linux.md`, l. 11-14).
- FUSE: su runtime necesita `fusermount3` (paquete `fuse3`) o `--appimage-extract-and-run` (`docs/linux.md`, l. 34-35).
  - El launcher mira el runtime del AppImage: este lo monta si hay `/dev/fuse` y un `fusermount` o `fusermount3` con setuid. Si no, lo abre con `APPIMAGE_EXTRACT_AND_RUN=1`, que descomprime 106 MB en cada arranque (`appImageMounts`, `src/main/platform.ts`).
- Steam Deck: es la portátil que prueban (`docs/FAQ.md`, l. 592-595). Para el giroscopio en el modo juego usa el de SDL o, si no llega, un servidor DSU que se instala aparte (SteamDeckGyroDSU); añadido a Steam, sin forzar Proton (`docs/linux.md`, l. 44-77).
- Se protege del entorno de otro AppImage: si `APPIMAGE` no es el suyo, no se actualiza encima (`runtime/update_appimage.c`, l. 52-66). Su comentario cuenta que un launcher en AppImage pasa su `APPIMAGE` y su `APPDIR` a los juegos. Este ya no: los quita antes de abrir el juego (`withoutAppImageEnv`, `src/main/platformcore.ts`).
- Issues: #1771 (abierto: la preparación se queda en el 95 %, también en la Deck); #1588 (tirones en la Deck) y #1589 (cierre al salir en Linux), cerrados.
- Al desinstalarlo quedan los ~20 GB de `~/.local/share/savagewind`.

### Qué hace ya el launcher en Linux y qué falta

- Ya: con `releaseTag`, elige el AppImage de la release buena, lo instala y lo abre; el juego se prepara solo.
- Hecho (2026-12-19): la entrada `linux` del catálogo (modo, partidas, carpetas, ajustes y acciones).
- Hecho (2026-12-19), en el launcher: las acciones con `run` y sin programa ya no se quitan en Linux, que se abren con el de jugar, así que sale «Configuración de Savage Wind»; y un AppImage con el runtime nuevo se monta si hay un `fusermount` o `fusermount3` con setuid, sin descomprimirlo en cada arranque.
- Falta, prioridad media: leer el `recomplauncher.json` de dentro del AppImage, o dejar el AppImage con un nombre fijo. Así valdrían los programas de su manifiesto y la preparación del launcher.
- Falta, prioridad baja: avisar al desinstalar de que quedan los datos de `~/.local/share/savagewind`.
- Sin probar en un Linux de verdad.

## Fuentes

- **Releases:**
  - https://github.com/Revivedx/SavageWindRecomp/releases/tag/v0.7.1-beta.1;
  - lista: `gh api repos/Revivedx/SavageWindRecomp/releases`;
  - inspección: `node scripts/inspect-repo.mjs Revivedx/SavageWindRecomp`, que lee el zip por rangos.
- **Código y documentación del juego** (https://github.com/Revivedx/SavageWindRecomp/tree/v0.7.1-beta.1):
  - `README.md`, `LICENSE`, `CHANGELOG.md` y `recomplauncher.json`;
  - `docs/FAQ.md`, `game-files.md`, `cli.md`, `data-folder.md`, `saves.md`, `save-profiles.md` y `ACHIEVEMENTS.md`;
  - `runtime/main.c`, `paths.c`, `settings.c`, `game_versions.h`, `game_files.h`, `gamelib.c`, `gamebuild.c`, `romfs_build.c`, `mods.c`, `save_backup.c`, `save_convert.c`, `achievements.c`, `achievements_defs.c`, `achievements_rewards.c`, `dlss_fetch.c`, `xess_fetch.c`, `post_update.c`, `update_core.c` y `language.c`;
  - `runtime/ui/launcher.mm` e `i18n/es.inc`;
  - `runtime/nvn/precompile.h`;
  - `runtime/platform/windows.c`, `windows_update.c`, `windows_config.c` y `sw_update_key.h`;
  - `tools/sign_update.py`.
- **Issues:** `gh api "repos/Revivedx/SavageWindRecomp/issues?state=open&per_page=100"` y `gh api search/issues` con las palabras de «Antivirus».
- **Repositorio falso:** `gh api repos/savagewindrecomp/savagewind-recomp` y `gh api users/savagewindrecomp`, sin descargar nada.
- **VirusTotal:** consultado el 2026-12-10, por el SHA-256.
- **Imágenes:** catálogo público de recomplauncher.com, id `savagewindrecomp`.
- **Launcher:** `src/main/releases.ts`, `assetpick.ts`, `launcher.ts`, `build.ts`, `manifest.ts`, `manifestmerge.ts`, `config.ts`, `copycheck.ts`, `installer.ts`, `archive.ts`, `saves.ts`, `checksums.ts`, `achievements.ts`, `util.ts` e `ipc.ts`; `src/shared/types.ts` y `savesync.ts`.
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs Revivedx/SavageWindRecomp --linux` (solo el nombre y el tamaño de los ficheros: aviso de antivirus);
  - código en la etiqueta `v0.7.1-beta.1`: `docs/linux.md`, `docs/FAQ.md`, `docs/saves.md`, `docs/data-folder.md`, `recomplauncher.json`, `tools/linux/package.sh`, `tools/linux/appimage.sh`, `tools/linux/AppRun`, `tools/linux/savagewind.desktop`, `runtime/paths.c`, `runtime/main.c`, `runtime/mods.c`, `runtime/romfs_build.c`, `runtime/update_core.c`, `runtime/post_update.c` y `runtime/update_appimage.c`;
  - issues #1771, #366, #1588 y #1589;
  - launcher: `src/main/manifest.ts` (`loadManifest`, `gameManifest`), `manifestmerge.ts`, `installer.ts`, `platform.ts` (`hasFuse2`), `launcher.ts` y `saves.ts`.
