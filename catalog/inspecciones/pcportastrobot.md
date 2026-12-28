# Astro Bot · AstroHybrid

- Repositorio: imnotsharingmyname/pcportastrobot · Licencia: **ninguna** (GitHub no detecta ninguna; en la raíz están `NOTICE` y `licenses/`, con las licencias de lo que trae de otros proyectos, pero no hay `LICENSE`) · Inspeccionado: 2026-12-21, revisado el 2026-12-27 y el 2026-12-28 (el antivirus, y una preparación y los trofeos con un `.pkg` de verdad)
  - Creado el 2026-11-08; 1565 estrellas, 87 forks y 259 issues y PR abiertos (2026-12-27). Tiene discusiones; no tiene wiki ni web propia.
  - Del 2026-12-21 al 2026-12-27 no ha salido ninguna release, y `main` sigue en `913df04f` (2026-12-10), el commit de la v1.2.41.
- Última release: `v1.2.41` (2026-12-10, commit `913df04f`) · Fichero de Windows: `AstroBotPC-AstroHybrid-1.2.41-Windows-x64.zip` (299,1 MB; 313.578.286 bytes, sha256 `7436ab255fae53d564ec3be2eaf9796e40fbf4c50e7a9c5912464326f40ec914`, el `digest` de GitHub) · `asset`: `^AstroBotPC-AstroHybrid-[0-9][^/]*-Windows-x64\.zip$`
  - 40 releases, todas con el zip de Windows; las últimas traen también el `.tar.gz` de Linux. La v1.2.40 y la v1.2.39 son preliminares: el launcher no las mira si no activas las preliminares en Ajustes ([GH]).
  - No hay nocturnas ni otros juegos en el repositorio: no hace falta `releaseTag`.
  - Trae `SHA256SUMS.txt` (antes, un `.sha256` por fichero), sin firma: no hay `sumsKey`. El launcher comprueba el SHA-256 de GitHub.
  - La expresión que propone el script (`^AstroBotPC-AstroHybrid-.*-Windows-x64\.zip$`) también valdría; la del catálogo pide un número detrás del guion.
- Manifiesto (`recomplauncher.json`): **sí**, el mismo en el zip y en `main` ([Z]; [S]). Formato 1, con el campo `game` antiguo (`kind: folder`, `check: eboot.bin`), que el launcher lee como el input `game` ([L] `src/main/manifest.ts`, `normalizeManifest`). Trae la preparación, el arranque, 23 ajustes en `Build/astrohybrid-settings.json`, cuatro acciones, las partidas y los códigos de salida.
  - **Solo pide una carpeta**, aunque AstroHybrid lee también un `.zar` suelto, un paquete falso `.pkg` y cuatro tipos de imagen (ver «Qué pone el jugador»). Por eso la ventana de preparar solo dejaba elegir una carpeta. Es lo que arregla la entrada del catálogo.
