# Tür 24: Heiligabend (60 Minuten)

**Der eine Satz:** Joseph geht noch einmal durch den ganzen Zug und hilft jedem, das Eine loszulassen, das ihn hält. Dann ist er selbst dran.

**Was besonders ist**
- **Der Zug leert sich.** Man geht zurück in sechs Wagen, die man kennt. Wer mitkommt, macht hinter sich das Licht aus.
- **Sechs Kerzen.** Jeder gibt Joseph eine Kerze für die Laterne. Am Ende brennt oben am Baum in der Stube eine Kerze noch nicht. Das ist die siebte, seine eigene. Dieses Bild gibt es schon, jetzt bekommt es seinen Sinn.
- **Das Lied.** Alle summen am Anfang zusammen Molls Lied. Mit jedem, der geht, fehlt eine Stimme. Am Bahnsteig kommen sie eine nach der anderen zurück.
- **Zwischenstand.** Nach jedem Fahrgast wird gespeichert.

| | Teil | Minuten |
| --- | --- | --- |
| 1 | Mütze und Durchsage | 6 |
| 2 | Sechs Fahrgäste, Reihenfolge frei | 6 × 6 = 36 |
| 3 | Eine Laterne für sechs | 7 |
| 4 | Zu zweit an der Weiche | 6 |
| 5 | Kilometer 24,7 und das Ende | 5 |

## 1. Die Durchsage

Wie gebaut: Mütze auf, nur die besetzten Wagen einschalten, den Ruf sprechen. Neu: **Niemand kommt.** Aus jedem Wagen antwortet eine Stimme mit einem Grund, warum es gerade nicht geht. Auf der Tafel leuchten sechs Lampen. Die Tafel ist ab jetzt der Wagenplan: Lampe anklicken, hingehen.

## 2. Sechs Fahrgäste

### Bruno, Speisewagen: Das Festessen

„Ich kann nicht weg. Um 23:47 muss alles auf dem Tisch stehen.“ Drei Flammen, eine Stunde, eingeteilt in zwölf Felder zu fünf Minuten. Zehn Bestellzettel, die man auf die Flammen zieht.

| Gericht | Felder | bestellt von |
| --- | --- | --- |
| Gans | 9 | Heizer |
| Soße | 3 | Heizer |
| Rotkohl | 6 | Oma Ilse |
| Klöße | 4 | Mira |
| Suppe | 5 | Herr Moll |
| Maronen | 3 | Oma Ilse |
| Glühwein | 2 | Barkeeper |
| Pudding | 4 | Mira |
| Forelle | 4 | Herr K. |
| Omelett | 3 | Herr Tick |

- Die Soße braucht den Bratensaft: gleich nach der Gans, auf derselben Flamme.
- Der Pudding muss abkühlen: Er ist als Erstes fertig.
- Die Maronen kommen in den Rotkohl, höchstens drei Felder, bevor er fertig ist.
- Klöße und Glühwein gehen heiß auf den Tisch: Beide enden genau um 23:47.

Es passen nie alle zehn. **Aha:** Bruno kocht immer noch für zwei, die schon zu Hause sind. Nimmt man die Zettel von Herrn K. und Herrn Tick weg, geht es auf das Feld genau auf. Lösung: Gans, Soße / Suppe, Maronen, Klöße / Pudding, Rotkohl, Glühwein.

### Oma Ilse, Schlafwagen: Das Strickmuster

Ilse strickt seit Jahren an derselben Reihe, weil sie das Muster vergessen hat. Am Rand stehen Zahlen: So viele rote Maschen liegen in dieser Reihe hintereinander. 10 × 10 Maschen, nur mit Logik zu lösen.

- Reihen: 2 / 4 1 / 7 / 8 / 10 / 1 2 1 / 1 2 1 / 8 / 3 3 / 3 3
- Spalten: 1 / 7 / 3 3 / 4 3 / 8 / 8 / 4 3 / 3 3 / 9 / 1

