---
name: wagen-aufwerten
description: Einen Wagen von Detective Joseph mit dem Animations-Toolkit aufwerten (Lemo-Opuscar, Manim, pixelfx, librosa, Video ShotCraft, Blender MCP, React Three Rapier) – Ideen je Tool sammeln, Johannes wählen lassen (A/B/C), einbauen, auf Ruckeln und Lösbarkeit prüfen, Planung nachtragen. Aufruf /wagen-aufwerten [Wagennummer]. Vorbild ist Wagen 10 (Stand 09.12.2026 in docs/planung.md).
---

# Wagen aufwerten mit dem Animations-Toolkit

Ziel: Der Wagen wird lebendiger und eindrucksvoller – **Rätsel, Klickflächen und Lösungen bleiben gleich**.
Nichts darf eine Lösung verraten (z. B. ein Effekt nur an der richtigen Kerze).

Arbeitsweise mit Johannes: immer nur **eine** Frage, Antworten A/B/C, kurz halten. Keine langen Berichte.

## 0. Vorbereitung

1. `docs/planung.md` ganz lesen (Pflicht laut CLAUDE.md), besonders den Abschnitt
   **„Stand (09.12.2026, Wagen 10 mit animations-toolkit)“** – das ist das Vorbild
   (zweites Beispiel: „Wagen 14 mit animations-toolkit“).
2. Den Wagen kennenlernen: `src/story/wagonN.js` (Kopfkommentar = Rätselkette), `src/story/art/wagonN.js`,
   Szene in `src/scene/<name>.js` (Eintrag `ambience`; welche Szene zu welcher Tür gehört: `src/advent/doors.js`),
   Abschnitt in `docs/geschichte.md`, Bilder in `assets/reference/tuer-NN/`, Musik `assets/music/wagen-NN.mp3`,
   Geräusche in `assets/sfx/` und `src/audio/soundEffects.js`.
3. Wagen einmal im Browser ansehen (`node server.js`, `http://localhost:8150/?test&tuer=N&skipintro`,
   „Ohne Konto spielen“), Hintergrund + jede Nahansicht fotografieren (Scratchpad, deviceScaleFactor 1).
4. Die **Momente** des Wagens auflisten: Betreten, jede Entdeckung, jedes gelöste Rätsel, falsche Eingabe,
   Tunnel, Enthüllung, Endkarte. Hier sitzen die Animationen.

## 1. Was schon da ist (wiederverwenden, nicht neu bauen)

- **pixelfx** liegt unter `src/effects/pixelfx/` (MIT), Brücke `src/effects/pixelLayer.js`,
  Ambience-Art `{ kind: 'pixelfx', fx, x, y, scale, every, options }` in `src/effects/ambience.js`
  (die Szene braucht mindestens einen solchen Eintrag, sonst gibt es `scene.ambience.pixels` nicht).
  Eigene Effekte unter `src/effects/pixelfx/fx/detective/` (`fuse-smoke.js`, `paper-scraps.js`, `drawer-dust.js`).
- **Zwischensequenz im Lemo-Opuscar-Stil:** Vorbilder `src/story/art/wagon10Film.js` (Oscilloscope Math) und
  `src/story/art/wagon14Film.js` (1920s Newsreel) + `playFilm()` im jeweiligen Wagen (Klick überspringt,
  `FILM_CUES` für Geräusche).
- `arrange` in Nahansichten kann `update`, `drawOver`, `onWrong`. Licht flackern: `motion.flickerNow()`.
  `story.card` hat kein `update` – Effekte darauf wie `withPixels()` in `src/story/wagon14.js` über das Kartenalter.
- Kleine Effekte (Flamme, Schein, Dampf, Funken, Staub, Zeiger): `ambience` der Szene.

## 2. Die sieben Tools – was im Spiel geht

Das Spiel ist reines JavaScript auf Canvas, muss auf dem iPad flüssig laufen und hat **keine Build-Kette**.
Alles, was im Spiel läuft, ist kleines Canvas-JS ohne Abhängigkeiten. Andere Tools arbeiten **vorab**
(offline) und liefern Daten oder Bilder.

