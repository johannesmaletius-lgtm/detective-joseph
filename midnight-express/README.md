# The Midnight Express

Ein Speisewagen aus dem späten 19. Jahrhundert, nachts durch verschneite Berge – komplett in **reinem C++**,
ohne Bibliotheken, ohne externe Assets. Alles (Geometrie, Texturen, Himmel, Wald, Licht) entsteht aus Code.

- **Kein Fremdcode:** eigene Mathematik (sin/cos/exp/log/pow), eigener Speicher (Arena), eigener Rasterizer.
- **Läuft im Browser:** C++ → WebAssembly (`clang --target=wasm32 -nostdlib -ffreestanding`), dazu eine winzige
  HTML/JS-Hülle, die nur den Framebuffer auf ein Canvas legt und Eingaben weiterreicht.
- **Dieselben Quellen** bauen auch nativ (`-DNATIVE`) – für Standbilder und das Vorberechnen des Lichts.

## Bedienung

| Eingabe | Wirkung |
|---|---|
| Klick | Maus einfangen, umsehen |
| W A S D | durch den Wagen gehen |
| C | zurück zur Kamerafahrt (8 Einstellungen) |
| Leertaste | Pause |
| Touch | ein Finger umsehen, zwei Finger gehen |

## Bauen

```bash
./build.sh            # web/midnight.wasm
./build.sh native     # zusätzlich out/still und out/bake_tool

# Licht vorberechnen (einmalig, ~4 min auf 4 Kernen) und für den Browser verpacken
./out/bake_tool 192 3 4 12 out/bake_final.bin
python3 tools/pack_bake.py out/bake_final.bin web/bake.wasm

# lokal ansehen
cd web && python3 -m http.server 8765
```

Jede Änderung an der Geometrie ändert den Mesh-Hash – dann muss neu gebacken werden
(der Browser bricht sonst mit „bake mismatch“ ab).

