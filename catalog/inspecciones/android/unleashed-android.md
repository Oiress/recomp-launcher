# Sonic Unleashed · Unleashed Recompiled para Android

- Repositorio: SansNope/UnleashedRecomp-Android, port a Android de hedge-dev/UnleashedRecomp (no es un fork de GitHub) · Licencia: GPL-3.0, como el original ([A] `README.md` L216) · Inspeccionado: 2026-12-06
- Última release: v0.6.1 (2026-10-10) · Fichero: `UnleashedRecomp_0.6.1.apk` (70 169 911 bytes, sha256 `05717f167db907ca0d0f8e45112613c7e24ef0737ecdc5e192a430a047f74c34`) · `asset`: `^UnleashedRecomp(iled)?[-_]v?[0-9][0-9.]*\.apk$`
  - 13 releases (de v0.0.1 a v0.6.1), 12 con APK. La v0.5.1 se retiró y está vacía. Ninguna es preliminar, y no hay zip ni variante de 32 bits [G].
  - El nombre del fichero cambia de una versión a otra: `UnleashedRecomp_0.6.1.apk`, `UnleashedRecomp-0.5.3.apk`, `UnleashedRecompiled-0.3.0.apk`…
    - La expresión coge las 7 APK de v0.3.0 en adelante, todas con el paquete actual.
    - Deja fuera las de prueba anteriores (`UnleashedRecomp_0.2.1_debug.apk`, `UnleashedRecomp_touchcontrols_20260708.apk`…), que usaban otro paquete.
    - La que propone el script (`^UnleashedRecomp_.*\.apk$`) no serviría: no coge `UnleashedRecomp-0.5.3.apk` y sí esas de prueba.
- APK: paquete `com.sega.sonicunr` · versión 0.6.1 (versionCode 22) · SDK mínimo 29 (Android 10) · objetivo 34 · ABIs arm64-v8a · firma SHA-256 `a7856dc08093f92e9187d0d3bcb88e8cdfc1d104ff137a42e9855b897fa70eb0` (solo esquema v2) [APK].
  - **Firma estable hasta hoy, pero frágil.** Las 12 APK publicadas llevan el mismo certificado: `CN=Android Debug, O=Android, C=US`, válido del 2026-06-30 al 2056. Es la clave de depuración del ordenador del autor, no una clave de publicación.
    - La CI firma con una clave de publicación si tiene los secretos. Si no los tiene, usa una de depuración distinta en cada ejecución ([A] `docs/CI.md` L24–37; `.github/workflows/android.yml` L11–13 y L160–165).
    - Como las 12 coinciden, se compilan y firman en la misma máquina.
    - Es una compilación de depuración: su manifiesto lleva `debuggable=true` (con la depuración USB, sus datos privados se pueden leer con `run-as`) y `allowBackup=true` [APK].
    - Si esa clave se pierde (otro ordenador, reinstalar el SDK), la versión siguiente no se podrá instalar encima: no la aceptarán ni Android, ni el actualizador del juego ([J] `UpdateManager.java`) ni el launcher. Habría que desinstalar, y eso borra el juego, los mods y las partidas.
  - `versionName` es la etiqueta sin la «v» desde v0.4.0. La de v0.3.0 dice «1.5.0-roadmap-v35». `versionCode` siempre sube: 10, 13, 14, 16, 17, 20 y 22 [APK].
  - Hasta v0.2.1, el paquete era `org.libsdl.app` (el de la plantilla de SDL). Cambió en v0.3.0 ([A] `android-apk/app/build.gradle` L17–24).
- **Qué lleva el APK** (23 ficheros, 162,6 MiB descomprimido) [APK]:
  - `lib/arm64-v8a/libmain.so` (94,6 MiB) lleva:
    - el juego recompilado (XenonRecomp, a partir del `default.xex` del juego);
    - los shaders ya traducidos (XenosRecomp);
    - los recursos propios de Unleashed Recompiled ([A] `UnleashedRecomp/CMakeLists.txt` L385–386 y L456; `UnleashedRecompLib/CMakeLists.txt`).

    Es lo mismo que lleva el `.exe` de escritorio, que ya se admite.
  - `assets/bundled_driver/*.so`: cuatro controladores Mesa Turnip (licencia MIT) para Adreno, de 14 a 18 MiB, compilados por la comunidad. De dónde sale cada uno, con su SHA-256, está en [A] `driver/README.md` L3–60.
  - Cuatro `lib*hook*.so` de libadrenotools, el código Java del lanzador y los iconos.
  - **Ningún fichero del juego**: ni `default.xex`, ni `shader.ar`, ni paquetes `.ar`/`.arl`. Los pone siempre el jugador.
  - El icono de la app es un recorte del arte oficial de Sonic, de SEGA. No es un fichero del juego.
