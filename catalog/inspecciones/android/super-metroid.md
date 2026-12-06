# Super Metroid · Super Metroid Android (Android)

> **Conclusión: no entra en el catálogo.** Está archivado y su autor manda a otro proyecto; en Android no ejecuta la decompilación, sino la ROM sobre un núcleo de emulación; y su APK lleva gráficos sacados de la ROM de un hack (detalles abajo). Queda el informe por si cambia.

- Repositorio: Raekwon1603/super_metroid-android (**archivado**) · Licencia: MIT (la de snesrev/sm; GitHub la marca como «NOASSERTION») · Inspeccionado: 2026-12-06
- Última release: v1.2 (2026-09-08) · Fichero: `app-debug.apk` (1,6 MB, sha256 `57dddd0b17e1aa40dbfccbc6277954a5746fcdb8e5c7c45e310ac53bba3ea58f`) · `asset` (si entrara): `^(app-debug|Super\.Metroid\.Dual\.Screen)\.apk$`, porque la v1.1 se llama `Super.Metroid.Dual.Screen.apk`
- APK: paquete `com.raekwon.supermetroid` · versión 0.1 (versionCode 1) en todas las releases · SDK mínimo 21 (Android 5.0), objetivo 33 · ABI solo arm64-v8a · firma v2 con la clave de depuración del autor, certificado SHA-256 `3ee9faa59ed23aac0a7290f6c2a25d0e0dd1e4e7d12b217d4154e114b24e570d`, la misma en las cuatro releases [A] · sin permisos · OpenGL ES 2.0 (opcional).
- Catálogo público (recomplauncher.com): ficha `super-metroid-android` («Super Metroid», snes, solo Android, 321.593 descargas, marcada como archivada y con uso de IA). Paquete, firma, SDK mínimo y ABIs coinciden [P].
- Proyecto original: snesrev/sm, decompilación de Super Metroid en C (sin cambios desde 2023-04-17). No publica nada para Android.
- No hay otro candidato con APK que siga la decompilación. El sucesor que propone el autor es un fork de RetroArch (`metroidarch-dual-screen`): un emulador, fuera de lo que cubre este catálogo.
- Fuentes abreviadas:
  - **[S]** Raekwon1603/super_metroid-android en `bca0803` (2026-09-08).
  - **[U]** snesrev/sm en `578f90b` (2023-04-17).
  - **[A]** APK de las cuatro releases leídos por rangos. **[I]** issues de GitHub. **[P]** catálogo público de recomplauncher.com. «L…» son líneas.

## Por qué no entra

