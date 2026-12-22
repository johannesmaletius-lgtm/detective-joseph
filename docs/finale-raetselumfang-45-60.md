# Detective Joseph – Großes Finale: 45 + 60 Minuten

**Neue Vorgabe vom 22.12.:** Beide Wagen sollen aufwendig, vielfältig und komplex sein. Wagen 23 idealerweise ca. 45 Minuten, Wagen 24 ca. 60 Minuten; Erstspieler dürfen je nach Rätselerfahrung ungefähr 30–90 Minuten pro Wagen benötigen. Die alten kurzen Zeitbudgets aus Planung/ursprünglichem Vergleich sind damit für diese beiden Türen überholt. Tür 23 und 24 bleiben getrennt.

Dieser Entwurf ergänzt [den Rätselvergleich](finale-raetselvergleich.md). Er berücksichtigt den vorhandenen Spielablauf und insbesondere die Verbesserungen auf `codex/finale-23-24-claude-review`. **Zielzeiten sind Schätzungen für einen erstmaligen Durchlauf ohne Lösungshilfe, keine gemessenen Spielzeiten und keine erzwungenen Mindestzeiten.** Wir bauen auf echte Spieltiefe, nicht Wartezeit, lange Laufwege, wiederholte Dialoge oder zehn nahezu gleiche Zahlenschlösser.

## Umfang

| | Wagen 23 | Wagen 24 |
| --- | ---: | ---: |
| Eigenständige Rätselstationen | 8 | 10 |
| Verzahnte größere Rätselketten | 3 | 3 |
| Geschätzte aktive Rätselzeit | 41 min | 54 min |
| Geschichte, kurze Übergänge, vorhandene Filme und Finale (Richtwert) | 4 min | 6 min |
| Ziel für ersten Durchlauf | **45 min** | **60 min** |

Jede Station enthält eigene Beobachtung/Entscheidung/Interaktion, nicht bloß einen Klick. Manche bauen vorhandene Mechaniken aus. Gerade beim Finale bleiben die filmischen Szenen und die letzte Kerze unangetastet.

## Wagen 23 – Durch die Nacht (45 Minuten)

### Kette A: Den Weg sichtbar machen (15 Minuten)

**23.1 – Der Ruf, dem man nicht trauen darf (4 min)**

Am Beginn bleiben Kopfhörer und Ticks hypnotischer Ruf erhalten. Joseph untersucht drei alte Wartungsnotizen mit einem kleinen Bild-/Signalprotokoll. An einer ist ein wiederholtes Rufsymbol, an der zweiten das Gegenzeichen für abgeschirmte Ohren, an der dritten die Warnung vor dem Verlust der Orientierung. Ziel ist zu erkennen, weshalb die Stimme kein Wegweiser ist und welche vorhandene Ausrüstung schützt. Keine Außenkenntnis, kein Audiozwang. Kopfhörer aus dem Inventar verwenden, eingeschlossene kurze Darstellung des Schutzes. Falsche Versuche führen nur zurück zur Ausgangsnische.

**23.2 – Die Karte aus zwei Runden (5 min)**

Zwei übereinanderlegbare Pläne, eine gegenüber der anderen mit abweichenden Verbindungen aus verschiedenen Runden. Aus drei identischen Fixpunkten Lok, Brücke, Rad die Folien ausrichten; dadurch zeigen sich die Anschlüsse der vorhandenen sechs Kartenfragmente. Originalgrafik im Wartungsbuch, nicht separate generische Puzzle-UI. Die Überlagerung ist nötig, damit sich die Zeichen eindeutig auf dem Tunnelplan zuordnen lassen. Kein zufälliges Pixel-Suchen; sichtbare Passmarken und einrastende Überlagerung.

**23.3 – Ticks Echo entschlüsseln (6 min)**

Drei Echo-Sequenzen müssen den richtigen Kartenfragmenten zugeordnet werden. Vorhandenes System: 6 Fragmente, Lochzahlen, Anschlüsse, Echo 2–3–3. Die Karten ergeben ab Lok → Brücke → Rad → Turm nur die Folge der nullbasierten IDs 1, 5, 2. Die Spielerin begründet jeden Übergang mit sichtbarer Signalfolge *und* Anschlussmarke; Speicher für Beobachtungen. Ziel ist nicht bloß Zahlen zu zählen, sondern ein widerspruchsfreier Plan. Echos auf Wunsch wiederholen, keine erzwungene Wartezeit, erfolgreiche Zuordnungen bleiben.