- **Zip** ([Z]): 452 ficheros, 594,9 MB descomprimido, sin carpeta raíz.
  - `AstroHybrid.exe`, el launcher del proyecto (WPF, .NET Framework 4.8 según `AstroHybrid.exe.config`), con sus DLL de .NET (`System.Text.Json.dll`, `ZstdSharp.dll`…).
  - `tools\relinker.exe` (de AnyPS5: convierte el código del juego en `AstroBot.exe`) y `tools\ps5pkgx.exe` (de far-ps5pkg, GPL-2.0 o posterior: saca los ficheros de arranque de un paquete o una imagen).
  - En `Build\RunHybrid\`: `kyty_gpu.dll` (la traducción de los gráficos a Vulkan, de Kyty), las bibliotecas de AnyPS5 (`libs\*.prx`), las de DLSS, FSR y XeSS, fuentes, `u59-preset.cmd` y `PipelineLists\PPSA21567*.kyplst` (listas de pipelines, comprimidas con zstd).
  - `Run-AstroHybrid.bat` (y sus variantes `-DLSS` y `-FG`), `Play-AstroBot.bat`, `Run-AstroHybrid-Linux.sh`, `README.txt`, `NOTICE`, `licenses\` y `recomplauncher.json`.
  - **Nada del juego**: ni ejecutable, ni recursos, ni shaders, ni claves, ni partidas ([S] `README.md` L7). El código del juego sale de la copia del jugador, convertido en su PC: no hace falta la decisión del usuario que pide `CLAUDE.md` («Copia del juego»).
- Catálogo público (recomplauncher.com): ficha `pcportastrobot` («AstroHybrid», Windows y Linux, 1.2.41, 238.196 descargas), con icono, portada, fondo y logo. `ai: {"uses":["code","art"],"by":"developer"}`: el autor dice que usa IA para el código y el arte.
- Ya lo tienes instalado desde Descubrir con este mismo id. Con la entrada en el catálogo curado se verá con ella ([L] `src/main/catalog.ts`, `allEntries`).
- Fuentes abreviadas:
  - **[S]** el repositorio en `v1.2.41` (commit `913df04f`, que es también la punta de `main`), leído con la API de GitHub;
  - **[Z]** el zip de v1.2.41: su índice y su `recomplauncher.json`, leídos por rangos sin descargarlo. `README.txt`, `NOTICE`, `Run-AstroHybrid-Linux.sh` y `AstroHybrid.exe.config` se leyeron de una instalación ya hecha, sin ejecutar nada;
  - **[GH]** la API de GitHub: releases, issues y PR (2026-12-21 y 2026-12-27);
  - **[L]** este launcher, en `main` (`4334f8e`).
  - «L…» son líneas.

## Qué pone el jugador

- **Su copia descifrada de Astro Bot**: la PPSA21567 u otra región del mismo juego, como la PPSA21564 de EE. UU. ([S] `AstroHybrid.App/Services/GameValidator.cs` L14–15 y L85–90).
  - La versión probada es la **01.019.000** (la base con su actualización).
  - Con la **01.007.000** el juego se cierra al empezar una partida nueva (#47, #54, #80 y #130; `GameValidator.cs` L17–26).
- **Formatos** ([S] `README.md` L18–24; `Docs/PKG.md`; `Docs/ZAR.md`; `Services/GameSource.cs` L12–30):
  - la carpeta volcada, con `eboot.bin`, `sce_module`, `sce_sys` y `data` (o `app0.zar` dentro);
  - un `.zar` suelto (ZArchive), sin cambiarle el nombre;
  - un **paquete falso de PS5** (`.pkg`), como `EP9000-PPSA21567_00-…-A0118-V0118.pkg`;
  - una imagen: `.ffpfsc`, `.ffpfs`, `.ffpkg` o `.exfat`.
- **Los paquetes y las imágenes se leen donde están** ([S] `Docs/PKG.md` L3–17 y L33–46):
  - no se descomprimen, no se copian y no se cambian: el juego lee de ellos mientras juegas;
  - la preparación saca solo los ficheros de arranque (`eboot.bin`, los `.prx` de `sce_module`, `sce_sys`, `param.sfx` y `args.txt`), unos 260 MB, a `Build\ZarSource`. Desde un paquete tarda unos 15 segundos;
  - **no se pueden mover**: AstroHybrid guarda su ruta en `Build\RunHybrid\app0-image.txt` y, si ya no está, avisa. Moverlo es volver a prepararlo;
  - **solo paquetes falsos con la clave de siempre**, toda a ceros. Los que piden otras claves, los de tienda y las imágenes PFSC con Kraken no valen (L89–90);
  - **solo en Windows**: el lector usa la criptografía de Windows (L16);
  - aún nadie ha jugado una partida entera desde un paquete (L91–92). Si falla al leer un fichero, el motivo queda en `hybrid-run.err.log`;
  - con un `.pkg`, AstroHybrid no enseña los botones de Xbox, los trofeos ni las imágenes del juego; con los mismos ficheros sacados del paquete, sí (issue #555, abierto desde el 2026-12-09). El launcher saca la lista de trofeos del propio paquete (ver «Logros»).
- **El launcher comprueba poco.** Con una carpeta, que tenga `eboot.bin` ([L] `src/main/launcher.ts` L394–404); con un fichero, solo la extensión.
  - El título y la versión los comprueba el asistente de AstroHybrid («Check source»). La preparación sin ventana (`--setup`) solo lee `sce_sys/param.json` y lo apunta en `setup.log` ([S] `Services/GameSetup.cs` L153–158 y L448–451). Una copia de otro juego falla más tarde, al convertir el código.
- **Nada más:** ni actualizaciones aparte, ni claves, ni otros ficheros. La 01.019.000 tiene que ir ya en la copia: lo pide el propio error de un `eboot.bin` que no se puede leer («Dump the game again (base game plus update 01.019.000)», `GameSetup.cs` L176–183).

## Preparación

- **Qué lanza el launcher:** `AstroHybrid.exe --setup <copia>`, sin ventana ([S] `recomplauncher.json`). `done`: `Build/RunHybrid/AstroBot.exe` y `Build/RunHybrid/kyty_gpu.dll`.
- **Qué hace** ([S] `AstroHybrid.App/App.xaml.cs` L63–65 y L155–188; `Services/GameSetup.cs` L133–237):
  1. Con un `.zar`, un paquete o una imagen, saca los ficheros de arranque a `Build\ZarSource` (con `tools\ps5pkgx.exe` si es un paquete o una imagen).
  2. Enlaza los ficheros de la copia en `Build\RunHybrid\app0`, sin copiar ni cambiar nada de ella.
  3. Mira que ningún fichero del juego pase de 259 caracteres de ruta a través de `Build\RunHybrid\app0`. El juego no abre rutas más largas: se cerraría con 0xC0000409 en mitad de la partida. Con la 01.019.000, la carpeta de AstroHybrid puede tener como mucho 99 caracteres (L621–629 y L694; #558). `D:\Games\Recomps\pcportastrobot`, por ejemplo, tiene 31.
  4. Desenvuelve `eboot.bin` y los `.prx` de `sce_module`.
  5. Convierte el código del juego en `Build\RunHybrid\AstroBot.exe` con `tools\relinker.exe`, en «about a minute». Si el procesador no es de AMD, con `--to-intel`: el juego usa instrucciones que solo tiene AMD (L194–201). Lo que imprime el relinker queda en `Logs\setup-relinker.log`.
  6. Aplica sus parches (la iluminación rápida, la ropa, Havok…), crea las variantes del ejecutable (21:9, 32:9, NonRT y SoftAssert) y apunta lo que ha encontrado en `Build\RunHybrid\astrohybrid-game.json`.
  - Al acabar, guarda en `Build\astrohybrid-settings.json` la copia (`gameDumpPath`), su título y su versión (`App.xaml.cs` L174–181).
- **Lo que imprime** (`progress <0..1> <texto>`, `App.xaml.cs` L162–172; `GameSetup.cs` L143–235; `GameSource.cs` L99–165):

  | Avance | Texto |
  |---|---|
  | 0.02 | `Checking the package or image and extracting the required setup files...` (con un `.zar`: `Checking and extracting the required ZArchive setup files...`) |
  | 0.01–0.04 | `Reading the package or image...`, `Extracting setup files from the package`, `Package setup files are ready.` (con un `.zar`: `Preparing archive setup files...`, `Extracting setup files from ZArchive`, `Archive setup files are ready.`) |
  | 0.05 | `Linking the game folder (nothing is copied into or changed in your source)...` |
  | 0.10 | `Checking that the game can open its files from this folder...` |
  | 0.15 | `Unwrapping the game code (eboot.bin)...` |
  | 0.25 | `Unwrapping <módulo>.prx...`, uno por módulo |
  | 0.35 | `Converting the game code to a Windows program (about a minute)...` |
  | 0.80 | `Applying the faster-lighting patch...` |
  | 1.00 | `Done.` |

  La entrada del catálogo los traduce todos (`prepare.texts`; el de los módulos, con una expresión).
- **Si falla**, sale con 2 y el motivo solo va a `Logs\setup.log`, en una línea «FAILED: …» (`App.xaml.cs` L184–187): por la salida no llega nada. Por eso el launcher no puede marcar el input (`wrong_input`), y el mensaje del código 2 manda a «Registros».
- **Espacio:** el README pide ~1 GB libre para AstroHybrid ([S] `README.md` L18). Con un paquete o una imagen, unos 260 MB más de ficheros de arranque. La copia no se duplica.
- **Al actualizar**, el launcher vuelve a preparar solo, con la misma copia (`prepareAfterUpdate`: el manifiesto no trae `keep_on_update`). Son unos dos minutos. No he encontrado si AstroHybrid lo pide; así, `AstroBot.exe` sale del `relinker.exe` y los parches de la versión nueva.
- **Al jugar:** `AstroHybrid.exe --play` ([S] `recomplauncher.json`; `App.xaml.cs` L70–72 y L191–215).
  - Antes, el launcher escribe la copia elegida en `gameDumpPath` de `Build\astrohybrid-settings.json` (`config.game_path`; [L] `src/main/config.ts` L203–220).
  - AstroHybrid abre `Build\RunHybrid\AstroBot.exe` con los ajustes guardados y devuelve el código de salida del juego (2 si falla él). Si se preparó con un paquete, se lo pasa en `APS5_APP0_IMAGE` (`Services/LauncherService.cs` L196–198).
  - La primera vez prepara los shaders antes de abrir el juego ([S] `README.md` L28).
  - En big picture (`RECOMPLAUNCHER_MODE=bigpicture`) va a pantalla completa (`App.xaml.cs` L200–204).

## Partidas

- **Dónde:** en la carpeta del juego. Las `saves` del manifiesto son cuatro ([S] `recomplauncher.json`):

  | index | Ruta | Qué es |
  |---|---|---|
  | 0 | `{install}/Build/RunHybrid/_sd` | otra carpeta de datos del juego; no he visto qué guarda |
  | 1 | `{install}/Build/RunHybrid/_sd_mem` | las partidas: la carpeta que abre «Partidas» |
  | 2 | `{install}/Build/RunHybrid/_trophy` | los trofeos (ver «Logros») |
  | 3 | `{install}/Build/astrohybrid-settings.json` | los ajustes de AstroHybrid |

- `astrohybrid-settings.json` lleva también `gameDumpPath`, la ruta de la copia en ese PC. Si restauras una copia hecha en otro PC, no pasa nada: el launcher escribe la tuya antes de jugar.
- Issue #526, abierto: al volver a la pantalla de título, la ranura 1 sale vacía, y «New Game» la sobrescribe. Las copias del launcher al cerrar el juego sirven para volver atrás.

## Ajustes

- **23 en el manifiesto**, en `Build\astrohybrid-settings.json` (JSON): 5 de gráficos, 6 de escalado y generación de fotogramas, 5 de controles, 2 avanzados (rendimiento en pantalla e idioma) y 5 trucos. Los avanzados y los trucos van en «Avanzados».
  - **20 salen en la ficha**. Los tres deslizadores (el volumen del altavoz del DualSense, la fuerza de los gatillos y la de la vibración) no, porque el launcher aún no enseña deslizadores ([L] `src/main/config.ts` L136). Ya van traducidos.
- **El catálogo los traduce**: nombre y explicación en español. Las opciones se quedan como las escribe el juego («Off», «30 FPS (steady)»…), como en las demás entradas.
  - Los grupos que la interfaz no traduce, «Upscaling and frame generation» y «Cheats», pasan a «Escalado y generación de fotogramas» y «Trucos». Va con `groups` para que «Trucos» siga en «Avanzados».
- **Con `--play` no los elige solo**: va lo guardado, también lo que escribió el launcher. AstroHybrid solo quita lo que tu equipo no tiene, como DLSS sin una RTX (`Sanitize`; `App.xaml.cs` L195–208).
- **Lo que no está en el manifiesto** se cambia en AstroHybrid ([S] `README.md` L20): la gráfica (en portátiles con dos), la presentación, los botones de Xbox, los avisos de los trofeos, el giroscopio del mando de Switch, los otros tres trucos…

## Mods

- **Carpeta `mods\`**, junto a `AstroHybrid.exe` ([S] `README.md` L72; `recomplauncher.json`, `folders.mods`): ficheros que sustituyen a los del juego sin tocar la copia. El botón «Mods» la abre.
- AstroHybrid también escribe en ella: los botones de Xbox son los iconos y los textos del propio juego, parcheados en `mods\` (`Services/LauncherService.cs` L797).
- El proyecto no enlaza ninguna comunidad ni catálogo de mods. El launcher solo abre la carpeta.

## Logros

- **Trofeos locales**, sin PSN ([S] `Docs/TROPHIES.md`):
  - la lista, los textos y los iconos salen de `sce_sys/trophy2/trophy00.ucp` de la copia: un paquete UCP sin cifrar, con `tropconf.json`, `tropmeta_<idioma>.json` y `tropNNNN.png`;
  - lo conseguido, de `Build/RunHybrid/_trophy/<usuario>_<etiqueta>.txt` (líneas `<id del trofeo> <tick>`; un tick es un microsegundo desde el 0001-01-01 UTC) y su `.stats.txt`;
  - son 62 más el platino. AstroHybrid los enseña en su página de trofeos y avisa en el juego de cada uno nuevo;
  - los guarda AnyPS5 mientras juegas; AstroHybrid solo los lee (L12–18).
- **Cómo los lee AstroHybrid** ([S] `Services/Trophies/TrophyPackage.cs`, `TrophyCatalog.cs` y `TrophyProgress.cs`):
  - el UCP: una cabecera de 0x40 bytes (big-endian, con la magia `0xB228C60A`) y una tabla de entradas de 0x40 bytes (el nombre en 0x20, la posición y el tamaño). Si un nombre se repite, vale el primero;
  - la lista, de `Build/RunHybrid/app0/sce_sys/trophy2/trophy00.ucp`, luego de la carpeta de la copia y luego de dentro del `.zar`;
  - el idioma, el de su ajuste `language` (o el de Windows), luego `en-US` y luego el de la lista;
  - de los `.txt`, prefiere el usuario 268435456 y, si no está, el último escrito. Una línea mal o un trofeo repetido invalidan el fichero entero;
  - un oculto sin conseguir sale como «Hidden Trophy».
- **Dónde queda la lista según la copia** ([S] `Services/GameSetup.cs` y `GameSource.cs`):
  - con una carpeta, en ella: `app0/sce_sys` es una unión a su `sce_sys`;
  - con un `.zar` o una imagen, la preparación saca todo `sce_sys` a `Build/ZarSource`, y `app0/sce_sys` apunta ahí;
  - con un `.pkg`, no: en un paquete de PS5 la lista va en los metadatos del paquete (la tabla del CNT, que far-ps5pkg lista como `pkg_metadata/trophy2/trophy00.ucp`), y la preparación solo saca de ahí `param.json`: en una instalación hecha con un `.pkg`, `trophy2` y `uds` quedan vacías en `Build/ZarSource/sce_sys` (2026-12-28). Por eso AstroHybrid no la encuentra (#555). El PR #659, abierto desde el 2026-12-22, copiaría esos ficheros a `sce_sys`, también en las instalaciones ya hechas.
- **El launcher los lee** gracias a `trophies` en la entrada del catálogo (`src/main/trophies.ts`). Solo lee los ficheros de la copia y los que escribe el juego: nada del canal `RL_SESSION` ni de Recomp Achievements.
  - La lista, de `app0`, de `Build/ZarSource` o de la copia elegida al preparar. Si la copia es un `.pkg`, la lee de sus metadatos, si esa entrada no va cifrada; si va cifrada, lo dice.
  - Lo conseguido, de `_trophy`, con el mismo usuario que AstroHybrid. Si un fichero está mal, avisa y no lo usa.
  - En español (`es-ES`, luego `es-419`), luego en inglés y luego en el idioma de la lista. No sigue «Idioma del juego».
  - Un oculto sin conseguir sale como «Trofeo oculto», sin icono ni progreso. Los progresivos llevan su barra con el valor de `.stats.txt`.
  - Se ven en la ficha (pestaña «Trofeos», con el grado de cada uno, el reparto por grados y el orden «Por grado»), en la biblioteca («N de 63 trofeos») y en big picture (el apartado «Trofeos» de la ficha).
  - Sin la lista, dice cuántos llevas y por qué falta: sin preparar, sin la lista en la copia, o con la lista cifrada dentro del `.pkg`.
- Con un `.pkg`, el launcher lee la lista bien (ver «Prueba en una copia aislada»), pero no se ha comprobado si el juego guarda los que consigues: la lista no está en `app0` (#555), y de ella sale cuál es el platino y cuánto pide cada progresivo. `Docs/TROPHIES.md` dice que 54 se guardan directamente por su id; los dudosos son los 8 progresivos y el platino. Si no los guarda, el launcher enseña la lista con todos sin conseguir.

## Extras

- **Trucos** ([S] `Docs/CHEATS.md`): 8 en AstroHybrid, en su pestaña Cheats y en el menú del juego (F10). El manifiesto trae 5: invencible, planear sin fin, la altura del salto, la velocidad y multiplicar las monedas. Los otros tres (saltos infinitos en el aire, atravesar paredes e imán de monedas) solo están en AstroHybrid.
- **Mandos** ([S] `README.md` L79–81): el DualSense con hápticos, altavoz, gatillos adaptativos, barra de luz y movimiento; DualShock 4, Xbox, Switch Pro y genéricos.
- **Ultrapanorámico**, 21:9 y 32:9 (L70), y **velocidad real** a cualquier fps (L67).
- **Su propio launcher** (`AstroHybrid.exe` sin argumentos): el asistente, los ajustes, los trofeos, los trucos y las versiones anteriores. Recomp Launcher solo usa `--setup` y `--play`.

## Requisitos

- Windows 10 u 11 de 64 bits (o Linux: ver «Linux»).
- **Mínimo**, para 30 fps a 720p–1080p con la iluminación rápida ([S] `README.md` L30–34): un procesador de 6 núcleos y 12 hilos (Ryzen 5 5600 o Core i5-12400), una gráfica con Vulkan 1.3 y 8 GB, y 16 GB de RAM (mejor 32).
- **60 fps** con generación de fotogramas: una RTX 40 o 50 (DLSS), o una gráfica con Vulkan 1.3 y 8 GB (FSR) (L36–40). Sin ella: 8 núcleos y 16 hilos (Ryzen 7 7700X o Core i7-13700K) y 32 GB (L42–46).
- En los niveles más cargados manda el procesador (L28).
- .NET Framework 4.8 para `AstroHybrid.exe` (viene con Windows 11 y con Windows 10 desde la 1903) y el Visual C++ 2015-2022 x64 (lo nombran los mensajes de los códigos 0xC0000135 y 0xC0000139).
- ~1 GB de disco, y 260 MB más con un paquete. La carpeta del juego, de 99 caracteres como mucho.

## Enlaces

- Repositorio: https://github.com/imnotsharingmyname/pcportastrobot (releases: https://github.com/imnotsharingmyname/pcportastrobot/releases).
- Paquetes e imágenes: https://github.com/imnotsharingmyname/pcportastrobot/blob/main/Docs/PKG.md
- Requisitos: https://github.com/imnotsharingmyname/pcportastrobot#system-requirements
- Trofeos: https://github.com/imnotsharingmyname/pcportastrobot/blob/main/Docs/TROPHIES.md
- Trucos: https://github.com/imnotsharingmyname/pcportastrobot/blob/main/Docs/CHEATS.md
- Issues: https://github.com/imnotsharingmyname/pcportastrobot/issues
- No tiene Discord ni web propia.

## Antivirus

- **Sí va en la lista `antivirus`** (2026-12-21, corregido el 2026-12-28). Las pruebas, en `catalog/antivirus.md`:
  - issue #14 (2026-11-13): VirusTotal marcaba el zip de la v1.0.3 en 4 de 59 antivirus y su launcher en 7 de 71. El autor dice que no lo ha revisado ningún antivirus y lo explica con que nada va firmado;
  - issue #159 (2026-11-19): el antivirus de un jugador dio por troyano `Build\RunHybrid\AstroBot-NonRT-SoftAssert.exe`, que crea la preparación. El autor dice que es un falso positivo habitual de Windows Defender;
  - VirusTotal, el 2026-12-28: Bkav Pro marca el zip de la v1.2.41, 1 de 58 (https://www.virustotal.com/gui/file/7436ab255fae53d564ec3be2eaf9796e40fbf4c50e7a9c5912464326f40ec914), con el mismo nombre que da a `tools\ps5pkgx.exe`. El 2026-12-21 salía limpio, 0 de 55. De sus ficheros, 22 llevan una o dos marcas; uno, `mimalloc-redirect.dll`, es idéntico al que publica Microsoft. El zip de la v1.0.3, 1 de 64 (Kingsoft);
  - Windows Defender, el 2026-12-28: nada en la carpeta de una v1.2.41 ya preparada con un `.pkg`.
- En #428, el autor da como causa posible de un fallo que el antivirus quite una DLL de `Build\RunHybrid`. Los demás que nombran un antivirus (#132, #383, #605, #656 y #697) no hablan de sus releases.
- Los programas no van firmados: ni en la v1.0.5 (#14) ni en la v1.2.41 (mirado en `AstroHybrid.exe`, `ps5pkgx.exe` y `relinker.exe`). Puede salir SmartScreen la primera vez.

## Qué debe hacer el launcher

1. **Entrar en el catálogo de PC** (`catalog/catalog.json`, en `recomps`). No necesita nada que no sepa hacer la 0.7.1. El manifiesto manda; el catálogo añade los formatos del input, los textos en español, los grupos y los códigos de salida. Lo principal:
   ```json
   {
     "id": "pcportastrobot",
     "name": "Astro Bot",
     "project": "AstroHybrid",
     "repo": "imnotsharingmyname/pcportastrobot",
     "console": "ps5",
     "asset": "^AstroBotPC-AstroHybrid-[0-9][^/]*-Windows-x64\\.zip$",
     "manifest": {
       "inputs": [
         {
           "id": "game",
           "label": "Tu copia descifrada de Astro Bot: una carpeta, un .zar o un paquete .pkg",
           "help": "…",
           "formats": [
             { "type": "folder" },
             { "type": "file", "extensions": ["pkg", "zar", "ffpfsc", "ffpfs", "ffpkg", "exfat"] }
           ]
         }
       ],
       "prepare": {
         "label": "Convertir Astro Bot en un programa de Windows con tu copia (unos 2 minutos)",
         "texts": { "…": "…", "/^Unwrapping (.+?)\\.*$/": "Sacando $1…", "Done": "Listo" },
         "exit_codes": { "2": "No se pudo preparar el juego con esa copia. AstroHybrid apunta el motivo en setup.log (en la ficha, «Registros»)." }
       },
       "settings": [{ "id": "upscaler", "group": "Escalado y generación de fotogramas", "label": "Escalado", "help": "…" }, "…"],
       "groups": [{ "id": "Trucos", "advanced": true }],
       "actions": ["…"],
       "exit_codes": { "…": "…" }
     },
     "linux": { "mode": "proton", "note": "…" }
   }
   ```
   La entrada entera, con la descripción, los requisitos, las etiquetas, los enlaces y el arte, está en `catalog/catalog.json`.
   - Los dos `formats` sustituyen a los del juego (`[{ "type": "folder" }]`), y `check` se queda. El launcher solo mira `eboot.bin` cuando eliges una carpeta ([L] `src/main/launcher.ts` L394–404), así que un `.pkg` pasa.
   - Las `extensions` van sin punto, como en los manifiestos de los juegos.
   - Sin `keep_on_update`: tras actualizar se vuelve a preparar con la misma copia (ver «Preparación»).
   - Sin `wrong_input`: AstroHybrid no dice por la salida por qué falla.
   - Los ajustes solo llevan `label`, `help` y, si hace falta, `group`. Las opciones, los valores y cuándo se ven son los del juego (`src/main/manifestmerge.ts`).
2. **Avisar del antivirus**: la entrada de la lista `antivirus`, en `catalog/catalog.json`.
3. **Leer los trofeos**: `trophies` en la entrada, con dónde buscar la lista y lo conseguido. Un launcher que no lo conoce no lo mira (solo no enseña los trofeos), así que la entrada sigue en `recomps`:
   ```json
   "trophies": {
     "lists": [
       "{install}/Build/RunHybrid/app0/sce_sys/trophy2/trophy00.ucp",
       "{install}/Build/ZarSource/sce_sys/trophy2/trophy00.ucp",
       "{input:game}/sce_sys/trophy2/trophy00.ucp"
     ],
     "progress": "{install}/Build/RunHybrid/_trophy"
   }
   ```
   - Vale la primera que exista. Una ruta que pasa por un `.pkg` se busca en sus metadatos (`trophy2/trophy00.ucp`); por un `.zar` o una imagen, no: su lista ya está en `Build/ZarSource`.
   - Con el PR #659, la lista de un `.pkg` estaría también en `app0`, y la entrada no tendría que cambiar.

## Prueba en una copia aislada (paso 6)

Hecha el 2026-12-21 y el 2026-12-27 con el launcher de `main`, un perfil de prueba (nube apagada) y la biblioteca en una carpeta temporal. En vez de AstroHybrid, un programa falso: apunta con qué lo llaman, imprime las mismas líneas `progress` que el de verdad (con un paquete, con una carpeta) y sale con 0, o con 2 si el nombre del fichero lleva «FAIL». No se ha usado ninguna copia del juego ni se ha ejecutado nada del proyecto. No se ha tocado tu perfil, tu biblioteca ni tu carpeta del juego.

Aparte, el 2026-12-28 se preparó el juego con un `.pkg` de verdad (01.019.000) en el launcher publicado, la 0.7.1, con esta entrada ya en `main`. Terminó bien en 1 minuto y 41 segundos, sin ningún fallo en `setup.log`. Quedan los nueve programas (`AstroBot.exe` y sus variantes, de 265 MB cada uno), 257 MB en `Build\ZarSource` y `app0-image.txt`, y el launcher lo da por preparado.

- **Portada, ficha, Descubrir y big picture:** la descripción en español, el aviso de antivirus y la marca en la carátula. En Descubrir sale el primero de PS5, con «Antivirus» debajo.
- **Preparar:** la ventana tiene los botones «Archivo» y «Carpeta», el campo dice qué ficheros valen (`.pkg / .zar / .ffpfsc / .ffpfs / .ffpkg / .exfat`) y la explicación habla del `.pkg`.
  - Un `.txt` no vale («Ese tipo de fichero no vale aquí»), y una carpeta sin `eboot.bin` tampoco.
  - Con un `.pkg`, llama a `AstroHybrid.exe --setup <ruta del .pkg>` y la barra va en español («Comprobando que el juego puede abrir sus ficheros desde esta carpeta…», 10 %). Termina bien y deja el juego preparado.
  - Con una carpeta con `eboot.bin`, igual: `--setup <carpeta>`.
  - Si sale con 2: «No se pudo preparar el juego con esa copia. AstroHybrid apunta el motivo en setup.log (en la ficha, «Registros»)».
  - Como `kyty_gpu.dll` viene en el zip, tras preparar el registro dice que los ficheros de `done` «ya estaban de antes». No cambia nada: la preparación cuenta como hecha.
- **Jugar:** llama a `AstroHybrid.exe --play`, con `RECOMPLAUNCHER_MODE=desktop`, después de escribir la ruta del `.pkg` en `gameDumpPath`.
- **Ajustes:** en español, en «Gráficos», «Escalado y generación de fotogramas» y «Controles», y con «Avanzados», en «Avanzado» y «Trucos».
- **Con Node** (`node --import ./tests/ts-resolve.mjs`), 9 comprobaciones con el manifiesto de verdad:
  - `mergeManifest`: el input con los dos formatos y su `check`, la preparación del juego con los textos encima, cada ajuste con sus opciones y sus valores, los grupos sin partirse y sin perder «Avanzados», y las acciones y los códigos de salida;
  - `makeTranslator`, con todos los mensajes de verdad de la preparación;
  - `curatedRecomps` (la ve la 0.7.1) y `antivirusFor` (también con otras mayúsculas).
- **Trofeos** (2026-12-27, con el launcher que ya los lee). Ni la lista ni lo conseguido son del juego: un `trophy00.ucp` hecho a mano con 12 trofeos inventados (platino, 2 de oro, 3 de plata y 6 de bronce; uno oculto y dos progresivos, con iconos de 256 px) y sus `.txt` y `.stats.txt` escritos a mano, con 7 conseguidos.
  - Con la lista en `app0`, la ficha enseña «7 de 12», el reparto por grados, los iconos (los que faltan, apagados y con candado), las fechas y las barras de los progresivos (3120 / 5000 y 7 / 20). La biblioteca dice «7 de 12 trofeos», y big picture, «Trofeos · 7 de 12» en el menú de la ficha; su lista se recorre con el stick derecho, como la de logros.
  - Tras quitar del `.txt` el oculto y añadir otro, «Volver a leer» los enseña: el oculto como «Trofeo oculto», sin descripción ni icono.
  - Con un `.pkg` hecho a mano (la cabecera de PS5, con la lista en sus metadatos) y sin la lista en `app0`, sale la misma lista, sacada del paquete.
  - Sin la lista en la copia: «La lista de trofeos aún no está», el motivo y «Llevas 7 trofeos conseguidos».
  - Sin la copia apuntada (preparado fuera del launcher): pide prepararlo con ella.
  - Con la entrada del catálogo curado y nada más en el perfil, los encuentra igual.
  - Con Node, `tests/trofeos.mjs`: 90 comprobaciones del lector (el UCP, los idiomas, los paquetes rotos, el `.pkg` con nombres y sin ellos, cifrado o de PS4, los ticks, los `.txt` rotos, los usuarios y la caché).
- **Trofeos con un `.pkg` de verdad** (2026-12-28), solo leyéndolo. La lista está en los metadatos del paquete y sin cifrar (`trophy2/trophy00.ucp`, 20 MB). Salen los 63 (1 platino, 2 de oro, 19 de plata y 41 de bronce), en `es-ES` y con su icono, menos los 9 ocultos. En la app aislada, con una instalación falsa que apuntaba al paquete, la biblioteca y la ficha dicen «0 de 63», y con 7 escritos a mano en `_trophy`, «7 de 63». La primera lectura tarda 1,2 s; las siguientes, menos de 50 ms.
- **Sin probar aquí:**
  - jugar de verdad, y preparar con una carpeta, un `.zar` o una imagen de verdad, que necesitan tu copia;
  - actualizar y que vuelva a preparar con la misma copia: es lo general del launcher;
  - los trofeos con la lista de una carpeta, un `.zar` o una imagen de verdad, y que el juego escriba los `.txt` como dice su documentación, también jugando desde un `.pkg`;
  - Linux.

## Qué hace ya el launcher y qué falta

Ya lo hace, con el manifiesto del juego (lo tienes instalado desde Descubrir):

- **Instalar y actualizar** el zip, con el SHA-256 de GitHub.
- **Preparar con una carpeta**, con la barra en inglés.
- **Jugar** con `AstroHybrid.exe --play`, con la copia en `gameDumpPath`.
- **Copias y nube** de las cuatro entradas de partidas.
- **20 de los 23 ajustes**, en inglés, y los cuatro botones: registros, partidas, mods y borrar la caché de shaders.

Con la entrada del catálogo:

- **Preparar con un `.pkg`, un `.zar` o una imagen**, además de con una carpeta.
- **Todo en español**: la ficha (descripción, requisitos, etiquetas, enlaces y arte), la ventana de preparar, la barra, los ajustes con sus grupos, los botones y los códigos de salida.
- **El aviso de antivirus.**
- **Los trofeos**, en la ficha, la biblioteca y big picture: la lista de tu copia (también de un `.pkg`) y lo que llevas conseguido. Hace falta la 0.7.3 del launcher o una más nueva; con una anterior, no salen.
- **En Linux**, la versión de Windows con Proton y su nota.

Falta:

- **Que el juego guarde los trofeos jugando desde un `.pkg`** (prioridad media). La lista ya se lee de uno de verdad, pero no se sabe si el juego guarda los que consigues (#555), sobre todo los 8 progresivos y el platino, que dependen de ella. Motivo: hay que jugar para verlo. Con el PR #659 la lista estaría también en `app0`.
- **El idioma de los trofeos** (prioridad baja): salen en español aunque «Idioma del juego» diga otro. Motivo: ese ajuste es un número de la lista de idiomas de AstroHybrid, y seguirlo obligaría a copiar esa lista.
- **El motivo de un fallo al preparar** (prioridad media): AstroHybrid solo lo escribe en `setup.log`. El launcher podría leer la última línea «FAILED:» de ese fichero, o el proyecto escribirla también en su salida. Motivo: el launcher no sabe leer el registro de un juego al fallar; es una función general.
- **Que el proyecto ponga los formatos en su manifiesto** (prioridad baja): con `"formats"` en su `game`, los launchers que lo usen sin el catálogo también aceptarían el `.pkg`. Motivo: es un cambio de su repositorio, y se le puede proponer en un issue o un PR.
- **Deslizadores** (prioridad baja): los tres de controles ya van traducidos. Motivo: es una función general del launcher, no de este juego.
- **Los otros tres trucos** (prioridad baja). Motivo: el autor no los ha puesto en su manifiesto; están en AstroHybrid.
- **Mods**: no hay ninguna comunidad que instalar; el launcher abre la carpeta.

## Linux

- Inspeccionado para Linux: 2026-12-21 · Release mirada: `v1.2.41` · Modo: **proton**.

### Fichero

- `AstroBotPC-AstroHybrid-1.2.41-Linux-x64.tar.gz` (141,2 MB; sha256 `dbd3243ef4f0110e690d057b7329c1ba55c92251dffdff58cc6f275d5224623f`), con el mismo `recomplauncher.json` que el zip de Windows ([GH]; `node scripts/inspect-repo.mjs imnotsharingmyname/pcportastrobot --linux`).
- El launcher elegiría ese `.tar.gz` (`pickLinuxAsset`). `linux.mode: "proton"` lo deja en el zip de Windows.

### Qué se abre y preparación

- **La versión de Linux es otra.** Su launcher (`AstroHybrid`, con Avalonia) no tiene `--setup` ni `--play`: prepara y abre el juego con `Tools/linux/astrohybrid.py` (`setup --game` y `run --hybrid`) ([S] `AstroHybrid.App.Avalonia/`; `Docs/LINUX.md`). El `recomplauncher.json` que trae es el de Windows, que llama a `AstroHybrid.exe`: con él, el launcher no podría preparar ni jugar.
  - Y no lee paquetes ni imágenes: avisa de que hace falta la versión de Windows ([S] `Docs/PKG.md` L87–88). El #563, abierto, dice que tampoco acepta un `.zar`.
- **Con Proton**, el launcher abre la de Windows: `AstroHybrid.exe --setup "Z:\…"` y `AstroHybrid.exe --play`, en el prefijo `~/.local/share/recomp-launcher/proton/pcportastrobot`. En `gameDumpPath` escribe la ruta como la ve Windows ([L] `src/main/config.ts` L216).
  - El proyecto juega la de Windows con Wine 11 o el Wine de Proton, con `Run-AstroHybrid-Linux.sh` (probado con Wine 11.22 en CachyOS: [Z] L2). Prepara con `AstroHybrid.exe --setup "Z:…"`, como el launcher, pero abre el juego con `Run-AstroHybrid.bat`, no con `--play` (L93–135).
  - `AstroHybrid.exe` es de .NET Framework 4.8 con WPF. Según el script, su ventana necesita `winetricks dotnet48 corefonts` y el juego no necesita nada (L9–11). `--setup` y `--play` no abren ventana, pero son el mismo programa: sin probar con el Wine Mono de Proton.
  - Desde un `.pkg`, por Wine no lo ha probado nadie ([S] `Docs/PKG.md` L86).

### Partidas

- Igual que en Windows: en la carpeta del juego, que Proton ve como `Z:\…`. Las copias valen en los dos sistemas sin `linux.saves`.

### Ajustes, mods y logros

- Los mismos: `Build/astrohybrid-settings.json`, `mods\` y `_trophy`.
- El launcher lee los trofeos igual que en Windows: la lista, de `app0`, de `Build/ZarSource` o de la copia, y lo conseguido, de `_trophy`. Sin probar en Linux.

### Requisitos

- Un Proton: el estable más nuevo de Steam, o el que elijas en Ajustes. El launcher no lo instala.
- Una gráfica con Vulkan 1.3. Lo demás, como en Windows.

### Issues

- Abiertos que tocan Linux (2026-12-27): #642 (con Wine, 12 fps en las escenas más cargadas), #676 (en Linux, sigue compilando pipelines mientras juegas), #563 (la nativa no acepta un `.zar`), #590 (en Linux, la inclinación con el stick derecho no va), #569 (se cuelga en un nivel, en la nativa), #597 (teclado y ratón en la nativa) y #334 (la Steam Deck).

### Qué hace ya el launcher en Linux y qué falta

- Ya: con `linux.mode: proton` y su `note`, instala el zip de Windows, lo prepara y lo abre con Proton, y copia las partidas de la carpeta del juego.
- Falta, prioridad media: probarlo en un Linux de verdad. Si `--play` no arranca con Proton, que `linux.manifest.start` abra `Run-AstroHybrid.bat`, como hace el proyecto.
- Falta, prioridad baja: la versión nativa, cuando su launcher tenga órdenes para preparar y jugar, o con `linux.manifest` llamando a `astrohybrid.py`. Sin paquetes, mientras la nativa no los lea.

## Fuentes

- Releases: https://github.com/imnotsharingmyname/pcportastrobot/releases (40) · `gh api repos/imnotsharingmyname/pcportastrobot/releases`. Índice del zip de v1.2.41 y su `recomplauncher.json`: lectura por rangos con `scripts/inspect-repo.mjs` (también con `--linux`).
- Código (https://github.com/imnotsharingmyname/pcportastrobot/tree/v1.2.41):
  - `README.md`, `recomplauncher.json`, `Run-AstroHybrid-Linux.sh`;
  - `Docs/`: `PKG.md`, `ZAR.md`, `TROPHIES.md`, `CHEATS.md`, `LINUX.md`, `PREVIOUS_BUILDS.md`;
  - `AstroHybrid.App/`: `App.xaml.cs`, `Models/AppSettings.cs`, `Services/GameSetup.cs`, `GameSource.cs`, `GameValidator.cs`, `LauncherService.cs`, `PackageReader.cs`, `SettingsManager.cs`;
  - los trofeos: `AstroHybrid.App/Services/Trophies/` (`TrophyPackage.cs`, `TrophyCatalog.cs`, `TrophyProgress.cs` y `TrophyArchive.cs`), `ViewModels/TrophiesViewModel.cs` y las pruebas (`TrophyTests.cs` y `test_trophies.ps1`);
  - `AstroHybrid.App.Avalonia/` y `Tools/linux/astrohybrid.py`.
- El formato de los paquetes de PS4 y PS5: far-ps5pkg (https://github.com/danzig666/far-ps5pkg, `src/pkg.cpp` y su documentación de los paquetes), el submódulo con que AstroHybrid los lee.
- Issues y PR: https://github.com/imnotsharingmyname/pcportastrobot/issues (#14, #159, #383, #526, #555, #558, #563, #605, #642, #659 y los de Linux), consultados el 2026-12-21 y el 2026-12-27.
- VirusTotal, por el SHA-256 de cada zip, el 2026-12-21.
- Para corregir el aviso, el 2026-12-28: VirusTotal, por el SHA-256 del zip y de sus ficheros; los issues y PR #132, #428, #656 y #697, y https://github.com/microsoft/mimalloc (`bin/`).
- Catálogo público: https://recomplauncher.com/pc-catalog-web.json (id `pcportastrobot`), de donde salen las imágenes.
- Launcher: `src/main/manifest.ts` (`normalizeManifest`, `needsPrepare`), `manifestmerge.ts`, `launcher.ts`, `config.ts`, `build.ts` (`makeTranslator`), `catalog.ts`, `achievements.ts`; `src/shared/catalog.ts` y `antivirus.ts`; `src/renderer/src/components/GameSheet.tsx` y `Dialogs.tsx`. Los trofeos: `src/main/trophies.ts` y `mods.ts`, y `src/renderer/src/components/sheet/AchievementsTab.tsx`.
