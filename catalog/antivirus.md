# Avisos de antivirus

Recomps que algún antivirus ha marcado, con las pruebas de cada una. El launcher avisa de ellas, pero no las
quita: instalarlas o no lo decide quien juega. La regla está en `CLAUDE.md` («Límites que no se cruzan»,
«Antivirus»).

## Qué hace el launcher

- Cada aviso va en la lista `antivirus` de `catalog/catalog.json`: el repositorio, el nombre, el motivo en una o
  dos frases, el enlace a la prueba y la fecha.
  - La lista viaja con el catálogo. Un aviso nuevo llega a los launchers al abrir, sin esperar a otra versión.
  - Las versiones hasta la 0.4.0 no la leen.
- Vale para las recomps del catálogo curado, para las de Descubrir y para las que añades tú.
- Dónde se ve:
  - en la biblioteca, una marca en la carátula y el aviso en la portada del juego;
  - en su ficha, encima de las pestañas, y en la de big picture, arriba de cada pestaña;
  - en Descubrir, la marca en la carátula y «Antivirus» debajo;
  - al añadir un repositorio, en la vista previa;
  - antes de instalar: el launcher pregunta, y el botón dice «Instalar igualmente». Al actualizar no pregunta,
    porque el aviso ya está a la vista;
  - si el aviso le llega a un juego que ya tienes instalado, te lo cuenta una vez al abrir, y otra si el aviso
    cambia de fecha. Si lo instalaste aceptando el aviso, no te lo vuelve a contar.
- «Ver el aviso» abre la prueba en el navegador.

## Cómo se decide

- Las pruebas salen de dos sitios:
  - los issues y pull requests de cada repositorio;
  - el apartado «Antivirus» del informe de `scripts/inspect-repo.mjs`, que trae el enlace de VirusTotal del
    fichero y los issues que hablan de virus o antivirus.
- Cuenta cualquier antivirus que marque un fichero de la release, aunque el proyecto diga que es un falso
  positivo. Si lo dice, el aviso también lo cuenta.
- VirusTotal se mira por el SHA-256 que publica GitHub: se abre la página del fichero, sin subirlo ni
  descargarlo. Los avisos del 2026-12-09 no lo miraron directamente; los del 2026-12-10, sí.
- Para comprobarlo, nunca se descarga, se instala ni se ejecuta el fichero marcado.
- Un aviso solo se quita si lo decide el usuario.

## Avisos del 2026-12-09

### Skate 3 · Skate 3 Recomp (`mchughalex/skate3recomp`), en el catálogo

- VirusTotal marcó `Skate3Recomp-Windows.zip` de la v2.0.2 en 24 de 75 antivirus, como troyano. Lo avisó
  RecompLauncher en el issue #213.
- El autor contestó el 2 de diciembre: en la v2.1.0 quitó lo que, según él, disparaba los antivirus (el
  programa se cambiaba su propio icono en el disco), y Microsoft Defender da limpios sus programas nuevos.
  RecompLauncher cerró el issue el 8 de diciembre.
