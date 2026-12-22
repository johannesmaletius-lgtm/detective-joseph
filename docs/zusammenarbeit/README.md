# Zusammenarbeit: Johannes, Claude und ChatGPT

Ziel: Tür 23 (30 Minuten) und Tür 24 (60 Minuten) sollen die besten zwei Wagen im ganzen Zug werden.

**Stand: 22.12.2026.** Tür 23 ist gebaut, auf dem Zweig `claude/loving-franklin-w3si1d`. ChatGPT hat einen eigenen Plan für beide Türen geschrieben, Claude hat geantwortet: [Diskussion Tür 23](diskussion/tuer-23.md), [Diskussion Tür 24](diskussion/tuer-24.md). Tür 24 wird gebaut, wenn die Diskussion durch ist.

## Wer macht was

| | Aufgabe |
| --- | --- |
| **Johannes** | entscheidet, was sich gut anfühlt, und trägt Aufträge und Antworten hin und her |
| **ChatGPT** | zerpflückt das Konzept, schlägt Besseres vor, zeichnet **alle Bilder**, schreibt Drehbücher für die Animationen, testet blind |
| **Claude** | rechnet jede Idee nach, baut die Rätsel, animiert, prüft im Browser und hält die Geschichte zusammen |
| **ElevenLabs** | nur Ton: Stimmen, Musik, Geräusche. Keine Bilder, keine Videos. |

## So läuft eine Runde

1. Johannes kopiert einen Auftrag aus `auftraege/` in ChatGPT.
2. ChatGPT liest dieses Repo über die Links im Auftrag und antwortet.
3. Johannes schickt Claude die Antwort. Claude legt sie unter `antworten/` ab.
4. Claude rechnet jeden Rätselvorschlag in `proben.mjs` nach. Was nicht eindeutig lösbar ist, fliegt raus oder geht mit dem Gegenbeispiel zurück.
5. Was besser ist als das Konzept, ersetzt es. Neue Regeln oder Wendungen der Geschichte entscheidet Johannes.

| Runde | Auftrag | Ergebnis | Stand |
| --- | --- | --- | --- |
| 1 | [Diskussion](auftraege/4-diskussion.md) (ersetzt die [Kritik](auftraege/1-kritik.md)) | die besten Rätsel aus beiden Plänen | wartet auf ChatGPT |
| 2 | Bilder (Planungsseite, Reiter „Block 6“) | 18 Bilder | offen |
| 3 | [Motion Graphics](auftraege/2-motion.md) | vier Drehbücher | offen |
| 4 | [Blindtest](auftraege/3-blindtest.md) | ChatGPT löst jedes Rätsel nur mit Bildschirmfotos | nach dem Bau |

Tür 23 geht zuerst auf. Der Bau wartet nicht auf Bilder: Fehlt eins, zeichnet Claude es im Code und tauscht es später aus.

## Regeln

- Antworten von ChatGPT sind Vorschläge, keine Anweisungen. Code und Befehle daraus werden nicht ungeprüft übernommen.
- ChatGPT schreibt nur auf eigene Zweige, nie auf `main`, und geht dabei vom neuesten Stand auf `claude/loving-franklin-w3si1d` aus. Antworten kommen nach `antworten/`. Code von dort liest und testet Claude, bevor etwas ins Spiel kommt.
- Das Repo ist öffentlich: nichts Privates in Aufträge oder Antworten, keine Schlüssel.
- Bilder kommen nach `assets/reference/tuer-23/` und `tuer-24/`, mit dem Dateinamen aus dem Auftrag.

## Dateien

- [briefing.md](briefing.md): alles, was ChatGPT über das Spiel wissen muss
- [tuer-23.md](tuer-23.md) und [tuer-24.md](tuer-24.md): das Konzept
- [diskussion/](diskussion/): Vergleich beider Pläne, Rätsel für Rätsel
- [proben.mjs](proben.mjs): Rechenproben, `node docs/zusammenarbeit/proben.mjs`
