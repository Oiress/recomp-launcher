# Sonic CD (2011) · RSDKv3 Decompilation

- Repositorio: RSDKModding/RSDKv3-Decompilation · Licencia: propia, «RSDKv3/v4 Decompilation Source Code License v2» (GitHub: «NOASSERTION»). Sin uso comercial, ejecutables con el DLC apagado y sin repartir datos del juego ([V3] `LICENSE.md`) · Inspeccionado: 2026-12-10
- Última release: 1.3.3 (2025-11-02) · Fichero de Windows: `v3-windows-x64.zip` (1,2 MB, sha256 `6301768d67c06fd81a8bea598d318a9115cd2fca228fe6c98660e76337b8ae53`) · `asset`: `^v3-windows-x64\.zip$`
- Dentro del zip solo va `RSDKv3.exe` (2,7 MB), con las bibliotecas dentro (vcpkg `x64-windows-static`; [V3] `.github/workflows/build.yml` L40–60). Al lado está `v3-windows.zip`, la de 32 bits.
- Manifiesto (`recomplauncher.json`): no, ni en el repositorio ni en el zip.
- **Releases anteriores** (1.0.0 a 1.3.2): `win_x64.zip`, con `RSDKv3_64.exe`, las DLL sueltas y **un `settings.ini`** que pisaría el del jugador. Lo he visto en el directorio central de los zip de 1.3.0 y 1.3.2, leído por rangos. Por eso el `asset` solo coge el nombre nuevo.
- **Es la misma release que instala la app Android** (`v3-android.zip`, 1.3.3), con el mismo código del motor.
- Fuentes abreviadas:
  - **[V3]** RSDKModding/RSDKv3-Decompilation en la etiqueta `1.3.3` (`6ecf959`). `master` (`2a7fd8b`) lleva 21 commits más; en `Userdata.cpp` solo cambia un mensaje del registro.
  - **[S]** RSDKModding/RSDKv3-Script-Decompilation (rama principal, 2026-12-10): los scripts del juego.
  - **[A]** el informe de la app Android, `catalog/inspecciones/android/sonic-cd.md`.
  - **[I]** issues de GitHub. **[L]** este launcher.
  - «L…» son líneas.

## Qué pone el jugador

- **El `Data.rsdk` de su copia oficial** de Sonic CD (2011) ([V3] `README.md` L5–19):
  - **Steam:** el Sonic CD original o el de Sonic Origins (también en Epic).
    - El de Origins va cifrado en el formato de RSDKv5 y hay que reempaquetarlo o usar la carpeta de datos ([V3] `FAQ.md` L40–47).
    - Con él hay que poner `GameType=1` en `settings.ini`.
  - **Móvil** (Android o iOS): ya no se vende, pero quien la compró puede volver a descargarla.
    - Es el mismo `Data.rsdk` que usa la app Android (`RSDK/v3/Data.rsdk`): **el recomendado para compartir partidas**, porque basta con copiarlo al PC.
    - Con los datos Sega Forever, B pausa el juego: lo arreglan los scripts decompilados, puestos como mod ([V3] `FAQ.md` L29–31).
