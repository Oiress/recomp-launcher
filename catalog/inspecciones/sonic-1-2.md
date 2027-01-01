# Sonic the Hedgehog 1 y 2 (2013) · RSDKv4 Decompilation

> **Aviso de antivirus (2026-12-10).** En VirusTotal, 1 de 67 antivirus (Bkav Pro) marca el zip de Windows de la 1.3.3. El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: RSDKModding/RSDKv4-Decompilation · Licencia: propia, «RSDKv3/v4 Decompilation Source Code License v2» (GitHub: «NOASSERTION»). Pide que no haya uso comercial, que los ejecutables salgan con el DLC apagado y que no se repartan datos del juego ([V4] `LICENSE.md`) · Inspeccionado: 2026-12-10
- Última release: 1.3.3 (2025-11-02) · Fichero de Windows: `v4-windows-x64.zip` (1,3 MB, sha256 `e491bb9556b48bdb1fd656801a5bd7ce19dc0b7a31693bff754f619a9a8fa814`) · `asset`: `^v4-windows-x64\.zip$`
- Dentro del zip solo va `RSDKv4.exe` (3,4 MB). SDL2, GLEW, Ogg y Vorbis van dentro del exe: la CI compila con vcpkg `x64-windows-static` ([V4] `.github/workflows/build.yml` L39–60). Al lado está `v4-windows.zip`, la de 32 bits.
- Manifiesto (`recomplauncher.json`): no, ni en el repositorio ni en el zip.
- **Releases anteriores** (1.0.0 a 1.3.2): se llaman `win_x64.zip` y traen otra cosa. Lo he visto en el directorio central de los zip de 1.3.0 y 1.3.2, leído por rangos:
  - otro ejecutable: `RSDKv4_64.exe`, o `RSDKv4_64_rev01.exe` y `RSDKv4_64_rev02.exe` en 1.3.0;
  - las DLL sueltas;
  - **un `settings.ini`**, que al instalar encima pisaría el del jugador.

  Por eso el `asset` solo coge el nombre nuevo.
- **Es la misma release que instala la app Android** (`v4-android.zip`, 1.3.3). El APK se compila con el mismo `CMakeLists.txt` y las mismas opciones (revisión 3, cargador de mods), según [V4] `android/app/build.gradle` L27.
- Fuentes abreviadas:
  - **[V4]** RSDKModding/RSDKv4-Decompilation en la etiqueta `1.3.3` (`f5f1e87`). `main` (`af95198`) lleva 15 commits más; en `Userdata.cpp` solo cambian dos mensajes del registro.
  - **[A]** el informe de la app Android, `catalog/inspecciones/android/sonic-1-2.md`.
  - **[I]** issues de GitHub. **[L]** este launcher.
  - «L…» son líneas.

## Qué pone el jugador

