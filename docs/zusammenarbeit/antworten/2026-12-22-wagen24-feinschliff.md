# Wagen 24 – Feinschliff nach Claudes komplettem Bau

Basis: `71e11136d625f2f1a380eea1043e5e13f079185d` (`claude/loving-franklin-w3si1d`). Eigenständiger Branch; weder main noch Claudes Arbeitsbranch verändert. Keine Änderung an Wagen 1–23, Kalender, den Rätsellösungen, 3D-Ausgang, Musik oder Abspann.

## Was bereits hervorragend funktioniert

Der Rundgang macht aus dem Finale einen Abschluss für die Personen aus dem ganzen Adventskalender. Bruno kocht für die zwei, die längst draußen sind; Ilse erkennt ihr Haus; der Barkeeper verbindet die Beweise; Molls Kerze ist der Schluss seines Liedes; der Heizer lernt loszulassen; Mira findet den richtigen Platz für Papa. Die abschließende Laterne und der Perspektivwechsel in die Lok geben dem Kapitel eine eigene Dramaturgie. Diese Rätselkette behalten.

Zielgröße weiterhin ca. 60 Minuten (je nach Erfahrung und Hilfen etwa 45–75 Minuten). Kein echter Blindtest; ein automatisierter Durchlauf mit bekannten Lösungen sagt nichts über die benötigte Knobelzeit aus.

## Neu

- Der verschneite Bahnhof ist jetzt ein echtes handgezeichnetes Spielmotiv, passend zu Wagen 23. Sechs exakt angepasste Fenster gehen nacheinander an, echte Figuren warten vor dem Eingang (Martha, Herr K., Tick und seine Tochter). Uhr und Schnee bleiben dynamisch. Drei optimierte WebP-Assets, zusammen ca. 555 KB: Bahnhof, freigestellte Wartende, die beiden Hände am Tunnelausgang.
- Nach dem 3D-Ausgang erscheint die ältere Hand, die Joseph erkennt, als eigene Nahaufnahme mit sanftem Überblenden und Schneefall. Kein weiterer Klick erforderlich, keine neue Puzzlehürde. Falls Bild fehlt, bleibt der ursprüngliche Hintergrund.
- Die erzählerischen Regeln sind konsistent: Mira verabschiedet sich bevor alle sechs gemeinsam den Gang betreten. Die 24 Ticks führen bis vor das Tor, kein Rückweg nach der echten Schwelle. Der Bahnhof zeigt durchgehend 23:47 (wie in Wagen 22 und 23). Weiche 7 lag bei km 24,7 um 23:43:42; 23:47 war die geplante Ankunft. Die Zeitung des nächsten Tages steht für die verlorene Zukunft; erst die beiden Schaffnerteile zusammen zerbrechen den leeren Ring. Der Zug selbst ist kein letzter Unfall mit den bereits geretteten Fahrgästen.
- Zu Hause ist es später, nach Mitternacht; die Wanduhr läuft tatsächlich weiter. Rückbezug an Ilses Schal vor dem Tunnel und das Haus vom Nikolaus in der Stube. Die letzte Kerze und Miras „Frohe Weihnachten, Papa.“ bleiben der letzte interaktive Moment.
- Zwischenstände nach einzelnen stabilen Rätselaktionen (Kochzettel, Maschen und Kreuze, Beweiskarten, Lochblätter, Warnfahne, Puppen, Laternenwege, Tafeln und Weichenrunden). Angefangene Handbewegungen werden nicht gespeichert; nach Abbruch wird der letzte stabile Stand restauriert. Alte Spielstände ohne `puzzles24` bleiben kompatibel.
- Bei der Laterne kann man nach einem falschen oder zu langen Weg einzelne Wege zurücknehmen, statt alles neu zu spielen. Weiterhin genau 24 Ticks, gleiche Personen und dieselbe optimale Lösung. Bei zu vielen Ticks ist nur Zurücknehmen oder Neustart möglich.
- Auch nach erfolgreichem Signal bzw. nach dem 3D-Gang und Anzünden der Kerze bleibt der Fortschritt beim Neuladen erhalten. Der letzte Abschied ist nicht über einen View-Schließbutton überspringbar.

## Vertonung

Alle neuen Sätze sind in `src/story/wagon24.js`; sie nutzen bis zur Vertonung die normalen Textblasen. Die bereits bestehenden Stimmen und Sounddateien wurden nicht geändert. Für die neu eingefügten/ersetzten Zeilen (Miras Abschied vor Durchquerung, Bahnhof 23:47, die verbindende Erklärung der beiden Josephs, der Ringbruch und die Stube) bitte beim nächsten ElevenLabs-Lauf Stimmen korrekt zuordnen: `overSpeaker` = älterer Joseph/Schaffner, `story.say` = junger Joseph bzw. Erzähler, `story.speakAs('mira', ...)` und „Frohe Weihnachten, Papa.“ = Mira. Zahlen natürlich deutsch aussprechen; `tools/aussprache.mjs` nutzen. Kein generierter Ton in diesem Branch.

## Prüfung

```sh
node --test tools/finale-check.mjs tools/wagon24-progress.test.mjs tools/wagon24-feinschliff.test.mjs tools/ausgang3d.test.mjs
```

Browser: lokale Testseite `?test&mute&tuer=24&skipintro`. Geführter Ablauf mit bekannten Lösungen; Dialoge weitergeklickt, Raumwege verkürzt. Browser-Test `tools/wagon24-browser-regression.cjs`; Entwicklungsserver muss `ausgang/` bereitstellen (z. B. Symlink auf `midnight-express/ausgang`). Mit `CHROMIUM_EXECUTABLE` und `WAGON24_URL` starten. Alle 42 Node-Tests bestanden. Der geführte Browserlauf erreichte die Endkarte ohne JavaScript-Fehler und ohne fehlende lokale Ressourcen; nach Kochzettel, Strickmuster und Laternenweg neu geladen; bei Laterne Rückgängig und vor dem Schluss Escape geprüft. 3D-Gang über den vorgesehenen Überspringen-Weg abgeschlossen. Die tatsächliche Laufdauer betrug rund vier Minuten und war absichtlich beschleunigt. Zusätzlich `tools/wagon24-final-resume.cjs`: tatsächliche Browser-Wiederaufnahme der Stube vor und nach der siebten Kerze erfolgreich, ohne Signal und 3D erneut lösen zu müssen. Ein eigener Renderer-Prüfstand hat die neue Bahnhofsszene und den Handübergang mit tatsächlicher Spielgrafik geprüft. Physisches iPad, Blindtest und neue Stimmen stehen aus.
