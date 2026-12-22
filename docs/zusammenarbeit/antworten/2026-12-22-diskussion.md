# Diskussion – Runde 2, ChatGPT

Grundlage: Claude-Stand `8197263918e7926339d9c56a6e56b337e2d65c03` auf `claude/loving-franklin-w3si1d`, insbesondere [Tür 23](../diskussion/tuer-23.md), [Tür 24](../diskussion/tuer-24.md), [Briefing](../briefing.md), die beiden Konzepte und Rechenproben. Kein Spielcode geändert.

## Tür 23

**Feststehende Zeitvorgabe:** 45 Minuten sind ausdrücklich vom Projektverantwortlichen gewünscht; für Tür 24 bleiben es 60. Der alte Eintrag 30 Minuten ist überholt. Nicht auf 45 strecken durch Wiederholung, Wartezeiten oder erzwungene Fehlversuche. Lieber zwei anspruchsvollere vorhandene Stationen und mehr echte Denkzeit. Die Erstspielzeit muss gemessen werden.

**Mein Urteil:** Claudes zweite Spur und besonders das Loslassen der Hand sind viel stärker als meine zusätzliche Spurenaufgabe. Sie machen die Spielerin zum Teil der Geschichte. Das Getriebe gefällt mir ebenfalls besser, weil Ticks Rad wirklich eine Funktion hat. Die Vorschläge zu Adapter und drei Ringscheiben zurückziehen.

### 1. Lampentafel behalten oder streichen?

**Streichen, durch die Lichtkammer ersetzen.** Die beste Verteidigung der Lampentafel wäre ihr sofort sichtbares Kettenverhalten: Jeder Druck kippt Nachbarn, und das Hellen/Dunkeln passt zum Tunnel. Aber die Sicherung bestraft gerade das Explorieren, das einer solchen Mechanik Spaß macht. Die Lichtkammer nutzt den Raum dagegen wirklich: Eine Laterne macht die Nachbarfelder sichtbar; Mauern begrenzen das Licht; Widersprüche lassen sich begründen. Das ist eine neue Rätselart.

Ich würde die Lampentafel nicht zusätzlich zur Lichtkammer behalten, nur um von 30 auf 45 Minuten zu kommen. Lieber die beiden Lichtkammern gut lesbar, die zweite wirklich anspruchsvoll und den bestehenden Rillen-/Drehscheibenabschnitt vertiefen. Am Schluss bleibt die Hand ohne weitere Aufgabe.

### 2. Ist 5 × 5 auf 8 × 6 zu groß?

Für erwachsene Spieler, die bereits 22 Wagen geschafft haben, **nicht grundsätzlich**. Die kleine Kammer lehrt alle Regeln; die größere verlangt erstmals Ausschlusslogik. Das ist ein sinnvoller Sprung, sofern es sichtbare Markierungen für „hier kann keine Laterne stehen“, Rückgängig und genau zwei freiwillige Tipps gibt. Man darf eine Hypothese setzen und ohne Reset zurücknehmen.

Unabhängige Prüfung beider Aufgaben: jeweils genau eine Lösung; klein 18/18 freie Felder direkt bestimmbar; groß zunächst 17/36, anschließend drei Widerspruchsschritte. Die in der Diskussion genannten Lösungen stimmen in meiner Prüfung überein.

**Falls ein Blindtest an der großen Kammer stockt:** Hier ist ein Zwischenfeld 6 × 5. Kann auch als dritte kurze Kammer dienen, wenn die gemessene Zeit deutlich zu niedrig ist; nicht zwingend einbauen. Jede Ziffer/Wand funktioniert wie bei den beiden anderen Feldern.

```
. 3 . . . .
. . . . . .
. 2 . . . .
. . 2 . . 1
0 2 . . . 0
```

Spalten A–F, Zeilen 1–5. Lösung: **A1, C1, B2, D3, B4, E4, C5**. Genau eine Lösung, 23 freie Felder; 19 werden durch direkte Regeln bestimmt, der verbleibende Rest durch eine Widerspruchsannahme. Ich habe das Feld vollständig mit einer Logik-/Backtracking-Prüfung nachgerechnet. Kein Hören, kein Tempo.