- Antes hubo otros issues sobre antivirus:
  - Windows Defender marcaba el exe de la v1.0.2 (#18);
  - «Trojan» (#160);
  - Smart App Control bloquea `rexruntime.dll` de la v2.0.0 y la v2.0.2 (#181, abierto).
- La v2.1.0 no se ha comprobado aquí en VirusTotal.

### Donkey Kong Bananza · DKB PC Recomp (`Lucas-blip-png/dkb-pc-recomp`), en el catálogo

- Windows Defender marcó `DKB-Setup.exe` de la v0.5.7 como `Trojan:Win32/Wacatac.H!ml` y lo puso en
  cuarentena. Lo cuenta el PR #651, que lo da por un falso positivo.
- Antes, el issue #355 avisaba de un virus en la 0.4.0: Windows no dejaba descargarla.

### Sonic Unleashed · Unleashed Recompiled (`hedge-dev/UnleashedRecomp`), en el catálogo

- Windows Defender detectaba el zip de la v1.0.2 como `Trojan:Script/Wacatac.B!ml` (#1166).
- En los primeros días ya hubo avisos de troyano (#552 y #761), y SmartScreen no dejaba abrirlo (#1378).
- Versión actual: v1.0.3. GitHub no publica su SHA-256, así que no hay enlace directo a VirusTotal.

### Mario Kart World · MKW Recomp (`adriadam10/mkw-recomp`), en el catálogo

- Surfshark Antivirus puso el instalador en cuarentena a mitad de la instalación, en la v0.1.11 y en la v0.1.13
  (`Drop.Win64.ScoreExpDrop`). En VirusTotal lo marcó 1 de 70. Issue #541.

### Zelda: Tears of the Kingdom · TotK Recomp (`valentderah/totk-pc-recomp`), en el catálogo

- Bitdefender puso en cuarentena el `totk.exe` que el instalador compila, al actualizar de la 0.3.12 a la 0.4.0
  (#1122).
- Smart App Control bloqueaba `hostcheck.exe`, del instalador (#875).

### Pokémon SoulSilver · SoulSilver Recomp (`ClickingMaster/ssrecomp`), solo en Descubrir

- VirusTotal marcó `ssrecomp-setup-windows-x86_64.exe` de la v0.4.2 en 4 de 75 antivirus; Symantec lo da como
  `Trojan.Gen.9`. Lo avisó RecompLauncher en el issue #16, abierto.
- No está en el catálogo curado: el proyecto está terminado (RecompLauncher lo marca «ended»).

## Avisos del 2026-12-10

Revisados al añadir siete juegos al catálogo de PC. Cuatro salen limpios en VirusTotal y sin issues de antivirus:
2 Ship 2 Harkinian, Banjo: Recompiled, Sonic CD y Snap64 Recomp. Banjo tiene una web falsa, banjorecomp.com, que
reparte malware: el launcher solo descarga de su GitHub, y nada enlaza a esa web (ver su informe).

### Zelda: Ocarina of Time · Ship of Harkinian (`HarbourMasters/Shipwright`), en el catálogo

- En 2022, un antivirus (el issue no dice cuál) marcó `OTRGui.exe` como `Gen:Variant.Lazy.257289` (#1861). El
  equipo lo dio por un falso positivo. Esa herramienta ya no viene: ahora el juego saca él mismo sus recursos.
- Su guía de instalación (shipofharkinian.com/setup-guide/windows) avisa de falsos positivos de SmartScreen y
  del antivirus.
- En VirusTotal, `SoH-Dewey-Charlie-Win64.zip` de la 9.3.2 sale limpio.

### Super Mario 64 · sm64coopdx (`coop-deluxe/sm64coopdx`), en el catálogo

- Windows Defender marcaba como virus el parcheador de la 0.2.3 (2024), y Windows 11 no dejaba descomprimirlo
  (#71). Un colaborador cuenta que Defender ya lo marcaba antes sin motivo y que se lo mandó a Microsoft.
- En 2025, VirusBarrier marcó la versión para Mac con ARM; otro antivirus, no (#993).
- En VirusTotal, `sm64coopdx_Windows.zip` de la v1.5.1 sale limpio.

### Sonic the Hedgehog 1 y 2 · RSDKv4 Decompilation (`RSDKModding/RSDKv4-Decompilation`), en el catálogo

- En VirusTotal, 1 de 67 antivirus marca `v4-windows-x64.zip` de la 1.3.3: Bkav Pro, como
  `W32.Malware.C05A20A5` (análisis del 2026-11-16). [Ver el análisis](https://www.virustotal.com/gui/file/e491bb9556b48bdb1fd656801a5bd7ce19dc0b7a31693bff754f619a9a8fa814/detection).
- El repositorio no tiene issues que hablen de virus ni de antivirus.
- El zip no se ha descargado para comprobarlo.