**Aha:** Masche für Masche entsteht ein Haus mit Schornstein. „Das ist unser Haus. Jetzt weiß ich, wo ich hinwill.“ Dann kettet sie ab.

### Der Barkeeper, Barwagen: Die letzte Runde

Er hat für jeden, der verschwunden ist, das Glas stehen lassen. Fünf Gläser, in jedem vier Schichten durcheinander, dazu zwei leere. Umfüllen nur auf dieselbe Farbe oder in ein leeres Glas. Die Farben haben auch Zeichen.

Start, von unten nach oben: B K W G / R K B G / G W G K / R W B K / R B W R / leer / leer. Lösbar in 18 Schritten (`proben.mjs`).

**Aha:** Am Ende sind fünf Gläser voll und zwei leer. Auf den Deckeln unter den leeren steht „Joseph“ und „ich“. Er trinkt nichts, er stellt sie um.

### Herr Moll, Musiksalon: Das Ende vom Lied

Moll hat das Lied nie zu Ende gespielt. „Wenn es aus ist, ist die Nacht aus.“ In der Spieldose liegt eine leere Walze: vier Töne (G A H D), zwölf Schläge. Man setzt die Stifte und hört jederzeit, was man hat.

- Es klingt vorwärts wie rückwärts (Tür 12).
- Es endet D H A G (Tür 12).
- Es springt nie: Auf jeden Ton folgt derselbe oder ein Nachbar.
- Nur ein einziges Mal klingt ein Ton zweimal hintereinander.
- Das hohe D klingt viermal.

Lösung: G A H D H D D H D H A G. **Aha:** Die Walze hat dreizehn Schläge. Der letzte bleibt leer. „Die Stille gehört dazu.“

### Der Heizer, Kesselwagen: Ohne ihn

Der Zug muss bis Kilometer 24,7 weiterfahren, also muss jemand schaufeln. Drei Räder (Kohle, Wasser, Dampf, je 0 bis 8), drei Zeiger (Druck, Wasserstand, Glut). Nach jedem Umlauf sieht man, wohin die Zeiger wandern.

- Druck: + 3 je Kohle, − 2 je Wasser, − 1 je Dampf
- Wasserstand: + 2 je Wasser, − 1 je Dampf
- Glut: + 1 je Kohle, − 1 je Wasser, − 1 immer

Die Regeln stehen nirgends als Formel. Der Heizer sagt sie in seinen Worten, und man sieht sie beim Ausprobieren. Einzige Lösung: Kohle 4, Wasser 3, Dampf 6. **Aha:** Gesucht ist nicht der höchste Druck, sondern die Stellung, in der sich nichts mehr bewegt. Er nimmt die Hände weg und wartet. Nichts passiert. „Der braucht mich gar nicht.“

### Mira, Spielzimmer: Der Bahnsteig

Das Puppenhaus aus Tür 15, dieselben Figuren. Mira sagt, wer wo steht, vom Zug aus gezählt:

- „Mama steht ganz vorne. Und Herr K. hält ihr den Schirm.“
- „Oma steht zwischen mir und Bruno, sonst nascht er.“
- „Ich bin weiter vorne als Bruno.“
- „Herr K. nicht neben Herrn Moll. Der singt so laut.“

Lösung: Mama, Herr K., Mira, Oma, Bruno, Herr Moll. Eine Figur bleibt übrig: Papa. In Tür 15 war richtig, ihn auf den Bahnsteig zu stellen. **Aha:** Diesmal wartet er nicht. Er gehört in den Zug, der ankommt. Mira: „Diesmal kommst du mit.“

## 3. Eine Laterne für sechs

Alle sechs stehen am Zugende, die Laterne mit ihren Kerzen brennt. Der Tunnel dauert 24 Ticks. Höchstens zwei gehen zusammen, immer mit Laterne, also muss sie jemand zurückbringen. Zu zweit geht man so schnell wie der Langsamere.

