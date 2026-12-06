# Recomp Launcher — notas para trabajar en el proyecto

Launcher personal (Electron + React, interfaz en español) para recompilaciones de juegos de consola a PC: las instala y actualiza desde las releases de GitHub, las prepara (compila con la copia del jugador), lanza los juegos, guarda las partidas en un repositorio privado del usuario y trae mods y logros cuando el juego los tiene.

## Regla fija: cada juego del catálogo se inspecciona a fondo

Ningún repositorio entra en `catalog/catalog.json` (ni se queda en él cuando cambia mucho) sin una inspección a fondo. El objetivo es que el launcher traiga **todo lo que se pueda traer de ese juego**, con la misma profundidad que Pokopia (Recompia): mods, logros, ajustes, partidas, preparación con barra de progreso, requisitos y enlaces.

1. **Inspección automática.** Ejecuta:
   ```
   node scripts/inspect-repo.mjs owner/repo --out <carpeta temporal>
   ```
   Sirve para ver las releases y sus ficheros. Lee el zip de Windows por rangos sin descargarlo entero, saca el `recomplauncher.json`, el README y la lista de ficheros, y propone el `asset`. Lee el `report.md` que genera.
2. **Lectura a mano del código y la documentación.** Revisa el README, la wiki y los docs, el `recomplauncher.json` del repo y el del zip, y el script de preparación (qué imprime, qué escribe y si pasa el testigo a otro programa). Mira también:
   - dónde guarda las partidas y la configuración;
   - si tiene mods: formato, carpeta, cargador y comunidad (Thunderstore, GameBanana, catálogo propio);
   - si tiene logros y qué fichero escribe;
   - los ajustes del `.ini` o el `.toml`;
   - las opciones de gráficos (AVX2 o no, DLSS, FSR);
   - qué copia del juego pide (versión, actualización, DLC, keys), con sus CRC o SHA si los da;
   - los requisitos de PC;
   - los issues abiertos que afectan a jugar.
3. **Informe del juego** en `catalog/inspecciones/<id>.md`. Sigue el mismo esquema que los que ya hay:
   - repositorio, licencia y fecha;
   - release, fichero, `asset` y manifiesto;
   - qué pone el jugador;
   - preparación;
   - partidas;
   - mods;
   - logros;
   - ajustes;
   - requisitos;
   - enlaces;
   - qué hace ya el launcher y qué falta (con prioridad).
4. **Entrada del catálogo completa:**
   - `asset`: la variante normal, no la `noavx` ni la de depuración;
   - `requires`, `links` y `tags`;
   - `exe` y `saves` cuando el juego no trae manifiesto o el manifiesto no las dice;
   - `console`, con un id de `src/shared/consoles.ts`.

   Si el juego trae `recomplauncher.json`, el manifiesto manda; el catálogo solo completa lo que falte.
5. **Funciones propias del juego.** Lo que el informe marque como alcanzable (mods, logros leídos de los ficheros del propio juego, ajustes, variantes del ejecutable...) se implementa y se prueba, o queda apuntado como pendiente en el informe, con el motivo.
6. **Prueba** con una copia aislada antes de darlo por bueno (ver «Probar»).

Un repositorio que se añade desde la app (Descubrir → pegar el enlace) no pasa por esta regla. Si se queda en el catálogo curado, sí.

## Límites que no se cruzan

- **Copia del juego.** Nunca se descargan ficheros del juego base, actualizaciones ni keys: los pone siempre el jugador desde su propia copia.
- **Partidas.** Van solo a repositorios **privados** del usuario (`recomp-launcher-data`).
- **Credenciales.** No se extraen, no se imprimen y no se guardan en claro. Los códigos de un solo uso y las aprobaciones son del usuario.
- **Juego del usuario.** No se lanza, no se actualiza y no se cambia su configuración sin que el usuario lo decida. Las pruebas de mods se hacen sobre una copia temporal, nunca sobre la carpeta real del juego.
- **Mods.** El código de un mod nunca se permite solo: es siempre una acción explícita del usuario.
- **Logros de RecompLauncher** (biblioteca «Recomp Achievements», canal `RL_SESSION`). Su licencia exige permiso por escrito para que otro launcher reciba esos mensajes o use sus listas. Hasta tenerlo, solo se leen los ficheros que escribe el propio juego.
- **App del usuario.** No se cierra ni se sobrescribe la app empaquetada mientras está abierta (`release\win-unpacked`). `npm run dist` necesita que esté cerrada: se le pide antes.
- **Este repositorio es público** (`Oiress/recomp-launcher`), y sus releases también. No se sube nada privado: ni partidas, ni credenciales, ni datos de la cuenta. Lo privado va a `recomp-launcher-data`.

## Probar

- `npm run typecheck`: tipos del proceso principal y de la interfaz.
- Las piezas sin Electron se prueban con Node directamente (Node 24 ejecuta `.ts`):
  - `src/main/build.ts`: seguimiento de la compilación;
  - `src/main/proctree.ts`: procesos;
  - `src/main/modtopia.ts` y `src/main/achievements.ts`;
  - `src/main/assetpick.ts` y `src/main/exekind.ts`: qué fichero de la release se elige y qué es un `setup.exe` (`classifyExe` se prueba con ejecutables hechos a mano; `releaseExeKind`, con releases reales).