- **Vídeos (opcionales).** Solo valen los `.ogv` del Sonic CD original de Steam ([V3] `README.md` L19; `FAQ.md` L36–37). Van en `{install}\videos\` ([V3] `RSDKv3/Video.cpp` L46–48 y L88–89). Sin ellos, el juego va igual.
- **Otra forma:** la carpeta `Data` del paquete extraído, junto al exe (`usage.txt`, [V3] `RSDKv3/RetroEngine.cpp` L362).
- **No hay hashes publicados:** hay varias versiones válidas (Steam, móvil antes y después de Sega Forever, Origins).

## Preparación

- **No hay paso de preparación.** El jugador copia su `Data.rsdk` (y, si quiere, la carpeta `videos`) en la carpeta del juego (en el launcher: «Abrir la carpeta del juego»).
- **Sin `Data.rsdk`**, el juego escribe en su carpeta un `usage.txt` con las instrucciones y se cierra ([V3] `RetroEngine.cpp` L330–364).
- **En el primer arranque** crea `settings.ini` (`Userdata.cpp` L338–438) y `UData.bin` vacío (L715–734).
- **Argumentos:** `stage=`, `scene=`, `console=true` (consola con el registro) y `usingCWD=true` ([V3] `RSDKv3/main.cpp` L14–43).
- **Carpeta de trabajo.** El launcher arranca el juego con `cwd` = la carpeta del exe ([L] `src/main/launcher.ts` L281). Es donde el juego lo busca y lo escribe todo.
- **Al actualizar no se pierde nada.** El zip solo trae el exe, y el launcher solo sustituye lo que trae ([L] `src/main/installer.ts` L128–130, `moveOver`).

## Partidas

En Windows, la ruta de los datos del usuario (`gamePath`) es `BASE_PATH`, que vale `""` ([V3] `RSDKv3/RetroEngine.hpp` L101–103; `Userdata.cpp` L284). El paquete también se busca ahí ([V3] `RetroEngine.cpp` L301–305). Con el launcher, todo queda en `{install}`:

| Fichero | Qué es | Tamaño |
|---|---|---|
| `SData.bin` | El bloque de partidas: 4 ranuras de 8 enteros cada una (personaje, vidas, puntos, fase, piedras del tiempo, fase especial, bonus y futuros buenos), más los desbloqueos y opciones que guardan los scripts ([S] `Scripts/Menu/LoadSaveMenu.txt` L362–380 y L1742–1746). Se lee y se escribe entero ([V3] `Userdata.cpp` L185 y L276) | 32 768 bytes (0x2000 enteros) |
| `UData.bin` | Logros (64 enteros) y marcadores (128) (`Userdata.cpp` L881–981; `Userdata.hpp` L6–11) | 768 bytes |
| `settings.ini` | Ajustes (L336). No es partida | texto |

- **No depende de dónde esté `Data.rsdk`.**
- **Cambian de sitio en dos casos:**
  - **Un mod** activo con `RedirectSaveRAM=true` las lleva a `{install}\mods\<carpeta>\` ([V3] `ModAPI.cpp` L208–213).
  - **`UseSteamDir=true`** en `[Dev]`. Solo existe en Windows y viene apagado (`Userdata.cpp` L348–350).
    - Con él, el juego busca Steam en el registro y su usuario en `loginusers.vdf`.
    - Lleva `SData.bin` y `UData.bin` a `<Steam>\userdata\<id>\200940\local\`, la carpeta de partidas del Sonic CD original de Steam (`Userdata.cpp` L630–688; [V3] `README.md` L42).
    - Así comparte partida con el juego de Steam, que usa el mismo formato. Pero el launcher ya no las encontraría: hay que dejarlo apagado.
- **`SGame.bin`.** Si no hay `SData.bin` pero sí `SGame.bin` (el nombre de las apps oficiales), el juego lee ese y sigue guardando en `SGame.bin` (`Userdata.cpp` L98–189 y L191–279). Para que el launcher lo vea, hay que renombrarlo a `SData.bin`.

### Compartirlas con la app Android

- **Mismo código.** Windows y Android usan las mismas funciones (`ReadSaveRAMData`, `WriteSaveRAMData`, `ReadUserdata` y `WriteUserdata`); solo cambia la carpeta.
  - En Android, `gamePath` sale de `getBasePath()`, que es `/storage/emulated/0/RSDK/v3/` ([V3] `Userdata.cpp` L301–320; `android/app/src/main/java/com/decomp/rsdkv3/RSDKv3.java` L37–44).
- **Mismo formato.** Volcados en bruto de enteros de 4 bytes en el orden de la máquina.
  - Son little-endian y de 32 bits en x86-64 y en ARM (las dos ABIs del APK), así que el fichero es idéntico y del mismo tamaño.
  - El nombre de `UData.bin` cambia de mayúsculas al comprobar si existe (`Udata.bin`, L725), pero en Windows da igual. Lee y escribe siempre `UData.bin` (L897 y L955).
- **Misma versión.** Las dos son la 1.3.3. Los tamaños son los mismos en 1.3.1, 1.3.2, 1.3.3 y `master` ([V3] `Userdata.hpp` en cada etiqueta).
- **El contenido lo deciden los scripts del paquete.**
  - Las ranuras se leen en las mismas posiciones en todas las plataformas. La parte `#platform: Mobile` del menú de partidas solo cambia los botones ([S] `LoadSaveMenu.txt` L350–354 y L362–380).
  - Con el mismo `Data.rsdk` en los dos, es la misma partida. Entre los datos de Steam y los de móvil no está comprobado.