| Tool | Im Spiel | Typischer Einsatz |
|---|---|---|
| **pixelfx** | ja, direkt | Funken, Rauch, Glitzern, Staub, Wetter, Einschläge, Treffer-/Fehler-Effekte an Rätselmomenten |
| **Lemo-Opuscar** | ja, als Canvas-Code | kurze Zwischensequenz (5–12 s) beim Betreten oder bei der Enthüllung; zuerst einen Stil aus dem Stilindex wählen, der zum Wagen passt, dessen `STYLE.md`-Regeln befolgen |
| **librosa** | nein, vorab | Beats/Onsets/Tonhöhen aus `wagen-NN.mp3` oder Geräuschen → kleine JSON-Datei, damit Licht, Flammen, Glocken o. Ä. im Takt reagieren |
| **Manim** | nein, vorab | Erklär-Animation als Video/Bildfolge, z. B. Lösungsweg für die Lösungskarte oder README; im Spiel nur, wenn als kleines webp-Sprite sinnvoll |
| **Video ShotCraft** | nein, außerhalb | Promo-/Trailer-Clip des Wagens (Remotion) für Social Media, aus Screenshots/Aufnahmen des Spiels |
| **Blender MCP** | nein, vorab | 3D-gerenderte Sprites/Bildfolgen (z. B. schwingende Glocke). **Nur mit verbundenem Rechner von Johannes** – sonst weglassen |
| **React Three Rapier** | nein | Physik in React/three.js – passt nicht ins Spiel (kein React). Höchstens die Idee (z. B. fallende Gegenstände) mit eigener kleiner Physik in Canvas nachbauen |

Repos vor dem Einsatz klonen (in den Scratchpad, nicht ins Repo) und deren `SKILL.md`/README lesen:
`github.com/patch-gg/pixelfx`, `github.com/lemomo-ai/lemo-opuscar`, `github.com/Vincentwei1021/video-shotcraft`.
Python-Tools mit `pip install librosa` bzw. `pip install manim`. Übernommener Code: Lizenz prüfen, Herkunft
oben in die Datei schreiben (wie in `wagon10Film.js`).

## 3. Vorschläge machen und wählen lassen

Für den Wagen **3–5 konkrete Ideen** sammeln, jede an einem Moment aus Schritt 0.4, mit Tool und Aufwand.
Ein Tool, das für diesen Wagen nichts bringt, ehrlich weglassen (nicht jedes Tool muss vorkommen).

Johannes dann **eine** Frage stellen, z. B.:

> Wagen 13 – was soll ich einbauen?
> A) Paket „Stimmung“: … (Tools)
> B) Paket „Höhepunkt“: … (Tools)
> C) Beides

Weitere Fragen nur einzeln und nur, wenn wirklich nötig.

## 4. Einbauen

- Nur so viel ändern wie nötig; vorhandene Architektur nutzen (Szene, `ambience`, `arrange`, `motion`, Audio).
- Kein Effekt darf Klickflächen verdecken, Text unlesbar machen oder eine Lösung andeuten.
- Zwischensequenzen: Klick überspringt, höchstens ~12 s, Geräusche über Cues, Musik ducken wie in Wagen 10.
- Offline-Ergebnisse (JSON, webp) unter `assets/` ablegen, das Skript dazu unter `tools/` (mit kurzem Kopfkommentar).
- Neue Joseph-Sätze: nur Text, in der Planung als „noch nicht vertont“ vermerken.

## 5. Prüfen

1. `node tools/ruckel-check.mjs N` und nach dem Durchspielen `ruckelBericht()` (mit `?test`) – keine neuen
   roten/gelben Stellen (sonst nach `docs/ruckeln.md` beheben: `cachedLayer`, wenig Teilchen, keine Filter).
2. Wagen mit der Lösung aus `src/story/solutions.js` bis zur Endkarte spielen; falsche Eingaben, Esc und
   Tunnel ausprobieren. Browser-Konsole ohne Fehler.
3. Jeden neuen Effekt/Film als Screenshot-Folge selbst ansehen; kurz auf iPad-Größe gegenprüfen.

## 6. Abschließen

1. Kopfkommentar in `src/story/wagonN.js` ergänzen (was animiert ist und womit).
2. In `docs/planung.md` einen Abschnitt **„Stand (Datum, Wagen N mit animations-toolkit)“** wie bei Wagen 10:
   was neu ist, welche Tools, welche nicht und warum, neue Sätze.
3. Commit und push auf den Arbeits-Branch.
4. Johannes in 2–3 Sätzen sagen, was neu ist, und ein, zwei Screenshots schicken.