### Kette B: Das Labyrinth wirklich meistern (17 Minuten)

**23.4 – Die sechs Abzweigungen (6 min)**

Die vorhandene Route links, geradeaus, rechts, geradeaus, links, rechts mit der selbst erstellten Karte lösen. Verwaschene Kreide an zwei Stellen: einmal Lampenabstände und einmal Lichtkegel der Taschenlampe nutzen; Hinweise sind jeweils lokal beobachtbar. Einen Irrweg als Unterschied zwischen echten und falschen Orientierungspunkten gestalten. Bei falschem Weg zurück zur letzten bestätigten Abzweigung; nie wieder ganz von vorne. Bekannte Symbole aus Wagen 1 und Film von Wagen 8 in einer vergrößerbaren Aktenseite als Erinnerung verfügbar.

**23.5 – Die Lichtkammer (6 min)**

Eine fiktive Wartungskammer zwischen den mittleren Gangabschnitten. An der Wand ein 5×5-Laternenplan; kleine Wandnischen blockieren das Licht. Spielerin verteilt sechs Laternen so, dass alle begehbaren Felder beleuchtet sind, sich zwei Lichtquellen nicht gegenseitig anstrahlen und jede nummerierte Nische genau entsprechend viele unmittelbar benachbarte Laternen hat. Zeichnung der Strahlen und Nischen auf dem Plan und kurze visuelle Beispiele führen in die Regeln ein.

Ein konkretes eindeutig lösbares Testlayout (Punkte = freie Felder, Ziffern = blockierte Nischen mit Nachbarzahl):
```
. . . . .
0 1 . . 2
. . 1 . 1
. . 1 . .
1 . . . .
```
Lösung bei Spalten A–E und Zeilen 1–5: **E1, D2, B3, A4, E4, C5**. Das Layout wurde durch vollständige Enumeration der nicht kollidierenden, vollständig ausgeleuchteten Belegungen geprüft: 86 ohne Nischenhinweise, exakt eine mit allen Hinweisen. Diese Laternenaufgabe ist eigenständig, nicht noch eine Pfeilroute. Lösung nicht vorab im sichtbaren Spiel. [Light Up als Inspiration](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/doc/lightup.html); eigene Grafik und Implementierung.

**23.6 – Die Spuren sind keine Entführung (5 min)**

Vor dem Gitter kann man durch ein altes Fenster drei Detailbilder vom verschneiten Gang ansehen. Auf einer Aufnahme liegen Spur und Ausgangspfeil übereinander; in einer zweiten ist der Rand einer Spur vom Schneefall überdeckt, in einer dritten fällt frischer Schnee auf der Bahnhofsseite. Die Aufgabe: anhand von sichtbarer Absatz-/Spitzenform, Überlagerungen und Schneerichtung aus drei Kandidaten den zusammenhängenden *auswärts* führenden Verlauf markieren. Zwei falsche Kandidaten begründbar ausschließen (entgegengesetzte Spitzen bzw. nicht anschließende Laufspur). Damit wird der Gedanke „Sie gingen hinaus, nicht tiefer in den Tunnel“ plausibel. Das Rätsel benennt keine Menschen anhand von bloßen Abdrücken; Ticks tatsächliches Altern bleibt der definitive Beweis. Keine Zeitlimit-Suche in der dunklen Szene.

### Kette C: Den Ausgang öffnen (9 Minuten)

**23.7 – Der fehlende Einsatz (5 min)**

Verschlossene Wartungsnische als kleines mechanisches Inventarrätsel: ein altes Schaubild zeigt eine Halterung mit drei ungleichförmigen Aussparungen. Drei Einsätze liegen getrennt in sichtbaren Nischen; Geometrie, eingeprägte Symbole und Orientierung des Schaubilds ergeben die einzige sinnvolle Zuordnung. Jedes Teil kann vor dem Einsetzen gedreht werden, falsche Orientierung passt sichtbar nicht. Die korrekte Zuordnung gibt den Adapter frei, der das Tor für Ticks bereits vorhandenes Zahnrad zugänglich macht. Keine neue erfundene Biografie, kein realistischer Sicherheitsschließmechanismus.

**23.8 – Ticks letztes Zahnrad (4 min)**