- **Riesgo del repositorio (no del APK).** Publica `UnleashedRecompLib/shader/shader_cache.cpp` (23 754 388 bytes), con los 1385 shaders del juego ya traducidos [A].
  - El original lo deja fuera a propósito: el `.gitignore` de esa carpeta lo ignora todo menos `shader_cache.h`.
  - Su propio README dice que no se sube código generado a partir del juego ([A] `README.md` L194–197).
  - Es material derivado del juego, y puede acabar en una retirada del repositorio (aviso DMCA).
  - El código PPC generado y los ficheros del juego sí se quedan fuera: `ppc/` solo tiene `ppc_detail.h`, y `private/`, un aviso [A]. Para compilar, la CI los saca de un repositorio privado del autor (`.github/workflows/android.yml` L4–8 y L40–49).
- **Paquete `com.sega.sonicunr`: puede entrar, con aviso.**
  - El autor eligió el espacio de nombres de SEGA. SEGA lo usa en Google Play (`com.sega.sonicdash` existe), pero `com.sega.sonicunr` no está en Play [Play]: hoy no choca con ninguna app de SEGA.
  - Si SEGA publicara un día una app con ese paquete, Android no dejaría instalar las dos, porque tienen distinta firma.
  - El problema es que parece oficial, y más con el icono de Sonic. El README dice que no está afiliado a SEGA ni cuenta con su respaldo (L214).
  - Play Protect: en los issues no hay quejas [G]. No se ha probado en un móvil.
  - No va a cambiar: renombrarlo dejaría huérfanos los datos del paquete viejo (comentario en `build.gradle` L17–19).
  - Para el launcher no es un problema técnico: reconoce el juego por paquete y firma, así que nunca tomaría una app real de SEGA por este juego. Basta un aviso: «No es una app de SEGA».
- Catálogo público (recomplauncher.com): ficha `unleashedrecomp-android`, «Unleashed Recomp-Android» (x360; android), versión 0.6.1.
  - Coinciden el paquete, la firma, el SDK mínimo y la ABI. No tiene etiquetas. `ai`: `{"uses":["code"],"by":"store"}` [P].
  - Entre todas las releases suman unas 120 000 descargas [G].
- IA: lo dice el propio README: «A large part of this port was written in collaboration with AI tools» (L208–210).
  - Sobre todo con Claude (Fable 5), bajo la dirección de personas que deciden y prueban en móviles reales. También lo dice la descripción del repositorio.
  - Los últimos commits llevan a Claude como coautor (por ejemplo, `ecc485b`).
  - Avisa de que se pueden colar fallos gráficos, cuelgues o problemas de sonido.
- Estado: creado el 2026-07-04, con 263 estrellas.
  - Última release el 2026-10-10 y último push el 2026-10-14.
  - Dos ramas sin publicar: `feature/0.6.2` (copia de partidas, compartir el registro, perfiles de rendimiento, opacidad del táctil y vibración) y `feature/fsr1-rc1` (FSR 1).
  - La última respuesta de los autores en un issue es del 2026-10-30. Los abiertos después siguen sin contestar [G].
- Fuentes abreviadas:
  - **[A]** SansNope/UnleashedRecomp-Android en `v0.6.1` (`f65c40b`, 2026-10-10), clonado en parcial. No se ha compilado ni ejecutado nada.
  - **[J]** `[A] android-apk/app/src/main/java/org/libsdl/app/`, el lanzador en Java.
  - **[APK]** las 12 APK publicadas, leídas por rangos sin descargarlas enteras: `scripts/inspect-repo.mjs --android` y un lector por rangos para el manifiesto, la lista de ficheros y el certificado.
  - **[U]** el informe de escritorio, `catalog/inspecciones/unleashedrecomp.md` (hedge-dev/UnleashedRecomp).
  - **[G]** GitHub: releases, ramas, issues y PR con `gh api`, consultados el 2026-12-06.
  - **[P]** catálogo público, `https://recomplauncher.com/pc-catalog-web.json`.
  - **[Play]** Google Play, consultado el 2026-12-06.
  - **[D]** documentación de Android: `Context.getExternalMediaDirs`, SAF en Android 11 y copia de seguridad automática.
  - «L…» son líneas.

## Qué pone el jugador

