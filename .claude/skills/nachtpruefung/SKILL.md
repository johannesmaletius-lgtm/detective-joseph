---
name: nachtpruefung
description: Nächtliche Endkontrolle eines Wagens von Detective Joseph – den nächsten Wagen aus docs/nachtpruefung.md durchspielen, selbst gezeichnete Nahansichten benoten (Schulnoten, ab 4 neu zeichnen), Logik-, Sprach- und Inhaltsfehler in Geschichte und Rätseln suchen, das meiste selbst beheben und Johannes morgens kurz berichten. Läuft als geplante Aufgabe jede Nacht; von Hand mit /nachtpruefung [Wagennummer].
---

# Nachtprüfung eines Wagens

Johannes schläft, wenn das hier läuft. Niemand beantwortet Rückfragen – alles selbst entscheiden,
offene Fragen gesammelt in den Morgenbericht schreiben.

## 0. Vorbereitung

1. `docs/planung.md` ganz lesen (Pflicht laut CLAUDE.md), dazu `docs/geschichte.md` und `docs/nachtpruefung.md`.
2. `git fetch origin main && git checkout -B nacht-arbeit origin/main` – immer auf dem neuesten `main` arbeiten.
3. **Welcher Wagen:** Argument des Aufrufs, sonst „Nächster Wagen“ in `docs/nachtpruefung.md`.
   Ist er größer als 24: nichts prüfen, im Bericht sagen „Alle Wagen geprüft“, die geplante Aufgabe
   (ID steht in `docs/nachtpruefung.md`) mit `update_trigger` `enabled: false` abschalten (geht das nicht:
   im Bericht bitten, sie in der App zu löschen), fertig.
4. Den Wagen kennenlernen: `src/story/wagonN.js` (Drehbuch, Notizen, Tipps `currentGoal`/`hintFor`),
   Szene aus `src/advent/doors.js`, Zeichnungen `src/story/art/wagonN.js` (+ `common.js`), Lösung in
   `src/story/solutions.js` und README, Eintrag „Tür N“ in der Türen-Tabelle der Planung, Abschnitt in
   `docs/geschichte.md`, Endkarte, Vorschau in `src/story/previews.js`, Bilder in `assets/reference/tuer-NN/`.
   Was weiß die Spielerin an diesem Tag schon (Wagen 1 … N−1), was darf sie noch nicht wissen?

## 1. Durchspielen im Browser

- Server: `node server.js` (Port 8150) im Hintergrund. Playwright ist vorinstalliert
  (`require('playwright')`, `chromium.launch()` ohne Optionen, nichts installieren).
  Skripte und Screenshots in den Scratchpad, nicht ins Repo.
- Adresse: `http://localhost:8150/?test&tuer=N&skipintro`, Fenster 1280×800, deviceScaleFactor 1.
  Bei „Wer spielt?“ **„Ohne Konto spielen“** wählen – nie ein Konto anlegen (sonst zählen Zeiten in der Bestenliste).
- Debug-Ansicht (Taste D/G/T mit `?test`) zeigt Klickflächen und Merker – zum Finden benutzen.
- Den Wagen **zweimal** spielen:
  1. **Wie die Spielerin:** jede Stelle anschauen (Rechtsklick) und benutzen, mit jeder Figur alles
     besprechen, jede Nahansicht öffnen und fotografieren, Tunnel abwarten, Notizbuch und Tipps (H) lesen.
     Dabei notieren: Ist jeder Schritt allein aus dem Spiel erschließbar? Wo hängt man fest?
  2. **Mit der Lösung** aus `solutions.js` von vorn bis zur Endkarte. Falsche Codes, falsche Reihenfolgen,
     Esc mitten im Rätsel und den Tunnel mit offener Nahansicht ausprobieren.
