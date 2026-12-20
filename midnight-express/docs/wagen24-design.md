# Wagen 24 als begehbare 3D-Szene – Entwurf

## Ziel
Wagen 24 von Detective Joseph (Heiligabend, Finale) als frei begehbarer 3D-Raum im Look des Midnight Express:
das Schaffnerabteil mit Lautsprecher-Pult, rotem Hebel, Garderobe und Fenstern in die Nacht. Joseph läuft in der
Ich-Perspektive (WASD + Maus) hindurch. Keine Rätsel, kein Spielstand – nur Raum, Licht, Geschichte in den Dingen.
**Nur der Wagen** ist das „echte“, debugbare Stück. Danach kommt ein **animiertes Video** (Bremse ziehen, Wagen
verlassen, bei der Familie aufwachen), das separat entsteht; der Wagen hat dafür nur einen Übergabepunkt.

## Nicht-Ziele
- Keine Stube, keine Figuren im 3D-Teil (das übernimmt das Video).
- Die 2D-Rätsel von Wagen 24 werden nicht nachgebaut oder ersetzt.
- Der Speisewagen bleibt unverändert (eigenes Artifact, eigene Dateien).
- Keine Fotos, keine echten Personen; nur Figuren der Geschichte.

## Aufbau (Maße in m)
Schaffnerabteil, ≈ 9,4 × 2,9, gewölbte Decke wie der Speisewagen, 3 Fensterachsen je Seite, dunkles Holz, Messing,
nächtliches Blau + grüne Schreibtischlampe.
- Stirnwand: das **Lautsprecher-Pult** (Holz mit Messingrahmen, 3 Reihen Kippschalter = 8 + 8 + 7, roter Knopf,
  Mikrofon, Trichter darüber)
- links: Schreibtisch mit grüner Lampe, Dienstbuch, **Lochzange**, Schlüsselbrett, Papierkorb
- rechts: Garderobe mit **Uniform und Mütze**, Gleisplan, Weichenhebel, **roter Hebel mit Plombe** (die „Bremse“)
- Außen: Schnee, Tunnelnähe, **Kilometertafeln** (alle 100 m eine Tafel, volle Kilometer mit Zahl)
- Gegenüber dem Pult die Tür zur Lok (dunkel, Stirnlampe aus)
- **Übergabe ans Video:** am roten Hebel mit E ziehen → Überblendung zu `ende.mp4`, falls vorhanden
  (sonst ruhige Tafel „Hier folgt das Video“).

## Licht und Stimmung
- Kühl und still, nur Schreibtischlampe, Pult-Lämpchen und Hängelampen warm; Mondlicht durch die Fenster.
- Gleiche Technik wie der Speisewagen (Bake, Mondfenster, Kerzenflackern, Probes, TAA, Bloom, Grade).

## Technik
- Gleiche Engine; die szenenabhängigen Teile (Fensterliste, Probe-Raum, Begehbereich, Kamerafahrt) wandern in eine
  kleine Szenen-Konfiguration. Auswahl beim Bauen (`-DSCENE_W24`), eigene `web/`-Dateien, eigener Bake.
- Neue Bausteine: Kippschalter, Trichter-Lautsprecher, Mikrofon, Uniform + Mütze, Schreibtisch, grüne Lampe,
  Gleisplan-Textur, roter Hebel; Kilometertafeln in `world.h`.
- Begehbar: freies Laufen im ganzen Abteil, Kollision an Möbeln über einfache Boxen; Kamerafahrt als Einstieg (C = Wechsel).
- Debuggen: F3 zeigt Auflösung, fps und Position.

## Reihenfolge
1. Szenen-Konfiguration aus dem Speisewagen herauslösen (Speisewagen muss danach identisch aussehen).
2. Schaffnerabteil: Hülle, Pult, Möbel, Außenwelt mit Kilometertafeln.
3. Übergabe ans Video, Debug-Anzeige.
4. Bake, Licht und Bild feinziehen (mehrere Blickwinkel prüfen), Laufzeit messen.
5. Eigenes Artifact, README, Push.

## Offen / spätere Wünsche
- Das Video selbst (entsteht separat; Datei `ende.mp4` neben die Seite legen).
- Verknüpfung vom Abspann des 2D-Spiels aus (Link auf das Artifact).
