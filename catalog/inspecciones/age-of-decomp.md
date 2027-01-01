# Hyrule Warriors: Age of Imprisonment · Age of Decomp

> **Aviso de antivirus (2027-01-01).** En VirusTotal, tres de los 199 ficheros del zip de la v0.4.9 están marcados por un antivirus cada uno: `AgeOfDecomp.exe` (Trapmine, 1 de 70), `ninja.exe` (Trapmine, 1 de 68) y `Ryujinx.Common.dll` (SecureAge, 1 de 70). El zip entero sale limpio (0 de 33). Detalle en [antivirus.md](../antivirus.md).

- Repositorio: iCosiSenpai/age-of-decomp · Licencia: GPL-3.0-or-later · Inspeccionado: 2027-01-01
- Última release: v0.4.9 (2026-12-31) · Fichero de Windows: `AgeOfDecomp-v0.4.9-Windows-x64.zip` (297,3 MB, sha256 `08b75e732b66b288e2f8bea84db33486f5b35e9616ba48bc114c90e0c31067b3`) · `asset`: `^AgeOfDecomp-.*-Windows-x64\.zip$`
- **El zip no trae código del juego.** Lleva su propio launcher (`AgeOfDecomp.exe`), el motor en código fuente, un compilador y el traductor de shaders. El juego se compila en el PC con la copia del jugador, sin descargar nada.
- **De dónde sale su motor:** de HWAoI Recomp (`Alano6678/hwaoi-recomp`), importado el 2026-11-21, que a su vez adapta DKB Recomp, del mismo linaje que TotK Recomp ([R] `engine/ORIGIN.md`).
- Manifiesto (`recomplauncher.json`): sí, en el zip y en `packaging/`. Es de los más completos del catálogo: 82 ajustes, requisitos, códigos de salida y mensajes.
- Releases: 20, tres de ellas preliminares. Cada una publica `SHA256SUMS.txt` y `SHA256SUMS-Linux.txt`, sin firmar.
- Fuentes abreviadas: **[R]** age-of-decomp en `main` (`c69e249`); **[L]** este launcher. «L…» son líneas.
- El id `age-of-decomp` es el del catálogo público de recomplauncher.com: quien ya lo añadió desde Descubrir lo ve con esta entrada. De ahí salen la carátula, el fondo y el icono. **Sin logo:** el de ese catálogo está en francés («Les Chroniques du Sceau»), así que el nombre va en texto.
- HWAoI Recomp sigue por su lado (0.1.0-alpha.7) y no entra.

## Qué pone el jugador

- **Su `.nup`,** de Switch 2: el juego base con la actualización 1.0.3 dentro (NCM 196608). Ninguna otra versión vale ([R] `README.md` L55; `packaging/recomplauncher.json`).
  - Lo comprueba por el identificador del código (`659cb288b5c5b2b49853add616c0d5bf4ea4e1ba`), y lee el fichero entero una vez para ver que no está dañado ni a medias ([R] `apps/launcher/src-tauri/src/prepare.rs` L66).
  - **El juego lo lee mientras juegas:** no se puede mover ni borrar. La ficha lo dice dos veces.
- **El DLC,** si lo volcó aparte, en otro `.nup`. Si va dentro del principal, no hace falta.
- **`nvngx_dlss.dll`,** opcional: el fichero de NVIDIA, para usar DLSS en una RTX. Sin él hay AMD FSR.

## Preparación

