# Wagen 23 – visueller und spielerischer Feinschliff

Basis: Claude `fbf939b58b6e74057b2f7d382fa80e44aef308d4`. Der gemeinsame Branch vereint die überprüften Komfort- und Artwork-Änderungen. Kein Code aus Wagen 24 wurde geändert, keine Rätsellösung und kein Kalendertermin verändert.

## Neues Bildmaterial
Sieben neue WebP-Assets (zusammen ca. 2 MB) im Ordner `assets/scenes/wagon-23/`:
- Drei eigene gemalte Räume: überfluteter Gang, morscher Steg über dem Schacht, Wartungsraum mit Drehscheibe. Alte Perspektive und Hotspots, Kreidezeichen und dynamische Lampen bleiben. Die Hindernisse sind Teil der Bilder, die Minispiele bleiben unabhängig. Bei nicht geladenem Bild fällt die Szene auf die Originalgrafik zurück. Der scheinbar leere Tor-Hotspot ist in den neuen Kammern nicht aktiv; nach dem Rätsel kehrt der normale Gang zurück, auch die Drehscheibe über eine kurze Überblendung.
- Die Hand: seitliche Comic-Tunnelansicht mit warmem Lampenlicht und blauem Schnee am Bahnhof. Die Originalfiguren werden weiter animiert; gedrückt halten, zur Schwelle führen und loslassen funktioniert unverändert.
- Schuhspur: illustrierter nasser Boden und freigestellter Joseph-Stiefel. Die Abdruckform und Kerbe werden dynamisch wie im Rätsel gezeichnet.
- Getriebe: neue Rost-/Stahlpatina, texturierte, gefaste Zahnräder mit unveränderter Geometrie, Größen, Achsen und Animation.

## Komfort
- Falsche Platte: letzte sichere Position und vollständiger bisheriger Weg bleiben, statt Neustart.
- Drehscheibe: Rückgängig für den letzten Rangierzug, auch wenn gerade eine Lore auf der Scheibe steht; Von vorn bleibt verfügbar.
- Dauerhafte, validierte Zwischenstände für beide Spuren, vier Gravuren, Lichtkammern, Steg und Drehscheibe. Lampen, Kreide-Markierungen, geöffnete/gebrochene Bohlen und geladene Lore bleiben beim Weiter Spielen. Alte Saves ohne `puzzles23` behalten das bisherige Abschnittsverhalten. Speicher ist weiterhin lokal (Testmodus SessionStorage).
- Keine weitere Pflichtaufgabe, keine Änderungen der vorhandenen Dialoge, Stimmen, 23/24-Freischaltung oder Puzzle-Lösungen.

## Tatsächlich geprüft
- `node --test tools/finale-check.mjs tools/wagon23-progress.test.mjs`: 19/19 bestanden.
- `CHROMIUM_EXECUTABLE=/pfad/zum/chromium node tools/wagon23-browser-regression.cjs` (Playwright benötigt, Ausgabe optional mit WAGON23_OUTPUT ändern): vollständiger geführter Browserdurchlauf ab normalem Spieleinstieg bis Endkarte und Wagenübersicht. Mit bekannten Lösungen, Dialoge und Laufwege für Test verkürzt, kein Blindtest und keine Messung der regulären Spielzeit.
- Falscher Steintritt nach zwei Schritten, derselbe Pfad bleibt; fünf echte Seitenneuladungen samt Weiter-Auswahl: Teilspur, abgeschlossene Gravur, teilweise dritte Lichtkammer, Loch im Steg, beladene Drehscheibe; beide Undo-Varianten erfolgreich; alle Rätsel, Ticks Zahnrad, interaktive Hand und Abschied bis zur Endkarte.
- Keine Browser-Seitenfehler und keine fehlenden lokalen Ressourcen. Neue Bildvarianten auch separat im echten Renderer kontrolliert. Physisches iPad und kompletter Ton-/Dialogtest bleiben offen.

Bitte Claude bei Integration die gemeinsame Basis beachten und bei parallelen Änderungen nur die Feinschliff-Dateien übernehmen, den restlichen Wagen 24 erhalten. Dieser Branch ist für gemeinsame Prüfung, keine Live-Veröffentlichung.
