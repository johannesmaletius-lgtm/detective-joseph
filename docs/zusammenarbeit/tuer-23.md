# Tür 23: Der Wartungsgang (45 Minuten)

**Gebaut am 22.12.2026.** Nach der [Diskussion mit ChatGPT](diskussion/tuer-23.md) angepasst: Drei Lichtkammern ersetzen die Lampentafel, das Rillenschloss hat eine vierte Gravur mit fehlender Rille, der Steg fängt nie von vorn an. Ergänzt um zwei Klassiker: das Rillenschloss (Haus vom Nikolaus, Doppelhaus, Weihnachtsbaum in einem Zug) nach Abzweigung 1 und den morschen Steg (Minesweeper, 9 × 6) nach Abzweigung 4. Die Drehscheibe kommt nach Abzweigung 5. Alle Werte stehen in `src/story/wagon23Puzzles.js`.

**Der eine Satz:** Joseph folgt einer Spur durch den Tunnel und merkt, dass es seine eigene ist.

**Was besonders ist:** Der ganze Wagen handelt von Spuren, alles ist zu sehen, nichts muss man hören. Am Anfang folgt Joseph Herrn Ticks Schuhabdrücken. Dann hören sie auf, und daneben läuft eine zweite Spur weiter, hin und zurück, Runde für Runde. Der Schuh passt ihm genau. Am Ende führt er Herrn Tick an der Hand und muss sie loslassen. Damit ist Tür 24 vorbereitet, in der er alle loslässt.

| | Rätsel | Minuten | Aha |
| --- | --- | --- | --- |
| 1 | Die Spuren | 6 | Herr Tick bleibt bei jedem dritten Schritt stehen. Und die zweite Spur ist Josephs eigene. |
| 2 | Karte, sechs Abzweigungen, dazwischen 3 und 4 | 8 | (gibt es schon, bleibt) |
| 3 | Die Lichtkammern | 14 | Eine Laterne ausprobieren und den Widerspruch finden |
| 4 | Die Drehscheibe | 6 | Erst eine schwere Lore von ihrem Platz nehmen, damit eine andere dorthin kann. |
| 5 | Das Torgetriebe | 5 | Ticks Zahnrad ändert nicht die Geschwindigkeit, nur die Richtung. |
| 6 | Die Hand | 1 | Helfen heißt hier loslassen. |

## 1. Die Spuren

Die Kopfhörer setzt Joseph auf wie bisher, ein Klick, kein Rätsel. Dann steht er vor einer Senke voller Wasser. Nur Steinplatten ragen heraus, auf jeder ein Abdruck im Schlamm. Von oben gesehen, ein Schritt geht immer auf die Platte daneben, davor oder dahinter. Tritt er falsch, kippt die Platte, und er steht wieder am Rand.

**Erster Teil, Herrn Ticks Schuhe.** L = linker Schuh, R = rechter Schuh, B = beide Schuhe nebeneinander. Unten geht es los, oben ist das Ufer.

```
R L B R R L R B
R L B L R R R L
B R R R L B L B
B B L B B B R R
R L L L R L L L
L L L R R L R B
```

- Naheliegend ist links, rechts, links, rechts. So kommt man nie hinüber.
- Herr Tick bleibt nach jedem zweiten Schritt stehen und schaut auf seine Uhr. Deshalb die Platten mit beiden Schuhen: links, rechts, beide, links, rechts, beide.
- Zu sehen ist das am Rand, wo seine Spur im trockenen Staub ankommt: L R B L R B.
- Es gibt genau einen Weg, 20 Platten.

**Zweiter Teil, die andere Spur.** Auf der Insel in der Mitte endet Herrn Ticks Spur. Daneben beginnt eine andere, mit einer Kerbe in der Sohle. Jemand hat ihn hinübergeführt. D = Abdrücke in beide Richtungen, H = nur hin, Z = nur zurück, F = fremder Schuh.

```
D D F Z F H D D
D Z D D D D H F
D D D H Z D D D
H H Z D D D H D
F D D Z D H D F
```

- Naheliegend ist, nur den Abdrücken nach vorne zu folgen. Das endet mitten im Wasser.
- Wer jede Runde hin **und zurück** gegangen ist, hat auf sicheren Platten Spuren in beide Richtungen hinterlassen. Genau ein Weg, 13 Platten.
- **Danach** setzt Joseph den Fuß neben den letzten Abdruck. Gleiche Größe, gleiche Kerbe. Er sagt nur: „Der passt.“

## 2. Karte und Abzweigungen

Bleibt wie gebaut: drei Kartenstücke, sechs Abzweigungen, Kreidezeichen, zwei verwischt. Neu ist, dass nach der zweiten Abzweigung die Lichtkammern den Weg versperren und nach der vierten die Drehscheibe. So wiederholt sich nichts.

Bei jedem Abschnitt murmelt Herr Tick ein Stück Erinnerung an seine Tochter. Die drei Stücke ergeben zusammen den Satz, den er draußen sagt.