Standbild: `./out/still name px py pz tx ty tz fov W H frames [S] [time]`
(Umgebungsvariablen `BAKE`, `FIXEXPO`, `EXPO`, `KA`/`KB`/`KC`, `MOON`).

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/core.h` | Typen, Mathe, Rauschen, Arena, Zufall |
| `src/meshgen.h`, `scene_*.h` | prozeduraler Wagen: Täfelung, Samt, Messing, Tische, Lampen, Requisiten (≈ 345 000 Vertices) |
| `src/materials.h`, `texgen.h`, `gfx.h` | Materialien und prozedurale Texturen (Holzmaserung, Samt, Teppich, Tuch, Parkett, Sternendecke …) |
| `src/bake.h` | BVH, Mehrfach-Bounce-Beleuchtung pro Vertex (warm / Kerze / kühl), AO, Mondsichtbarkeit |
| `src/raster.h`, `render.h` | Visibility-Buffer-Rasterizer, Shading, Reflexions-Probes, Glas, Frost |
| `src/world.h` | Außenwelt pro Fensterstrahl: Tannenwald, Berge, Polarlicht, See, Viadukt, Hütten, Schneefall |
| `src/post.h` | Partikel, volumetrische Lichtschäfte, TAA, Tiefenunschärfe, Bloom, Farbkorrektur, Filmkorn |
| `src/app.h`, `wasm_main.cpp` | Kameras (Kamerafahrt + Freiflug), Schienenschwingen, Export-Schnittstelle |
| `web/index.html` | Hülle: Laden, Canvas, Eingabe, dynamische Auflösung |
| `tools/` | Standbild-Renderer, Bake-Werkzeug, Browser-Test |

## Wie das Licht entsteht

1. **Bake (offline):** Pro Vertex werden direkte Lichter (flächig abgetastet), mehrere Bounces und Ambient Occlusion
   berechnet – getrennt in drei Gruppen: warme Lampen, Kerzen, kühles Himmelslicht. Dazu die dominante
   Lichtrichtung für Normal-Map-Wirkung.
2. **Laufzeit:** Kerzen flackern unabhängig (Gruppe B), der Mond wandert als echtes Fensterlicht durch den Wagen und wird
   von den vorbeiziehenden Bäumen verdeckt. Spiegelungen kommen aus acht Reflexions-Probes entlang des Gangs.
3. **Post:** HDR → TAA → Tiefenunschärfe → Bloom → Farbkorrektur (blaue Schatten, bernsteinfarbene Lichter,
   smaragdgrüne Mitten) → ACES-ähnliches Tone-Mapping → Vignette und Korn.

## Wagen 24 (begehbares Schaffnerabteil)

Dieselbe Engine, anderer Wagen: `-DSCENE_W24` baut statt des Speisewagens das Schaffnerabteil aus Detective Joseph
(`src/scene_w24.h`, Entwurf in `docs/wagen24-design.md`). Nur der Wagen ist 3D – das Video danach entsteht getrennt.

```bash
./build.sh w24                                  # web24/wagen24.wasm + out/still_w24 + out/bake_w24
./out/bake_w24 192 3 4 12 out/w24_final.bin     # Licht vorberechnen (~80 s CPU)
python3 tools/pack_bake.py out/w24_final.bin web24/bake24.wasm
(cd web24 && python3 -m http.server 8766)       # http://localhost:8766
```

- **Steuerung:** wie oben; zusätzlich **E** benutzen, **H** Tipp, **F3** Debug-Feld (Auflösung, fps, Position, Rätsel-Stand,
  Fahrstrecke), **F4** Rätsel zurücksetzen. Ein Fadenkreuz in der Mitte zeigt, worauf man zielt.
- **Rätsel:** wie im 2D-Spiel (`src/story/wagon24.js`), nur im Raum. Benutzen geht **nur im Umkreis von etwa 1 m** (waagerecht
  vom Auge) und wenn man den Gegenstand anschaut – das prüft die Engine (`me_target()`, Ids in `scene_w24.h`, `IN_*`).
  Reihenfolge: Mütze von der Garderobe → am Pult nur die Wagen 4, 5, 7, 12, 21 und 15 (oder 20) einschalten (Kippschalter,
  grüne Lämpchen) → roter Knopf „Durchsage“ → Lochzange vom Schreibtisch → Plombe am roten Hebel durchknipsen → Fahrt:
  am Fenster Kilometertafeln zählen („23“, „24“, dann sieben kleine) und bei 24,7 am Mikrofon „Jetzt!“ rufen
  (±35 m ≈ 1 s Spielraum; zu früh/spät → neue Runde). Erfolg: Entgleisen, Stille, Schnee, Übergabe ans Video.
  Es gibt keinen Ton und keine Figuren; Fahrgäste und Stimmen erscheinen als Untertitel (grün = Lautsprecher).
- **Rätsel-Technik:** Zustand liegt in `index.html` (`P`), die Engine bekommt ihn über `me_set(art, nr, wert)` – 0 Kippschalter,
  1 Lämpchen, 2 ausgeblendete Dinge (1 Mütze, 2 Lochzange, 3 Plombe), 3 Fahrgeschwindigkeit, 4 Fahrstrecke, 5 Schütteln.
  Die Helfer-Instanzen bekommen denselben Zustand im Parameterblock (`g_hp`, 96 Werte). Kilometertafeln: alle 100 m eine
  Tafel (`world.h`), „23“ bei `ti%100==30`, „24“ bei `40`, Ziel 24,7 bei `47`. In der Konsole gibt `__w24` Zugriff zum Testen.
- **Übergabe ans Video:** Nach dem Entgleisen blendet die Seite auf Schwarz, zeigt die Schlusszeilen und spielt `web24/ende.mp4`,
  wenn die Datei da ist; sonst steht dort „Hier folgt das Video“. Esc geht zurück in den Wagen (Rätsel beginnt von vorn).
- **Kollision:** Rechtecke per `addCol(...)` in `scene_w24.h`; Gehgrenzen `g_walkMin/g_walkMax`.
- **Wichtig:** Jede Geometrieänderung braucht einen neuen Bake, sonst meldet die Seite „bake mismatch“.
- **Mehrkern:** Die Seite startet bis zu vier Helfer (`worker24.js`, je eine eigene Instanz derselben wasm). Jeder shadet
  seine 8-Zeilen-Streifen, der Hauptthread setzt sie zusammen und macht Nachbearbeitung und Glas. Ohne Worker läuft alles
  im Hauptthread weiter; das Ergebnis ist bitgleich (`out/par24.mjs`-Vergleich, siehe `tools/`).
- **Auflösung:** in Bewegung passt sie sich an (ca. 22 fps), im Stand rendert die Seite bis 1024×576 scharf. F3 zeigt beides.