Die drei gekoppelten Ringscheiben aus P2 aus dem Vergleich: sichtbare Kopplung, feste Zielsymbole, getrennte oder gekoppelte Drehung, alle Wege zum Ziel erlaubt. Der Adapter und das Zahnrad sind echte Voraussetzungen, keine willkürliche Tür. Eine kurze mechanische Animation belohnt die richtige Konfiguration. Die ursprüngliche Lösung des Beispiel-Prototyps ist im Vergleich dokumentiert; wenn im Ersttest nach einem Versuch sofort klar, auf sechs Positionen bzw. eine zusätzliche sichtbare Kopplung erhöhen, ohne durch Raten erzwingen zu müssen.

**Dann 4 min für bestehende Inszenierung:** Gitter öffnet sich, Schneefall, Tick altert und erkennt seine Familie wieder, Bahnhofsuhr 23:47, Brief „Wer ruft, muss bleiben“. Kein weiteres Pflichträtsel nach dem Abschied. 
**Rätselpfad:** 23.1 → (23.2 + 23.3, schrittweise) → 23.4 mit 23.5 als Zwischenkammer → 23.6/23.7 parallel möglich → 23.8 → Abschied.

## Wagen 24 – Der letzte Fall (60 Minuten)

### Kette A: Ermittlungen zum Abschluss bringen (22 Minuten)

Die Detektivakte bekommt vergrößerbare Karten aus früheren Wagen. Drei bis vier Ermittlungsstationen in beliebiger Reihenfolge, jede mit einem anderen Denkprinzip. Gegenstände nicht verbrauchen, keine Rückkehr zu früheren Türchen.

**24.1 – Die sechs Minuten der Weihnachtsnacht (6 min)**

Aus Dienstbuch, Funkwarnung 23:41, Pressefoto Bahnhofsuhr 23:47 und Lok-Foto ordnet man auf einer Zeitleiste die tatsächlichen Ereignisse ein: Diensttausch vor Fahrtbeginn → Feier, verpasste Funkwarnung 23:41 → falsche Abzweigung vor erwarteter Ankunft → ausbleibende Ankunft 23:47. Keine frei erfundene exakte Minute für eine Zwischenhandlung. Ein widersprechender falscher Eintrag ist z. B. „Warnung erst nach geplanter Ankunft“; man widerlegt ihn mit den beiden Uhren. Es geht um zeitliche Kausalität, nicht Filmstreifen nach Aussehen sortieren. Schluss: Der Zug war beim Warnruf noch unterwegs.

**24.2 – Wer ist der Mann mit Josephs Gesicht? (5 min)**

Beweisvergleich: Familienfoto, Miras Karte/Zeichnung und ältere Joseph-Enthüllung. Relevante Stellen in den vergrößerbaren Dokumenten auswählen, anschließend zwei oder drei Beweise auf die behauptete Identität legen. Alternative „ein Fremder hat Josephs Kleidung gestohlen“ wird durch die Kombination von persönlichen Beziehungen und der bereits erzählten Enthüllung entkräftet. Kein Gesichter-Memory. Die Lösung soll die Spielerin bereits aus der Geschichte kennen und hier selbst bestätigen.

**24.3 – Die verschwundenen Fahrgäste (6 min)**

Die investigativste Station: Fahrgastliste 17, Schlaftrunk aus 4/Erklärung aus 22, Tick und Uhr aus 23, frühere „Rettung“ aus 11. Die Spielerin ordnet Beweise zu zwei Hypothesen und vervollständigt einen kurzen kausalen Satz aus Textbausteinen: „Der Ruf führte sie hinaus; die vermeintliche Rettung hielt sie hier.“ Falsche Behauptung „alle Opfer sind im Tunnel gestorben“ widerspricht der beobachteten lebenden Ankunft. Die Akte markiert den logischen Widerspruch, nicht sofort die richtige komplette Antwort. Kein zusätzlicher Story-Umbau.

**24.4 – Wer muss zurückbleiben? (5 min)**

Ein kleines Deduktionsdiagramm mit Rollen „Rufender“, „Fahrgäste“, „Joseph in Lok“, „Joseph im Abteil“. Der Brief „Wer ruft, muss bleiben“, die Ankunftsregel und die bereits bekannte Gleichzeitigkeit lösen es. Ordne vier Rollen und die zwei zulässigen gemeinsamen Beziehungen; alternative falsche Wege (alle gehen durch den Tunnel, nur einer handelt) verletzen jeweils eine explizite Regel. Nur ein logischer Schluss: erst Gäste hinausbegleiten, die zwei Josephs bleiben bis zum gemeinsamen Zeichen. Damit hat die Spielerin den Plan selbst rekonstruiert.

### Kette B: Die Evakuierung vorbereiten (16 Minuten)

**24.5 – Die wirklich leeren Wagen (6 min)**

