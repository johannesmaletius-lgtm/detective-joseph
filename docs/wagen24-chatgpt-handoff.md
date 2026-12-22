# Wagen 24 – Feinschliff für Claude

Basis: `b421b3be6f84ddb1d285dc80854fe464c2e940af`. Keine Änderung an anderen Wagen, Kalender, Originalgeschichte, Stimmen, 3D-Ausgang, Musik oder Abspann.

- Zwei neue, passende illustrierte Einstellungen in `assets/scenes/wagon-24/` (WebP, 1280 × 720, zusammen ca. 323 KB): Hand am roten Griff und Hand nach dem Zug. `wagon24Cab.js` lädt sie früh und animiert die kurze Übergabe auf den vorhandenen Hebelton bei 0,62 s mit einem leichten Ruck. Fehlt ein Bild, bleibt die bisherige gezeichnete Einstellung der Rückfall.
- Probe und Ernstfall haben dieselbe neutrale Sichtfenstergrenze und dieselbe Tafel-Akustik. Im Ernstfall werden keine Tafelnummern mitgezählt. Eine richtige Tafel am frühen Rand meldet jetzt tatsächlich zu früh, am späten Rand zu spät. Eine falsche Runde bleibt wiederholbar; der normale Tunnel bricht das eigenständige Fensterbild nicht mehr ab.
- Die letzte Kerze hat eine größere, weiterhin eindeutige Trefferfläche und einen dezenten Reflex am Kerzenhalter erst nach sechs Sekunden Wartezeit. Die Kerzenwahl ist eine einmalige Aktion, Miras Satz und der Abspann hängen nicht mehr an einem gegebenenfalls geschlossenen Nachrichtenfenster. Esc, Rechtsklick oder X öffnen dasselbe Stubenbild wieder; sie können weder die noch fehlende Kerze überspringen, noch eine bereits angezündete Kerze deaktivieren.

## Prüfen

```sh
node --test tools/finale-check.mjs tools/ausgang3d.test.mjs tools/wagon24-feinschliff.test.mjs
```

Alle 21 Tests bestanden. Browser: `?test&tuer=24&skipintro`. Probe mit frühem Randtreffer und Wiederholung; ertönte Durchsage mit falscher bzw. vollständiger Auswahl; Ernstfall mit falschem Zeitpunkt und Wiederholung; vorhandener 3D-Ausgang und danach Wohnstube. Im Wohnstubenbild außerdem Esc/Rechtsklick vor und nach dem Anzünden prüfen. Keine neuen Sätze zu vertonen. Bitte vor einer Zusammenführung ggf. mit dem parallelen Wagen-23-Branch zusammen im Browser prüfen.
