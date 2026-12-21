# 3D-Ausgang aus Wagen 24 – Entwurf (21.12.2026)

Kurzer Entwurf, von Johannes am 21.12. per Gespräch freigegeben (A: Finale zuerst nach `main`, 3D-Ausgang danach).

## Worum es geht
Nach dem Entgleisen in Wagen 24 soll Joseph durch den **zerstörten Wagen in 3D** zur Tür gehen. Überall liegen
Erinnerungsstücke aus dem Spiel. Die Tür öffnet sich, Licht kommt herein, dann läuft das vorhandene Ende weiter
(„Stille. Schnee.“ → Stube → Abspann). Ziel: das Ende bekommt einen ruhigen, schönen Übergang und der 3D-Wagen
einen Platz im Spiel – ohne dass etwas halb fertig bleibt.

## Ablauf im Spiel
```
2D-Rätsel Wagen 24 (unverändert) → Hebel/Entgleisen (weißer Blitz)
  → [NEU] 3D-Ausgang: Zug steht im Tunnel, draußen brennt es; Notlicht, Scherben, Trümmer; Gang bis zur Tür; Tür geht auf, Licht → weiß
  → „Stille. Schnee.“ → Stube → Abspann (unverändert)
```
Einhängepunkt: `finale()` in `src/story/wagon24.js`, direkt vor „Stille.“

## Ziele
- Ruhiger Gang von etwa einer halben Minute (9,4 m bei 0,9 m/s, dazu Schauen), ohne Rätsel und ohne Anklicken.
- Erinnerungsstücke links und rechts: Hoppel (Stoffhase), Miras Zeichnung und Kelle, Molls Spieldose, Ticks Zahnrad,
  Familienfoto (Glas gesprungen), Ilses weißer Schal, Kopfhörer. Schaut man eines länger an, erscheint eine kurze
  Zeile ohne Ton („Hoppel. Sie hat ihn nicht mitgenommen.“) – nichts Neues zum Vertonen.
- Läuft auf PC und iPad flüssig; Sicherung gegen Ausfall.

## Nicht-Ziele / Anti-Ziele
- Keine 3D-Rätsel in der Spiel-Fassung (Mütze, Pult, Kilometertafeln bleiben im eigenständigen Bonus `midnight-express/web24`).
- Kein Ton, keine Figuren, kein Spielstand im 3D-Teil.
- Das 2D-Spiel darf nie hängen bleiben, nur weil die 3D-Szene nicht startet.

## Entscheidungen (meine Wahl, begründet)
1. **Eigene Szene, gleiche Engine:** neuer Build `-DSCENE_AUSGANG` (`midnight-express/src/scene_ausgang.h`), baut auf der
   Hülle von Wagen 24 auf (`buildShellW24`) und ersetzt die Einrichtung durch die zerstörte Fassung. Eigener Ordner
   `midnight-express/ausgang/` mit eigenem Bake (Geometrie ändert den Mesh-Hash; ohne Bake meldet die Seite „bake mismatch“).
   Verworfen: Laufzeit-Schalter in der Wagen-24-Szene (der Bake gälte dann für beide, der Bonus würde angefasst).
2. **Einbindung als Overlay:** `<iframe>` über dem Spiel (gleiche Herkunft auf GitHub Pages), Nachrichten per `postMessage`
   (`ausgang:bereit`, `ausgang:fertig`, `ausgang:fehler`). Verworfen: Wasm im Spiel-Canvas (greift tief in die Engine ein),
   eigene Seite mit Weiterleitung (verliert den Spielzustand).
3. **Vorladen:** Der iframe wird beim Betreten von Wagen 24 unsichtbar geladen, damit er beim Entgleisen sofort bereit ist.
4. **Sicherungen:** Nach 12 s ohne „bereit“ → altes Ende. Meldet die Seite „fehler“ oder fehlt WebAssembly → altes Ende.
   Fällt die Bildrate dauerhaft unter ~12 fps, senkt die Seite die Auflösung (vorhanden) und zeigt ein „Weiter“-Feld.
   Esc oder „Überspringen“ springt immer zum Ende. Rechtsklick im Spiel überspringt wie bisher.
5. **Steuerung:** Nur gehen (W/↑ oder halten) und nach links/rechts schauen (Neigen stark begrenzt). Auf Touch: ein Finger
   zum Schauen, Daumen halten zum Gehen. Gehweg ist ein Schlauch bis zur Tür (Kollision wie `addCol`).
6. **Tür:** etwa 1,5 m davor öffnet sie sich selbst (Flügel schwingt auf, helles Licht dahinter), Kamera geht weiter, Weißblende,
   dann `ausgang:fertig`.
7. **Auslieferung:** `tools/build-web.mjs` kopiert `midnight-express/ausgang/` in die Web-Fassung; kein Server nötig.

## Prüfung (vor `main`)
- Headless-Lauf in Chromium: Szene lädt, Gang bis zur Tür, Tür öffnet, Nachricht „fertig“ kommt, keine Konsolenfehler.
- Bilder der Szene (Standbilder) werden angesehen und benotet; Note 4 oder schlechter → neu.
- Spiel-Test: Wagen 24 mit der Lösung bis zur Endkarte, einmal mit 3D, einmal mit erzwungenem Ausfall (altes Ende).
- `node tools/ruckel-check.mjs` und `node tools/finale-check.mjs` grün; Datenschutz-Blick auf alle neuen Texte.

## Offen (Builder entscheidet, vermerkt in der Übergabe)
- Genaue Aufstellung der Erinnerungsstücke und der Zerstörungsgrad (nur so viel, dass der Wagen „kaputt“ wirkt und der Gang frei bleibt).
- Ob die Tür-Weißblende in der Seite oder im Spiel passiert (Standard: in der Seite, das Spiel setzt mit Weiß fort).