Fahrgastregister mit Belegen aktualisieren. Nicht bereits gelöste Namen abfragen, sondern Zustände aus der Geschichte folgern: K. gegangen, Barkeeper weiterhin da; Tick draußen; Frau des Schaffners bereits fort; verbleibende Personen Bruno, Ilse, Barkeeper, Moll, Heizer und Mira. Die bekannten sechs relevanten Wagen bzw. beide zulässigen Mira-Orte berücksichtigen. Spielerin ordnet die Karten erst auf der Liste zu und kann nachsehen, welcher konkrete Hinweis eine Zuordnung stützt. Die Akte bleibt während der Lautsprecherbedienung offen.

**24.6 – Die Durchsage in die richtigen Abteile (5 min)**

Kleines grafisches Netz aus drei fiktiven Azimut-/Verteilerplatten; die Spielerin richtet deren abstrakte Verbindungen so, dass nur die sechs ausgewählten Ziele erreicht werden, und sieht das Resultat als aufleuchtende Linien. Als Referenz die Net-Mechanik: [Simon Tatham Net](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/doc/net.html). Mit vorhandener Lautsprecheranlage kombinieren: keine zwei identischen Aufgaben „richtige Schalter anklicken“. Die Liste bestimmt **wer**, der Leitungsplan **wie die Nachricht ankommt**. Graphenregeln sind direkt auf dem gezeichneten Panel demonstriert und rein fiktiv. Bestehende Programmlogik für 4, 5, 7, 12, 21 und Mira (15 oder 20; bestehende Akzeptanz beider erhalten) weiterverwenden. Vor dem Ruf ein ruhiger visueller Testlauf; keine Änderung der bisherigen Abschiedsszene.

**24.7 – Das alte Siegel (5 min)**

Nach dem Abschied die bekannte Plombe lösen, aber nicht mit zufälligem Zahlencode. Eine kleine fiktive symbolische Wartungsbox: Dienstkarte zeigt mehrere Regeln zu Gegenüberliegen, Nachbarschaft und relativer Lage; Spielerin ordnet fünf bewegliche Plättchen um ein festes Symbol. Konkreter anspruchsvollerer Prototyp mit sechs Kreisplätzen, Uhr fest oben und fünf beweglichen Symbolen: Turm liegt gegenüber Laterne; Tunnel gegenüber Kelle; Rad liegt neben Tunnel; Laterne liegt nicht neben Rad; Tunnel folgt unmittelbar im Uhrzeigersinn auf Laterne. Im Uhrzeigersinn von oben lautet die einzige Lösung Uhr, Laterne, Tunnel, Rad, Turm, Kelle. Die 120 möglichen Anordnungen der fünf beweglichen Symbole wurden enumeriert; nach den einzelnen Regeln verbleiben 24, 8, 4, 2 und schließlich genau 1. Keine triviale vorgegebene Reihenfolge, jede Regel steht sichtbar auf einem unterschiedlichen Wartungszettel. Daneben die alte Mütze bzw. das bekannte Dienstbuch als visuelle Rückbezüge. Erst die fiktive Freigabe auf der Anzeige, dann die originale kurze Plombenaktion. Keine Anleitung zu echten Sicherungsanlagen.

### Kette C: Gemeinsam hinaus (16 Minuten)

**24.8 – Zwei Josephs, zwei Perspektiven (6 min)**

Wechsel zwischen zwei festen Bildansichten; nicht der Versuch, einen echten zweiten Spieler zu programmieren. Beide verfügen über verschiedene Teile des bekannten Zeichens. Auf der einen Seite erkennt man das Symbol/den Rhythmus am Sichtfenster, auf der anderen die passende Zuordnung zur Uhr-/Tafelfolge. Spielerin verbindet wenige sichtbare Karten in eine gemeinsame Signalfolge. Sie muss die ganze Regel vor der zeitkritischen Aktion selbst verstehen. Die vorhandene Probe bei 23 und das Ziel 24,7 bleiben inhaltlich identisch; neue Perspektivansicht ergänzt sie statt sie zu ersetzen. Der jüngere Joseph hat Miras Kelle, die ältere Figur reagiert in der bereits geplanten Lokszene.

**24.9 – Der Probelauf und das letzte Signal (4 min)**