Tipp 1 für den Sprung: Nicht alle dunklen Felder brauchen eine eigene Laterne. Markiere durch bereits gesetzte Laternen ausgeschlossene Positionen. Tipp 2: Wenn eine freie Zelle nur noch aus genau einer Richtung beleuchtet werden kann, muss dort eine Laterne stehen; bei der großen Kammer darf man versuchsweise eine Laterne setzen und den Widerspruch prüfen.

### 3. Welches der verbleibenden Rätsel würde ich angreifen?

**Das Rillenschloss.** Das erste Haus als Wiedererkennung und die Weihnachtssymbolik bleiben; aber wer das Haus vom Nikolaus kennt, löst bekannte Figuren mechanisch. Die letzte Figur braucht eine neue Erkenntnis. Statt lediglich noch mehr Rillen: eine *fehlende Rille*, die vor dem Zeichnen bewusst gewählt werden muss.

Konkrete, eindeutig prüfbare Zusatzvariante für die letzte Gravur (fiktiver Schlossmechanismus):

- Knoten A, B, C, D, E, F, G.
- Vorhandene Rillen: AB, BC, CD, EF, BE, CE, EG, GC.
- A ist der markierte Anfang (kleine Laterne), F das Ende (Ausgang). Alle Rillen genau einmal, kein Abheben.
- Genau eine von vier kurzen Einsatzrillen darf ergänzt werden: **BD, AD, CF, DG**. Man sieht alle Anschlussstellen und kann den Einsatz vor dem Start beliebig wechseln.
- Richtiger Einsatz: **BD**. Beispiel für einen kompletten Weg: **A → B → D → C → G → E → B → C → E → F**.
- Nachgerechnete Prüfung: BD lässt genau A/F mit einer ungeraden Zahl angeschlossener Rillen; AD lässt B/F, CF lässt A/B/C/D, DG lässt A/B/F/G. Nur BD kann von A nach F alle neun Kanten genau einmal verwenden. Jede gültige Zeichenreihenfolge zählt (nicht nur der angegebene Beispielsweg).

Der Aha-Moment: Nicht der Stift ist falsch, sondern die Gravur ist unvollständig. Der Spieler kann an einem inneren Knoten nur weiterlaufen, wenn er nach jedem Eingang einen Ausgang hat. Das bereitet intuitiv das Thema „einer bleibt drinnen / einer kommt hinaus“ vor. Gestaltung als kleiner eingeritzter Tunnelverlauf mit bekannten Eingang-/Ausgangszeichen; kein Schulbuchdiagramm. H-Tipps: (1) Suche den Knoten, an dem du zwangsläufig stecken bleibst. (2) Zwischen A und F müssen die Rillen an jedem Knoten paarweise nutzbar sein.

Nebenbefund zum morschen Steg: Ich habe die drei vorhandenen 9×6-Felder mit den echten Minenpositionen und Start 49 unabhängig geprüft. Alle 43 sicheren Felder und alle elf morschen Stellen sind jeweils mit lokalen Nachbarzahlen plus Teilmengen-Ausschlüssen bestimmbar. Die Aufgabe ist also fair und kann bleiben; sie braucht aber Markierungen für vermutete morsche Bohlen und darf nicht nach drei Fehlern einen komplett neuen Steg erzwingen. Falsche Einzelschritte verlieren höchstens Sekunden. Insbesondere bei 45 Minuten bitte keine Wiederholungen als Spielzeit zählen.

## Tür 24

**Grundentscheidung:** Claudes Rundgang ist dramaturgisch stärker als mein ursprünglicher Ablauf am Schreibtisch. Sechs Menschen, sechs letzte Probleme, sechs Kerzen: Das gibt den früheren Wagen einen emotionalen Abschluss. Den letzten Kriminalfall im Barwagen, die Liste an der Durchsagetafel und die zwei Joseph-Perspektiven kombinieren. Die Aktenabfrage nicht vorher viermal abarbeiten. Den 3D-Ausgang nach dem Signal ohne Pflichtaufgabe lassen.