- Browser-Konsole mitschneiden (Fehler, 404, fehlende Stimmen-Dateien).
- **Ruckeln:** vorher `node tools/ruckel-check.mjs N` laufen lassen; nach dem Durchspielen mit der Lösung
  `await page.evaluate(() => ruckelBericht())` auslesen (Ruckel-Melder, nur mit `?test`). Rote/gelbe Stellen
  und Stellen mit „ruckelige Bilder“ > 10 nach `docs/ruckeln.md` beheben (meist: Unbewegtes mit `cachedLayer`
  einmal malen, `opaque: true`), danach erneut messen. Die Bilder/s dieses Rechners (ohne Grafikkarte) sind
  nur ein Vergleichswert – entscheidend sind die Zähler (Weichzeichner, Filter, Flächen, Lesen).
- Das gleiche zum Schluss mit iPad-Größe (`devices['iPad (gen 7)']`, Tippen) kurz gegenprüfen:
  passt jeder Text, sind Klickflächen mit dem Finger treffbar?

## 2. Selbst gezeichnete Bilder benoten

„Selbst gezeichnet“ = alles, was der Code malt (`src/story/art/`, `src/puzzles/`, Schlösser, Papiere,
Effekte) – **nicht** die ChatGPT-Bilder (Hintergründe, Figuren, Fotos, `assets/closeups/*.webp`).
Bei ChatGPT-Bildern nur melden, wenn etwas nicht zum Rätsel passt (dann Frage im Bericht).

1. Jede selbst gezeichnete Ansicht im ungelösten und im gelösten Zustand fotografieren.
2. Benoten lässt **ein frischer Unteragent** (unabhängig, er hat nichts gezeichnet): Screenshots +
   Hintergrundbild des Wagens als Stil-Maßstab. Schulnoten 1–6 nach: passt zum Stil der ChatGPT-Bilder
   (gemalt, warm, Nachtzug um 1920–50), Detail und Materialien, Lesbarkeit von Schrift und Zahlen,
   nichts überlappt oder ist abgeschnitten, erkennt man sofort, was man tun soll. Je Bild Note + ein Satz Grund.
3. **Note 4, 5 oder 6 → neu zeichnen.** Rätsel, Klickflächen und Lösung bleiben gleich (oder Klickflächen
   genau an die neue Zeichnung anpassen). Helfer aus `src/story/art/common.js` nutzen (`paper`,
   `rubberStamp`, `brassPlate`, `woodFrame`, `plank`, `grain`, `cached` …), Aufwendiges mit `cached`
   einmal malen (iPad muss flüssig bleiben). Danach neu fotografieren und **neu benoten lassen**
   (neuer Unteragent, kennt die alte Note nicht). Bis Note 3 oder besser, höchstens drei Anläufe;
   danach im Bericht erwähnen.
4. Das neu gezeichnete Bild mit der Lösung nachspielen.

## 3. Fehler suchen

**Logik (Rätsel):** Ist die Lösung eindeutig? Reicht, was im Spiel steht (und in früheren Wagen/Notizbuch),
ohne zu raten? Stimmen Zahlen und Wörter überall überein (Zeichnung, Notiz, Tipp, Lösungsweg H,
`solutions.js`, README)? Verrät Joseph oder ein Tipp zu früh die Lösung? Kann man sich festspielen
(Gegenstand weg, Merker nicht gesetzt, Tunnel setzt etwas falsch zurück)? Gibt es je Rätsel zwei Tipps?

**Sprache:** Rechtschreibung, Grammatik, Zeichensetzung, deutsche Anführungszeichen „…“, steife oder
unnatürliche Sätze, Sätze, die eine Figur so nie sagen würde (Joseph ist 17, Mira 7, Ilse alt …), zu lange
Zeilen, abgeschnittener Text, englische Reste. Kein Kalender-Begriff im Spiel („Adventskalender“, „Türchen“
nur auf dem Startbildschirm). Gesprochene Sätze: passt der Text noch zur Aufnahme? Dazu
`node tools/voice-lines.mjs` und `node tools/joseph-dialogue-lines.mjs` laufen lassen und schauen, ob für
diesen Wagen ein Satz ohne Stimme gemeldet wird.