| Mira | Barkeeper | Herr Moll | Bruno | Heizer | Oma Ilse |
| --- | --- | --- | --- | --- | --- |
| 1 | 2 | 3 | 4 | 5 | 8 |

Naheliegend: Mira ist die Schnellste und begleitet jeden. Das dauert **26**, und bei 25 wird es nicht mehr hell. **Aha:** Die zwei Langsamsten gehen zusammen. Dann sind es genau 24. Es gibt mehrere Wege mit 24, jeder zählt.

Bei jedem Versuch geht die Zahl der Ticks sichtbar hoch und das Licht wird schwächer. Reicht es nicht, stehen alle wieder am Zug, ohne Strafe.

**Danach** der Bahnsteig: Martha, Herr K., Herr Tick und seine Tochter warten. Die Stimmen des Liedes kommen zurück, und die Bahnhofsuhr zeigt 23:46. Sie springt erst ganz am Ende um.

## 4. Zu zweit an der Weiche

Plombe auf wie bisher. Dahinter liegt ein Kasten mit vier Schaugläsern und vier Hebeln. In der Lok hängt derselbe Kasten. Joseph hört den anderen Joseph nur über den Lautsprecher. Er hat das Dienstbuch, der andere hat die zweite Hälfte der Zeichen. Vier Zeichen gibt es: Tunnel, Laterne, Glocke, Turm.

Dienstbuch, Seite 7. Es gilt die erste Regel, die passt:
1. Zeigen beide Kästen auf derselben Leitung dasselbe Zeichen: diesen Hebel.
2. Zeigt die Lok ein Zeichen zweimal: den Hebel unter diesem Zeichen bei dir.
3. Sonst: den Hebel, auf dessen Leitung die Lok den Turm zeigt.

| Runde | Josephs Gläser | Der andere sagt „von links“ | Richtig | Falle |
| --- | --- | --- | --- | --- |
| 1 | Laterne, Glocke, Tunnel, Turm | Tunnel, Tunnel, Laterne, Turm | 3 | 4 |
| 2 | Tunnel, Turm, Laterne, Glocke | Tunnel, Glocke, Glocke, Laterne | 4 | 1 |
| 3 | Glocke, Tunnel, Laterne, Turm | Tunnel, Glocke, Turm, Laterne | 2 | 3 |

**Aha:** Die beiden schauen sich an. Sein Links ist Josephs Rechts, wie im Spiegelwagen (Tür 9). Alle drei Runden haben eine Falle für den, der nicht spiegelt. In einer vierten Runde fragt der andere, und Joseph muss ihm die Gläser so ansagen, dass er sie versteht.

## 5. Kilometer 24,7 und das Ende

Bleibt: Probelauf, Kelle, „Jetzt!“, Entgleisen, der Gang durch den zerstörten Wagen, Stille, Stube, Abspann. Neu ist nur, dass auf dem Baum schon sechs Kerzen brennen, wenn Joseph aufwacht. Die siebte zündet er selbst an, und die Uhr springt auf 23:47.

## Wege, die wir verworfen haben

- **Alles im Schaffnerabteil.** Schneller gebaut, aber eine Stunde in einem Raum. Das Gefühl, den Zug zu leeren, fehlt.
- **Die alten Rätsel noch einmal, nur schwerer.** Bringt Länge, aber keine Überraschung.

## Wo wir Hilfe brauchen

- Welcher der sechs Fahrgäste ist am schwächsten? Verdächtig ist der Barkeeper, sein Rätsel kennt man vom Handy.
- Sechsmal hintereinander „Person hat ein Problem, Joseph löst es“: Wie wird der Rhythmus abwechslungsreich?
- Ein Satz je Fahrgast beim Überreichen der Kerze. Kurz, ohne Kitsch.
