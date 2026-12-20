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