## 3. Die Lichtkammern

Der Gang ist stockdunkel. Im Kasten hängt ein Plan mit drei Kammern und Haken für kleine Laternen. Eine Laterne leuchtet geradeaus in alle vier Richtungen bis zur Wand. Jedes Feld soll hell sein, keine zwei Laternen dürfen sich anleuchten, und eine Zahl sagt, wie viele Laternen direkt daneben stehen. `#` ist Wand ohne Zahl.

```
Kammer 1      Kammer 2        Kammer 3
. . . . .     . 3 . . . .     . 2 . . . 2 . .
0 1 . . 2     . . . . . .     # . . . . . # .
. . 1 . 1     . 2 . . . .     . . 0 . . . . #
. . 1 . .     . . 2 . . 1     # . . . . 1 . .
1 . . . .     0 2 . . . 0     . 1 . . . . . 1
                              . . 1 . . . 2 .
```

- Kammer 1 (ChatGPT): E1, D2, B3, A4, E4, C5. Ohne Ausprobieren lösbar.
- Kammer 2 (ChatGPT): A1, C1, B2, D3, B4, E4, C5. Einmal „was wäre, wenn“.
- Kammer 3 (Claude): A1, C1, G1, F2, H2, A3, E3, D4, G4, C5, A6, F6, H6. Dreimal „was wäre, wenn“.
- **Danach** gehen die Lampen im Gang eine nach der anderen an, bis ganz hinten Herr Tick zu sehen ist.

## Das Rillenschloss, vierte Gravur (Idee von ChatGPT)

Ein kleiner Tunnel. Vorhandene Rillen: AB, BC, CD, EF, BE, CE, EG, GC. Eine Rille ist herausgebrochen, das lose Stück passt an vier Stellen: BD, AD, CF oder DG. Von der Laterne (A) zum Tor (F), jede Rille genau einmal. Nur mit **BD** geht es, zum Beispiel A B D C G E B C E F.

## 4. Die Drehscheibe

Von oben: eine Scheibe, sechs Gleise wie die Ziffern 2, 4, 6, 8, 10, 12. Auf der Draisine sitzt Herr Tick und schläft. Sie muss auf Gleis 12.

- Die Scheibe trägt einen Wagen. Es kommt immer nur der Wagen heran, der vorne an der Scheibe steht.
- Platz: Gleis 4 und 10 für einen Wagen, alle anderen für zwei.
- Die Schiene auf 4 hat einen Riss, die auf 10 auch: Stein darf auf keins von beiden, Kohle nicht auf 10.
- Kreidezeichen: Kohle gehört auf 2, Stein auf 6, die 12 muss bis auf die Draisine leer sein.

| Gleis | hinten | vorne |
| --- | --- | --- |
| 2 | Stein | Kohle |
| 4 | | |
| 6 | Kohle | Stein |
| 8 | | |
| 10 | Draisine | |
| 12 | Fass | Holz |

Kürzester Weg, 10 Züge: K 2→4, S 2→8, K 4→2, S 6→8, K 6→2, S 8→6, S 8→6, H 12→4, F 12→8, D 10→12.

## 5. Das Torgetriebe

Links die Kurbel (10 Zähne), rechts der Riegel (20 Zähne), dazwischen vier leere Achsen und sechs Räder in der Kiste, dazu Ticks Rad aus Tür 11.

- Auf dem Tor steht: „Viermal rechts herum, dann einmal links.“
- Räder greifen nur, wenn sich die Zähne genau berühren. Sind sie zu groß, passen sie nicht auf die Achse.
- Auswahl: 12, 14, 24, doppelt 20/10, doppelt 24/12, doppelt 18/9 und Ticks Rad mit 16.
- Lösung: Ticks Rad auf die erste obere Achse, das doppelte 20/10 auf die zweite. Zwei Achsen bleiben leer.
- Es ist das einzige Rad mit 16 Zähnen. „Das wirst du vorne brauchen.“

## 6. Die Hand

Das Tor ist offen, Schnee weht herein. Herr Tick steht im Halbschlaf da. Joseph nimmt seine Hand: Man hält die Maus gedrückt und führt ihn Schritt für Schritt zur Schwelle. Im Staub laufen zwei Spuren nebeneinander, genau wie auf der Insel.

An der Schwelle geht es nicht weiter, solange man ihn festhält. Er kann nur allein hinaus. Lässt man die Maus los, lässt Joseph die Hand los. Herr Tick wacht auf und geht. Ab hier läuft das Ende, wie es ist.

## Wo wir Hilfe brauchen

- Die Spuren tragen den ganzen Wagen. Merkt man von selbst, dass Herr Tick alle drei Schritte stehen bleibt?
- Die Drehscheibe ist eine bekannte Rätselart. Geht es überraschender, mit demselben Ort und derselben Länge?
- Ticks drei Erinnerungen: je ein Satz, zusammen ein Bild von seiner Tochter.