- **App de verdad, aislada.** Haz `npm run build` y arranca:
  ```
  node_modules\electron\dist\electron.exe . --user-data-dir=<carpeta de prueba> --remote-debugging-port=9333
  ```
  Llévala con `playwright-core` (`chromium.connectOverCDP`) y mira las capturas. Así no se toca el perfil del usuario.
  - **La nube, apagada en el perfil de prueba** (`cloud.enabled: false` y sin `repo` en su `settings.json`). La sesión de GitHub sale de `gh`, así que una prueba con la nube encendida subiría partidas y `data/library.json` al repositorio real del usuario.
  - Cierra la app de prueba al acabar: abierta, sigue sincronizando.
- **Juego falso para la preparación.** Una carpeta con su `recomplauncher.json` y un `recomplauncher.cmd` que imprime `progress <0..1> <texto>`. Hay que cubrir cuatro casos: el normal, una compilación larga, uno que pasa el testigo a otro programa y uno que falla.
- **Actualización del propio launcher.**
  - `src/main/updatecore.ts` se prueba con Node: elegir el zip, las comillas de Windows, el script que instala y cómo se arranca.
    - El arranque se prueba lanzándolo de verdad (`spawn` y luego `starterScript`), con rutas con espacios, comillas, `&` y `%`.
    - El instalador tiene que seguir vivo cuando sale quien lo lanzó.
    - Un PowerShell lanzado con `spawn({ detached: true })` no tiene consola y sale con 0 sin hacer nada. Por eso se arranca en dos pasos.
  - De punta a punta, sin tocar GitHub:
    1. Haz una copia vieja: `npx electron-builder --win dir -c.extraMetadata.version=0.1.0 "-c.directories.output=<carpeta temporal>"`.
    2. Haz el zip nuevo con `npm run release -- --solo-zip`.
    3. Monta un servidor local que imite `/repos/<repo>/releases/latest` y sirva ese zip.
    4. Arranca la copia vieja con `RL_UPDATE_FEED=http://127.0.0.1:<puerto>`. Solo vale para localhost y no manda la sesión de GitHub.
       - Ábrela fuera del job de la terminal, como la abriría el usuario: con `Invoke-CimMethod Win32_Process Create` y un `.cmd` que ponga la variable.
       - Si la terminal mata su árbol de procesos al acabar, se lleva también al instalador.

    Comprueba que descarga, que instala al reiniciar, que vuelve a abrirse ya actualizada y que limpia `updates`.

## Publicar una versión

1. Sube `version` en `package.json` y escribe su apartado `## <versión>` en `CHANGELOG.md`, en llano: es lo que el launcher enseña al avisar.
2. Haz commit y push. `npm run release` se niega si hay cambios sin guardar o si el commit no está subido.
3. Ejecuta `npm run release`:
   - compila en `release/publish`, nunca en `release\win-unpacked`;
   - crea la release `v<versión>` con `RecompLauncher-<versión>-win-x64.zip` y esas notas;
   - GitHub publica el SHA-256 del zip, y el launcher lo comprueba al descargar.

Los launchers la ven al abrir, o en 6 horas como mucho. Ajustes → «Buscar ahora» la busca al momento.

## Dónde está cada cosa

- `src/main/`
  - `launcher.ts`: lanzar y preparar, con barra de progreso y espera del testigo;
  - `build.ts` y `proctree.ts`: compilación y procesos;
  - `manifest.ts`: el formato `recomplauncher.json`;
  - `catalog.ts`: catálogo curado, Descubrir agrupado por consola y añadir un repositorio;
  - `releases.ts`, `cloud.ts`, `modtopia.ts`, `achievements.ts`;
  - `assetpick.ts` y `exekind.ts`: qué fichero de la release se descarga. Un `.exe` con «setup» o «installer» en el nombre solo se elige si ninguna release trae otra cosa para Windows. Antes de descargarlo se mira qué es (solo la cabecera, con peticiones Range): un programa, como el de ssrecomp, que compila el juego con tu copia, se instala tal cual; un instalador (NSIS, Inno Setup, WiX, autoextraíble), no, y se explica;
  - `selfupdate.ts` y `updatecore.ts`: versiones nuevas del propio launcher (buscar al abrir, descargar, instalar al reiniciar);
  - `rawfs.ts`: el `fs` sin asar (`original-fs`). Lo que pueda ser un `.asar` se escribe, se mira y se borra con él: el `fs` normal de Electron lo trata como un paquete (`Invalid package`, `EBUSY`).
- `src/shared/`: `types.ts` y `consoles.ts` (consolas, marcas y orden de Descubrir).
- `src/renderer/src/`:
  - vistas: Biblioteca, la portada estilo Switch; Descubrir; Nube; Ajustes;
  - componentes: `BuildProgress.tsx` es la barra de compilación.
- `scripts/inspect-repo.mjs`: inspección de un repositorio (paso 1 de la regla).
- `scripts/release.mjs` y `CHANGELOG.md`: publicar una versión (ver «Publicar una versión»).
- `catalog/catalog.json` y `catalog/inspecciones/`: catálogo curado y un informe por juego.
