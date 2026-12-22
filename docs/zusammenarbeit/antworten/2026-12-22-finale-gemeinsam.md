# Wagen 23 + 24 · letzter gemeinsamer Qualitätscheck

Basis: Wagen 24 `9020b0bd173bc55cc3fb72d996dc9a584856f1df`, Wagen 23 `a29586e749b9d89b881645bc388c974c83d242b4`. Der gemeinsame Stand enthält beide bereits geprüften Feinschliff-Pakete und Claudes aktuelle Änderungen; weder main noch der laufende Claude-Branch werden verändert.

## Urteil vor dem Blindtest

Keine weiteren Pflicht-Rätsel. Die beiden Wagen haben unterschiedliche Schwerpunkte: 23 ist die spielerische, dunkle Reise (Spuren, Rillen, Licht, Steg, Loren, Tor), 24 ist das emotionale Aufräumen mit sechs wiedererkannten Personen und der gemeinsamen Weiche. Sie sind jetzt deutlich länger als die früheren Tage. Ziel bleibt ca. 45 Minuten für 23 und ca. 60 Minuten für 24. Ohne einen unvorbereiteten Spieler lässt sich das nicht als gemessene Zeit bestätigen. Der kritische Punkt ist bei Wagen 23 der längere Block der drei Lichtkammern, bei Wagen 24 die Texteingabe/Zuordnung am Tresen und der Laternenweg; falls Spieler dort hängen, erst einen stufenweisen Hinweis verbessern, nicht automatisch ein neues Rätsel einbauen.

## Nachgeschärft

- Zwei echte Überschneidungen in `wagon23Views.js` und `art/wagon23Views.js` aufgelöst. Die neuen 23-Grafiken, Rückgängig-Funktionen und Zwischenstände bleiben erhalten, ebenso Claudes gemeinsame Animations- und Zeichenhilfen und Touch-Korrektur aus dem späteren 24-Stand.
- Zwischenstände für Wagen 23 und 24 je Spieler getrennt. Alte Speicherstände werden bei Wiederaufnahme übernommen. Wenn jemand an Heiligabend einen früheren Wagen erneut spielt, bleibt sein angefangener Wagen 24 erhalten (und umgekehrt). Ein Neustart löscht nur den gewählten Wagen dieses Spielers. Die Endkarten der beiden langen Wagen nennen die Spielzeit, aber nicht mehr die lokale Zugrunde (sie ist kein Zähler der Erzählung).
- Der Abschluss von 23/24 wird jetzt bereits beim Erreichen der Endkarte festgeschrieben, nicht erst beim Klick, mit dem sie geschlossen wird. Gerade nach einer Stunde darf ein geschlossenes Fenster die gesamte Rätselkette nicht wieder zurücksetzen. Die Ranglistenzeit endet am tatsächlichen Abschluss; spätere Wiederholung bleibt wie bisher ungewertet.
- Der Brief am Tor ist klarer und bleibt vollständig lesbar: „Wer ruft, muss bleiben“ meint Josephs Versprechen und Bindung an diese Fahrt, nicht den Lautsprecherknopf. Die Reisenden erhalten ihre vergessenen Lebensjahre zurück, nicht die Jahre im Ring; sie kommen um 23:47 an. Die geänderte Briefkarte hat ein breiteres Papier, frühere Briefe behalten ihre bisherigen Maße. Der Intro-Satz zu Ticks erklärt, dass die Dunkelheit auf dem Weg gemessen wird, nicht die Zeit zum Knobeln. Kein zusätzlicher Zwangsschritt.

## Wichtigster offener Punkt: Stimmen

`tools/finale-voice-audit.mjs` ist **rein lesend**, ohne API oder Audioerzeugung; `node tools/finale-voice-audit.mjs` liefert die [Kandidatenliste](finale-voice-audit.json). Der alte Sammler `tools/voice-lines.mjs` berücksichtigt nur Dateien namens wagonNN.js: dadurch fallen gerade die neuen Dialoge aus `wagon24Rooms.js` und `wagon24Views.js` sowie Rätselreaktionen aus Wagen 23 heraus. Nicht ungeprüft `voice-generate.mjs alle` verwenden; der Befehl entfernt veraltete Manifest-Einträge und Audio.

Statische Prüfung: **195 fehlende/zu überprüfende wörtliche Textstellen** aus 280 gefundenen Sätzen (einschließlich optionaler Objektreaktionen, etwa 10.700 Zeichen; dynamische Ausdrücke separat). Davon drei bereits vorhandene Durchsage-Sätze, die noch in der älteren Schaffnerstimme statt im jungen Joseph gesprochen werden. Die Stube spricht dagegen bewusst der wiedervereinigte erwachsene Joseph. Miras letzter Satz bleibt ihre eigene Stimme. Die Kandidatenliste ist eine Arbeitsgrundlage für das Vertonen, nicht eine Garantie für vollständige Erfassung dynamischer Varianten. Bei neuen Ziffern Originalschlüssel behalten, deutsche Aussprache über `tools/aussprache.mjs` definieren. Keine Stimme erzeugt oder bestehende Aufnahme verändert.

## Tests

```sh
node --test tools/finale-check.mjs tools/wagon23-progress.test.mjs tools/wagon24-progress.test.mjs tools/wagon24-feinschliff.test.mjs tools/finale-checkpoint-isolation.test.mjs tools/ausgang3d.test.mjs
```

51 Node-Tests bestanden. Der gezielte Browser-Test `tools/wagon24-final-resume.cjs` bestätigt auf dem gemeinsamen Stand die Wiederaufnahme vor und nach der letzten Kerze und das Schließen/Neuladen bei sichtbarer Endkarte: Wagen 24 bleibt geschafft. Beide geführten Chromium-Browserregressionen bestanden auf dem gemeinsamen Stand jeweils bis zur Endkarte: Wagen 23 in 191 Sekunden mit fünf Wiederaufnahmen, Wagen 24 mit drei Wiederaufnahmen, Rückgängig und letzter Kerze; keine JavaScript-Fehler oder fehlenden lokalen Ressourcen. Die neue Briefkarte wurde visuell geprüft (vollständig lesbar), Bahnhof und Handaufnahme ebenfalls. Die Regressionen verwenden bekannte Lösungen und klicken Texte weiter; der 3D-Ausgang in Wagen 24 wurde über seinen regulären Überspringen-Weg beendet. Physisches iPad und echter Blindtest bleiben offen. Nach der Vertonung einmal in Ruhe mit Ton und auf dem Zielgerät durchspielen, vor allem die Tür-23/24-Überleitung, den Lautsprecher, die Stille nach dem 3D-Ausgang und Miras letzten Satz. Live-Merge nur nach Freigabe.