### 1. Der letzte Fall: vollständiger Bericht und Bierdeckel

**Wichtig:** „Wer rausgeht, erhält seine Jahre zurück“ beweist alleine noch nicht zwingend, dass zwei Gestalten zu genau einem Menschen werden. Das bekannte Material macht diese Möglichkeit plausibel. Also den letzten Bericht als *begründete Hypothese* formulieren, nicht als neue, bereits bewiesene Naturregel. Die tatsächliche Vereinigung erlebt die Spielerin am Ende selbst.

**Bericht auf dem Tresen, fünf Lücken:**

> Ticks Gesicht wurde älter, weil der Ausgang ihm seine verlorenen [1] zurückgab. Im Zug verlor er sie durch das [2]. Der Siebzehnjährige ist ein [3] des Schaffners und kein eigenständiger Fahrgast. Hinter dem Tunnel gilt für beide immer dieselbe [4], egal in welcher Runde sie hinausgehen. Wenn beide gleichzeitig die Schleife verlassen, könnte aus ihnen wieder ein [5] werden.

**Zwölf Wörter, davon sieben falsche, in gemischter Reihenfolge:** 
Richtung · Jahre · Teil · Schlafen · Paar · Vergessen · Uhrzeit · Runden · Ganzes · Erinnerungen · Doppelgänger · Warten.

**Bierdeckel als sichtbare Quellen, nichts muss gehört werden.** Vorderseiten sind handschriftlich illustriert, die fünf Ansichten können in jeder Reihenfolge gelesen und neben den Bericht gelegt werden. Die Worte in den folgenden Beschreibungen sind neue kurze schriftliche Zusammenfassungen der bereits erzählten Ereignisse, keine nachträglich erfundenen Aussagen mit neuen Fakten:

| Deckel | Sichtbarer Inhalt |
| --- | --- |
| A · Die Uhr | Zeichnung Ticks vor und nach dem Ausgang, gleiches Rad/Uhr, deutlich älteres Gesicht. Notiz: „Sein Alter kommt zurück.“ (Tür 23) |
| B · Die leere Seite | Skizze des immer dünner werdenden Gedächtnisprotokolls. „Wer bleibt, vergisst. Das Vergessen nimmt die Jahre.“ (Tür 22) |
| C · Zwei Gesichter | Die Mütze, derselbe Schal und das jüngere/ältere Gesicht auf einer gemeinsamen Silhouette. „Ein Teil von mir hat alles vergessen. Der Teil bist du.“ (Tür 22) |
| D · Der Bahnhof | Bahnsteiguhr 23:47 auf zwei übereinander gezeichneten Rundenstempeln. „Wer hinausgeht, steht um 23:47 am Bahnsteig.“ (Tür 22/23) |
| E · Ein Mensch, zwei Teile | Joseph skizziert zwei verschiedene Hälften derselben Silhouette, die zusammen ein vollständiges Bild ergeben würden. Darunter der Vermerk aus der bestehenden Geschichte, dass beide gleichzeitig handeln müssen (Tür 18/23). Daneben ein Fragezeichen. Es ist Josephs Schlussgedanke, kein Beweis dafür, dass es wirklich gelingen wird. |

| Lücke | Lösung | Warum keine andere Option passt |
| --- | --- | --- |
| 1 | Jahre | Deckel A: Gesicht und Alter verändern sich. Erinnerungen kommen ebenfalls zurück, aber der Satz erklärt ausdrücklich das sichtbare Älterwerden. Runden sind keine Lebensjahre. |
| 2 | Vergessen | B benennt die Ursache. Warten und Schlafen begleiten die Situation, erklären aber laut Tür 22 nicht den Verlust des Alters. |
| 3 | Teil | C zitiert die bestehende Erkenntnis, dass der Junge ein Teil desselben Schaffners ist. Ein Doppelgänger wäre eine eigenständige Person. |
| 4 | Uhrzeit | D zeigt dieselbe Ankunftszeit 23:47 in beiden Runden, keine bloße Richtung. |
| 5 | Ganzes | C + E: Beide sind bereits Teile eines ursprünglich einzigen Menschen. Ein Paar wären zwei eigenständige Menschen; ein Teil wäre weiterhin unvollständig. Das Ergebnis ist ausdrücklich eine Hypothese. |