**Inhalt (Geschichte):** passt zu `docs/geschichte.md` und den Entscheidungen in `docs/planung.md`
(Herr K. = Kern, Runde 108, Countdown, Ilse = Miras Oma, Weiche 7 braucht zwei Hebel …); keine Widersprüche
zu früheren Wagen; nichts verraten, was erst später herauskommt (z. B. dass Joseph der Schaffner ist);
Endkarte, Vorschau und Notizen passen zum Wagen; Personen tun nichts Unlogisches.

**Inhalt (Rätsel):** passt das Rätsel zum Ort und zur Geschichte? Spielzeit stimmt (unter der Woche
10–15 Min., Wochenende ~25 Min.)? Knifflig, aber fair, keine falsche Fährte?

## 4. Beheben – was selbst, was fragen

Johannes hat festgelegt (Antwort „C: Gemischt“):

| Art | Was tun |
| --- | --- |
| Rechtschreibung, Grammatik, Tippfehler, Formatierung, abgeschnittener Text, Text-Inkonsistenzen (z. B. Lösungsweg nennt andere Zahl als das Spiel) | **selbst beheben → direkt auf `main`** |
| Zeichnungen neu (Note 4–6), Klickflächen, Skriptfehler, Hänger, Darstellungsfehler | **selbst beheben → direkt auf `main`** |
| Änderung an einem Rätsel (Ablauf, Code, Schwierigkeit) oder an der Geschichte (was passiert, wer was weiß) | **nicht auf `main`**: auf Zweig `nachtpruefung/wagen-NN` vorbereiten, pushen, im Bericht als Frage A/B/C |
| Gesprochener Satz müsste anders lauten | nur ändern, wenn der alte Satz falsch ist. Diese Umgebung hat keinen ElevenLabs-Schlüssel: Text auf `main` ändern ist erlaubt, wenn die Stimme dann nicht widerspricht – sonst als Frage in den Bericht („neu vertonen nötig“) |
| ChatGPT-Bild passt nicht | Frage im Bericht, mit fertigem ChatGPT-Befehl |
| Dinge, die die Planung „bewusst so“ nennt (z. B. Türschild Wagen 2) | nicht anfassen, nicht erwähnen |

Vor jedem Push auf `main`: den Wagen noch einmal **komplett mit der Lösung bis zur Endkarte** spielen,
Konsole ohne Fehler, Wagen N−1 und N+1 kurz starten (gemeinsamer Code wie `common.js` kann sie treffen).
Geht etwas nicht: nicht auf `main` pushen, sondern auf den Zweig, und im Bericht sagen.

Commits: kurze deutsche Nachricht im Stil von `git log` („Wagen 3: …“). Push auf `main` = sofort online –
deshalb nur, was sicher funktioniert. Bei abgelehntem Push: `git fetch origin main`, mergen, neu testen, pushen.

## 5. Abschluss

1. `docs/planung.md`: unter „Übergabe für die nächste Session“ oben einen Absatz
   „**Stand (TT.MM.JJJJ, Wagen N Nachtprüfung):** …“ im Stil der vorhandenen (was geprüft, was behoben,
   was offen). Die Zeile „Nächster Schritt“ nur ändern, wenn nötig.
2. `docs/nachtpruefung.md`: Zeile in die Tabelle (Datum, Wagen, Noten, behoben, offen),
   „Nächster Wagen“ um eins erhöhen. Beides committen und auf `main` pushen.
3. **Morgenbericht** = die letzte Nachricht dieser Sitzung (Johannes liest sie morgens in der App).
   Kurz, deutsch, ohne Fachwörter:
   - erste Zeile: **„Wagen N geprüft – nichts zu tun.“** oder **„Wagen N geprüft – X Frage(n) an dich.“**
   - 3–6 Stichpunkte, was verbessert wurde (mit Noten vorher → nachher bei Bildern)
   - dann **nur die erste offene Frage**, mit Antworten A/B/C (Empfehlung zuerst); weitere Fragen nur
     als „Danach noch: …“ in einer Zeile. Bei Rätsel-/Geschichtsänderungen sagen, auf welchem Zweig
     es fertig liegt und dass „A“ = auf `main` übernehmen heißt.
   - nichts verschweigen: was nicht geklappt hat oder nicht prüfbar war (z. B. Stimmen nicht hörbar),
     steht drin.
