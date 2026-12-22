# Detective Joseph – Rätselvergleich für Wagen 23 und 24

**Status: Designvorschlag zur gemeinsamen Prüfung mit Claude, keine Implementierung.** 
Stand: 22.12.2026. Grundlage: `main` bei `b421b3be6f84ddb1d285dc80854fe464c2e940af`, zusätzlich die bereits getestete [ChatGPT-Feinschliff-Variante](https://github.com/johannesmaletius-lgtm/detective-joseph/tree/codex/finale-23-24-claude-review) und `docs/planung.md`, `docs/geschichte.md`.

**Aktualisierte Nutzervorgabe (22.12.):** Wagen 23 ca. 45 Minuten, Wagen 24 ca. 60 Minuten, 30–90 Minuten je nach Rätselerfahrung. Maßgeblich für den Umfang ist jetzt der [ausführliche 18-Stationen-Plan](finale-raetselumfang-45-60.md). Die sechs Ideen unten bleiben als Vergleich und grundlegende Mechaniken erhalten; die ursprüngliche kurze Variante ist nicht mehr das Laufzeitziel.

## Ziel und Empfehlung

Die letzten beiden Türen sollen sich wie ein richtiges Point-and-Click-Adventure anfühlen: planen, beobachten, Schlussfolgerungen ziehen, etwas manipulieren, gemeinsam handeln. Nicht sechs weitere isolierte Minigames einbauen. Bestehende Rätsel gezielt vertiefen und besonders den letzten Kriminalfall der Spielerin überlassen.

**Grundlage: vier wesentliche Aufwertungen (P1–P4), zwei kleinere Vertiefungen (P5–P6).** Mit der späteren Laufzeitvorgabe werden diese zu acht bzw. zehn verzahnten, substanziellen Rätselstationen ausgebaut (siehe verlinkten Umfangsplan). Die folgenden Lösungen sind Entwürfe, deren Eindeutigkeit vor dem Einbau spielgetestet werden muss.

| Priorität | Wagen | Entwurf | Wirkung | Aufwand (relativ) |
| --- | --- | --- | --- | --- |
| P1 | 23 | Karte aus zwei Runden | Zeitschleife als Erkenntnis, Navigation | mittel |
| P2 | 23 | Ticks Zahnrad: Mechanik öffnen | Taktile, visuelle Belohnung | klein–mittel |
| P3 | 24 | Der letzte Kriminalfall | Echter Detektiv-Aha-Moment, Rückbezüge | mittel |
| P4 | 24 | Zwei Josephs, zwei Perspektiven | Höhepunkt wird gemeinsam erspielt | mittel |
| P5 | 24 | Die wirklich leeren Wagen | Deduktion statt Erinnerungsabfrage | klein |
| P6 | 23 | Spuren der Rückkehr | Emotionaler Beleg für die Auflösung | klein |

## Wagen 23 – „Der Weg nach draußen“

**Aktueller Stand:** Kopfhörer gegen Ruf, Wartungsplan mit sechs Kartenfragmenten und drei Echo-Gruppen, sechs Abzweigungen, Kreide/Laternen/Taschenlampe, Zahnrad am Gittertor; Tick geht hinaus, altert, Bahnhofsuhr 23:47, Brief. Der Review-Branch verbessert den Kartenlook, die sichtbaren Echos und das monotone Verblassen von Tick. Diese Stärken behalten.

### P1 – Die Karte aus zwei Runden (Pflicht, Ausbau des Wartungsplans)

**Ziel:** Nicht lediglich die passenden Zahlen auswählen. Verstehen, warum der scheinbar identische Gang keinen Ausgang hat.

- Zwei gealterte Folien/Planteile zeigen dieselben Fixpunkte Lok, Brücke, Rad, Turm; auf einer liegt eine wiederholte Passage, die zweite enthält die Kreidezeichen und markiert die reale Verbindung. Diese Überlagerung macht die vorhandenen Fragmente verständlich, statt einen neuen Tunnel oder eine neue Storyregel zu erfinden.
- In einer kleinen Nahansicht die zweite Folie durch Schieben oder Antippen auf zwei eindeutig erkennbare Passmarken setzen. Die drei echten Anschlusszeichen werden sichtbar. Der Spieler kann jederzeit die Folie wegnehmen.
- Die Echos bleiben zusätzliche Beweise: sichtbare Pulssymbole und Löcher im Plan. Die vorhandene Lösung aus `finalePuzzles.js` bleibt **Fragment-IDs 1 → 5 → 2 (nullbasiert), Echo 2–3–3**; Route links, geradeaus, rechts, geradeaus, links, rechts. Kein zweiter kompletter Kartenkampf.
- Die Karte erlaubt die nächste richtige Strecke zu folgern. Kreidezeichen und Lampenabstände im Gang bestätigen sie. Nach jeder richtigen Etappe leuchtet der entsprechende Abschnitt; bei einem Irrweg zurück zur letzten Abzweigung, nicht zum Anfang.
- Warum sind zwei Pläne da? Der andere Joseph hat dasselbe Gebiet in unterschiedlichen Runden aufgezeichnet. Nur bekannte Fixpunkte bleiben zuverlässig. Der Plan ist eine Hilfe des älteren Ichs, keine beliebige neue Superkraft.
- Hinweise auf H: (1) gemeinsame Fixpunkte suchen, (2) Folien dort deckungsgleich machen, (3) sichtbare Echo-Punkte und Anschlusszeichen vergleichen. Kein Tonzwang, keine winzigen Hotspots.
- Abnahme: erstmals spielende Person kann die gewählte Route begründen; falsche Folienposition/Fragmente werden reversibel verworfen; Fortschritt bleibt bestehen; dieselbe Weglösung und alle bisherigen Gates bleiben gültig.

### P2 – Ticks letztes Zahnrad (Pflicht, ersetzt simples Einsetzen)

**Story:** Das Geschenk aus Wagen 11 wird gebraucht. Nahansicht eines fiktiven, alten Torverschlusses; kein reales Eisenbahnsystem.

- Zahnrad einsetzen. Drei kreisförmige Scheiben mit den bereits eingeführten Zeichen Laterne links, Tunnel, Laterne rechts, Turm drehen sich. Drei fest eingravierte Zielfenster geben die Sollzeichen vor; die mechanische Kopplung wird mittels Pfeilen und kurzen Animationen gezeigt.
- Konkreter Prototyp: Vier Positionen pro Scheibe; Ring A bewegt A und B um einen Schritt, Ring B bewegt B und C, Ring C nur C. Ausgangsposition (0,0,0), Soll (1,2,0). Beispiel-Lösung A einmal, B einmal, C dreimal; Reihenfolge egal, also akzeptiere alle Wege zum Ziel, nicht nur diese Klickfolge. Auf der Oberfläche nur Zeichen, keine Ziffern nötig. Rückdrehen oder Zurücksetzen möglich.
- Sofortige sichtbare Rückmeldung: eingerastete Markierung, kurzes Klicken; bei korrekten Ausrichtungen lösen sich die drei fiktiven Riegel und das Gitter öffnet sich.
- Kurzer erfolgreicher Abschluss, dann **Ticks Abschied ohne weitere Pflichtaufgabe**. Seine Alterungs-/Schnee-Sequenz und Dialoge sind der emotionale Höhepunkt.
- Abnahme: eindeutiger Zielzustand; normale Reihenfolge Zahnrad → Mechanik → Tor, kein Softlock ohne Zahnrad oder nach Abbruch, Schließen und Wiederöffnen.

### P6 – Spuren der Rückkehr (kleine optionale Vertiefung)

Am Gittertor sieht man vor der Öffnung durch eine Glasscheibe drei Spuren im Schnee mit unterschiedlichem Schuhprofil. Eine Nahaufnahme erlaubt, den Verlauf der Spuren mit bekannten Gegenständen zu vergleichen; nach Ticks Abschied kommt seine Spur hinzu. Zeigt lediglich, dass die Spuren *vom Zug zum Bahnhof* statt zurück führen. Die definitive Bestätigung bleibt das beobachtete Altern Ticks und die Uhr 23:47, nicht eine unplausible Behauptung über Fußabdrücke. Optional ins Notizbuch übernehmen; **keine Aufgabe, die den Abschied unterbricht, keine neue namensbezogene Spur nötig**.

**Ablauf 23:** Ruf/Kopfhörer → Planüberlagerung + Echo/Navigation → Zahnradmechanik → Tick/Schnee/Brief. P6 atmosphärisch integriert. Neues Ziel: rund 45 Minuten mit den acht Stationen im Umfangsplan, kein erzwungenes Warten; mit unbekanntem Tester messen.

## Wagen 24 – „Der letzte Fall“

**Aktueller Stand:** Mütze, Lautsprecheranlage mit 24 Schaltern (4, 5, 7, 12, 21 und Mira in 15 oder 20), Ruf/Abschiedsfilm, Plombe, Probe bei dritter kleiner Tafel nach 23, echter Signalzeitpunkt 24,7, Lok-Cutaway, 3D-Ausgang, letzte Kerze und Abspann. Der Review-Branch verbessert Signalfeedback, Sichtbarkeit, Kabinenillustrationen und Kerzen-Robustheit. Alle drei Verbesserungen übernehmen, wenn kompatibel. Claudes 3D-Ausgang bleibt.

### P3 – Der letzte Kriminalfall (höchste Story-Priorität)

Vor dem Ruf liegt die bekannte Detektivakte auf dem Tisch. Spielerin betrachtet die vorhandenen Beweise in beliebiger Reihenfolge und ordnet sie drei Schlussfolgerungen zu; nicht einfach Multiple Choice mit einer offensichtlich richtigen Antwort. Ein Hinweis oder Bildausschnitt ist vergrößerbar, bereits erkannte Hinweise bleiben sichtbar. Freie Klick-Zuordnung statt Drag-only.

| Frage | Beweis A | Beweis B | Schluss |
| --- | --- | --- | --- |
| Wer ist der andere Joseph? | Familienfoto (13) | Miras Karte „Für Papa“ (20), ergänzt durch Enthüllung (22) | Das ältere Ich des Schaffners |
| Was geschah mit den Fahrgästen? | Liste mit Abgehakten (17) | Beobachtetes Altern Ticks und Bahnhofsuhr aus 23 | Der Tunnel führt aus der Schleife, die Rettungen hielten sie fest |
| Weshalb kann Joseph nicht einfach folgen? | Brief „Wer ruft, muss bleiben“ (23) | Vermerk über zwei Hebel (18) | Der Rufende bleibt zurück und beide müssen zusammen handeln |

- Jede der drei Gruppen enthält zwei passende Beweis-Karten (bzw. eingebettete kurze Erinnerung als Unterstützung). Spielerin wählt Belege und dann die zugehörige Aussage. Andere glaubwürdige Kombinationen akzeptieren, wenn sie die gleiche Aussage wirklich belegen. Beweise sind keine verbrauchbaren Inventarobjekte; bereits erlangte Akte permanent.
- Beispiele für falsche Schlussfolgerungen: „Der Schaffner entführt sie“, „Der Lok-Schlüssel reicht alleine“. Rückmeldung verweist auf widersprechenden Hinweis (z. B. Ticks beobachtete Ankunft oder Vermerk über zwei Hebel), verrät jedoch nicht sofort das ganze Ergebnis.
- Erst nach eigener Rekonstruktion bekommt Joseph das notierte Ziel „alle hinausrufen, selbst bleiben und mit dem anderen Joseph handeln“. Die bekannten Auflösungsdialoge nicht umschreiben. Keine Rückkehr zu früheren Türchen nötig: Belege im aktuellen Wagen als Archivkopien, damit auch Testmodus und direkteinstieg 24 lösbar sind.
- Abnahme: alle drei richtigen Schlussfolgerungen, mindestens ein plausibler Fehlversuch je Gruppe, Hinweise auf H, keine Abhängigkeit von Ton, keine Lösung durch ungecluetes Raten. Prüfen, ob ein Erstspieler vor der Bestätigung den Schluss in eigenen Worten erklären kann.

### P5 – Die wirklich leeren Wagen (klein, ersetzt die Erinnerungsabfrage vor dem Ruf)

- Liste aus Wagen 17 in der Akte mit einer aktualisierten Fahrgast-/Wagenübersicht verbinden. Abgehakte ehemalige Fahrgäste, neue Rückmeldungen (z. B. Tick auf der anderen Seite), verbleibende Personen. Bestehende Personen/Ort-Zuordnung als belastbare Hinweise; keine Änderung ihrer Geschichte.
- Beispiel-Karten: K. bereits fort, aber Barkeeper sitzt noch in Wagen 7; Tick 11 fort; Bruno 4, Ilse 5, Moll 12, Heizer 21 verbleiben; Mira im Spielzimmer oder Packwagen (15/20). Keine neue Stimme nötig, textliche/illustrierte Akteneinträge.
- Spielerin ordnet nur verbleibende Wagen zu und übernimmt die Zuordnung auf die vorhandene Lautsprecheranlage. **Exakte bisherige Prüfung: [4,5,7,12,21] + mindestens einer aus [15,20]; bisher zulässige beide Mira-Schalter ebenfalls nicht versehentlich verbieten, wenn der Code dies weiterhin akzeptiert.** Keine neue Belohnung für Zufallsversuche.
- Abnahme: bestehende Zustände und Durchsage-Animation unverändert; eine verwechselte Person/Wagen-Zuordnung lässt sich ohne Reset korrigieren. Hinweis aus der Akte bleibt während der Bedienung verfügbar.

### P4 – Zwei Josephs, zwei Perspektiven (Höhepunkt, vertieft vorhandene Probe)

- In der bestehenden Probe zwei statische, umschaltbare Ansichten. **Schaffnerabteil**: Sichtfenster, Miras Kelle, vorbeiziehende Tafeln. **Lok**: älterer Joseph und seine Abbildung der Tafel-/Signalfolge; er braucht das Zeichen im passenden Sichtfenster. Informationen getrennt, Ergebnis wird in der Probe gemeinsam zusammengesetzt.
- Konkreter Ablauf: erst beide Ansichten ohne Zeitdruck untersuchen und die passenden Markierungen auf einer kleinen Karte antippen; erst dann die bereits vorhandene Probe starten. Probe bei dritter Tafel nach 23, Ernstfall bei 24,7. Die Lösung nicht ändern, lediglich nachvollziehbarer herleiten. Kein echter zweiter Spieler, keine Netzwerkverbindung, keine neuen Realwelt-Steuerungsverfahren.
- Beim richtigen Signal die beiden bereits erstellten Kabinenbilder und den vorhandenen harten Schnitt nutzen. Die Aktion fühlt sich an, als ob beide gleichzeitig handeln. Im Ernstfall nur **eine** Spieleraktion, keine unnötigen Extras unter Zeitdruck.
- Sichtbarer neutraler Marker und Retry-Feedback aus dem Review-Branch. Fehlversuche wiederholen nur diese kurze Sequenz; keine erneute Evakuierung, keine Vergabe des kompletten Fortschritts vor Erfolg.
- Abnahme: richtige Probe und Live-Lösung; zu früh/zu spät; Abbruch und Wiederanlauf; Ton aus; PC und iPad. Bestehender 3D-Ausgang inkl. Rückfallpfad, Abspann, Kerze und Endkarte müssen funktionieren.

**Ablauf 24:** Mütze → Akte (P3 und P5 in beliebiger Reihenfolge möglich) → Lautsprecher/Ruf/Abschied → Plombe → Perspektiven/Probe → gemeinsames Signal → unveränderter 3D-Ausgang → Schlusskerze. Neues Ziel: rund 60 Minuten mit den zehn Stationen im Umfangsplan statt künstlicher Länge. Schlusskerze bleibt der letzte ruhige interaktive Moment; keine Zusatzaufgabe nach der Kerze.

## Nicht übernehmen / Alternativen

- Die neue Lichtkammer nach Light Up ist im erweiterten Plan als eigenständige Lichtlogik vorgesehen, nicht als zweite Pfeilroute.
- Schatten, Spiegel, rückwärts abgespielte Töne und rein numerische Codes sind für diesen Zug bereits mehrfach verwendet worden; Mehrwert hier nur mit klarer neuer Erkenntnis.
- Keine vollständige Neuentwicklung der 3D-Ebene. Optionales Zuordnen der Erinnerungen dort erst dann, wenn der bestehende Ausgang und die wichtigsten Rätsel sicher sind.
- Keine neuen gesprochenen Dialoge als Voraussetzung. Keine zusätzlichen Kalendertüren, Datumsänderungen, versteckten Freischaltungen, Veränderung alter Saves oder externen Bibliotheken.

## Vergleichsauftrag an Claude

1. `CLAUDE.md`, Planung, Geschichte und aktuelle Implementierung lesen. Diesen Entwurf mit dem eigenen aktuellen Arbeitsstand und dem separaten Review-Branch vergleichen. Alle 18 Stationen des neuen Umfangsplans vergleichen; nicht blind übernehmen, sondern gleichwertige Alternativen vorschlagen und das Laufzeitziel beibehalten.
2. Je P1–P6 bewerten (Story-Fit, kreative Neuheit, Klarheit der Hinweise, realistische Integration, Auswirkung auf Spielfluss und Risiko bis zum Adventstermin). Gegen bestehenden Stand begründen: behalten / ausbauen / ersetzen / streichen. Wenn neue Varianten besser sind, vorschlagen.
3. Ideale Reihenfolge und konkreten kleinen Integrationsumfang empfehlen. P3 ist der stärkste dramaturgische Zusatz; P1 ist der stärkste mechanische Ausbau. P4 nur soweit es die bewährte Probe/den Höhepunkt wirklich verbessert.
4. Vor Implementierung/Veröffentlichung die Auswahl mit dem Projektverantwortlichen abstimmen; keine ungefragte Live-Veränderung. Bei Implementierung bestehende Browser-/Node-Tests ergänzen und vollständige Spielpfade prüfen. Kein ungetesteter Merge. Auf dem PC und echten iPad testen, soweit verfügbar.

## Recherche (Inspiration, keine Übernahme fremder Assets)

- [The Case of the Golden Idol: Interview mit Entwickler Andrejs Klavins](https://www.gamedeveloper.com/design/case-of-the-golden-idol): Deduktion ist Gameplay; für P3/P5.
- [LucasArts: Puzzle Dependency Charts](https://www.gamedeveloper.com/design/the-technique-lucasarts-used-to-design-its-classic-adventure-games): Abhängigkeiten und Parallelität; P3/P5.
- [Rusty Lake: The Past Within, Devlog 3](https://blog.rustylake.com/the-past-within-devlog-3/) und [Q&A](https://blog.rustylake.com/qa-with-rusty-lake-about-the-past-within-devlog-7/): unterschiedliche Blickwinkel, Gegenstände und thematische Rätsel; P1/P4.
- [Fireproof Games: The Room](https://www.fireproofgames.com/games/the-room): Mechanikobjekte und taktile Erkundung; P2.
- [Mobius Digital: Outer Wilds QA](https://www.mobiusdigitalgames.com/news/quality-assurance): Situationen verändern sich im Verlauf derselben Zeitschleife; P1.
- [Scott Nicholson: Ask Why](https://scottnicholson.com/pubs/askwhy.pdf): Rätsellogik aus der Spielwelt und Geschichte, Sackgassen vermeiden.
- [Simon Tatham: Puzzle Collection](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/), [Lizenz](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/doc/licence.html): frei verfügbare Logikmechaniken als Referenz. Bei tatsächlicher Codeübernahme Lizenzbedingungen beachten; hier nur Inspiration.