- **Sonic Unleashed de Xbox 360, versión US o EU.** La japonesa no vale, ni la de PS3 ([A] `docs/DUMPING-USB-en.md` L11; [U]).
- **La actualización (title update), obligatoria**: el fichero `TU_19KA20I…`, con `default.xexp` dentro ([U]; `DUMPING-USB-en.md` L13).
  - Sin ella, la instalación de paquetes falla con `installer_need_game_update` ([A] `UnleashedRecomp/main.cpp` L431).
- **DLC opcionales, pero recomendados**: traen la iluminación buena para todo el juego (`DUMPING-USB-en.md` L14). Son los seis Adventure Packs ([J] `LauncherActivity.java` L68–73):
  - Apotos & Shamar;
  - Chun-nan;
  - Empire City & Adabat;
  - Holoska;
  - Mazuri;
  - Spagonia.
- **Formatos** ([J] `LauncherActivity.java` L747–778 y L951–1000; [A] `UnleashedRecomp/install/installer.cpp` L51–60):
  - un **zip** o una **carpeta** con el volcado en carpetas (`game`, `update` y, si hay, `dlc`), por muy anidado que esté.
    - Busca `game/default.xex` y copia desde ahí (`LauncherActivity.java` L1173–1191).
    - También vale la carpeta del juego instalado en el PC.
  - **paquetes sueltos**: la ISO del disco, el contenedor de la actualización y los de DLC (contenedores XContent de la consola, STFS o SVOD), elegidos a la vez o dentro de un zip;
  - de comprimidos, solo zip: ni 7z ni rar ([J] `InstallerArchive.java` L22).
- **Comprobación.**
  - Los paquetes sueltos los comprueba el instalador del juego, con las sumas XXH3 del juego, de la actualización y de cada DLC, como en el PC ([A] `UnleashedRecomp/install/hashes/`).
  - De una carpeta copiada tal cual solo mira que estén `game/default.xex`, `update/default.xexp` y `patched/default.xex` (`installer.cpp` L314–328).
- **Volcarlo** ([A] `docs/DUMPING-USB-en.md` L8–19 y L69 en adelante):
  - hace falta una Xbox 360 sin modificar, una memoria USB de 16 GB como mínimo y un PC con Velocity para sacar los ficheros;
  - las 360 S y E con 4 GB de memoria interna no sirven para esa guía;
  - la otra guía vuelca desde el disco duro (`docs/DUMPING-en.md`).
- **Espacio.**
  - El README solo dice «varios gigabytes» (L46). En el PC son 6 GiB sin DLC y 10 GiB con ellos [U].
  - Los paquetes sueltos primero se copian a `to_install` y luego se instalan. Mientras dura, hace falta casi el doble (deducción).

## Preparación

La hace la propia app, y en el móvil no hace falta PC ([A] `README.md` L51–63). Su interfaz está en español (L30).

1. **Primer arranque.** Crea sus carpetas y saca el controlador Turnip incluido (L55).
2. **«Archivos del juego» › «Instalar juego / DLC (.zip / carpeta)».** Pide el zip o la carpeta con el selector del sistema (SAF), los copia a la carpeta del juego y enseña el progreso.
   - Con un volcado en carpetas, copia directamente.
   - Si no encuentra `game/default.xex` (paquetes sueltos o solo DLC), deja los ficheros en `<carpeta del juego>/to_install/import-<id>` y avisa: «Paquetes preparados. Pulsa Iniciar juego para verificarlos e instalarlos» ([J] `LauncherActivity.java` L972–976 y L997; `res/values-es/strings.xml`).
   - «Desde ISO / paquetes de actualización / DLC» hace lo mismo con varios ficheros elegidos a la vez (L770–773).
3. **«Iniciar juego».**
   - Si hay paquetes preparados, el juego los instala y los comprueba ([A] `main.cpp` L335–500).
     - Con el juego ya instalado, solo acepta DLC (`installer_existing_game`, L429).
     - Si falla, enseña el error, borra lo preparado y arranca el juego instalado (README L61).
   - Con un volcado sin `patched`, crea él mismo `patched/default.xex` aplicando la actualización con XexPatcher (`main.cpp` L504–526).
   - Si sigue faltando el juego, avisa con «Game files not found…» y se cierra (L541–553).
4. **A mano**, como alternativa (README L65–72):
   - en la app Archivos, en la raíz «Archivos del juego Unleashed Recomp», copiar `game`, `update` y `dlc`;
   - si el gestor de archivos no ve `Android/data`, copiarlas en `Android/media/com.sega.sonicunr/UnleashedRecomp/`, que la app encuentra sola;
   - nada de `adb push` a `Android/data`: los ficheros pueden quedar con un dueño que la app no puede leer.