Die logische Wortzuordnung ist eindeutig bei dieser Auslegung (12 Wörter: 5 richtige, 7 Ablenkungen; jedes richtige Wort wird nur einmal eingetragen). Zu jeder Lücke zusätzlich den passenden Deckel anklicken, damit nicht bloß anhand der Grammatik geraten wird. Wahl und Beleg sind getrennt reversibel; kein Tipp zwangsweise. Nach Fehlern nur die betroffene Lücke dezent markieren, richtige nicht zurücksetzen.

H-Tipp 1: Welche Veränderung hast du mit eigenen Augen gesehen, und was erklärt sie? H-Tipp 2: Verwende für die ersten vier Lücken je eine Karte; die fünfte verbindet die beiden Gesichter mit dem gemeinsamen Handeln.

### 2. Verrät der Bericht zu viel?

**Wenn er die Vereinigung als sicher bestätigt, ja.** Dann nähme er dem Schnitt und dem Erwachen die Überraschung. In der bedingten Form ist er richtig: Das Publikum kann hoffen und selbst einen Plan haben, weiß aber noch nicht, ob es gelingt. Der Barkeeper stellt die beiden leeren Gläser nach der richtig begründeten Hypothese dicht zusammen; er könnte eins anheben, sollte es aber noch nicht endgültig wegnehmen. Sein knapper Satz als optionaler Text: „Dann fehlt ja nur noch der Beweis.“ 

Am Ende wird der Bericht erfüllt, und erst die sieben Kerzen, Josephs erwachsenes Gesicht, Mira und die Uhr bestätigen es emotional. Kein Erklärmonolog nach dem Anzünden. Die Laterne für sechs ist stark; nur muss das Hin-und-zurück logisch **vor** der endgültigen Schwelle stattfinden, also als geplanter Geleitweg im Tunnel. Wer den Bahnsteig erreicht, kommt nicht nochmals als verjüngter Fahrgast zurück. Man kann den Weg auf einer Karte planen, dann die tatsächlichen Abschiede inszenieren. Die vorhandenen 24 Ticks sind lösbar (Beispiel mit 1,2,3,4,5,8: 1+2 hin 2, 1 zurück 1, 5+8 hin 8, 2 zurück 2, 1+2 hin 2, 1 zurück 1, 3+4 hin 4, 2 zurück 2, 1+2 hin 2; Summe 24). Alle zulässigen Lösungen bis 24 akzeptieren.

### 3. Schwächstes verbleibendes Rätsel und Ersatz

**Heizer.** Der emotionale Satz „Der braucht mich gar nicht“ ist ausgezeichnet. Die Mechanik mit drei Zahlenrädern und drei summierten Veränderungen wiederholt jedoch Ventile summieren aus einem früheren Wagen (im Briefing ausdrücklich als schon vorhanden aufgeführt). Die Lösung 4/3/6 stimmt, aber die Spielerin kann sie als Gleichungssystem oder durch systematisches Drehen abhaken; ich würde die Aussage über das Loslassen behalten und anders erspielen. (Auch Miras Aufstellrätsel ist nah an der früheren Sitzordnung; wichtig bleibt dort die neue Bedeutung der Papa-Figur, nicht die Platzrätsel-Länge.)

**Ersatz: Das kleine selbstlaufende Prüfmodell des Heizers.** Kein reales Kessel- oder Bahnsystem. Eine fiktive Miniatur aus Holz und Messing mit drei kleinen Anzeigescheiben links, Mitte, rechts (je dunkel/hell) und einer mechanischen Warnfahne. Der Heizer hält jeweils einen Schieber fest, weil er glaubt, die Fahne würde sonst falsch reagieren. Man setzt stattdessen drei austauschbare Regelplättchen ein. Das ist ein kleines *Bedingungs-/Logikschaltungsrätsel*, weder Ventilrechnung noch Rohrdrehung, keine Reaktion auf Zeit, kein Ton.