Vorhandene Übung und echtes Signal als zusammenhängende Geschicklichkeitsstation. Die Fenster- und Markierungsregeln werden aus 24.8 übertragen. Erst bei gewolltem Start laufen die Tafeln; mit dem sichtbaren neutralen Marker, klarer Reaktion auf zu früh/zu spät und fairer Retry-Schleife. Ziel bleibt die bekannte dritte Tafel nach 23 in der Probe sowie die siebte Tafel nach 24 im Finale. Keine weiteren Prüfungen während des eigentlichen Signals. Der harte Schnitt in die Lok und die vorhandenen neuen Kabinenbilder sind die Belohnung.

**24.10 – Erinnerungen im 3D-Ausgang (6 min)**

Claudes bestehender 3D-Ausgang ist bereits ein Höhepunkt. Bestehende Erinnerungsobjekte auf dem Weg erhalten 3 kleine Zuordnungsstationen zu bekannten Ereignissen (z. B. durch sichtbare Symbol-/Bildpaare). Eine falsche Zuordnung kann jederzeit korrigiert werden. Erinnerungen bilden eine sinnvolle Route und nicht nur acht versteckte Gegenstände. Kein neues Labyrinth oder Gegner im Schlussbereich. Falls die 3D-Integration auf PC/iPad zu viel Risiko erzeugt, dieselben Zuordnungen als kurze 2D-Aktenseite **vor** dem 3D-Ausgang einfügen, und die vorhandene 3D-Sequenz unverändert lassen. Vorhandener Skip/Fallback bleibt verfügbar, auch wenn Screenshots/Assets nicht laden. Kein Spieler darf im Ausgang feststecken.

**Dann ca. 6 min für bestehende Zwischensequenzen, Abschiede, Signal-Kino, Schlussbilder/Kerze/Abspann insgesamt.** Die letzte Kerze bleibt die *letzte* interaktive emotionale Handlung, kein zusätzliches Rätsel im Weihnachtszimmer.

**Pfad:** Mütze/Start → 24.1–24.4 unabhängig → 24.5 → 24.6/Ruf → 24.7 → 24.8 → 24.9 → 24.10 → Kerze/Abspann.

## Qualität und Spielzeit

- **Zeitfenster messen**: aktiv gespielte Zeit je Station, Denkzeit vs. Klickzeit, Fehlversuche, freiwillig abgerufene Hilfen, Wiedereinstieg. Keine Persönlichkeitsdaten sammeln; lokal mit Testfällen und freiwilligen Erstspielern prüfen. Zielwert je Tür ist Median als Orientierung, keine künstliche Verlängerung. Mindestens 2–3 erstmalige Tests pro Wagen wünschenswert; wenn das nicht möglich ist, klar als Schätzung markieren.
- **Fair aber nicht leicht**: drei H-Hinweise je Station (Aufmerksamkeit lenken → Beziehung zwischen zwei Hinweisen erklären → klaren nächsten Schritt erlauben), jederzeit freiwillig; schon gelöste Teile bleiben gelöst. Hinweise für Touch erreichbar. Keine wiederholten langen Filme bei Fehlern. Kein Rätsel benötigt externe Recherche, Farben allein, Gehör oder frühere Türchen als Pflichtwissen.
- **Komplexität**: mindestens zwei kombinierbare Informationsquellen bei größeren Ermittlungsaufgaben; verbindende Schlussfolgerung statt nur „richtige Taste drücken“. Wenn ein Rätsel zu kurz ist, Regeln oder Anzahl sinnvoller Alternativen verbessern; keine bloße Wiederholung. Wenn zu lang, eine nachvollziehbare Zwischenlösung sichtbar machen.
- **Speichern**: bestehende Zustände und Spielstände kompatibel halten; nach jedem Hauptabschnitt sinnvoller Checkpoint. Eingabemethoden PC + iPad; Touch-Targets ausreichend groß, kein Drag-only ohne Klickalternative. Kalendergrenzen exakt gleich.
- **Claude-Vergleich**: Jede der 18 Stationen einzeln als Behalten/Ausbauen/Neu/Ersetzen bewerten; die geschätzte Zeit prüfen und bessere Mechaniken austauschen, ohne die Zielzeiten auf den alten Stand zu kürzen. Im Vergleich auf vorhandene Funktionen (z. B. `routeMap`, `insertGear`, `announce`, `rehearsal`, `watchStones`, `finale`) verweisen. Wenn ein Zusatz nicht sinnvoll ist, durch gleichwertige kreative Station ersetzen, nicht durch Leerlauf. Vor Implementierung Zustände, Lösung, Hinweise und Abnahme festhalten; vor Live-Veröffentlichung Ende-zu-Ende-Tests und Freigabe wie bisher.