5. **Dónde.** «Elegir almacenamiento del juego» ofrece la memoria interna privada y las carpetas de la app en `Android/data` y `Android/media` de cada volumen, tarjetas SD incluidas ([J] `AppStorage.java` L63–71; README L63; `CHANGELOG.md` L37).
   - Puede copiar y verificar la instalación, y conserva la original.
- **Tiempo**: no lo dice. Son varios GB por SAF, así que tarda minutos.
- **El launcher no puede hacer esto en lugar de la app.**
  - La app no acepta VIEW ni SEND: el filtro VIEW está comentado ([A] `AndroidManifest.xml` L108–115).
  - Su lanzador no lee extras.
  - Su carpeta por defecto está en `Android/data`, cerrada a otras apps desde Android 11.
  - Podría escribir en la carpeta del juego a través del proveedor de documentos de la app (ver «Partidas»), pero no aportaría nada: el instalador de la app ya encuentra el juego, lo comprueba y crea `patched`.
  - Lo útil es explicar los pasos y abrir la app.

## Partidas

Todo cuelga de la carpeta activa del juego, `<raíz>`, que elige `AppStorage` ([J] `AppStorage.java` L27–55):

- por defecto, `{data}/UnleashedRecomp`, con `{data}` = `/storage/emulated/0/Android/data/com.sega.sonicunr/files`;
- en automático, la primera que ya tenga `game/`, por este orden:
  1. `{internal}/UnleashedRecomp`, con `{internal}` = `/data/user/0/com.sega.sonicunr/files`;
  2. `{data}/UnleashedRecomp`;
  3. `{storage}/Android/media/com.sega.sonicunr/UnleashedRecomp`;
- o la que haya elegido el jugador, también en una tarjeta SD (`/storage/<tarjeta>/Android/data/…` o `…/Android/media/…`).

Dónde están y quién llega a ellas:

- **Partida**: `<raíz>/.config/UnleashedRecomp/save/` ([J] `AppStorage.java` L120–123; [U]). Lo confirma el issue #66 [G]. Tiene tres ficheros:
  - `SYS-DATA`, la partida;
  - `ACH-DATA`, los logros;
  - `EXT-DATA`, los DLC.

  Rutas:
  - Por defecto, `{data}/UnleashedRecomp/.config/UnleashedRecomp/save`.
  - Con mods que redirigen la partida, va a `<raíz>/.config/UnleashedRecomp/mlsave/SYS-DATA` o a la carpeta del mod, como en el PC [U].
- **Los ficheros son los mismos que en el PC** [U]. Una partida de escritorio debería valer en el móvil y al revés (deducción por el formato; sin probar).
- **Quién llega a ellas**:
  - este launcher: en `Android/media`, con «Acceso a todos los archivos»; en `Android/data`, desde la 0.6.1, con la depuración inalámbrica. A la memoria interna privada, no;
  - la app Archivos del sistema, por la raíz «Partidas guardadas de Unleashed Recomp» del proveedor de documentos del juego (`com.sega.sonicunr.documents`, raíz `save`) ([J] `UnleashedDocumentsProvider.java` L34–36 y L214–239).
    - En el lanzador de la app, «Abrir carpeta de guardado» lleva ahí (`CHANGELOG.md` L131).
  - otra app, solo si el jugador le da esa carpeta con el selector del sistema;
  - un PC con cable, en `Android/data` o `Android/media`;
  - si la raíz está en `Android/media`, también los gestores de archivos.
- **Desinstalar lo borra todo**: `Android/data`, `Android/media` y los datos internos del paquete ([D] `getExternalMediaDirs`).
  - Eso incluye el juego (6–10 GB), los mods, los ajustes y las partidas.
  - Actualizar no toca nada (README L117).
- **Copia del sistema.** Tiene `allowBackup=true`, pero la copia automática de Google admite como mucho 25 MB por app, y el juego está en la misma carpeta. No hay que contar con ella (deducción).
- **En camino, sin publicar**:
  - la rama `feature/0.6.2` (`ecc485b`, 2026-10-10) exporta la carpeta `save` a un zip con el selector del sistema (`ACTION_CREATE_DOCUMENT`). También la importa: aparta la actual en `save-backup-<hora>` [G];
  - el PR #152, abierto, pasaría `.config` a `Android/media` en las instalaciones nuevas;
  - el issue #188 pide guardar las partidas fuera de la app.

## Partidas compartidas con el PC

