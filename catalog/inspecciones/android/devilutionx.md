# Diablo · DevilutionX (Android)

- Repositorio: diasurgical/DevilutionX (el nombre `diasurgical/devilutionX` redirige aquí) · Licencia: Sustainable Use License 1.0: uso personal o no comercial, y se puede redistribuir solo gratis ([D] `LICENSE.md` L11, L15–16) · Inspeccionado: 2026-12-06
- Última release: 1.5.5 (2025-10-30) · Fichero: `devilutionx-android.apk` (18.840.504 bytes, 18,0 MiB, sha256 `c5a53ff35223e367eba75ef8ed2caa31ea8e78792d8aff00f2cee51a0566b28f`, publicado por GitHub) · `asset`: `^devilutionx-android\.apk$` (el mismo nombre desde la 1.3.0). No hace falta `apkInZip` ni `assetArm32`.
- APK: paquete `org.diasurgical.devilutionx` · versión 1.5.5 (versionCode 32) · SDK mínimo 21 (Android 5.0), objetivo 36 · ABIs arm64-v8a, armeabi-v7a, x86 y x86_64 en el mismo APK · OpenGL ES 2.0 · firma v1 (`META-INF/BNDLTOOL.RSA`), v2 y v3, certificado SHA-256 `f944673f7a194bc17bc690cf2fb2dc3a27967bb2add4c57d54f39096ad10843d` [A].
  - **Firma estable:** es la misma en 1.5.2 (versionCode 29), 1.5.3 (30), 1.5.4 (31) y 1.5.5 (32) [A]. El versionCode sube en cada release.
  - **Es la clave de Google Play.** El APK de GitHub es el que genera Google Play a partir del paquete AAB que firma el autor, y que luego se sube a la release ([I] #6112; [A]: `BNDLTOOL.RSA` y el sello de origen de Play). Por eso el de GitHub y el de Play se actualizan uno encima del otro.
  - **Páginas de 16 KB:** las `.so` de 64 bits (`libdevilutionx.so` y `libzt.so`, en arm64-v8a y x86_64) van alineadas a 16 KB [A]. No hay problema en los móviles nuevos.
  - **Permisos:** `WRITE_EXTERNAL_STORAGE` solo hasta Android 5.1, para bajar la demo; `VIBRATE`; e `INTERNET`, para el multijugador y las descargas de la propia app ([D] `AndroidManifest.xml` L42–52).
- Catálogo público (recomplauncher.com): ficha `devilutionx` («DevilutionX», juego «Diablo», `pc`), para Windows, Linux, macOS y Android, versión 1.5.5 y 477.007 descargas. Coinciden paquete, firma, SDK mínimo y ABIs; `android_version` 1.5.5 (32). No tiene etiquetas, y lleva `ai: {"uses":["code"],"by":"store"}`: es la tienda la que marca que usa IA en el código [P].
- Uso de IA: la 1.5.5 no lo declara. En `master`, la futura 1.6, hay 30 commits con «Co-Authored-By: Claude» desde el 2026-05-26 y un `AGENTS.md` con instrucciones para agentes, del 2026-11-29 ([DM]; búsqueda de commits en GitHub). Encaja con la marca del catálogo público.
- Fuentes abreviadas:
  - **[D]**: diasurgical/DevilutionX en la etiqueta `1.5.5` (`7223eea`, 2025-10-30). Lo de Android está en `android-project/app/src/main/` (`java/org/diasurgical/devilutionx/`, `res/` y el manifiesto);
  - **[DM]**: la rama `master` (`2a42e98`, 2026-12-06);
  - **[W]**: la wiki del proyecto, a 2026-12-06;
  - **[A]**: los APK de las releases 1.5.2–1.5.5, leídos por rangos (manifiesto, firma, ABIs, `assets/` y cabeceras ELF), sin descargarlos enteros;
  - **[N]**: las notas de la release 1.5.5;
  - **[I]**: issues de GitHub, a 2026-12-06;
  - **[P]**: el catálogo público de recomplauncher.com.
  - «L…» son líneas.

## Qué lleva el APK (y qué no)

- **Ningún MPQ del juego.** No hay `DIABDAT.MPQ`, `spawn.mpq` ni los de Hellfire [A].
- **Lleva lo del proyecto:** son 172 ficheros, 11,6 MB, en `assets/` [A]. En PC lo mismo va en `devilutionx.mpq`, que en Android no se carga porque ya está dentro del APK ([D] `Source/init.cpp` L255–259). Hay:
  - las 22 traducciones `.gmo`, con `es.gmo` (el juego sale en español si el móvil está en español);
  - las fuentes y la interfaz propia (barras, alijo, menús);
  - las arenas de multijugador.
- **Algunos son versiones retocadas de ficheros del juego:** los menús y las pantallas de carga ensanchados (`ui_art/mainmenuw.clx`, `gendata/cut*w.clx`), unos niveles `.dun` corregidos y el automapa del pueblo.
  - Salen de `Packaging/resources/assets` del repositorio, y el proyecto los publica así desde hace años, en GitHub y en Google Play.
  - No bastan para jugar: sin los MPQ del jugador, el juego no arranca.
  - Por eso entra en el catálogo, pero conviene saberlo.
- **Una rareza.** El APK lleva además unos 40 ficheros que no están en la etiqueta 1.5.5 y que la 1.5.5 no lee [A] ([D] no tiene ni `Source/lua` ni nada que lea `txtdata`):
  - `ASSETS_VERSION`;
  - `lua/` (con un mod de ejemplo, `lua/mods/clock/init.lua`);
  - `txtdata/*.tsv`;
  - `plrgfx/`.

  Son de la rama de desarrollo ([DM] `assets/`). Seguramente son restos de la carpeta de compilación del autor: el APK no sale tal cual de la etiqueta. No tienen efecto.

## Qué pone el jugador

- **`DIABDAT.MPQ`** de su Diablo: del CD, de la instalación de GOG o de Battle.net ([D] `docs/installing.md` L5; [DM] `README.md` L27).
  - Vale con ese nombre en mayúsculas, que es el del CD y el de GOG, o con `diabdat.mpq` ([D] `Source/init.cpp` L322–326).
  - El proyecto no publica hashes. La app solo mira el nombre del fichero.
- **Hellfire (opcional):** `hellfire.mpq`, `hfmonk.mpq`, `hfmusic.mpq` y `hfvoice.mpq` ([D] `docs/installing.md` L6).
  - Si está `hellfire.mpq` y falta alguno de los otros tres, el juego sale con «Some Hellfire MPQs are missing» ([D] `Source/init.cpp` L341–360).
  - Con los dos juegos, al arrancar pregunta a cuál jugar (`Game=0` en `[StartUp]`, [W] `Config-File.md` L24–27).
- **Desde GOG.** El instalador `setup_diablo_1.09_hellfire_v4_(78466).exe` es un Inno Setup, con el id de juego de GOG 1412601690 ([W] `Extracting-MPQs-from-the-GoG-installer.md` L63–73). Trae `DIABDAT.MPQ` en la raíz y los cuatro de Hellfire en la subcarpeta `hellfire/` (L86–91).
  - En el PC se sacan con innoextract 1.8 o posterior (L50 y L79–83).
  - En el móvil, la wiki recomienda la app Inno Setup Extractor, que pide Android 8 o superior (L103–118; [W] `Installing.md` L36).
- **Sin copia del juego: la demo.** La propia app ofrece el shareware con el botón «Download Demo Data» ([D] `DataActivity.java` L138–153).
  - Lo baja con el gestor de descargas de Android desde `https://github.com/diasurgical/devilutionx-assets/releases/download/v2/spawn.mpq` y lo deja en su carpeta (L155–180 y L197–205).
  - Solo deja jugar la parte de la demo: la catedral, con el guerrero ([W] `Launching-with-Additional-Arguments.md` L111–113).
  - El launcher no lo baja: lo hace el jugador desde la app, si quiere.
- **Descargas que hace la app sola** según el idioma del móvil ([D] `DataActivity.java` L77–131):
  - en polaco o ruso, las voces `pl.mpq` y `ru.mpq`;
  - en coreano, chino o japonés, `fonts.mpq`.

  Salen del repositorio `devilutionx-assets` del proyecto. Con el móvil en español no baja nada.

## Preparación

- **Primer arranque.** La actividad principal mira si en su carpeta hay `diabdat.mpq`, `DIABDAT.MPQ` o `spawn.mpq`. Si no hay, abre la pantalla «Game Data» ([D] `DevilutionXSDLActivity.java` L41–50 y L80–95).
  - Esa pantalla está en inglés: `values-es` solo traduce el nombre de la app ([D] `res/values/strings.xml` L5–22; `res/values-es/strings.xml`).
  - Tiene tres botones: «Import Data», «Download Demo Data» y «Check again» ([D] `res/layout/activity_data.xml` L71–95). «Import Data» aparece desde la 1.5.5 [N].
- **«Import Data»** ([D] `ImportActivity.java`):
  1. Avisa de la carpeta a la que va a copiar y, al pulsar OK, abre el selector de Android (`ACTION_OPEN_DOCUMENT`), en el que se pueden marcar varios ficheros a la vez (L138–158).
  2. Copia cada fichero, con su nombre, a la carpeta de la app (L203–249). Si ya existe, pregunta antes de sobrescribirlo (L52–83).
  3. No comprueba qué es: copia lo que se elija.
  - Si no hay explorador de archivos, lo dice; en Android TV recomienda AnExplorer (L85–136).
- **«Check again»** arranca el juego si ya están los datos ([D] `DataActivity.java` L54–68). También lo intenta solo cada vez que se vuelve a esa pantalla (L46–52).
- **Otras dos vías:**
  - el atajo «Import Data» al mantener pulsado el icono ([D] `res/xml/shortcuts.xml` L3–12; según la wiki, desde Android 7.1.1: [W] `Installing.md` L36);
  - copiar los MPQ por cable desde un PC a `Android/data/org.diasurgical.devilutionx/files` y pulsar «Check again» ([D] `docs/installing.md` L22–32).
- **Tarjeta SD.** La app usa la carpeta de la app en la tarjeta si allí ya hay un `diablo.ini` u otros ficheros. Si no, la del almacenamiento interno ([D] `ExternalFilesManager.java` L58–85).
- **Después.** Se puede borrar la copia de Descargas: la importación copia los MPQ ([W] `Extracting-MPQs-from-the-GoG-installer.md` L123–124).
- **Lo que no tiene.**
  - No pide «Acceso a todos los archivos» ni otros permisos de almacenamiento.
  - No acepta ficheros de otras apps: el filtro VIEW está comentado ([D] `AndroidManifest.xml` L88–95).
  - `DataActivity` e `ImportActivity` no están exportadas: solo se abren desde la propia app o desde su atajo (L102–108).

## Partidas

- **Dónde.** En `{data}`, es decir, `Android/data/org.diasurgical.devilutionx/files/`, o la misma ruta en la tarjeta SD. La app pasa esa carpeta al juego como carpeta de datos, de ajustes y de partidas ([D] `DevilutionXSDLActivity.java` L114–137).

  | Fichero | Qué es | Fuente |
  |---|---|---|
  | `single_<n>.sv` y `multi_<n>.sv` | Personajes de un jugador y de multijugador (Diablo) | [D] `Source/pfile.cpp` L54–67 |
  | `single_<n>.hsv` y `multi_<n>.hsv` | Lo mismo en Hellfire | ídem |
  | `spawn_<n>.sv` y `share_<n>.sv` | Partidas de la demo | ídem |
  | `stash.sv`, `stash.hsv` y `stash_spawn.sv` | El alijo compartido | [D] `Source/pfile.cpp` L69–79 |
  | `diablo.ini` | Ajustes | [D] `Source/options.cpp` L77 |

- **Quién llega.** Desde Android 11, ninguna otra app; el launcher, tampoco. Por cable desde un PC suele verse, y la propia guía de instalación lo usa.
- **Copia de Google.** La app la permite con reglas propias ([D] `AndroidManifest.xml` L57–59):
  - la copia en la nube guarda todo menos los MPQ: las partidas y `diablo.ini` ([D] `res/xml/backup_rules.xml` L3–18; `backup_descriptor.xml` L2–17);
  - el paso de un móvil a otro lo copia todo (L19–21);
  - existe desde la 1.4.0 ([D] `docs/CHANGELOG.md` L583).
- **Desinstalar** borra la carpeta: partidas, ajustes y MPQ. Solo se recuperan con la copia de Google, si el jugador la tenía activada.
- **Pasar partidas del PC.** En PC están en `%AppData%\diasurgical\devilution` ([W] `Config-File.md` L3–7). No está documentado que valgan en Android, y no se ha probado.

## Mods

- **En la 1.5.5 no hay.** Los mods de la wiki son forks aparte, casi todos solo para Windows ([W] `Community-Mods.md`).
- **La 1.6, en desarrollo, los traerá:**
  - mods en Lua y tablas `.tsv`, en `<PrefPath>/mods/<nombre>/`, con un `init.lua`;
  - se activan en Ajustes → Mods ([W] `Modding.md` L3 «Requires version 1.6.0+», L13–18 y L31–40; [DM] `Source/options.cpp` L86–91 y L1617).
  - En Android, `<PrefPath>` es `{data}`, así que irán en `Android/data/org.diasurgical.devilutionx/files/mods/`, donde el launcher no puede escribir.
  - Un mod en Lua es código: solo con una acción explícita del jugador.

## Logros

- No tiene, ni en la 1.5.5 ni en `master`: no hay código de logros.

## Ajustes

- **Menú propio**, desde la 1.4.0 ([D] `docs/CHANGELOG.md` L572), y el fichero `diablo.ini` en `{data}` ([W] `Config-File.md` L1–9). Las secciones son ([W] `Config-File.md` L24–221):
  - `[StartUp]`: juego al arrancar, intros y pantalla de inicio;
  - `[Audio]`;
  - `[Graphics]`: resolución, escalado, «Fit to Screen», escalado entero, vsync, gamma y límite de FPS;
  - `[Game]`: velocidad, correr en el pueblo, misiones extra, fuego amigo y clases de prueba;
  - `[Network]`, `[Controller]` y `[Language]`.
- **Desde fuera, no.** El launcher no puede leer ni cambiar `diablo.ini` en Android 11 o posterior. Tampoco hace falta: el menú del juego cubre lo importante.

## Controles

- **Táctil.** Mando virtual en pantalla, que se oculta solo cuando no se usa ([D] `docs/CHANGELOG.md` L618 y L622).
  - No se puede mover, encoger ni hacer transparente: es una petición abierta, la #6992, y la #3346.
- **Mando.** Bluetooth o USB, con los botones configurables y detección de su distribución ([D] `docs/CHANGELOG.md` L302–304; [W] `Game-Controller-Scheme.md`).
  - La 1.5.4 mejoró el soporte de varios mandos (L20).
- **Ratón y teclado**, también.
- **Android TV.** Sale en el lanzador de la tele (`LEANBACK_LAUNCHER`, [D] `AndroidManifest.xml` L79–83). Allí la pantalla de datos avisa de que hace falta un mando ([D] `DataActivity.java` L39–43; `strings.xml` L15).
- **Multijugador.** Por TCP/IP o por ZeroTier, que va integrado y no pide abrir puertos ([D] `docs/CHANGELOG.md` L781–783).

## Requisitos

- **Android 5.0 (API 21) o posterior** ([D] `android-project/app/build.gradle` L16; desde la 1.5.3, [D] `docs/CHANGELOG.md` L105).
- **Arquitecturas:** arm64-v8a, armeabi-v7a, x86 o x86_64 (L23).
- **Gráficos:** OpenGL ES 2.0 ([D] `AndroidManifest.xml` L15).
- **Espacio:**
  - 18 MB del APK;
  - los MPQ: `DIABDAT.MPQ` ronda los 500 MB, más los de Hellfire;
  - mientras se importa, la copia de origen (por ejemplo, en Descargas) ocupa lo mismo otra vez.
- **Memoria:** el juego es ligero; no hay requisitos publicados.

## Issues abiertos que afectan a jugar

- **#8758** (2026-10-22): dos fallos de memoria en el lector de MPQ (libmpq), si el MPQ está manipulado.
  - Con los MPQ del propio jugador el riesgo es bajo.
  - Afecta a la 1.5.5, que lleva libmpq ([D] `3rdParty/libmpq`). En `master` ya no está: usa mpqfs ([DM] `3rdParty/mpqfs`).
- **#7037:** en Android TV, no se llega a la carpeta de datos.
- **Táctil:**
  - #6992 y #3346: no se puede cambiar la interfaz táctil;
  - #7501: hay que tocar dos veces para coger objetos;
  - #3359: la telequinesis y las runas no se pueden usar con el táctil;
  - #7603: no hay cursor en el táctil.
- **#3208:** en multijugador, el teclado desaparece al unirse a una partida.
- **#4439 y #4631:** Atrás no hace de Escape en los menús, y el botón derecho del ratón hace de Atrás.
- **#7151:** se gasta el aceite si hay retardo.
- **#8838** (2026-12-04): petición de soporte para dos pantallas.

## Enlaces

- Repositorio: https://github.com/diasurgical/DevilutionX
- Instalación (sección Android): https://github.com/diasurgical/DevilutionX/blob/master/docs/installing.md
- Sacar los MPQ del instalador de GOG (con los pasos en Android): https://github.com/diasurgical/DevilutionX/wiki/Extracting-MPQs-from-the-GoG-installer
- `diablo.ini`: https://github.com/diasurgical/DevilutionX/wiki/Config-File
- Wiki (manual): https://github.com/diasurgical/DevilutionX/wiki
- Discord: https://discord.gg/devilutionx-518540764754608128 ([DM] `README.md` L7)
- Google Play (misma app y misma firma): https://play.google.com/store/apps/details?id=org.diasurgical.devilutionx
- Comprar el juego: https://www.gog.com/game/diablo

## Qué hace ya el launcher y qué falta

Hará en la primera versión:

- **Instalar y actualizar.** Desde la release, con `asset` `^devilutionx-android\.apk$`, comprobando el paquete `org.diasurgical.devilutionx` y la firma `f944673f…`.
  - El versionCode sube en cada versión (29 → 32 de la 1.5.2 a la 1.5.5).
  - Como la firma es la de Google Play, puede actualizar encima de una instalación de Play, y Play encima de la suya.
- **Abrir el juego.** Abre la actividad principal, la única exportada. Si faltan los datos, la app enseña su pantalla «Game Data».
- **Desinstalar, preguntando antes.** Dice que las partidas se borran y si la última está en GitHub. Si falta, ofrece subirla antes. Si no hay copia, recuerda que se borran también los ajustes y los MPQ, y qué guarda la de Google.
- **Enseñar la ficha:** requisitos, pasos, dónde están las partidas y enlaces.

Falta o se puede añadir:

- **Aviso al «borrar datos»** (alta): en los ajustes de Android, borra lo mismo que desinstalar. El launcher solo puede avisar antes de abrirlos desde la ficha («Ajustes de Android»).
- **Comprobar los MPQ antes de importarlos** (media).
  - Con `ACTION_OPEN_DOCUMENT` (varios a la vez), el launcher puede leer los nombres y la cabecera de cada fichero (`MPQ\x1A`).
  - Así puede decir si hay Diablo, si Hellfire está completo (los cuatro) o si falta algo. Después, el jugador pulsa «Import Data» en el juego.
  - Motivo: la app copia lo que se le dé sin mirarlo. Además, si falta uno de los de Hellfire, el juego sale con un error en inglés.
- **Explicar en castellano la pantalla «Game Data»** (media): está en inglés y no tiene traducción.
- **Ayudar con el instalador de GOG** (baja). El launcher podría sacar los MPQ del `.exe` de GOG con un innoextract propio.
  - Es alcanzable, pero costoso.
  - La wiki ya remite a Inno Setup Extractor.
- **Android 10 o anterior** (baja). Ahí sí se puede escribir en `Android/data` de otra app con permiso de almacenamiento. Serviría para copiar los MPQ o las partidas, pero solo en móviles antiguos.
- **Mods de la 1.6** (baja, cuando salga): solo instrucciones, porque van en `{data}/mods`.

No alcanzable:

- **Copiar los MPQ a la carpeta del juego o leer y copiar sus partidas:** desde Android 11, `Android/data/org.diasurgical.devilutionx` es inaccesible para otras apps.
- **Abrir directamente su importador:** `ImportActivity` no está exportada, y su atajo solo lo lanza el escritorio.
- **Pasarle ficheros:** no tiene filtros VIEW ni SEND.
- **Bajar `spawn.mpq` desde el launcher:** nunca se descargan ficheros del juego. Lo hace la app del juego si el jugador pulsa «Download Demo Data».
- **Logros:** no aplica.