- **El `Data.rsdk` de su copia oficial** de Sonic 1 o de Sonic 2 (2013) ([V4] `README.md` L5–23).
  - **En PC solo se vende dentro de Sonic Origins** (Steam o Epic), y esos datos necesitan retoques ([V4] `FAQ.md` L29–51; guía <https://gamebanana.com/tuts/16686>):
    - van en el formato de RSDKv5;
    - no traen música ni efectos;
    - les faltan recursos de los menús;
    - con ellos hay que poner `GameType=1` en `settings.ini` ([V4] `RSDKv4/Userdata.cpp` L413–415 y L695).
  - **La de móvil** (Android o iOS). Ya no se vende, pero quien la compró puede volver a descargarla. **Es la recomendada.** Es el mismo `Data.rsdk` que usa la app Android (`RSDK/v4/Data.rsdk`), así que basta con copiarlo al PC. Y con el mismo paquete en los dos, las partidas valen en los dos (ver «Partidas»).
  - Con las versiones «Sega Forever», B pausa el juego y se empieza con una vida. Se arregla con los scripts decompilados, puestos como mod ([V4] `FAQ.md` L21–27).
- **Otra forma:** las carpetas `Data` y `Bytecode` del paquete extraído, junto al exe ([V4] `RSDKv4/RetroEngine.cpp` L516).
- **Un juego por instalación.** Sonic 1 y Sonic 2 usan los mismos `SData.bin` y `UData.bin` ([I] #342).
  - El motor sabe cuál es por el título que trae el paquete, o por `ForceSonic1` en un mod ([V4] `RetroEngine.cpp` L420–429; `ModAPI.cpp` L222–225).
  - Para tener los dos en el PC haría falta una segunda entrada (o carpeta) con su propio paquete.
- **No hay hashes publicados.** Valen varias versiones: las anteriores a Sega Forever, las Sega Forever y Origins.

## Preparación

- **No hay paso de preparación.** El jugador copia su `Data.rsdk` en la carpeta del juego (en el launcher: «Abrir la carpeta del juego»).
- **Sin `Data.rsdk`**, el juego escribe en su carpeta un `usage.txt` con las instrucciones y se cierra ([V4] `RetroEngine.cpp` L483–520).
- **En el primer arranque** crea `settings.ini` con todo por defecto (`Userdata.cpp` L234–367) y `UData.bin` vacío (L639–648).
- **Argumentos** ([V4] `RSDKv4/main.cpp` L14–43):
  - `stage=`, `scene=`: empezar en una fase;
  - `console=true`: abre una consola con el registro;
  - `usingCWD=true`: solo cambia algo en macOS y UWP.
- **Carpeta de trabajo.** El launcher arranca el juego con `cwd` = la carpeta del exe ([L] `src/main/launcher.ts` L281). Es justo donde el juego lo busca y lo escribe todo.
- **Al actualizar no se pierde nada.** El zip solo trae el exe, y el launcher solo sustituye lo que trae el zip ([L] `src/main/installer.ts` L128–130, `moveOver`). Se quedan `Data.rsdk`, las partidas, `settings.ini` y `mods`.

## Partidas

Todo va a la carpeta de trabajo del juego. En Windows, la ruta de los datos del usuario (`gamePath`) es `BASE_PATH`, que vale `""` ([V4] `RSDKv4/RetroEngine.hpp` L104–106; `Userdata.cpp` L191). Con el launcher, eso es `{install}`:

| Fichero | Qué es | Tamaño |
|---|---|---|
| `SData.bin` | La estructura `SaveGame` ([V4] `RSDKv4/Userdata.hpp` L33–54): 4 ranuras, volúmenes, estilo del spindash, región, cruceta táctil, desbloqueos y récords. Se lee y se escribe entera (`Userdata.cpp` L112 y L183) | 32 768 bytes (0x2000 enteros) |
| `UData.bin` | Logros (64 enteros) y marcadores (128) (`Userdata.cpp` L798–894; `Userdata.hpp` L6–7). Se reescribe al conseguir un logro (L897–913) | 768 bytes |
| `settings.ini` | Ajustes (L232). No es partida: ver «Ajustes» | texto |

- **No depende de dónde esté `Data.rsdk`.** El paquete también se busca en la carpeta de trabajo (`BASE_PATH` + `DataFile`, [V4] `RetroEngine.cpp` L316–319). La ruta de las partidas no mira dónde está.
- **Solo cambian de sitio con un mod.** Si hay activo un mod con `RedirectSaveRAM=true` en su `mod.ini`, van a `{install}\mods\<carpeta>\` ([V4] `ModAPI.cpp` L214–220; `Userdata.cpp` L60 y L133).
- **`SGame.bin`.** Es el nombre de las apps oficiales. Si no hay `SData.bin` pero sí `SGame.bin`, el juego lee ese **y sigue guardando en `SGame.bin`** ([V4] `Userdata.cpp` L77–111 y L121–162).
  - El README pide copiarlo con el nombre `SData.bin` (L25). Así hay que hacerlo para que el launcher lo vea.

### Compartirlas con la app Android

- **Mismo código.** Windows y Android leen y escriben con las mismas funciones: `ReadSaveRAMData`, `WriteSaveRAMData`, `ReadUserdata` y `WriteUserdata`. Solo cambia la carpeta.
  - En Android, `gamePath` sale de `getBasePath()`, que es `/storage/emulated/0/RSDK/v4/` ([V4] `Userdata.cpp` L201–220; `android/app/src/main/java/com/decomp/rsdkv4/RSDKv4.java` L37–44).
- **Mismo formato.** Son volcados en bruto de enteros de 4 bytes (`sizeof(int)`), en el orden de bytes de la máquina.
  - `int` es de 32 bits y little-endian en x86-64 y en ARM (arm64-v8a y armeabi-v7a, las ABIs del APK).
  - Así que el fichero es el mismo byte a byte y tiene el mismo tamaño en los dos.
  - El juego tampoco guarda punteros ni nada que dependa de la plataforma: `SaveGame` son solo enteros.
- **Misma versión.** El catálogo Android instala la 1.3.3, y este zip es la 1.3.3.
  - Los tamaños son los mismos en 1.3.1, 1.3.2, 1.3.3 y `main`: `SAVEDATA_SIZE` 0x2000, 64 logros y 128 marcadores ([V4] `Userdata.hpp` L6–9 en cada etiqueta).
- **El contenido lo decide el paquete de datos.** El motor solo guarda el bloque.
  - Qué significa cada entero lo deciden los scripts del `Data.rsdk` y los menús nativos (`SaveGame`).
  - Con el mismo `Data.rsdk` en los dos, es la misma partida. Con paquetes distintos (móvil en uno y Origins en otro), no está comprobado.
- **Mismo juego en los dos.** Sonic 1 y Sonic 2 usan los mismos nombres de fichero: si el PC tiene uno y el móvil otro, se pisarían las partidas.
- **Qué no compartir:**
  - `settings.ini`: ventana, pantalla completa, VSync, escalado, ancho de pantalla, teclado y mando, `DataFile`, menú de desarrollo y servidor de red. Todo es de cada equipo;
  - `mods\` y `mods\modconfig.ini`: los mods de cada equipo, y alguno guarda partidas propias;
  - `usage.txt` y `controllerdb.txt`, si los hay.
- `SData.bin` también guarda los volúmenes y la posición de la cruceta táctil, que viajan con la partida. No molesta.
- **`saves` del PC**, en este orden (el mismo que la entrada Android):

  | Índice | PC | Android |
  |---|---|---|
  | 0 | `{install}/SData.bin` | `{storage}/RSDK/v4/SData.bin` |
  | 1 | `{install}/UData.bin` | `{storage}/RSDK/v4/UData.bin` |

## Mods

- **Cargador propio** ([V4] `RSDKv4/ModAPI.cpp`):
  - **Carpeta:** `{install}\mods\` (L69). Cada mod es una subcarpeta con su `mod.ini` (L97–98).
  - **`mod.ini`**, sin secciones (L176–223): `Name`, `Description`, `Author`, `Version`, `TxtScripts`, `SkipStartMenu`, `DisableFocusPause`, `RedirectSaveRAM` y `ForceSonic1`.
  - **Contenido:** los ficheros del mod sustituyen a los del paquete. Son datos y scripts, sin código nativo.
  - **Cuáles van y en qué orden:** `mods\modconfig.ini`, sección `[mods]`, con una línea `<carpeta>=true|false` por mod. El orden de las líneas es el de carga (L74–87).
    - Las carpetas que no están en la lista entran apagadas (L89–112).
    - El juego reescribe el fichero al salir (`SaveMods`, L343–361; `RetroEngine.cpp` L612).
  - **En el juego:** con `DevMenu=true`, Esc abre el menú de desarrollo, y ahí está «MODS» ([V4] `RSDKv4/Debug.cpp` L532).
- **Comunidad.** GameBanana: Sonic 1 (<https://gamebanana.com/games/6620>) y Sonic 2 (<https://gamebanana.com/games/6526>).
  - Los scripts decompilados (<https://github.com/RSDKModding/RSDKv4-Script-Decompilation>) se ponen como mod. Arreglan los fallos de los datos Sega Forever y los de una pantalla muy ancha ([V4] `FAQ.md` L14–15 y L21–27).
- **Logros de mods.** La API deja a un mod añadir los suyos (`Userdata.cpp` L921–931; `README.md` L29).
- **El aviso del FAQ.** En Windows, instalar en una carpeta del usuario (Escritorio, Descargas, Documentos…) da cierres y mods que no salen en el menú ([V4] `FAQ.md` L11–12).
  - No dice por qué. Una hipótesis, sin comprobar: rutas con letras fuera de ASCII (un usuario con tilde), porque la lista de mods pasa por `fs::path::string()` (`ModAPI.cpp` L71–74 y L97). Otra: OneDrive.
  - La biblioteca por defecto del launcher es `D:\Games\Recomps` si existe `D:\Games`. Si no, `~\Games\Recomps`, que está dentro de la carpeta del usuario ([L] `src/main/paths.ts` L24–27).

## Logros

- **12 por juego**, con nombre y descripción en el propio motor ([V4] `RetroEngine.cpp` L448–476).
- **Se ven en el menú principal**, en «Achievements». El botón sale porque `onlineActive` vale `true` ([V4] `RetroEngine.hpp` L389; `NativeObjects/MenuControl.cpp` L30–38).
- **Se guardan en `UData.bin`.** Los primeros enteros son el estado de cada logro, en el orden de la lista; 100 es conseguido (`Userdata.cpp` L897–913).
- **El launcher los enseña:** lee `UData.bin`, y los nombres y las descripciones de `RetroEngine.cpp`, de su repositorio en la versión instalada, sin copiarlos aquí. Salen en inglés. Es un fichero del propio juego: no tiene nada que ver con Recomp Achievements.
  - Si es Sonic 1 o Sonic 2 lo sabe por el índice de `Data.rsdk`: lleva el resumen del nombre de cada fichero, y cada juego tiene una primera zona distinta. Sin los datos del juego no hay pestaña.
  - El fichero no dice cuándo se consiguió cada uno: la fecha es la del fichero cuando el launcher ve uno nuevo.
  - Comprobado con la lista de verdad, y con un paquete y un `UData.bin` hechos a mano (`tests/logros.mjs`), no jugando.

## Ajustes

`settings.ini`, en `{install}` ([V4] `Userdata.cpp` L232).

- **Si no existe**, el juego lo crea con todo por defecto (L234–367).
- **Si existe con claves de menos**, usa el valor por defecto de las que falten (L369–606).
- **Al salir lo reescribe entero** con lo que tenga en memoria (`WriteSettings`, L651–795, desde `RetroEngine.cpp` L610). Hay que cambiarlo con el juego cerrado; un cambio hecho así se conserva.
- **Formato:** `Clave=valor` por secciones.
  - Se lee también con espacios alrededor del `=` ([V4] `RSDKv4/Ini.cpp` L67–71).
  - Un booleano es verdadero con `true` o `1` (L146). El juego escribe `true` o `false` (L239).

| Sección | Clave | Por defecto | Qué hace |
|---|---|---|---|
| `Game` | `Language` | 0 | 0 EN, 1 FR, 2 IT, 3 DE, 4 ES, 5 JP, 6 PT, 7 RU, 8 KO, 9 ZH, 10 ZS (`Userdata.cpp` L692–694; `RetroEngine.hpp` L240–252). Los que haya de verdad dependen del paquete |
| `Game` | `GameType` | 0 | 0, paquete de las versiones originales; 1, de Origins (L695–696) |
| `Game` | `SkipStartMenu` | `false` | sin la pantalla de inicio |
| `Game` | `DisableFocusPause` | 0 | de 0 a 3: si se pausa al perder el foco (L699–702) |
| `Window` | `FullScreen` · `Borderless` | `false` · `false` | pantalla completa · sin bordes |
| `Window` | `VSync` | `false` | ver abajo |
| `Window` | `ScalingMode` | 0 | 0, píxeles nítidos; otro valor, suavizado (ver abajo) |
| `Window` | `WindowScale` | 2 | tamaño de la ventana, en múltiplos |
| `Window` | `ScreenWidth` | 424 | ancho de la imagen (alto 240): 424 es panorámico |
| `Window` | `RefreshRate` · `DimLimit` | 60 · 300 | fotogramas por segundo · segundos hasta oscurecer la pantalla (-1, nunca) |
| `Audio` | `BGMVolume` · `SFXVolume` | | de 0 a 1 |
| `Dev` | `DevMenu` | `false` | Esc abre el menú de desarrollo, con la lista de mods |
| `Dev` | `DataFile` | `Data.rsdk` | nombre del paquete (`DataFile2` a `DataFile4`, si hay más) |
| `Dev` | `TxtScripts`, `EngineDebugMode`, `Starting…`, `FastForwardSpeed`, `UseHQModes` | | de desarrollo |
| `Network` | `Host` · `Port` | 127.0.0.1 · 50 | servidor del 2P VS por red de Sonic 2 ([V4] `README.md` L30) |
| `Keyboard 1` · `Controller 1` | `Up`, `Down`… | | teclas (códigos de SDL) y botones del mando |

- **VSync.** Todo el juego va atado a los fotogramas ([V4] `FAQ.md` L5–9).
  - Con VSync y una pantalla de más de 60 Hz, el juego corre de más.
  - Sin VSync (lo normal), el motor se limita solo a 60 con un bucle que no duerme. Un núcleo del procesador se queda al 100 % ([V4] `RetroEngine.cpp` L533–543; [I] #461).
- **Escalado.** La build de Windows dibuja con OpenGL: `RETRO_USE_HW_RENDER` está encendido ([V4] `CMakeLists.txt` L11 y L190).
  - Ahí, 0 es el vecino más cercano y cualquier otro valor es lineal (`Drawing.cpp` L850–851 y L917–918).
  - Los modos 1 a 3 del comentario del código (escalado entero y bilineal nítido) son del dibujo por software, que esta build no compila (L314–326).
- **Pantalla muy ancha.** Con un `ScreenWidth` grande, algunos actos se atascan al final; lo arreglan los scripts decompilados ([V4] `FAQ.md` L14–15).

## Requisitos

- **Windows de 64 bits** (hay zip de 32 bits) y **OpenGL** ([V4] `RSDKv4/Drawing.cpp` L69–82, con GLEW en L206). Vale cualquier gráfica de los últimos 15 años.
- **Mando:** SDL2 GameController. Si hay un `controllerdb.txt` junto al exe, lo lee (`Userdata.cpp` L619–627).
- **Issues abiertos que afectan a jugar en Windows** ([I]):
  - #408: no arranca si la ruta de la carpeta pasa de unos 90 caracteres;
  - #461: un núcleo al 100 % (ver VSync);
  - #280: no declara DPI, así que con la escala de Windows por encima del 100 % la ventana se ve borrosa;
  - #342: en Linux, Sonic 1 y Sonic 2 se pisan las partidas. En Windows pasa igual si se cambia de paquete en la misma carpeta.

## Enlaces

- Cómo sacar los datos de tu copia: <https://rsdkmodding.com/Guides/Games/Sonic1-2/Datapack/>
- Preguntas frecuentes: <https://github.com/RSDKModding/RSDKv4-Decompilation/blob/main/FAQ.md>
- Mods: <https://gamebanana.com/games/6620> (Sonic 1) y <https://gamebanana.com/games/6526> (Sonic 2)
- Scripts decompilados: <https://github.com/RSDKModding/RSDKv4-Script-Decompilation>

## Antivirus

- **VirusTotal:** 1 de 67 antivirus marca `v4-windows-x64.zip` de la 1.3.3. Es Bkav Pro, que lo da como `W32.Malware.C05A20A5` (análisis del 2026-11-16, consultado el 2026-12-10). Los demás no lo marcan.
- El repositorio no tiene issues que hablen de virus ni de antivirus.
- **Lleva aviso** (ver el aviso de arriba y [antivirus.md](../antivirus.md)). Para comprobarlo, el zip no se descarga.

## Qué debe hacer el launcher

1. **Entrada del catálogo** (`catalog/catalog.json`):
   ```json
   "asset": "^v4-windows-x64\\.zip$",
   "exe": ["RSDKv4.exe"],
   "saves": ["{install}/SData.bin", "{install}/UData.bin"],
   "console": "genesis"
   ```
   - Con un manifiesto en la entrada:
     - `folders.mods`: `{install}/mods`;
     - un `config` `ini` sobre `{install}/settings.ini`;
     - ajustes: idioma, tipo de paquete, pantalla completa, VSync (con su aviso), escalado, tamaño de la ventana y, como avanzado, menú de desarrollo.
   - Las claves van como `Sección/Clave` (`Game/Language`, `Window/VSync`…). `lineSet` escribe `Clave=valor` sin espacios, como el juego.
   - Las `saves` van por posición: el orden no se puede cambiar después, y tiene que ser el mismo que en la entrada Android.
2. **Poner el `Data.rsdk`.** Pedirlo y copiarlo a `{install}\Data.rsdk`.
   - Un paquete de v4 empieza por `RSDKvB`: el motor lo comprueba ([V4] `RSDKv4/Reader.cpp` L40).
   - Uno de Origins (formato v5) no empieza así y se puede avisar.
3. **Explicar el `usage.txt`.** Si el juego se cierra nada más abrirse y aparece `{install}\usage.txt`, decir que falta el `Data.rsdk`.
4. **Logros**, de `UData.bin` (ver «Logros»).

## Qué hace ya el launcher y qué falta

Hecho (con su entrada en el catálogo; no hace falta código):

- **Instalar y actualizar** desde la release, sin tocar el `Data.rsdk`, las partidas, `settings.ini` ni `mods` (el zip solo trae el exe).
- **Jugar**, con la carpeta del juego como carpeta de trabajo.
- **Partidas:** copias y nube de `SData.bin` y `UData.bin`, en el mismo orden que la app Android.
- **Ajustes de `settings.ini`** y botón de la carpeta de mods.
- **Logros** de Sonic 1 o de Sonic 2, según los datos que tenga (ver «Logros»).

Falta:

- **Instalarlo en una copia aislada del launcher** (paso 6 de la regla). Lo decide el usuario, porque el zip está marcado (ver «Antivirus»).
- **Poner el `Data.rsdk` desde el launcher** (prioridad media).
  - Motivo: un paso de preparación necesita un `.exe`, `.bat` o `.cmd` dentro de la carpeta del juego ([L] `src/main/launcher.ts` L404–405), y el zip solo trae el juego.
  - Haría falta un paso propio del launcher que copie un `input` a una ruta de `{install}`, con `done: ["{install}/Data.rsdk"]`.
  - Mientras tanto, `requires` explica que se copia a mano y el botón «Abrir la carpeta del juego» lleva allí.
- **Avisar con el `usage.txt`** (prioridad baja). Motivo: el launcher no mira qué deja el juego al cerrarse tan pronto.
- **Mods de GameBanana** (prioridad baja). Motivo: el launcher no tiene GameBanana; hoy solo queda el enlace.
- **Partidas de mods con `RedirectSaveRAM`** (prioridad baja).
  - Motivo: van a `{install}\mods\<carpeta>\`, y el comodín de `saves` solo vale en el último tramo de la ruta.
  - Además, esas partidas no tienen pareja en el móvil.
- **Imágenes** (prioridad baja). Motivo: recomplauncher.com no tiene a este juego ([A]).

## Linux

Inspeccionado para Linux: 2026-12-18 (release 1.3.3; código en la etiqueta `1.3.3`). Tiene aviso de antivirus: de sus releases no se ha leído ni descargado nada. Lo que trae `v4-linux.zip` sale de la CI, y se compara con el de Sonic CD (RSDKv3), que se hace igual y sí se ha leído.

### Fichero

- `v4-linux.zip` (0,5 MB), solo en la 1.3.3: las releases anteriores no traen versión para Linux. Según la CI, lleva un `linux.tar.gz` con el ejecutable `RSDKv4`, metido en un tar para que no pierda el permiso de ejecución (`.github/workflows/build.yml`, l. 111-137).
- El launcher lo elige solo: es el único fichero con «linux» en el nombre (`src/main/platformcore.ts`, l. 82-119). Lo descomprime y saca el tar de dentro (`src/main/installer.ts`, l. 148-150; `src/main/archive.ts`, l. 170-177). No hace falta `linux.asset`.

### Qué abre y preparación

- Un solo programa, `RSDKv4`: la búsqueda automática lo encuentra. No hace falta `linux.exe`.
- El launcher lo abre desde la carpeta del juego (`src/main/launcher.ts`, l. 288). El motor lo busca y lo escribe todo ahí:
  - `BASE_PATH` es `""` (`RSDKv4/RetroEngine.hpp`, l. 90-92 y 104-106);
  - `Data.rsdk` se busca en esa carpeta (`RetroEngine.cpp`, l. 316-317);
  - lo demás también va ahí: `settings.ini`, `SData.bin`, `UData.bin` y `mods/` (`Userdata.cpp`, l. 189-194, 232, 60 y 639; `ModAPI.cpp`, l. 69).
- No hay preparación: el jugador pone su `Data.rsdk` en la carpeta del juego, como en Windows.
- Para los scripts, el juego cree que está en Windows (`RETRO_GAMEPLATFORMID` es `RETRO_WIN` en Linux, `RetroEngine.hpp`, l. 213-214).

### Partidas

- Las mismas que en el PC y en el mismo sitio: `{install}/SData.bin` y `{install}/UData.bin`, escritas por el mismo código. Son idénticas.
- `saves` vale tal cual. No hace falta `linux.saves`: las copias van y vienen entre Windows, Linux y el móvil (`src/main/saves.ts`, l. 83-96).
- El #342 (abierto desde 2022) dice que en Linux las partidas iban a `~/.local/share/RSDKv4`, y que Sonic 1 y Sonic 2 se pisaban. En la 1.3.3 ya no es así: `Userdata.cpp` no tiene nada de XDG, y todo va a la carpeta desde la que se abre.
  - Lo de que Sonic 1 y 2 comparten ficheros sigue igual que en Windows: un juego por instalación.
- Mayúsculas y minúsculas: los ficheros se abren con `fcaseopen`, como en RSDKv3 (`RSDKv4/Reader.hpp`, l. 4-8; `CMakeLists.txt`, l. 192). Por eso valen `data.rsdk` o `Mods/` (#132, cerrado). Es una lectura del código: no se ha probado.

### Ajustes, mods y logros

- `settings.ini` y `mods/` van en la carpeta del juego, como en Windows. La `config`, la carpeta de mods y los siete ajustes del catálogo valen tal cual.
- Los logros van en `UData.bin`, igual que en Windows.
- El #440 (abierto): compilado con `_FORTIFY_SOURCE=3`, se cierra al cargar mods. La CI lo compila sin él (`-U_FORTIFY_SOURCE -D_FORTIFY_SOURCE=0`, `build.yml`, l. 7-14), así que la release no tiene ese problema.

### Requisitos y problemas

- Usa las bibliotecas del sistema: SDL2, GLEW, libogg y libvorbis. No usa libtheora, porque no hay vídeos (`platforms/Linux.cmake`; apt en `build.yml`, l. 111-137).
- glibc: no se ha leído el binario (aviso de antivirus). Se compila como el de Sonic CD: en `ubuntu-latest`, con el mismo `CMakeLists.txt`, y su `Ini.cpp` usa `sscanf`. Así que seguramente también pide glibc 2.38 y GLEW 2.2 (`libGLEW.so.2.2`), como el de Sonic CD. Si es así, no va en Ubuntu 22.04 ni en Debian 12.
- Wayland: ahí GLEW da el error «sin pantalla GLX», y el motor no hace caso de ese error (`RSDKv4/Drawing.cpp`, l. 206-207; PR #390, de 2023).
- Issues abiertos de Linux: #342 (ver «Partidas») y #457 (del Flatpak, no del zip).
- Proton: no hace falta. Si el sistema no tiene esas bibliotecas, la versión de Windows con Proton sería la salida. No se ha probado.

### Qué hace ya el launcher en Linux y qué falta

- Ya: elige el zip, saca el tar, abre `RSDKv4` desde su carpeta y copia `SData.bin` y `UData.bin`. Los ajustes y la carpeta de mods valen.
- Hecho (2026-12-19), en la entrada `linux`: una `note` con lo que pide del sistema y el aviso del código 127, que da el cargador de Linux si falta una biblioteca.
- Falta, prioridad baja: comprobar la glibc y las bibliotecas en el binario, si el usuario decide abrir el zip marcado; y probarlo en una Steam Deck.
- Sin probar en un Linux de verdad: no se ha abierto el juego.

## Fuentes

- Releases: <https://github.com/RSDKModding/RSDKv4-Decompilation/releases/tag/1.3.3>. Lista y ficheros: `gh api repos/RSDKModding/RSDKv4-Decompilation/releases`. Contenido de los zip: su directorio central, leído con peticiones Range (1.3.3, 1.3.2 y 1.3.0).
- Código (<https://github.com/RSDKModding/RSDKv4-Decompilation/tree/1.3.3>):
  - `RSDKv4/Userdata.cpp`, `Userdata.hpp`, `RetroEngine.cpp`, `RetroEngine.hpp`, `ModAPI.cpp`, `Ini.cpp`, `Reader.cpp`, `Drawing.cpp`, `Debug.cpp`, `main.cpp` y `NativeObjects/MenuControl.cpp`;
  - `CMakeLists.txt`, `platforms/Windows.cmake` y `.github/workflows/build.yml`;
  - `android/app/build.gradle` y `RSDKv4.java`;
  - `README.md`, `FAQ.md` y `LICENSE.md`.
- `Userdata.hpp` también en 1.3.1 y 1.3.2, y la comparación `1.3.3...main`.
- Issues: #461, #408, #342 y #280 (abiertos a 2026-12-10).
- Launcher: `src/main/launcher.ts` (`cwd` y `runPrepare`), `installer.ts` (`moveOver`), `config.ts` (`lineSet`), `manifest.ts` (`expand` y `saveSpecs`), `paths.ts` (`defaultLibraryDir`) y `src/shared/savesync.ts` (entradas por posición).
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs RSDKModding/RSDKv4-Decompilation --linux` (lista de releases; con aviso de antivirus no lee los ficheros);
  - código en la etiqueta `1.3.3`: `RSDKv4/RetroEngine.hpp`, `RetroEngine.cpp`, `Userdata.cpp`, `ModAPI.cpp`, `Reader.hpp`, `Drawing.cpp`, `Ini.cpp`, `CMakeLists.txt`, `platforms/Linux.cmake` y `.github/workflows/build.yml`;
  - para comparar, el ELF de Sonic CD 1.3.3 (ver el apartado «Linux» de `sonic-cd.md`);
  - issues #342 (con sus comentarios), #440, #457 y #132; PR #390;
  - launcher: `src/main/platformcore.ts`, `installer.ts`, `archive.ts` (`unwrapInnerTar`), `manifest.ts` (`findExecutables`), `launcher.ts` y `saves.ts`.
