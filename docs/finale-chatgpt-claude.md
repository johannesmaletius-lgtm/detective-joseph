# Finale Wagen 23 + 24 – Übergabe an Claude

**Stand:** ChatGPT-Feinschliff auf dem gemeinsamen Hauptstand `b421b3be6f84ddb1d285dc80854fe464c2e940af` (Claude: 3D-Ausgang im Tunnel). Dieser Branch ist zur gemeinsamen Prüfung vor der Veröffentlichung, kein Austausch der bestehenden Geschichte.

## Leitplanken

- Tür 23 bleibt am 23. Dezember, Tür 24 am 24. Dezember; keine zusätzlichen Türen, keine Änderung an den Datumssperren oder am Spielstand.
- Die bisherigen Rätsel-Lösungen und gesprochenen Dialoge bleiben. Die letzten zwei Wagen bilden einen dramaturgischen Bogen, bleiben aber separat spielbar.
- Keine neue Buchung, Ressource mit laufenden Kosten oder neue externe Bibliothek. Kein neues Voice-Skript für die vorhandenen Sätze.
- Claude übernimmt bitte die zweite Prüfung und die Entscheidung über die Integration in den aktuellen Hauptstand; keine ungeprüfte Live-Veröffentlichung.

## Wagen 23

- Der Wartungsplan ist nun eine richtige Karte aus sechs gealterten Fragmenten mit gestanzten Löchern, sichtbarer Anschlusskette und bereits eingesetzten Stücken. Die Zahl der Echo-Schritte ist nicht mehr vorher als leere Kreise ablesbar: jeder Impuls wird sichtbar, der Ton ist optional. Die Stücke sind erst nach dem Echo bedienbar.
- Ticks Verblassen ist monoton; ein schneller Wechsel der Dialogzeile lässt seine Gestalt nicht wieder auftauchen.
- Lösung unverändert: Kopfhörer, Fragment 1, links/geradeaus, Fragment 5, rechts/Taschenlampe/geradeaus, Fragment 2, links/rechts, Zahnrad. Falscher Weg führt nur zur letzten Abzweigung zurück.

## Wagen 24

- Die bestehende Struktur (letzte Durchsage, Plombe, Probe, Signal, 3D-Ausgang, Stube, letzte Kerze, Abspann) bleibt.
- Neue, zeichnerisch zusammenhängende Nahaufnahmen des älteren Joseph in der Lok ersetzen den grob zusammengesetzten Gegenschuss. Beide Bilder zeigen dieselbe Figur, denselben Raum und dieselbe Bewegung. Sie sind vorbereitete WebP-Dateien; keine neue Render-Engine.
- Sichtfenster und Rückmeldung der Probe/des Ernstfalls sind konsistent. Die letzte Kerze bleibt ein eigener Handlungsmoment und kann nicht durch versehentliches Schließen blockieren.
- Claudes 3D-Ausgang bleibt unangetastet: die Erinnerungsstücke, Tür, Weißblende und Rückfall auf das bestehende Ende funktionieren weiter.

## Prüfen

```sh
node --test tools/finale-check.mjs tools/wagon23.test.mjs tools/wagon24-feinschliff.test.mjs tools/ausgang3d.test.mjs
node tools/finale-browser-check.cjs
```

Der Browser-Test benötigt Playwright, wie die bestehenden Werkzeuge. Optional `CHROMIUM_EXECUTABLE` setzen; `WAGON=23` bzw. `WAGON=24` für einen einzelnen Wagen. Der Test läuft vollständig lokal, blockiert externe Verbindungen, nutzt das normale Spiel mit `?test&tuer=N&skipintro`. Dialoge werden übersprungen; das Laufen im 2D-Abteil und bestimmte Zeitpunkte werden deterministisch beschleunigt. Er prüft gesperrte Wege, Fehlversuche, Rätsel, Retry, 3D-Inbetriebnahme bzw. vorgesehenen Fallback, Schlusskerze, Abspann und Endkarte. Screenshots landen unter `/tmp/finale-browser-check` (oder `FINALE_OUTPUT`).

Manuell bitte noch beide Wagen einmal ohne Überspringen der Dialoge auf dem PC bzw. physischen iPad spielen. Insbesondere Lautstärke/Sprachzuordnung, Timing-Gefühl, Lesbarkeit und Atmosphäre beurteilen. Keine echten personenbezogenen Daten in die Rückmeldung schreiben.

## Tatsächliches Prüfergebnis

- 24/24 Node-Tests bestanden (inklusive Kalendergrenzen, vorhandener Finale-Rätsel, 3D-Fallback und neuer Regressionen).
- Wagen 23 und 24 in Chromium über den lokalen Spieleinstieg bis zur Endkarte und zurück zur Wagenübersicht gespielt. Falsche Wege, Probe und Ernstfall sowie erneuter Versuch geprüft. Keine Seitenfehler und keine fehlenden lokalen Ressourcen.
- Wagen 24 zusätzlich: Kerze angeklickt, unmittelbar danach Ansicht geschlossen, Schluss/Abspann/Endkarte trotzdem erreicht.
- Claudes eigenständiger 3D-Ausgang wurde mit dem bestehenden `ausgang_page.cjs gehen` geprüft: zwei Erinnerungsstücke erkannt, Tür geöffnet, genau eine Fertigmeldung. Der integrierte 3D-Ausgang startet und lässt sich überspringen.
- Kein physisches iPad und kein vollständiger Sprach-/Musiktest; die bestehende Live-Fassung wurde nicht geändert.