- **Con la nube del juego de PC `unleashedrecomp`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-unleashedrecomp` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [unleashedrecomp.md](../unleashedrecomp.md).
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{storage}/Android/media/com.sega.sonicunr/UnleashedRecomp/.config/UnleashedRecomp/save` (carpeta) con `{config}/UnleashedRecomp/save` del PC.
- **Lo demás del PC** (posiciones 1, 2, 3, 4 y 5) no se toca en el móvil, y restaurar en el PC una copia del móvil no lo vacía.
- **Versiones:** el port numera las suyas a su manera, así que no se comparan con las del PC (`versions: "own"`) y las copias del móvil no la llevan.
- **Solo con el juego en `Android/media`** («Elegir almacenamiento del juego» en la app). La partida de su carpeta de `Android/data`, la del principio, el launcher la copia a GitHub desde la 0.6.1, en la parte del móvil (`saves-android-unleashed-android`), pero no la comparte con el PC.
- **Con el PC en modo portátil** (`portable.txt` junto al exe), su partida está en la posición 3 (`{install}/save`), que no tiene pareja en el móvil: no pasa de un lado a otro, pero tampoco se borra. Pendiente (prioridad baja).
- **El `config.toml` del PC** cambia al salir del juego, al cambiar la ventana y al arrancar si hace más de 6 horas que no busca actualizaciones. Así, el PC puede subir una copia nueva sin haber avanzado, y el móvil la ve como «ha cambiado en la nube». No borra nada, pero molesta. Pendiente (prioridad baja): que la huella del PC no cuente los ajustes.
- **Lo que lee el jugador** (`note`): «Solo si el juego está en Android/media (en la app, «Elegir almacenamiento del juego»): la partida de su carpeta de Android/data, la que usa al principio, se copia a tu GitHub, pero no se comparte con el PC. Se comparte la partida, con sus logros y extras; no los ajustes ni las partidas con mods. Si en el PC lo usas en modo portátil (con portable.txt), la partida del móvil no le llega.»

## Mods

- **Mods de datos de HedgeModManager y UnleashedModManager**, con su `mod.ini`: los mismos que en el PC. La comunidad está en GameBanana ([A] `README.md` L103–113; [U]).
- **Instalar**: «Mods» › «Instalar un mod (.zip / carpeta)».
  - Cada carpeta con `mod.ini` va a `<raíz>/mods/<nombre>`. Un zip con varios mods los instala de una vez ([J] `LauncherActivity.java` L1207 en adelante).
  - Solo zip o carpeta: los `.7z` y `.rar` de GameBanana hay que descomprimirlos antes con otra app.
- **A mano**: copiar la carpeta del mod en `mods` con la app Archivos y pulsar «Actualizar» en el gestor. También mira la carpeta antigua, `{data}/mods` ([J] `ModManagerActivity.java` L155–157).
- **Gestor** («Gestionar mods»):
  - activa y ordena los mods;
  - si el mod trae `ConfigSchemaFile`, deja cambiar sus opciones;
  - «Guardar lista de mods» escribe `<raíz>/.config/UnleashedRecomp/android_mods_db.ini` y `cpkredir.ini`. Si el `cpkredir.ini` que había no era suyo, antes lo copia en `cpkredir.pre_android_manager.ini` (L465–525).
  - El juego lee esos ficheros como en el PC ([A] `UnleashedRecomp/mod/mod_loader.cpp` L96–165).
- **Códigos**: 11 parches ya incluidos, como cancelar el Unleash, el ataque teledirigido al saltar, guardar la puntuación en los puntos de control o el título alternativo ([J] `ModManagerActivity.java` L56–72; README L113). «Saltar logos» está en el lanzador.
- **No funcionan** los mods de código ni los que dependen de DLL de Windows (README L111). El issue #184 los pide.
- Son datos, no código, pero instalarlos sigue siendo cosa del jugador.

## Logros