- **La orden:** `AgeOfDecomp.exe cli prepare --game <nup> --out {install}/game --dlc=<nup>` ([R] `apps/launcher/src-tauri/src/cli.rs` L1–22).
- **Pasos:** comprobar los ficheros, sacar el código, los datos del juego, el DLC, traducir el código ARM64 a C, compilar, y los shaders y ajustes ([R] `prepare.rs` L1–32). Se puede parar y seguir: aprovecha lo que ya hizo.
- **La barra:** `progress <0..1> <paso>`. Si el juego ya estaba hecho, se queda en un solo número mientras lo comprueba.
- **Cuando la copia no vale,** escribe `wrong-input <id> <motivo>` ([R] `cli.rs` L53–58). El launcher enseña ahora ese motivo en español, con los `texts` de la entrada ([L] `src/main/build.ts`).
- **Códigos:** 2, argumento mal; 3, fichero equivocado; 4, no ha compilado; 5, cancelado.
- **Al acabar** deja `game/aod-ready-v5.json`, que es el `done` de su manifiesto.
- **Cuánto tarda:** unos 7 minutos en un PC rápido, unos 10 según su manifiesto. **Cuánto ocupa:** pide 25 GB libres. Él mismo comprueba que haya 20, o 2 al actualizar ([R] `apps/launcher/src-tauri/src/system.rs` L305–311).
- **Descargas:** ninguna, salvo una opción, apagada: «Generación de fotogramas de NVIDIA» baja 7 MB de NVIDIA, con su licencia.
- **Cómo se abre:** `AgeOfDecomp.exe --play --game-dir {install}/game --game=<nup> --dlss=<dll>`.
- **Códigos al cerrarse,** los siete de su manifiesto, en español: 64, aún no está preparado; 65, falta el `.nup`; 70, error; 71, fallo; 72, lo ha parado el controlador de la gráfica; 73, ya está abierto; 75, hay que volver a pulsar «Jugar».
- **Se actualiza con el launcher:** el suyo no busca versiones si se abre desde otro ([R] `update.rs` L100).

## Partidas

- En la carpeta del juego, `game/work/saves/hwaoi196608/` ([R] `engine/source/runtime/fs_host.c` L9–17 y L153–179):

  | Ruta | Qué es |
  | --- | --- |
  | `save/<32 cifras>/DATA.BIN` | La partida, 8 MiB. El nombre de la carpeta es el de la cuenta |
  | `account.uid` | Esa cuenta. Sin él, el juego no encuentra la partida |
  | `save-tx/ready-<n>/` | Una partida ya guardada que aún no ha pasado a su sitio: es la más nueva |
  | `save-backup/` | Las tres anteriores |
  | `cache` | Se rehace sola |

- Su manifiesto guarda la carpeta entera. La entrada deja fuera `save-backup`: son unas copias que el juego rehace, y las del launcher ya guardan las anteriores.
- Al preparar el juego en otra carpeta, él mismo busca la partida en la de antes y la copia, sin borrar nada ([R] `apps/launcher/src-tauri/src/saves.rs` L1–16).

## Ajustes

- **Fichero:** `game/work/build/hwaoi196608/hwaoi.ini`. El juego solo reescribe las claves que cambias ([R] `engine/source/runtime/cfg.c` L1–9).
- **Los 82 de su manifiesto,** en español y en nueve grupos. Se ven 66; los otros 16 son deslizadores, que el launcher aún no enseña. Están en el menú del juego, F1.
- **Trucos, Rendimiento y Diagnóstico** solo salen con «Avanzados».
- **Los nombres de las opciones** se quedan como en el juego: la ayuda de cada ajuste los explica.
- Solo en su menú: la tarjeta gráfica, la salida de sonido y el mando de cada jugador.

## Mods

