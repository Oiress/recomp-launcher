# Recomp Launcher

Launcher personal para **recompilaciones de juegos de consola a PC** (recomps). Descarga cada recomp desde las releases de GitHub, la prepara con tu propia copia del juego y guarda tus partidas: en tu PC y, si quieres, en un repositorio **privado** de tu GitHub.

> Este launcher **nunca descarga juegos**. Cada recomp necesita tu propia copia (dump) del juego original.

## Qué hace

- **Biblioteca estilo consola**, inspirada en iiSU: carátulas, portada con el arte del juego y un color de acento que cambia con cada juego. Se maneja con ratón, teclado (`←` `→` `Enter` `Esc`) o mando (cruceta, A jugar, B atrás, Y detalles, LB/RB cambiar de sección o, con la ficha de un juego abierta, de pestaña).
- **Instala y actualiza desde GitHub**: elige el fichero de Windows de la última release, comprueba su SHA-256 cuando GitHub lo publica y copia tus partidas antes de actualizar.
- **Entiende `recomplauncher.json`**, el formato abierto de RecompLauncher: preparación con tu dump, qué programa abrir, dónde se guardan las partidas, carpetas útiles y ajustes del juego (se editan desde el panel del juego).
- **Versiones**: lista todas las releases de la recomp con sus novedades y deja instalar cualquiera, más nueva o anterior (copia tus partidas antes).
- **Mods** (recomps con [Modtopia](https://github.com/Dittobyte/modtopia), como Pokopia): encender y apagar, orden de carga, ajustes de cada mod (generales o de tu perfil), permitir el código de un mod, quitar, y un catálogo para instalar y actualizar comprobando el SHA-256 de cada paquete. El código de un mod nunca se permite solo: lo decides tú.
- **Logros** (recomps que los tienen; en Pokopia, con el mod Community Achievements): los que llevas, cuándo los conseguiste, el progreso de los que faltan y cuánta gente tiene cada uno.
- **«Ya lo tengo»**: incorpora una carpeta que ya tenías sin moverla ni borrar nada.
- **Copias de partidas** al cerrar el juego, antes de actualizar y antes de restaurar. Restaurar siempre guarda antes tu estado actual.
- **Nube privada**: crea el repositorio privado `recomp-launcher-data` en tu cuenta. Cada copia se sube como adjunto de una release `saves-<juego>` (no infla el historial de git) y tu biblioteca va en `data/library.json`. Antes de jugar te avisa si hay una partida más reciente de otro PC.
- **Descubrir**: busca en el catálogo público de RecompLauncher o pega la URL de cualquier repositorio de GitHub que encuentres.
- **Se actualiza solo**: al abrir, y luego cada 6 horas, mira si hay una versión nueva del launcher. Si la hay, avisa arriba con sus novedades. La descarga, la comprueba con su SHA-256 y la instala al reiniciar.

## Descargar

1. Descarga `RecompLauncher-<versión>-win-x64.zip` de la [última versión](https://github.com/Oiress/recomp-launcher/releases/latest).
2. Descomprímelo en una carpeta tuya, por ejemplo `D:\Recomp Launcher`. Evita `Archivos de programa`: para actualizarse, el launcher tiene que poder escribir en su carpeta.
3. Abre `Recomp Launcher.exe`.

Funciona en Windows 10 y 11 de 64 bits. El ejecutable no está firmado, así que la primera vez Windows puede avisar con «Windows protegió su PC»: pulsa **Más información → Ejecutar de todas formas**.

Las versiones siguientes llegan solas:

- Al abrir, el launcher avisa arriba si hay una nueva.
- Se instala al reiniciarlo, y tus juegos, partidas y ajustes no se tocan.
- Puedes apagarlo en **Ajustes → Acerca de**.
- Lo nuevo de cada versión está en [CHANGELOG.md](CHANGELOG.md) y en las [releases](https://github.com/Oiress/recomp-launcher/releases).

### Tu cuenta de GitHub

Para la nube y para descargar sin límites hace falta tu cuenta de GitHub, de una de estas dos formas:

- **GitHub CLI** (recomendado): `gh auth login`. El launcher usa esa sesión.
- **Token personal** con permiso `repo`: pégalo en la sección Nube. Se guarda cifrado con el almacén seguro de Windows.

## App para Android

Es una app aparte, para el móvil, la tablet o una consola Android (Retroid, AYN Odin, Anbernic…). Su catálogo solo tiene juegos que publican un APK para Android en GitHub:

- decompilaciones de juegos de consola;
- recompilaciones;
- ports de juegos de PC.

> Tampoco descarga juegos. Los que piden tu copia te dicen en su ficha qué tienes que poner y dónde.

- **Biblioteca**: lo que tienes instalado, con su versión y aviso si hay una nueva.
- **Instala y actualiza desde GitHub.** Elige el APK de la última release que vale para tu móvil, de 64 o de 32 bits. Antes de instalarlo comprueba:
  - que es el fichero que publica GitHub, con su SHA-256;
  - que es el paquete del catálogo;
  - que vale para tu versión de Android y tu procesador;
  - que va firmado con la misma clave que el que ya tienes.

  La instalación la confirmas siempre tú, en el diálogo de Android.
- **Si la firma cambia** (otro autor, o un juego que firma cada versión con una clave distinta), no lo instala encima. Te lo explica y te ofrece desinstalar el que tienes, con el aviso de que podrías perder sus partidas.
- **Ficha de cada juego**:
  - qué pones tú y dónde;
  - dónde guarda las partidas;
  - mods, logros y controles;
  - si va en tu móvil;
  - las novedades de cada versión y los enlaces.
- **Descubrir**: los juegos revisados a fondo y el resto de proyectos con APK del catálogo público de RecompLauncher, agrupados por consola. También puedes pegar el enlace de cualquier repositorio de GitHub que publique un APK.
- **Con el dedo o con mando.** La cruceta mueve, A elige y B vuelve. LB/RB cambian de sección, Y busca y X busca versiones nuevas. En horizontal (consolas Android y tele), la barra pasa a la izquierda.
- **Token de GitHub, opcional.** Sin cuenta, GitHub deja mirar las versiones 60 veces por hora. Con un token tuyo sin ningún permiso, 5000. Se guarda cifrado con la clave del móvil.
- **Se actualiza sola** desde las releases de este repositorio (`RecompLauncher-<versión>-android.apk`), siempre que la firma sea la misma.

Para instalarla:

1. Desde el móvil, descarga `RecompLauncher-<versión>-android.apk` de la [última versión](https://github.com/Oiress/recomp-launcher/releases/latest).
2. Ábrelo. La primera vez, Android te pide permiso para instalar apps desde el navegador o el gestor de archivos.
3. Al instalar el primer juego, la app te pide ese mismo permiso para ella («Instalar apps desconocidas»).

Funciona en Android 8 o superior.

## Desde el código

Requisitos: Windows 10/11 y Node.js 22 o superior.

```powershell
npm install
npm run dev
```

Para crear el ejecutable:

```powershell
npm run dist           # carpeta release\win-unpacked
npm run dist:portable  # un único .exe portable en release\ (avisa de versiones nuevas, pero no se instala solo)
```

Para la app Android hacen falta además el JDK 21 y el SDK de Android. El script los busca en su sitio de siempre.

```powershell
npm run android:dev                 # la interfaz en el navegador, con un móvil imitado (puerto 5174)
npm run android -- install --abrir  # compila la versión de pruebas, la instala en el móvil por USB y la abre
npm run android -- clave            # crea tu clave de firma (una sola vez)
npm run android -- release          # el APK firmado, en release\publish
```

- La versión de pruebas es otra app, «Recomp Launcher (pruebas)», y no pisa la que tengas instalada.
- La clave de firma es tuya:
  - vive en `%USERPROFILE%\.recomp-launcher`, con la contraseña cifrada para tu usuario de Windows;
  - no entra en el repositorio;
  - **guarda una copia**: sin ella, los móviles no aceptan las versiones nuevas.

Para publicar una versión hace falta GitHub CLI con tu sesión iniciada:

1. Sube `version` en `package.json` y escribe su apartado en `CHANGELOG.md`.
2. Haz commit y push.
3. Ejecuta `npm run release`.
   - Compila el zip y, si tienes tu clave de firma, el APK de Android.
   - Crea la release con esas notas.
   - Los launchers la ven al abrir.

## Añadir recomps

- Desde la app: **Descubrir → pega el repositorio** (`github.com/usuario/proyecto`). Lo que añades se guarda en tu biblioteca y, con la nube activada, se sincroniza entre PCs.
- En el catálogo incluido: `catalog/catalog.json`.
  - Va dentro de cada versión del launcher.
  - Al arrancar, la app trae además el más reciente de este repositorio, sin esperar a la siguiente versión y sin necesidad de cuenta de GitHub.
  - Si usas tu propia copia del repositorio, ponla en **Ajustes → Repositorio del launcher**: de ahí salen entonces el catálogo y las versiones nuevas.
- **Cada juego del catálogo se inspecciona a fondo antes de entrar** para traer todo lo que se pueda: mods, logros, ajustes, partidas, preparación y requisitos.
  - Primero, `node scripts/inspect-repo.mjs owner/repo` y la lectura del repositorio.
  - Después, un informe en `catalog/inspecciones/<id>.md`.
  - Los pasos completos están en `CLAUDE.md`.
- El catálogo de la app Android es otro, `catalog/android.json`:
  - se inspecciona con `node scripts/inspect-repo.mjs owner/repo --android`, que lee el APK sin descargarlo entero;
  - sus informes van en `catalog/inspecciones/android/`.

Campos principales de cada entrada:

| campo | para qué |
|---|---|
| `id`, `name`, `repo`, `console` | identidad del juego y repositorio `owner/name` |
| `requires` | qué copia del juego necesitas (se muestra antes de instalar) |
| `asset` | expresión regular para elegir el fichero de Windows si hay varios |
| `exe`, `saves` | programa y carpetas de partidas, solo si la recomp no trae `recomplauncher.json` |
| `art` | `cover`, `hero`, `logo`, `icon` y `accent` (color #rrggbb) |

## Dónde guarda las cosas

| qué | dónde |
|---|---|
| Ajustes, biblioteca y caché | `%APPDATA%\Recomp Launcher` |
| Copias locales de partidas | `%APPDATA%\Recomp Launcher\backups\<juego>` |
| Registros de preparación | `%APPDATA%\Recomp Launcher\logs` |
| Versión nueva del launcher, mientras se instala | `%APPDATA%\Recomp Launcher\updates` (se borra al abrir) |
| Recomps instaladas | la carpeta de recomps (por defecto `D:\Games\Recomps`) |
| Nube | `github.com/<tú>/recomp-launcher-data` (privado) |
| App Android: biblioteca, ajustes y token (cifrado) | dentro de la propia app; se borran al desinstalarla |
| App Android: APK mientras se instala | caché de la app (se borra al instalarse) |

## Desarrollo

- `npm run typecheck`: comprueba tipos del proceso principal y de la interfaz.
- `npm run dev:debug` arranca con depuración remota en el puerto 9222; con la app abierta, `npm run drive -- ss captura.png` hace capturas y `npm run drive -- click "<selector>"` pulsa botones (útil para pruebas).

Estructura: `src/main` (Electron: GitHub, instalación, partidas, nube, mods y logros), `src/preload` (puente seguro), `src/renderer` (React) y `src/shared/types.ts` (tipos comunes). La app Android está en `src/android` (su interfaz, en React) y `android/` (el proyecto nativo, con Capacitor). `src/main/modtopia.ts` y `src/main/achievements.ts` no dependen de Electron: se pueden probar con Node sobre una copia de la carpeta de un juego.

## Créditos

- Formato `recomplauncher.json` y catálogo de descubrimiento: [RecompLauncher](https://recomplauncher.com).
- Mods y su catálogo: [Modtopia](https://github.com/Dittobyte/modtopia) (contrato para launchers en su `docs/HOST.md`).
- Inspiración visual: iiSU.
- Cada recomp pertenece a sus autores; consulta su licencia en su repositorio.
