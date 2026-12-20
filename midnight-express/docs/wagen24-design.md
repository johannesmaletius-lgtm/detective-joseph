# Wagen 24 als begehbare 3D-Szene – Entwurf

## Ziel
Wagen 24 von Detective Joseph (Heiligabend, Finale) als frei begehbarer 3D-Raum im Look des Midnight Express:
Schaffnerabteil mit Lautsprecher-Pult, danach die warme Stube vom Schluss. Joseph läuft in der Ich-Perspektive
(WASD + Maus) hindurch. Keine Rätsel, kein Spielstand – nur Raum, Licht, Geschichte in den Dingen.

## Nicht-Ziele
- Die 2D-Rätsel von Wagen 24 werden nicht nachgebaut oder ersetzt.
- Der Speisewagen bleibt unverändert (eigenes Artifact, eigene Dateien).
- Keine Fotos, keine echten Personen; nur Figuren der Geschichte (und keine Namen aus dem echten Leben).

## Aufbau (Maße in m)
1. **Schaffnerabteil** (≈ 7 × 2,9, gewölbte Decke wie der Speisewagen, dunkles Holz, Messing, nächtliches Blau + grüne Schreibtischlampe)
   - Stirnwand: das **Lautsprecher-Pult** (Holz mit Messingrahmen, 3 Reihen Kippschalter = 8 + 8 + 7, roter Knopf, Mikrofon, Trichter darüber)
   - links: Schreibtisch mit grüner Lampe, Dienstbuch, **Lochzange**, Schlüsselbrett, Papierkorb, Fenster mit Vorhang
   - rechts: Garderobe mit **Uniform und Mütze**, Gleisplan, Weichenhebel, **roter Hebel mit Plombe**, Fenster
   - Außen: Schnee, Tunnelnähe, **Kilometertafeln** im Takt (alle 100 m eine Tafel, volle Kilometer mit Zahl)
   - Am Ende links die Tür zur Lok (dunkel, Stirnlampe aus)
2. **Stube** (≈ 5 × 4, Balkendecke, Putz, warmes Licht) hinter der Tür am anderen Ende
   - Tannenbaum mit Kerzen, Strohstern, Orangenscheiben, Zapfen, Schleifen, Geschenke, Schaukelpferd
   - Sessel mit Decke, Lampe mit Stoffschirm, Teppich, Buchregal, ovaler Spiegel, Fenster mit Schnee, Wanduhr (23:47)
   - Spuren der Familie statt Figuren: Hase Hoppel am Boden, Kakao und Plätzchen, Miras Zeichnung

## Licht und Stimmung
- Schaffnerabteil: kühl und still, nur Lampe und Pult-Lämpchen warm.
- Stube: das Gegenteil – Kerzen, Lampe, Wärme; der Übergang an der Tür ist der Höhepunkt des Gangs.
- Gleiche Technik wie der Speisewagen (Bake, Mondfenster, Kerzenflackern, Probes, TAA, Bloom, Grade).

## Technik
- Gleiche Engine; die szenenabhängigen Teile (Fensterliste, Probe-Raum, Begehbereich, Kamerafahrt) wandern in eine
  kleine Szenen-Konfiguration. Auswahl beim Bauen (`-DSCENE_W24`), eigene `web/`-Dateien, eigener Bake.
- Neue Bausteine: Kippschalter, Trichter-Lautsprecher, Mikrofon, Uniform + Mütze, Tannenbaum, Sessel, Schaukelpferd,
  Spiegelrahmen, Gleisplan-Textur, Stuben-Putz, Teppichmuster; Kilometertafeln in `world.h`.
- Begehbar: Gang durch beide Räume, Kollision an Möbeln über einfache Boxen; Kamerafahrt als Einstieg (C = Wechsel).

## Reihenfolge
1. Szenen-Konfiguration aus dem Speisewagen herauslösen (Speisewagen muss danach identisch aussehen).
2. Schaffnerabteil: Hülle, Pult, Möbel, Außenwelt mit Kilometertafeln.
3. Stube und Tür-Übergang.
4. Bake, Licht und Bild feinziehen (mehrere Blickwinkel prüfen), Laufzeit messen.
5. Eigenes Artifact, README, Push.

## Offen / spätere Wünsche
- Figuren (Mira, Martha, Joseph) – siehe Entscheidung unten.
- Letzte Kerze am Baum per Taste anzünden (Flamme pro Kerze ist schon schaltbar).
- Verknüpfung vom Abspann des 2D-Spiels aus (Link auf das Artifact).