- Los **50 logros** del juego original, con su aviso en pantalla y su menú, como en el PC [U].
  - En Android, el aviso sale desde 0.5.2 (`CHANGELOG.md` L112, issue #65).
- **Fichero**: `ACH-DATA` (816 bytes), junto a la partida, en `<raíz>/.config/UnleashedRecomp/save/` [U].
- **Nombres, descripciones e iconos**: en el XDBF de `<raíz>/patched/default.xex`, la copia del jugador [U].
- Son ficheros del propio juego, no de RecompAchievements: leerlos no choca con la regla de `RL_SESSION`.

## Ajustes

- **`<raíz>/.config/UnleashedRecomp/config.toml`**: el mismo que en el PC, con claves de Android ([J] `AppStorage.java` L116–118; [A] `UnleashedRecomp/user/config_def.h`):
  - `[Input]` (L18–20):
    - `TouchControls`: Auto, Always On u Off;
    - `TouchCamera`: Touch Area, Right Stick u Off;
    - `TouchStickMode`: Analog o D-Pad.
  - `[Audio]`: `AndroidAudioPreset`, que puede ser Default, AYN o LowLatency (L54).
  - `[Video]`:
    - `VulkanDriver`: Auto, System, Bundled, Vauzi710, ExperimentalA725, Adreno8xx o Imported (L60);
    - `RenderMode`: Auto, GMEM o Sysmem (L61);
    - `ShowProfiler` (L85), `TextureQuality` (Full, Half o Quarter) y `PlanarReflections` (L98–99);
    - las sombras bajan hasta 256.
  - Valores iniciales en Android (L74, L89–91 y L103; README L49):
    - `ResolutionScale` 0,5;
    - sin antialiasing;
    - filtro anisotrópico 4×;
    - sin desenfoque de movimiento.
- **`<raíz>/touch_layout.ini`**: dónde está y de qué tamaño es cada control del mando táctil ([A] `UnleashedRecomp/ui/touch_controls.cpp` L202).
- **En `{data}`** (la raíz «Transferencias de Unleashed Recomp»):
  - `driver_import/`, para importar controladores (`.so` o zip de AdrenoTools);
  - `log.txt` y `log_prev.txt`, los registros ([A] `os/android/logger_android.cpp` L35 y L104–110).
- **Interruptores de «Avanzado»**: `force_bc.txt` (en `{internal}`) y `driver_import/gfxrecon_capture.txt` ([J] `LauncherActivity.java` L577–594).
- **Lanzador de la app**, por secciones (`CHANGELOG.md` L23):
  - Archivos del juego;
  - Gráficos: controlador y modo de render;
  - Audio;
  - Controles: el editor del mando táctil;
  - Mods;
  - Actualizaciones;
  - Avanzado.
- **Lo que más ayuda en un móvil flojo** (README L144–154):
  - bajar la escala de resolución, hasta el 25 %;
  - bajar la calidad de las texturas;
  - limitar a 30 fps;
  - poner las sombras a 256;
  - quitar los reflejos planos.
- **Actualizador propio** ([J] `UpdateManager.java` L31–37; `LauncherActivity.java` L61; README L117):
  - busca en `releases/latest` de este repositorio cada 6 horas, y también con «Buscar actualizaciones»;
  - descarga el APK, hasta 300 MB;
  - comprueba el SHA-256 que da GitHub y que el paquete y el certificado sean los de la app instalada;
  - abre el instalador de Android. Por eso pide `REQUEST_INSTALL_PACKAGES` ([A] `AndroidManifest.xml` L50–51).
  - El aviso de versión nueva del juego original (`install/update_checker.cpp` L18–19) sigue apuntando a hedge-dev. No he comprobado si en Android se llega a usar.

## Requisitos

- **Android 10 o superior, de 64 bits** (arm64-v8a). No hay versión de 32 bits ([APK]; README L41–47).
- **Vulkan 1.2**, o 1.1 si el controlador tiene `scalarBlockLayout` y `bufferDeviceAddress`. Sin ellos no arranca ([A] `thirdparty/plume/plume_vulkan.cpp` L90–97, L4136–4142 y L4699).
  - El manifiesto solo declara OpenGL ES 2.0, que viene de la plantilla de SDL ([A] `AndroidManifest.xml` L9). Android no impide instalarlo en un móvil sin Vulkan.
- **GPU** (README L33–37 y L131–140):
  - Adreno 710, 725, 732 y 750: son las que más se prueban.
  - Adreno 720 y 722: tienen controlador, pero están poco probadas.
  - Adreno 830 (Snapdragon 8 Elite): tiene su propio controlador.
  - Otras Adreno 6xx, 7xx y 8xx pueden funcionar, sin garantías.
  - Mali Valhall o posterior con controlador Vulkan 1.3 (G610, G615, G710, G715, G720): en pruebas, con el controlador del sistema.
    - Confirmado en un Dimensity 8300 Ultra (Mali-G615).
    - Las texturas se descomprimen en la CPU, y eso gasta más memoria.
  - Mali Bifrost o anterior (G52, G72, G76…): no puede funcionar.
  - PowerVR y Xclipse: sin probar.
- **Espacio**: varios GB (ver «Qué pone el jugador»). El APK ocupa 67 MB; instalado, con las librerías descomprimidas, pasa de 160 MB (deducción).
- **RAM**: no la dice.
- **Issues abiertos**: 32, y 1 PR [G]. Los que afectan a jugar:
  - #190 (2026-12-05): con «Desde ISO / paquetes…», todos los DLC fallan con «fichero dañado o no compatible»;
  - #161: después de copiar el juego, sigue diciendo que faltan `game/default.xex` y `update/default.xexp`. Un usuario lo arregló instalando 0.6.0 y actualizando después;
  - #189: pierde la pantalla completa y aparecen las barras del sistema;
  - por GPU:
    - #180, parpadeos en Adreno 710;
    - #177, cierres en Snapdragon 865;
    - #182, Snapdragon 778G;
    - #131, Adreno 619;
    - #113, Adreno 650;
    - #96, Adreno 840: retardo de audio y fallos gráficos;
    - #174, pantalla negra en Mali-G68;
    - #179, Mali-G52;
    - #38, pruebas de Mali, con 77 comentarios.
  - Desde finales de octubre, casi ninguno tiene respuesta de los autores.

## Enlaces

- Repositorio: https://github.com/SansNope/UnleashedRecomp-Android
- Releases: https://github.com/SansNope/UnleashedRecomp-Android/releases
- Unleashed Recompiled (original): https://github.com/hedge-dev/UnleashedRecomp
- Volcar el juego con una memoria USB: https://github.com/SansNope/UnleashedRecomp-Android/blob/main/docs/DUMPING-USB-en.md
- Volcar el juego desde el disco duro: https://github.com/SansNope/UnleashedRecomp-Android/blob/main/docs/DUMPING-en.md
- Controladores gráficos: https://github.com/SansNope/UnleashedRecomp-Android/blob/main/docs/GRAPHICS_DRIVERS.md
- Mods en GameBanana: https://gamebanana.com/games/21975
- Problemas: https://github.com/SansNope/UnleashedRecomp-Android/issues
- No tiene wiki ni Discussions [G].

## Qué hace ya el launcher y qué falta

Con la primera versión de la app Android:

- **Instalar y actualizar.** La expresión cubre las 7 APK desde v0.3.0. Desde entonces no ha cambiado el paquete, y las 12 llevan la misma firma, así que instalar encima funciona.
  - El juego también se actualiza solo, cada 6 horas. Instala el mismo APK de la misma release, así que no se pisan: el launcher solo tiene que volver a leer la versión instalada.
  - Para saber si está al día, se compara la etiqueta sin la «v» con `versionName` (vale desde v0.4.0) o, mejor, con `versionCode`.
- **Abrir** `com.sega.sonicunr/org.libsdl.app.LauncherActivity`, el lanzador de la app (es lo que devuelve `getLaunchIntentForPackage`).
- **Desinstalar, preguntando antes.** Dice que las partidas se borran y si la última está en GitHub. Si falta, ofrece subirla antes. Si no hay copia, recuerda copiar la carpeta `save`. No dice que también se borran el juego (6–10 GB), los mods y los ajustes, también los de `Android/media`.
- **Enseñar** los requisitos, los pasos, dónde están las partidas y los enlaces.

Falta, por prioridad:

1. **Aviso «no es una app de SEGA»** (alta): el paquete `com.sega.sonicunr` y el icono de Sonic la hacen parecer oficial, pero es un port de aficionados (README L214).
2. **Comprobar el móvil antes de instalar** (alta; sirve para todo el catálogo):
   - arm64-v8a, Android 10 y como mínimo Vulkan 1.1 (`FEATURE_VULKAN_HARDWARE_VERSION`);
   - avisar según la GPU:
     - Adreno: sí;
     - Mali Valhall: en pruebas;
     - Mali Bifrost: no;
     - PowerVR y Xclipse: sin probar.
   - Motivo: el manifiesto solo pide OpenGL ES 2.0, así que Android lo instala igual y el juego falla al arrancar.
3. **La partida de la memoria interna privada o de una tarjeta SD** (media). La de `Android/media` y la de `Android/data` ya se copian.
   - Pedir con SAF (`ACTION_OPEN_DOCUMENT_TREE`) la raíz «Partidas guardadas de Unleashed Recomp» del proveedor del juego.
     - El selector se puede abrir directamente en ella con `EXTRA_INITIAL_URI` = `DocumentsContract.buildDocumentUri("com.sega.sonicunr.documents", "save:")`.
     - El proveedor deja elegir carpetas (`FLAG_SUPPORTS_IS_CHILD`) y también crear, borrar y renombrar ficheros ([J] `UnleashedDocumentsProvider.java` L87–88, L140–212 y L298–310).
   - Guardar el permiso (`takePersistableUriPermission`) y subir `SYS-DATA`, `ACH-DATA` y `EXT-DATA` a `recomp-launcher-data`. Para traerlas de vuelta, el juego tiene que estar cerrado.
   - La raíz sigue a la carpeta activa, aunque el jugador cambie de almacenamiento.
   - Falta probar en un móvil que el permiso aguanta los reinicios y las actualizaciones del juego. Al desinstalarlo, se pierde.
   - Cuando salga la 0.6.2, su exportación a zip será otra vía. La pulsa el jugador.
4. **Logros** (baja): leer `ACH-DATA` y, para los nombres, el XDBF de `patched/default.xex`, como en el plan de escritorio [U].
   - Necesita el permiso de la raíz «Archivos del juego Unleashed Recomp», que también da acceso a `save`, `mlsave`, `config.toml` y `mods`.
   - Mejor pedirlo aparte, solo si el jugador lo activa: con él se puede escribir en todo el juego.
5. **Mods de GameBanana** (baja), con ese mismo permiso:
   - descargar el mod que elija el jugador;
   - descomprimirlo en `<raíz>/mods/<nombre>`, también si es 7z o rar, que la app no abre;
   - dejar que lo active el gestor de la app.

   No hay que escribir `cpkredir.ini` ni `android_mods_db.ini`: de eso se encarga la app.
6. **Ajustes** (baja): cambiar `config.toml` (escala de resolución, controlador). La app ya tiene su menú, así que aporta poco.

No recomendado:

- **Copiar el volcado a la carpeta del juego** desde el launcher, a través del proveedor. Se podría, pero el instalador de la app ya encuentra el juego, comprueba los paquetes y crea `patched`.
- **Abrir `SDLActivity` directamente**, que está exportada. Se saltaría el lanzador de la app, que prepara el controlador y la instalación pendiente.

No alcanzable:

- **Leer o escribir en `Android/data/com.sega.sonicunr` directamente**, salvo su partida.
  - Motivo: es la carpeta de otra app, cerrada desde Android 11. Con la depuración inalámbrica, el launcher solo toca las partidas.
  - Para lo demás, la única puerta es el proveedor de documentos del juego, con permiso del jugador. Sirve la carpeta activa esté donde esté, también la memoria interna privada.
- **Pasarle a la app el volcado o un mod.**
  - Motivo: no acepta VIEW ni SEND, y su lanzador no lee extras.

## Fuentes

- Releases: https://github.com/SansNope/UnleashedRecomp-Android/releases/tag/v0.6.1 · lista: `gh api repos/SansNope/UnleashedRecomp-Android/releases` (13 releases). El paquete y la firma se han comprobado en las 12 APK.
- Android (https://github.com/SansNope/UnleashedRecomp-Android/tree/v0.6.1/android-apk/app):
  - `build.gradle`, `src/main/AndroidManifest.xml`, `src/main/res/values/strings.xml` y `src/main/res/values-es/strings.xml`;
  - `src/main/java/org/libsdl/app/`: `AppStorage.java`, `LauncherActivity.java`, `InstallerArchive.java`, `ModManagerActivity.java`, `UnleashedDocumentsProvider.java` y `UpdateManager.java`.
- Código:
  - `UnleashedRecomp/`: `main.cpp`, `install/installer.cpp`, `install/hashes/`, `install/update_checker.cpp`, `user/config_def.h`, `user/config.cpp`, `mod/mod_loader.cpp`, `ui/touch_controls.cpp`, `gpu/video.cpp`, `os/android/logger_android.cpp` y `os/android/vulkan_driver_android.cpp`;
  - `thirdparty/plume/plume_vulkan.cpp`;
  - `UnleashedRecomp/CMakeLists.txt`, `UnleashedRecompLib/CMakeLists.txt` y `UnleashedRecompLib/shader/`.
- Documentación: `README.md`, `CHANGELOG.md`, `docs/CI.md`, `docs/DUMPING-USB-en.md`, `docs/DUMPING-en.md`, `docs/GRAPHICS_DRIVERS.md`, `driver/README.md` y `.github/workflows/android.yml`.
- Ramas sin publicar: `feature/0.6.2` (`ecc485b`) y `feature/fsr1-rc1` (`d9a7ac6`).
- Issues y PR: https://github.com/SansNope/UnleashedRecomp-Android/issues. Los abiertos, más #65, #66, #152, #161, #184, #188 y #190, consultados el 2026-12-06.
- Catálogo público: https://recomplauncher.com/pc-catalog-web.json (ficha `unleashedrecomp-android`; imágenes en `/media/pc-unleashedrecomp-android-*`).
- Google Play: `com.sega.sonicdash` existe y `com.sega.sonicunr` no (consultado el 2026-12-06).
- Original: https://github.com/hedge-dev/UnleashedRecomp (el `.gitignore` de `UnleashedRecompLib/shader/`) y el informe de escritorio, `catalog/inspecciones/unleashedrecomp.md`.