- **Carpeta:** `game/mods/<nombre>/romfs/…`. Solo ficheros del juego: un mod que cambia código (`exefs`) no se carga, porque el juego se compila en el PC ([R] `README.md` L148–155; `engine/source/runtime/romfs.c` L20–24). Van por orden alfabético.
- **Comunidad:** GameBanana (https://gamebanana.com/games/26392).
- **En el launcher:** el botón de la carpeta.

## Logros

- **El juego no tiene.** Su autor quiere ponerlos con el sistema de RecompLauncher, y en el issue #196 hay una lista propuesta. Esa lista no se ha abierto ni copiado.
- **Los pone el launcher:** 25, en español, leídos de la partida (lista `aoi`, del catálogo): terminar cada capítulo y la historia, los guerreros y los sabios, los niveles, los desafíos y los encargos del mapa, y juntar 25 000 rupias. Cuenta lo que ya tenías hecho.
- **Cómo es la partida** ([L] `src/main/savereaders/more.ts`, lector `aoi`):
  - `DATA.BIN` mide 8 MiB. La partida empieza en `0x100000`, con un 35; detrás va la de la vez anterior, que no cuenta;
  - batallas, 330 bytes en `0x100339`: 1, cerrada; 2, disponible; 3, hecha. De la 0 a la 30 son la historia y desde la 100, los desafíos;
  - encargos, 587 bytes en `0x1221ce`, igual;
  - guerreros, 40 filas de 104 bytes: el nivel, en `0x102a8d`. 0 es que aún no está;
  - rupias, en `0x100335`.
- **De dónde sale:** de comparar 22 partidas públicas: 20 seguidas, una por cada fase de la historia; una casi al 100 %, y otra terminada por otra persona. El sitio de las rupias es el mismo que da un editor de partidas público, `FredericVincent0/Hyrule-Warriors-Age-of-Imprisonment-Save-Editor`. De él no se ha copiado código.
- **Comprobado con esas 22:** los capítulos, los guerreros y los desafíos salen en su orden, y con la primera no hay ningún logro.
- **Los trucos del juego** (rupias, vida, experiencia…) no los quitan: la partida no dice que se hayan usado. La ficha lo avisa.
- **Los 101 kologs** no están: no se ha encontrado dónde los apunta la partida.

## Extras

- 21:9 y 32:9, AMD FSR, NVIDIA DLSS con su fichero, generación de fotogramas en las RTX 40 y 50, HDR, dos jugadores y vibración HD en DualSense.
- **No manda nada:** su informe de diagnóstico viene apagado y solo se enciende en su propia ventana, que este launcher no abre ([R] `docs/DIAGNOSTICS.md`).

## Requisitos

- Windows 10 u 11. Procesador con AVX2. Gráfica con Vulkan 1.3 y `VK_EXT_external_memory_host`, con controladores recientes. 16 GB de RAM, 32 recomendados. Unos 25 GB libres ([R] `README.md` L117–124).
- Para 4K, una gráfica con 16 GB de memoria.
- 30 o 60 fps. 90 y 120 son experimentales.

## Enlaces

- Mods: https://gamebanana.com/games/26392
- Cómo poner mods, los ajustes uno por uno y los mandos, en su repositorio.

## Issues abiertos que afectan a jugar (13 abiertos)

- **#201:** bajones en batallas con mucha gente, y la primera vez que salen algunos ataques combinados.
- **#200:** tras dos o tres horas, un retrato equivocado; por encima de 60 fps, personajes a tirones.
- **#199:** las sombras parpadean con FSR (RX 7600 XT). **#195:** el brillo rojo de Ganondorf parpadea (RX 6750 XT). **#148:** fallos alrededor del santuario a 4K (RTX 4080 Super).
- **#146:** se cierra con el código 70 en un portátil con Intel Arc.
- **#193:** el sonido, en Linux y con unos cascos inalámbricos por USB; mejor en la 0.4.9. **#153:** el segundo mando se desconecta en Ubuntu.
- Los demás piden cosas: #204, #196, #192, #190 y #181.
- **¿Se puede terminar?** Su README dice que aún no está comprobado, pero en el #195 un jugador cuenta que acabó la historia con la 0.4.8, más de siete horas sin un solo cierre.

## Antivirus

- **VirusTotal** (2027-01-01, buscado por el SHA-256 de GitHub, sin subir ni descargar nada): el zip, 0 de 33. De sus 199 ficheros, 197 con resultado, tres marcados:
  - `AgeOfDecomp.exe`, por Trapmine, «Malicious.high.ml.score», 1 de 70: https://www.virustotal.com/gui/file/7c367c9a26baf1d5eedde12ff8e7ebd6b82642fff37352f77e62a70e3412c6bf/detection
  - `engine/bin/ninja.exe`, por Trapmine, «Suspicious.low.ml.score», 1 de 68;
  - `engine/translator/Ryujinx.Common.dll`, por SecureAge, «Malicious», 1 de 70.
- **Issues:** ninguno habla de virus ni de antivirus (leídos los 207 que había, entre issues y PR).
- **Lleva aviso.** A diferencia de Age of Calamity, aquí el launcher sí abre el programa marcado: es el que prepara y abre el juego.

## Qué hace ya el launcher y qué falta

Con su entrada en el catálogo:

- **Instalar, actualizar y volver a preparar,** con la barra, los avisos y los motivos en español.
- **Copias** de la partida, con la cuenta y lo que quedó a medio guardar.
- **Los 25 logros** del launcher.
- **66 ajustes,** en español y por grupos.
- **Carpetas:** partidas, mods y registros.
- **Si el juego se cierra solo,** dice por qué.

Falta:

- **Probarlo con una copia de verdad** (prioridad alta). Solo se ha probado con un juego de mentira.
- **Los deslizadores** (prioridad media, launcher): 16 de este juego y 7 de Age of Calamity.
- **Los kologs** (prioridad baja): saber dónde los guarda la partida.
- **Leer `system` del manifiesto** (prioridad baja, launcher): avisar antes de instalar si el procesador no tiene AVX2 o la gráfica no llega.

## Prueba en una copia aislada (paso 6)

**Hecha (2027-01-01), con un juego de mentira.** El zip de verdad no se ha instalado: tres de sus ficheros están marcados, y la regla es no descargarlos ni abrirlos para comprobarlo. Se preparó un sustituto que imprime y escribe lo mismo que dice su código, con partidas hechas a mano.

- Preparar: la barra en español, el motivo cuando la copia no vale, y el hueco del DLC.
- Jugar: al cerrarlo avisa de los logros nuevos, y la copia lleva la partida sin `save-backup`.
- Los 66 ajustes dicen lo que vale ahora y se escriben bien en `hwaoi.ini`.
- La biblioteca, la ficha y big picture, con y sin logros.
- Con el catálogo nuevo, la 0.7.4, la 0.7.9 y la 0.8.0 también lo enseñan y lo preparan. Sus logros, desde la 0.8.1.

## No comprobado

- El juego de verdad: ni instalado, ni preparado, ni abierto.
- Un logro conseguido jugando. El lector sí se ha probado con partidas de verdad.
- Las partidas de la Switch 2, sin la recompilación: las 22 son de la recompilación o de un emulador.

## Linux

### Fichero

- `AgeOfDecomp-v0.4.9-Linux-x64.tar.xz` (235,5 MB, 7041 ficheros, sha256 `f38b383d44ed97565ec7ec0654ca1ecb093568cc87821e90fd5c9485bd415b46`). El launcher lo elige solo. Es el contenido del AppImage ya abierto; la release trae también el AppImage (281,1 MB).

### Qué abre y preparación

- El manifiesto nombra `AgeOfDecomp-x86_64.AppImage`, que en ese fichero no está. La entrada abre `AppRun`, que reparte él solo: con `cli` prepara y con `--play` juega ([R] `packaging/linux/AppRun`).
- Para eso no necesita WebKitGTK ni GTK: solo los usa su ventana, que aquí no se abre.

### Partidas

- Las mismas rutas dentro de la carpeta del juego. Las copias valen en los dos sistemas sin `linux.saves`.

### Ajustes, mods y logros

- Iguales. En Linux aún no hay FSR, DLSS ni generación de fotogramas: la ayuda de «Escalado» lo dice.

### Requisitos y problemas

- glibc 2.34 o más nueva (SteamOS 3, Ubuntu 22.04, Debian 12, Fedora 36), Vulkan 1.3 y AVX2. Con un kernel anterior al 6.7 va más lento ([R] `README.md` L119–126).
- Su autor solo lo ha probado en WSL, con la gráfica por software: ni en un Linux de verdad ni en una Steam Deck ([R] `README.md` L113–115).

### Qué hace ya el launcher en Linux y qué falta

- Hecho: elige el fichero, prepara, juega y guarda las partidas.
- Falta: **probarlo en un Linux de verdad** (prioridad alta). Solo están probadas las partes que no lo necesitan.

## Fuentes

- https://github.com/iCosiSenpai/age-of-decomp en `main` (`c69e249`): `README.md`, `docs/` (`SETTINGS.md`, `CONTROLLERS.md`, `DIAGNOSTICS.md`, `RECOMPLAUNCHER.md`), `packaging/recomplauncher.json`, `packaging/linux/AppRun`, `engine/ORIGIN.md`, `engine/source/runtime/` (`cfg.c`, `fs_host.c`, `romfs.c`), `apps/launcher/src-tauri/src/` (`cli.rs`, `game.rs`, `paths.rs`, `prepare.rs`, `saves.rs`, `system.rs`, `update.rs`), `crates/aod-nup/`, sus issues y sus PR.
- Inspección automática (`scripts/inspect-repo.mjs`), para Windows y para Linux.
- VirusTotal, con los enlaces de arriba.
- Las partidas públicas se bajaron solo para probar: no están en este repositorio.