- **Qué no compartir:**
  - `settings.ini`: ventana, VSync, escalado, ancho de pantalla, renderizador, teclado y mando, `DataFile`, `UseSteamDir` y `Platform`. Todo es de cada equipo;
  - `mods\` y `modconfig.ini`;
  - `videos\`: es parte del juego, no de la partida;
  - `usage.txt`.
- La ranura guarda también la banda sonora elegida y si Tails está desbloqueado ([S] `LoadSaveMenu.txt` L1742–1746), que viajan con la partida.
- **`saves` del PC**, en este orden (el mismo que la entrada Android):

  | Índice | PC | Android |
  |---|---|---|
  | 0 | `{install}/SData.bin` | `{storage}/RSDK/v3/SData.bin` |
  | 1 | `{install}/UData.bin` | `{storage}/RSDK/v3/UData.bin` |

## Mods

- **Cargador propio**, igual que el de RSDKv4 ([V3] `RSDKv3/ModAPI.cpp`):
  - **Carpeta:** `{install}\mods\<carpeta>\`, cada mod con su `mod.ini` (L71).
  - **Cuáles van y en qué orden:** `mods\modconfig.ini`, sección `[mods]`, con `<carpeta>=true|false` (L75–84). El juego lo reescribe al salir.
  - **Contenido:** datos y scripts, sin código nativo.
  - **En el juego:** con `DevMenu=true`, Esc abre el menú de desarrollo, y ahí está «MODS» ([V3] `RSDKv3/Debug.cpp` L53 y L309).
- **Comunidad.** GameBanana (<https://gamebanana.com/games/6108>).
  - Los scripts decompilados (<https://github.com/RSDKModding/RSDKv3-Script-Decompilation>) se ponen como mod.
  - Los mods de GameBanana devuelven los menús que el motor no trae ([V3] `FAQ.md` L5–6).
- **El aviso del FAQ.** Instalar en una carpeta del usuario da cierres y mods que no aparecen ([V3] `FAQ.md` L14–15). Es lo mismo que en Sonic 1 y 2 (ver `sonic-1-2.md`).

## Logros

- **12**, con nombre en el motor ([V3] `Userdata.cpp` L736–747): «88 Miles Per Hour», «Just One Hug is Enough»… hasta «Saviour of the Planet».
- **El juego no los enseña.** Los botones de logros y marcadores del menú no hacen nada, pero se guardan en `UData.bin` ([V3] `FAQ.md` L5–6).
- **Se guardan en `UData.bin`:** el estado de cada logro, en ese orden. Los scripts dan 100 al conseguirlo ([S] `Scripts/Global/Ring.txt` L76, `SetAchievement(4, 100)`; `Scripts/R7/Amy2.txt` L145).
- **El launcher puede enseñarlos.** Es un fichero del propio juego, y es justo lo que el juego no hace. Basta con leer los 12 primeros enteros.

## Ajustes

`settings.ini`, en `{install}` ([V3] `Userdata.cpp` L336). Funciona igual que en RSDKv4:

- si no existe, el juego lo crea con todo por defecto (L338–438);
- si le faltan claves, usa el valor por defecto;
- al salir lo reescribe entero (`WriteSettings`, L750 y siguientes; `RetroEngine.cpp` L527);
- formato `Clave=valor`; los booleanos, `true` o `false`.

| Sección | Clave | Por defecto | Qué hace |
|---|---|---|---|
| `Game` | `Language` | 0 | 0 EN, 1 FR, 2 IT, 3 DE, 4 ES, 5 JP (L779–780; `RetroEngine.hpp` L212) |
| `Game` | `GameType` | 0 | 0, datos de las versiones originales; 1, de Origins (L781–782) |
| `Game` | `OriginalControls` | -1 | estilo del spindash: -1, el que diga la partida; 0, el de Sonic 2; 1, el de Sonic CD (L783–784) |
| `Game` | `DisableTouchControls` · `DisableFocusPause` | `false` · 0 | controles táctiles (en PC no se usan) · pausa al perder el foco, de 0 a 2 |
| `Game` | `Platform` | 0 | 0, PC o consola; 1, móvil. No está al crear el fichero: sin la clave vale el de la build, y al salir el juego la escribe (L484–491 y L790–791) |
| `Window` | `FullScreen` · `Borderless` · `VSync` | `false` | como en Sonic 1 y 2 (ver abajo) |
| `Window` | `ScalingMode` | 0 | ver abajo |
| `Window` | `WindowScale` · `ScreenWidth` | 2 · 424 | tamaño de la ventana · ancho de la imagen (alto 240) |
| `Window` | `RefreshRate` · `DimLimit` | 60 · 300 | fotogramas por segundo · segundos hasta oscurecer |
| `Window` | `HardwareRenderer` | `false` | dibujar con OpenGL, como en móvil, en vez de por software (L810–811) |
| `Audio` | `BGMVolume` · `SFXVolume` | | de 0 a 1 |
| `Dev` | `DevMenu`, `UseSteamDir`, `DataFile`, `TxtScripts`, `EngineDebugMode`, `StartingCategory`, `StartingScene`, `FastForwardSpeed`, `UseHQModes` | | de desarrollo; `UseSteamDir`, ver «Partidas» |
| `Keyboard 1` · `Controller 1` | | | teclas y botones |

- **VSync.** Como en Sonic 1 y 2: todo va atado a los fotogramas ([V3] `FAQ.md` L8–12).
  - Con VSync y más de 60 Hz, el juego corre de más.
  - Sin VSync, el motor limita a 60 con el mismo bucle sin pausa que RSDKv4 ([V3] `RetroEngine.cpp` L372–381), que deja un núcleo al 100 % (el issue #461 es de RSDKv4).
- **Escalado.** Por defecto, Windows dibuja por software. Ahí `ScalingMode` vale ([V3] `RSDKv3/Drawing.cpp` L436–442):
  - 0, vecino más cercano;
  - 1, escalado entero;
  - 2, bilineal nítido;
  - 3, bilineal.

  Con `HardwareRenderer=true`, cualquier valor distinto de 0 es lineal (L312–313).
- **Ancho con los datos de Steam.** Con 424, el texto del rótulo de cada fase sale un poco movido y hay una mancha en la pantalla de título. Con 400, el ancho del original, se arregla ([V3] `FAQ.md` L21–27).
- **Logos borrosos con los datos de móvil.** Los logos de SEGA y Christian Whitehead salen con poca resolución por software; se arregla con `HardwareRenderer=true` ([V3] `FAQ.md` L33–34).

## Requisitos

- **Windows de 64 bits** (hay zip de 32 bits). SDL2 dibuja por software; con `HardwareRenderer`, OpenGL. Vale cualquier PC.
- **Issues que afectan a jugar en Windows** ([I]):
  - **#408** (está en el repositorio de RSDKv4, y dice que afecta también a Sonic CD): no arranca si la ruta de la carpeta pasa de unos 64 caracteres. `D:\Games\Recomps\sonic-cd` tiene 25, pero una biblioteca en una ruta larga puede pasarse;
  - **#229:** parpadeo en algunos fundidos;
  - **#237:** «falta VCRUNTIME» con el zip de 1.3.2. No he comprobado si el exe de 1.3.3 necesita el redistribuible de Visual C++.
- El resto de issues abiertos (#272, #230 y #180) son de Linux (flatpak) o de móviles.

## Enlaces

- Cómo sacar los datos de tu copia: <https://rsdkmodding.com/Guides/Games/SonicCD/Datapack/>
- Preguntas frecuentes: <https://github.com/RSDKModding/RSDKv3-Decompilation/blob/master/FAQ.md>
- Mods: <https://gamebanana.com/games/6108>
- Scripts decompilados: <https://github.com/RSDKModding/RSDKv3-Script-Decompilation>

## Antivirus

- **VirusTotal** (consultado el 2026-12-10): ningún antivirus marca `v3-windows-x64.zip` de la 1.3.3.
- El repositorio no tiene issues que hablen de virus ni de antivirus.

## Qué debe hacer el launcher

1. **Entrada del catálogo** (`catalog/catalog.json`):
   ```json
   "asset": "^v3-windows-x64\\.zip$",
   "exe": ["RSDKv3.exe"],
   "saves": ["{install}/SData.bin", "{install}/UData.bin"],
   "console": "genesis"
   ```
   - Con un manifiesto en la entrada:
     - `folders.mods`, más `folders.videos` (`{install}/videos`) para poner los vídeos;
     - un `config` `ini` sobre `{install}/settings.ini`;
     - ajustes: idioma, tipo de datos, estilo del spindash, pantalla completa, VSync, escalado, renderizador y ancho (424 o 400);
     - como avanzado, el menú de desarrollo.
   - No ofrecer `UseSteamDir`: se llevaría las partidas fuera de `{install}`.
2. **Logros.** Leer los 12 primeros enteros de `UData.bin` y enseñarlos con sus nombres, porque el juego no lo hace.
3. **Poner el `Data.rsdk` y los vídeos** desde el launcher, y explicar el `usage.txt` (lo mismo que en Sonic 1 y 2).

## Prueba en una copia aislada (paso 6)

Hecha el 2026-12-10, igual que la de `2ship.md`: el launcher 0.5.0 (`02fcead`) compilado aparte, un perfil de prueba con la nube apagada y la biblioteca en una carpeta temporal, con el catálogo de `main` (el de la 0.5.0). No se abrió el juego ni se puso ningún `Data.rsdk`.

- **Instalar.** Eligió `v3-windows-x64.zip` de la 1.3.3 (1 269 201 bytes).
  - El SHA-256 del fichero descargado es `6301768d…ae53`: el `digest` de GitHub y el de este informe.
  - La carpeta queda solo con `RSDKv3.exe` y la marca.
  - Sale «Jugar»: no hay preparación.
- **Partidas.** La ficha enseña `{install}\SData.bin` y `{install}\UData.bin`. Con dos ficheros falsos, la copia lleva los dos y no el `settings.ini`.
- **Ajustes.** Salen los nueve, con «Menú de desarrollo» en los avanzados. Cambiados el idioma a Español y el ancho a 400, el launcher crea `settings.ini` con `[Game] Language=4` y `[Window] ScreenWidth=400`.
- **Arreglado en el catálogo: dos opciones salían cortadas.** En la ficha, el valor de cada ajuste cabe en unos 170 px, y estas dos no cabían:
  - «Steam (el original) o la app de móvil» pasa a «Steam original o móvil»;
  - «400 (el del original de Steam)» pasa a «400 (Steam original)».

  Con el catálogo nuevo, en la misma copia, ya salen enteras. Las de los otros juegos probados caben.
- **Gestionar.** Carpetas Juego, Mods y «Videos», y los cinco enlaces.
  - «Videos» sale sin tilde porque viene del nombre de la carpeta, `videos`: `FOLDER_LABELS` (`src/renderer/src/components/GameSheet.tsx`) no la tiene.
- **Sin imágenes**, como ya se sabía: la portada solo lleva el nombre.

## Qué hace ya el launcher y qué falta

Hecho (con su entrada en el catálogo; no hace falta código):

- **Probado en una copia aislada** (paso 6, 2026-12-10): instalar, partidas, copia y ajustes. Ver «Prueba en una copia aislada».
- **Instalar, actualizar y jugar.** El zip solo trae el exe, así que actualizar no toca el `Data.rsdk`, los vídeos, las partidas ni los ajustes.
- **Partidas:** copias y nube de `SData.bin` y `UData.bin`, en el mismo orden que la app Android.
- **Ajustes** de `settings.ini` y carpetas de mods y vídeos.

Falta:

- **Logros desde `UData.bin`** (prioridad media). Motivo: el launcher no lee logros de un fichero binario del juego. Aquí es fácil (12 enteros, nombres fijos) y vale la pena, porque el juego no los enseña.
- **Poner el `Data.rsdk` y los vídeos** desde el launcher (prioridad media). Motivo: igual que en Sonic 1 y 2, un paso de preparación necesita un programa en la carpeta del juego, y el zip solo trae el juego.
- **Avisar con el `usage.txt`** (prioridad baja).
- **`UseSteamDir`** (prioridad baja). Si el jugador lo enciende a mano, las partidas se van a la carpeta de Steam y el launcher no las ve. Se podría avisar al leer el `settings.ini`. Motivo de no hacerlo ya: viene apagado y no se ofrece.
- **Mods de GameBanana** (prioridad baja). Motivo: el launcher no tiene GameBanana.
- **Imágenes** (prioridad baja). Motivo: recomplauncher.com no tiene a este juego ([A]).
- **«Vídeos» con tilde** en Gestionar (prioridad baja): añadir `videos: 'Vídeos'` a `FOLDER_LABELS`. Motivo de no hacerlo aquí: es código, no del catálogo.

## Fuentes

- Releases: <https://github.com/RSDKModding/RSDKv3-Decompilation/releases/tag/1.3.3>. Lista: `gh api repos/RSDKModding/RSDKv3-Decompilation/releases`. Contenido de los zip de 1.3.3, 1.3.2 y 1.3.0: su directorio central, leído con peticiones Range.
- Código (<https://github.com/RSDKModding/RSDKv3-Decompilation/tree/1.3.3>):
  - `RSDKv3/Userdata.cpp`, `Userdata.hpp`, `RetroEngine.cpp`, `RetroEngine.hpp`, `ModAPI.cpp`, `Video.cpp`, `Drawing.cpp`, `Reader.cpp`, `Debug.cpp` y `main.cpp`;
  - `CMakeLists.txt`, `platforms/Windows.cmake` y `.github/workflows/build.yml`;
  - `android/app/build.gradle` y `RSDKv3.java`;
  - `README.md`, `FAQ.md` y `LICENSE.md`;
  - la comparación `1.3.3...master`.
- Scripts ([S]): `Scripts/Menu/LoadSaveMenu.txt`, `Scripts/Global/Ring.txt` y `Scripts/R7/Amy2.txt`.
- Issues: RSDKv3 #272, #237, #230, #229 y #180; RSDKv4 #408 (abiertos a 2026-12-10).
- Launcher: `src/main/launcher.ts`, `installer.ts`, `config.ts`, `paths.ts` y `src/shared/savesync.ts`.