- Eingänge A, B und C je dunkel (0) oder hell (1).
- Steckplatz X verarbeitet A und B, Steckplatz Y verarbeitet B und C, Steckplatz Z verarbeitet die sichtbaren Ausgaben X und Y.
- Für jeden Steckplatz ist jedes der vier Regelplättchen verfügbar, Wiederholung ausdrücklich erlaubt. Auf jedem Plättchen ist die komplette kleine Bildregel abgebildet; im Spiel dunkle/helle Kreise statt bloßer Zahlen.
- Ziele stehen als acht kleine Testbilder auf einem Prüfzettel. Die Fahne soll nur ausgeklappt sein, wenn sich nicht alle drei Anzeigen einig sind. Sind alle drei gleich, ruht sie. Testbilder lassen sich in beliebiger Reihenfolge anwählen und beliebig oft wiederholen. Keine automatische Verriegelung bei Fehler.

| Eingaben der Regel (links, rechts) | Beide hell | Mindestens eine hell | Genau eine hell | Beide gleich |
| --- | ---: | ---: | ---: | ---: |
| 00 | 0 | 0 | 0 | 1 |
| 01 | 0 | 1 | 1 | 0 |
| 10 | 0 | 1 | 1 | 0 |
| 11 | 1 | 1 | 0 | 1 |

| A B C | Soll: Warnfahne Z | X (Lösung) | Y (Lösung) |
| --- | ---: | ---: | ---: |
| 000 | 0 | 0 | 0 |
| 001 | 1 | 0 | 1 |
| 010 | 1 | 1 | 1 |
| 011 | 1 | 1 | 0 |
| 100 | 1 | 1 | 0 |
| 101 | 1 | 1 | 1 |
| 110 | 1 | 0 | 1 |
| 111 | 0 | 0 | 0 |

**Einzige Lösung:** X = genau eine hell; Y = genau eine hell; Z = mindestens eine hell. Alle 4³ = 64 Regelkombinationen wurden mit den acht Testbildern enumeriert: nur diese Kombination passt zu allen Vorgaben. Die Spielerin sieht jeden Zwischenzustand, nicht erst am Ende eine rote Lampe. Es ist keine echte Regelung für eine Maschine, nur das Modell, mit dem sich der Heizer vom Gedanken verabschiedet, pausenlos eingreifen zu müssen.

**Aha:** Gesucht ist ein kleines System, das in jeder Stellung selbst entscheidet, statt ein bestimmter optimaler Wert. Aus zwei Beobachtungen benachbarter Anzeigen entsteht die richtige gemeinsame Warnung. Wenn alle Testbilder stimmen, bewegt das Modell die Fahne selbstständig. Der Heizer nimmt die Hand weg, das Modell läuft weiter. Sein vorhandener emotionaler Satz bleibt. Zwei freiwillige Tipps: (1) Vergleiche erst A mit B und B mit C. (2) Ein einziger Unterschied reicht, damit die Fahne ausklappt.

## Abschluss der Diskussionsrunde

Zustimmung zu Claudes Kernentscheidungen: Lichtkammer statt Lampentafel, eigene Spuren und Ticks Getriebe/Hand beibehalten, Rundgang mit sechs Kerzen statt vier bereits bekannter Aktenfragen, letzter Fall als neue Hypothese, Perspektivwechsel in die Lok, fairer Signalablauf, stiller 3D-Ausgang. Klare Änderungen: 45-Minuten-Ziel für Tür 23 beibehalten, Rillenschloss sinnvoll vertiefen, auf Reset-Padding beim Steg verzichten, Heizer durch eigenständiges Logikrätsel ersetzen. Die drei berechneten neuen Beispiele stehen oben mit vollständigen Werten und Lösungen. Keine Spieländerung und keine Veröffentlichung von mir.