1. **Abandonado.** El repositorio está archivado y el README empieza con «This project has moved… I'm no longer developing this repo». Manda a un fork de RetroArch con bsnes-hd ([S] `README.md` L3–16).
2. **En Android no juega la decompilación.** Ejecuta el código original de la ROM sobre el núcleo de emulación que snesrev/sm trae para comparar fotograma a fotograma. El autor lo cambió por un fallo de la traducción a C que solo salía en arm64 y dejaba atascado al jugador en una sala ([S] `README.md` L29–41). Es, en la práctica, un emulador de un solo juego, con los fallos propios de ese núcleo (ver «Issues»).
3. **El APK lleva gráficos sacados de una ROM.** El dibujo del traje de la pantalla de equipo (116 tiles con su paleta) está «extracted directly from the real, pre-built "Super Metroid Redux.sfc" ROM», un hack de Super Metroid, y va compilado dentro de la biblioteca nativa ([S] `src/redux_suit_data.h` L4–21; `README.md` L199–206). Con la regla del catálogo, un APK con recursos sacados de una ROM no entra.
4. **Más pegas:** se cierra con la ROM europea en la intro (#3), solo funciona con mando, solo hay versión arm64, va firmado con una clave de depuración y el autor dice que se hizo con ayuda de Claude ([S] `README.md` L102–128).

## Qué pone el jugador

- **ROM «Super Metroid (Japan, USA) (En,Ja)»**, SHA-1 `da957f0d63d14cb441d215462904c4fa8519c613` ([U] `README.md` L9; [S] `README.md` L26–27).
- La europea no vale: el autor confirma que se cierra en la intro con ella ([I] #3, 2026-08-04).

## Preparación

- Al abrir la app pide la ROM con el selector de Android (`OpenDocument`) y la copia como `sm.smc` en `{data}` ([S] `android/app/src/main/java/com/raekwon/supermetroid/SetupActivity.java` L52–70; `src/platform/android/android_impl.c` L50–62).
- También deja allí un `sm.ini` de serie, solo si no existe (`SetupActivity.java` L72–80).
- No acepta ficheros de otras apps (sin VIEW ni SEND).

## Partidas

- `{data}/saves/sm.srm` (SRAM de 8 KiB) y `sm.srm.bak` al guardar ([S] `src/sm_rtl.c` L719–735).
- Los estados rápidos (L1+R1+Start guarda, L1+R1+Select carga) van a `{data}/saves/`, igual que el guardado automático al salir (`save0.sav` y su miniatura) ([S] `README.md` L255–258; `src/second_screen.c` L794–846).
- `{data}` es `Android/data/com.raekwon.supermetroid/files/`: desde el PC por cable sí, desde otra app no (Android 11 o más nuevo).

## Mods

No tiene. El auto-correr de `sm.ini` (`AutoRun`) no hace nada en Android desde que juega sobre el núcleo de emulación ([S] `README.md` L260–266). La gracia del proyecto es la segunda pantalla (mapa, equipo y munición) para consolas de doble pantalla como la AYN Thor.

## Logros

No tiene. Hay un issue que pide RetroAchievements (#5), sin respuesta.

## Ajustes

`sm.ini` en `{data}`: los atajos de estados rápidos y las opciones heredadas de snesrev/sm. Las de la segunda pantalla están en su pestaña «Setup», dentro del juego ([S] `README.md` L208–238).

## Controles

- Solo mando; no hay controles táctiles.
- En la AYN Thor, A y B se cambian para su disposición tipo Nintendo, y L2/R2 cambian de munición ([S] `README.md` L240–257).

## Requisitos

- Android 5.0 o más nuevo, solo de 64 bits (arm64-v8a) ([S] `android/app/build.gradle` L10 y L18).
- Un mando. Para la segunda pantalla, una consola con dos pantallas.

## Issues abiertos que afectan a jugar

- **#3:** pantalla negra y cierre tras la intro; el autor lo reproduce con la ROM europea.
- **#6:** el sonido del disparo rápido sin cargar se queda mudo. Lo reconoce el README y no se va a arreglar ([S] `README.md` L285–290).
- **#1 y #7:** no hay pantalla panorámica.
- El README también describe una pantalla negra al volver desde Cocoon, la interfaz de la Thor ([S] `README.md` L268–284).

## Enlaces

- Repositorio (archivado): <https://github.com/Raekwon1603/super_metroid-android>
- Decompilación original: <https://github.com/snesrev/sm>

## Qué hace ya el launcher y qué falta

- **Nada: no se añade.** Por los motivos de arriba, sobre todo el 3: el APK lleva gráficos sacados de una ROM.
- **Qué haría falta para que entrara:** un port de snesrev/sm mantenido, que juegue con el código decompilado, con controles táctiles y sin recursos sacados de ninguna ROM. Hoy no lo hay en GitHub con APK publicado.
- Si algún día entrara este mismo:
  - `asset` debería cubrir los dos nombres (`app-debug.apk` y `Super.Metroid.Dual.Screen.apk`);
  - como el versionCode siempre es 1, el launcher no sabría distinguir versiones por él: tendría que usar la etiqueta de la release;
  - la ficha iría sin `signature`: aunque no ha cambiado, es una clave de depuración, y se explicaría en `notes`.
