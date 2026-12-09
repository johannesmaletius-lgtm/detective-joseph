# Ruckeln vermeiden

Das Spiel malt 60-mal pro Sekunde das ganze Bild neu. Ruckeln entsteht, wenn ein Bild länger als
etwa 16 ms braucht. Auf dem iPad und auf schwächeren Laptops passiert das viel früher als auf dem
Entwicklungsrechner. Deshalb fällt es oft erst beim Spielen auf.

## Die üblichen Ursachen

1. **Das Abteil läuft hinter der Nahansicht weiter.** Unter einer Nahansicht liegt das ganze Abteil
   mit Außenwelt, Hintergrund, Figuren und Licht. Das ist der teuerste Teil jedes Bildes.
   *Erledigt (6.12.):* Hinter abgedunkelten Nahansichten (Schleier ab 0,7) und Karten friert das Spiel
   das Abteil ein und malt es nur noch einmal pro Sekunde neu (`drawFrozenWorld` in `src/core/game.js`).
   Deckt ein Bild alles ab, dann `opaque: true` in den Optionen von `story.view('picture', …)`.
   Das Abteil wird dann gar nicht mehr gemalt.
2. **Weichzeichner in jedem Bild** (`ctx.shadowBlur`, `ctx.filter = 'blur(…)'`, `sepia`, `brightness` …).
   Ein Schatten mit Weichzeichner kostet ein Vielfaches einer normalen Fläche.
   → Alles, was sich nicht bewegt, mit `cachedLayer(name, malen)` oder `cached(...)` aus
   `src/story/art/common.js` **einmal** malen. Ändert es sich ab und zu (z. B. Häkchen für gefundene
   Spuren), den Zustand in den Namen schreiben: `cachedLayer(\`w5-found-${found.join(',')}\`, …)`.
3. **Neue Zeichenflächen in jedem Bild** (`document.createElement('canvas')` in einer draw-Funktion).
   → Einmal anlegen und wiederverwenden.
4. **Pixel zurücklesen** (`getImageData`) in jedem Bild. Das hält die Grafikkarte an.
   → Nur einmal beim Laden, Ergebnis merken.
5. **Große Bilder in krummer Größe.** Wird ein Bild in jedem Bild neu skaliert, rechnet der Browser
   jedes Mal um. → Einmal in Bildschirmgröße vorbereiten (wie `drawBackground` in `src/scene/scene.js`).

## Prüfen, bevor es ruckelt

- **`node tools/ruckel-check.mjs`**: öffnet jeden Wagen im Browser, benutzt jede Klickfläche einmal und
  zählt pro Bild Weichzeichner, Filter, neue Zeichenflächen, Pixel-Lesen, Bildfläche und Zeichenbefehle.
  Ergebnis mit Ampel in `docs/ruckel-check.md`. Mit `5 --genau` zeigt es zusätzlich, welcher Teil des
  Abteils wie viel Zeit kostet. Grenze: Was erst nach einem gelösten Rätsel aufgeht (z. B. Abteil von
  Herrn K.), erreicht das Werkzeug nicht. Dafür gibt es den Ruckel-Melder.
- **Ruckel-Melder im Spiel** (nur mit `?test`): misst auf dem echten Gerät. Läuft eine Stelle unter
  40 Bildern pro Sekunde, erscheint oben links ein rotes Schild mit der Stelle. `ruckelBericht()` in der
  Browser-Konsole listet alle Stellen, die langsamsten zuerst. Das gilt auch beim Testen auf dem iPad.
- **Nachtprüfung**: liest nach dem Durchspielen mit der Lösung `ruckelBericht()` aus und meldet langsame
  Stellen (siehe `.claude/skills/nachtpruefung/SKILL.md`).
- **Neue Zeichnungen**: nach dem Bauen einer Nahansicht `node tools/ruckel-check.mjs N` laufen lassen.

## Stand 9.12. (Wagen 10 und allgemein)

- Deckt eine Nahansicht alles ab (`opaque`, z. B. die Zwischensequenz in Wagen 10), malt das Spiel das Abteil gar nicht mehr – vorher wurde es trotzdem einmal pro Sekunde eingefroren neu gemalt (Hänger im Sekundentakt).
- Hinter sehr dunklem Schleier (ab 0,85, z. B. Sicherungskasten, Ordnen-Ansichten) wird das eingefrorene Abteil nur noch neu gemalt, wenn sich das Licht ändert. Die Fläche dafür wird wiederverwendet statt jedes Mal neu angelegt.
- Wagen 10 bereitet beim Laden (Bildschirm noch schwarz) Sicherungskasten, Sicherungen, beide Regal-Bilder, den leeren Kasten und das Tonbandgerät-Foto vor und lässt jeden pixelfx-Effekt einmal unsichtbar laufen. Vorher hakte das erste Öffnen (~100 ms).
- pixelfx-Effekte (`src/effects/pixelLayer.js`) nehmen ihre Zeichenflächen aus einem Vorrat statt neue anzulegen.
