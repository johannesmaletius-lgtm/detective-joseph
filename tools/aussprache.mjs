// Wie ein Satz GESPROCHEN wird, wenn er Ziffern oder römische Zahlen enthält.
// Die Stimme liest „1 Runde“ sonst als „eins Runde“, „24. Dezember“ als „vierundzwanzig Dezember“ usw.
// Links steht der Satz wie im Spiel (bleibt auf dem Bildschirm so), rechts ausgeschrieben für ElevenLabs.
// voice-generate.mjs nimmt die rechte Fassung und warnt bei jedem gesprochenen Satz, der noch Ziffern hat.
// Ändert sich ein Satz im Spiel, hier links mitändern (sonst warnt das Skript).
export const AUSSPRACHE = {
  "Genau 25 bar. Daran drehe ich nichts mehr.":
    "Genau fünfundzwanzig Bar. Daran drehe ich nichts mehr.",
  "Mein Blatt unter der Tür von Abteil 4 ist weg. Der Tunnel hat es geschluckt.":
    "Mein Blatt unter der Tür von Abteil vier ist weg. Der Tunnel hat es geschluckt.",
  "Unter Bett vier! Abteil 4 – das ist Herrn K.s Abteil.":
    "Unter Bett vier! Abteil vier – das ist Herrn K.s Abteil.",
  "Der Tunnel ist kein Ende. Er ist der Ausgang. Wer durchgeht, bekommt seine Jahre zurück und steht um 23:47 am Bahnsteig. So, wie der Zug ankommen sollte.":
    "Der Tunnel ist kein Ende. Er ist der Ausgang. Wer durchgeht, bekommt seine Jahre zurück und steht um dreiundzwanzig Uhr siebenundvierzig am Bahnsteig. So, wie der Zug ankommen sollte.",
  "Ruhig, Junge. Noch wird es hell. Noch eine Runde. Bei 24,7.":
    "Ruhig, Junge. Noch wird es hell. Noch eine Runde. Bei vierundzwanzig Komma sieben.",
  "Abteil 4 – da soll Herr K. schlafen.":
    "Abteil vier – da soll Herr K. schlafen.",
  "„RINGBAHN – gültig für 1 Runde.“ Kein Abfahrtsort, kein Ziel. Die lasse ich stecken.":
    "Ringbahn – gültig für eine Runde. Kein Abfahrtsort, kein Ziel. Die lasse ich stecken.",
  "Runde 108. Die Runde, in der Herr K. verschwand.":
    "Runde hundertacht. Die Runde, in der Herr K. verschwand.",
  "„Weihnachtsfeier · Zug 24“ … keine Platte drin. Nur ein Stück Notenpapier.":
    "Weihnachtsfeier, Zug vierundzwanzig … keine Platte drin. Nur ein Stück Notenpapier.",
  "„Zum Gedenken an den Weihnachtszug vom 24. Dezember, der seinen Bahnhof nie erreichte.“":
    "Zum Gedenken an den Weihnachtszug vom vierundzwanzigsten Dezember, der seinen Bahnhof nie erreichte.",
  "23:47. Der Zug ist nie angekommen. Und der Schaffner ist in den Tunnel gelaufen.":
    "Dreiundzwanzig Uhr siebenundvierzig. Der Zug ist nie angekommen. Und der Schaffner ist in den Tunnel gelaufen.",
  "Im Archiv sind nur noch Ausgaben vom 24. Dezember. Immer wieder der 24.":
    "Im Archiv sind nur noch Ausgaben vom vierundzwanzigsten Dezember. Immer wieder der Vierundzwanzigste.",
  "Ganz unten, in der Schublade „24. – 25. Dez.“: eine einzige Zeitung vom 25. Dezember!":
    "Ganz unten, in der Schublade vierundzwanzigster bis fünfundzwanzigster Dezember: eine einzige Zeitung vom fünfundzwanzigsten Dezember!",
  "23:41. Sechs Minuten, bevor der Zug ankommen sollte, hat er gewarnt.":
    "Dreiundzwanzig Uhr einundvierzig. Sechs Minuten, bevor der Zug ankommen sollte, hat er gewarnt.",
  "„Weiche 7 falsch.“ Niemand hat es gehört.":
    "Weiche sieben falsch. Niemand hat es gehört.",
  "„Wer ist schon zu Hause.“ Abgehakt: die Frau des Schaffners, Runde eins. Bis Herr K., Runde 108.":
    "Wer ist schon zu Hause. Abgehakt: die Frau des Schaffners, Runde eins. Bis Herr K., Runde hundertacht.",
  "Auf der letzten Seite eine Tabelle: „Tunnel. Runde 1: drei Ticks. Runde 60: sieben. Runde 109: elf. Danach jede Runde einer mehr …“":
    "Auf der letzten Seite eine Tabelle: Tunnel. Runde eins: drei Ticks. Runde sechzig: sieben. Runde hundertneun: elf. Danach jede Runde einer mehr …",
  "Die Fahrstraße bis Weiche 7 steht.":
    "Die Fahrstraße bis Weiche sieben steht.",
  "Die Fahrstraße steht – vom Ring bis an Weiche 7. Die Tür ist entriegelt.":
    "Die Fahrstraße steht – vom Ring bis an Weiche sieben. Die Tür ist entriegelt.",
  "Jetzt fehlt nur noch Weiche 7 selbst. Der rote Hebel.":
    "Jetzt fehlt nur noch Weiche sieben selbst. Der rote Hebel.",
  "Die Lok im Tunnel. Die Gleise teilen sich – Weiche 7. Der Zug biegt ab.":
    "Die Lok im Tunnel. Die Gleise teilen sich – Weiche sieben. Der Zug biegt ab.",
  "Ein Blatt Papier. „Akte J. – Seite 1“. Das ist eine Seite aus meiner Akte!":
    "Ein Blatt Papier. Akte J. – Seite eins. Das ist eine Seite aus meiner Akte!",
  "Zwei Seiten. Seite 2 und Seite 3!":
    "Zwei Seiten. Seite zwei und Seite drei!",
  "Offen! Seine Sachen tauchen erst ab Runde 109 auf. Dann verschwindet er erst im nächsten Tunnel – am Ende von Runde 108.":
    "Offen! Seine Sachen tauchen erst ab Runde hundertneun auf. Dann verschwindet er erst im nächsten Tunnel – am Ende von Runde hundertacht.",
  "Reihe 3, Platz 12. Die Dose ist auf!":
    "Reihe drei, Platz zwölf. Die Dose ist auf!",
  "Abteil 1. Leer.":
    "Abteil eins. Leer.",
  "Abteil 2. Leer.":
    "Abteil zwei. Leer.",
  "Abteil 3 – die Tür steht offen. Da schläft die alte Dame.":
    "Abteil drei – die Tür steht offen. Da schläft die alte Dame.",
  "Abteil 4. Die Tür ist offen. Herrn K.s Abteil.":
    "Abteil vier. Die Tür ist offen. Herrn K.s Abteil.",
  "Abteil 4. Abgeschlossen. Ich schaue durchs Schlüsselloch … dunkel. Der Schlüssel steckt von innen!":
    "Abteil vier. Abgeschlossen. Ich schaue durchs Schlüsselloch … dunkel. Der Schlüssel steckt von innen!",
  "Zwölf Schließfächer aus Blech, nummeriert von 1 bis 12.":
    "Zwölf Schließfächer aus Blech, nummeriert von eins bis zwölf.",
  "Auf dem Etikett steht: „Probe 41“. Ich will gar nicht wissen, wovon.":
    "Auf dem Etikett steht: Probe einundvierzig. Ich will gar nicht wissen, wovon.",
  "Acht lose Briefe, jeder mit einem runden Stempel: „Runde 14“, „Runde 3“, „Runde 21“ …":
    "Acht lose Briefe, jeder mit einem runden Stempel: Runde vierzehn, Runde drei, Runde einundzwanzig …",
  "Der Brief an J. steckt in der Rohrpost. Leitung 3. Das ist die Station rechts neben der Tür.":
    "Der Brief an J. steckt in der Rohrpost. Leitung drei. Das ist die Station rechts neben der Tür.",
  "Wieder ein Glas mit grün leuchtender Flüssigkeit. „Probe 41“. Wie im ersten Abteil.":
    "Wieder ein Glas mit grün leuchtender Flüssigkeit. Probe einundvierzig. Wie im ersten Abteil.",
  "Hut – Runde 109, Lager 7. Schal – 110, Lager 2. Brille – 112, Lager 4. Spazierstock – 115, Lager 9.":
    "Hut – Runde hundertneun, Lager sieben. Schal – hundertzehn, Lager zwei. Brille – hundertzwölf, Lager vier. Spazierstock – hundertfünfzehn, Lager neun.",
  "Fünf Kabel, alle verschieden dick. Und fünf Sicherungen von 6 bis 25 Ampere.":
    "Fünf Kabel, alle verschieden dick. Und fünf Sicherungen von sechs bis fünfundzwanzig Ampere.",
  "Ein Mischpult mit Reglern für jeden Wagen. Wagen 1, 2, 3 … bis 24. Die Regler sind alle unten.":
    "Ein Mischpult mit Reglern für jeden Wagen. Wagen eins, zwei, drei … bis vierundzwanzig. Die Regler sind alle unten.",
  "Oben ein Tunnel. Und bei der 50 ein roter Strich.":
    "Oben ein Tunnel. Und bei der Fünfzig ein roter Strich.",
  "Zeitungen auf Holzstangen. Alle vom 24. Dezember. Immer dieselbe Ausgabe.":
    "Zeitungen auf Holzstangen. Alle vom vierundzwanzigsten Dezember. Immer dieselbe Ausgabe.",
  "Zusammengeschnürte Zeitungsbündel. Alle vom 24. Dezember.":
    "Zusammengeschnürte Zeitungsbündel. Alle vom vierundzwanzigsten Dezember.",
  "Die Zeitung vom 25. Dezember. Auf dem Foto: der Schaffner allein auf dem Bahnsteig. Seine Frau und seine Tochter saßen im Zug.":
    "Die Zeitung vom fünfundzwanzigsten Dezember. Auf dem Foto: der Schaffner allein auf dem Bahnsteig. Seine Frau und seine Tochter saßen im Zug.",
  "Das Funkgerät ist auf 345 kHz eingestellt.":
    "Das Funkgerät ist auf dreihundertfünfundvierzig Kilohertz eingestellt.",
  "Jede Stunde eine neue Frequenz: 120, 135, 165, 210, 270 … Die von 23 Uhr ist verwischt.":
    "Jede Stunde eine neue Frequenz: hundertzwanzig, hundertfünfunddreißig, hundertfünfundsechzig, zweihundertzehn, zweihundertsiebzig … Die von dreiundzwanzig Uhr ist verwischt.",
  "Und: „22:50 – Weihnachtsfeier im Speisewagen. Alle hin! Funk bleibt kurz unbesetzt.“":
    "Und: Zweiundzwanzig Uhr fünfzig – Weihnachtsfeier im Speisewagen. Alle hin! Funk bleibt kurz unbesetzt.",
  "345 kHz. Das Rauschen ändert sich …":
    "Dreihundertfünfundvierzig Kilohertz. Das Rauschen ändert sich …",
  "Ich antworte: „Hier Zug 24! Wir hören euch!“ …":
    "Ich antworte: Hier Zug vierundzwanzig! Wir hören euch! …",
  "Zwei Gießkannen auf dem Brett: eine kleine mit 3 Litern, eine große mit 5 Litern.":
    "Zwei Gießkannen auf dem Brett: eine kleine mit drei Litern, eine große mit fünf Litern.",
  "Am 24. sollte „J.“ fahren. Aber dann wurde getauscht … und noch einmal.":
    "Am Vierundzwanzigsten sollte J. fahren. Aber dann wurde getauscht … und noch einmal.",
  "Ein Gleisplan unter Glas. Der Ring, Abzweige, Prellböcke – und Weiche 7, der Weg hinaus.":
    "Ein Gleisplan unter Glas. Der Ring, Abzweige, Prellböcke – und Weiche sieben, der Weg hinaus.",
  "Ein großer roter Hebel. Weiche 7. Er ist verplombt – mit Draht und einem Bleisiegel.":
    "Ein großer roter Hebel. Weiche sieben. Er ist verplombt – mit Draht und einem Bleisiegel.",
  "Genau 25 bar. Grün.":
    "Genau fünfundzwanzig Bar. Grün.",
  "Dreiundzwanzig Uhr dreiundvierzig. Genau da ist der Zug an Weiche 7 abgebogen. Die Luke ist auf.":
    "Dreiundzwanzig Uhr dreiundvierzig. Genau da ist der Zug an Weiche sieben abgebogen. Die Luke ist auf.",
  "Der rote Hebel für Weiche 7. Die Plombe ist ab.":
    "Der rote Hebel für Weiche sieben. Die Plombe ist ab.",
  "Der rote Hebel für Weiche 7. Verplombt.":
    "Der rote Hebel für Weiche sieben. Verplombt.",
  "Das Dienstbuch. Am 24. Dezember: getauscht.":
    "Das Dienstbuch. Am vierundzwanzigsten Dezember: getauscht.",
  "Der Gleisplan. Weiche 7 – der Weg aus dem Ring.":
    "Der Gleisplan. Weiche sieben – der Weg aus dem Ring.",
  "Ein Fahrschein, in die Zeitung gesteckt: „Ringbahn – gültig für 1 Runde“.":
    "Ein Fahrschein, in die Zeitung gesteckt: Ringbahn – gültig für eine Runde.",
  "Entwertet. Mit Stempel: „Runde 108“.":
    "Entwertet. Mit Stempel: Runde hundertacht.",
  "Nur Rauschen. Welche Frequenz käme nach 270?":
    "Nur Rauschen. Welche Frequenz käme nach zweihundertsiebzig?",
  "„ZUG 24 SOFORT HALTEN …“":
    "Zug vierundzwanzig sofort halten …",
  "„WEICHE 7 FALSCH …“":
    "Weiche sieben falsch …",
  "Falsch. Wer hat den 24. am Ende wirklich gefahren?":
    "Falsch. Wer hat den Vierundzwanzigsten am Ende wirklich gefahren?",
  "Die Wanduhr zeigt 23:47. Die Zeit, zu der der Zug ankommen sollte. Jetzt ist er angekommen.":
    "Die Wanduhr zeigt dreiundzwanzig Uhr siebenundvierzig. Die Zeit, zu der der Zug ankommen sollte. Jetzt ist er angekommen.",
  "Der Schlüssel von Abteil 4. Das ist das Abteil von Herrn K.":
    "Der Schlüssel von Abteil vier. Das ist das Abteil von Herrn K.",
  "Herrn Molls Lied, wieder ganz. „Für die Weihnachtsfeier – Zug 24“.":
    "Herrn Molls Lied, wieder ganz. Für die Weihnachtsfeier – Zug vierundzwanzig.",
  "Die Zeitung vom 25. Dezember – mit Löchern, wo jemand Wörter herausgeschnitten hat.":
    "Die Zeitung vom fünfundzwanzigsten Dezember – mit Löchern, wo jemand Wörter herausgeschnitten hat.",
  "Die Zeitung vom 25. Dezember: „Weihnachtszug im Tunnel verschollen.“ Rechtsklick zum Lesen.":
    "Die Zeitung vom fünfundzwanzigsten Dezember: Weihnachtszug im Tunnel verschollen. Rechtsklick zum Lesen.",
  "Seite 1 meiner Akte. In meiner Schrift – und ich weiß nicht mehr, wann ich sie geschrieben habe.":
    "Seite eins meiner Akte. In meiner Schrift – und ich weiß nicht mehr, wann ich sie geschrieben habe.",
  "Ich bin bereit. Von hier vorne sehe ich keinen Stein – die Stirnlampe der Lok ist aus. Heb die Kelle und ruf „Jetzt!“ ins Mikrofon, dann ziehe ich. Bei 24,7 – nicht früher, nicht später.":
    "Ich bin bereit. Von hier vorne sehe ich keinen Stein – die Stirnlampe der Lok ist aus. Heb die Kelle und ruf Jetzt! ins Mikrofon, dann ziehe ich. Bei vierundzwanzig Komma sieben – nicht früher, nicht später.",
  "Vorne in der Lok hört er mich. Wir ziehen beide – Weiche 7 springt halb um. Der Zug bäumt sich auf, kreischt – und kippt.":
    "Vorne in der Lok hört er mich. Wir ziehen beide – Weiche sieben springt halb um. Der Zug bäumt sich auf, kreischt – und kippt.",
  "Auf dem Siegel steht: „Weiche 7 – Sicherung gegen Fehlbedienung. Nur gleichzeitig mit dem Hebel in der Lok.“":
    "Auf dem Siegel steht: Weiche sieben – Sicherung gegen Fehlbedienung. Nur gleichzeitig mit dem Hebel in der Lok.",
  "Komisch. Das Gleis ist oben, die Lampe hängt nach unten … Und die Uhr im Bild steht still: 00:00:00.":
    "Komisch. Das Gleis ist oben, die Lampe hängt nach unten … Und die Uhr im Bild steht still: null – null – null.",
  "Runde 109, 110, 112 … Manche Sachen werden erst in späteren Runden gefunden. Und nur eine Karte nennt Herrn K. beim Namen.":
    "Runde hundertneun, hundertzehn, hundertzwölf … Manche Sachen werden erst in späteren Runden gefunden. Und nur eine Karte nennt Herrn K. beim Namen.",
  "Reihe 1, Platz 2. Entwertet in Runde 105.":
    "Reihe eins, Platz zwei. Entwertet in Runde hundertfünf.",
  "Reihe 4, Platz 13. Entwertet in Runde 99.":
    "Reihe vier, Platz dreizehn. Entwertet in Runde neunundneunzig.",
  "Reihe 2, Platz 7. Entwertet in Runde 107. Eine Kinderkarte.":
    "Reihe zwei, Platz sieben. Entwertet in Runde hundertsieben. Eine Kinderkarte.",
  "Reihe 2, Platz 8. Entwertet in Runde 102.":
    "Reihe zwei, Platz acht. Entwertet in Runde hundertzwei.",
  "Das Tonband „CVIII“ – Runde 108. Auf der Hülle steht: „Ruf K. – doppelt so schnell aufgenommen. Nachsatz wie immer.“":
    "Das Tonband mit der römischen Hundertacht – Runde hundertacht. Auf der Hülle steht: Ruf K. – doppelt so schnell aufgenommen. Nachsatz wie immer.",
  "Blende 2, eine Dreißigstelsekunde. Auf! Darin: ein Film. Nicht entwickelt.":
    "Blende zwei, eine Dreißigstelsekunde. Auf! Darin: ein Film. Nicht entwickelt.",
  "Falsch. Wann genau war der Zug an Weiche 7?":
    "Falsch. Wann genau war der Zug an Weiche sieben?",
  "Ein Kreidezeichen. Eins von den Zeichen vom Türschloss in Wagen 1!":
    "Ein Kreidezeichen. Eins von den Zeichen vom Türschloss in Wagen eins!",
  "Alles einsortiert. Leer bleiben die Fächer I, IV, VI und IX.":
    "Alles einsortiert. Leer bleiben die Fächer eins, vier, sechs und neun.",
  "Fertig sortiert. Leer bleiben I, IV, VI und IX.":
    "Fertig sortiert. Leer bleiben eins, vier, sechs und neun.",
  "Weiche 7 springt nur halb um!":
    "Weiche sieben springt nur halb um!",
  "Weiterrollen. Ich muss die Marken für Kilometer 24 und 25 zusammen sehen.":
    "Weiterrollen. Ich muss die Marken für Kilometer vierundzwanzig und fünfundzwanzig zusammen sehen.",
  "„Zeit an Weiche 7“. Ich brauche den Streifen vom Fahrtenschreiber. Weiche 7 liegt bei Kilometer 24,7.":
    "„Zeit an Weiche sieben“. Ich brauche den Streifen vom Fahrtenschreiber. Weiche sieben liegt bei Kilometer vierundzwanzig Komma sieben.",
  "Das war die Probe. Beim nächsten Blick aus dem Fenster gilt es. Sieben Tafeln nach der 24.":
    "Das war die Probe. Beim nächsten Blick aus dem Fenster gilt es. Sieben Tafeln nach der vierundzwanzig.",
  "Nach dem Stein 23 die dritte kleine Tafel treffen.":
    "Nach dem Stein dreiundzwanzig die dritte kleine Tafel treffen.",
  "Zu früh. Erst beim dritten Klick nach Stein 23.":
    "Zu früh. Erst beim dritten Klick nach Stein dreiundzwanzig.",
  "Abteil 1. Leer. Das Bett ist frisch bezogen – da könnte ich mich kurz hinlegen.":
    "Abteil eins. Leer. Das Bett ist frisch bezogen – da könnte ich mich kurz hinlegen.",
  "Bruno: „Unmöglich! Um 23:47 muss alles auf dem Tisch stehen.“":
    "Unmöglich! Um dreiundzwanzig Uhr siebenundvierzig muss alles auf dem Tisch stehen.",
  "Hier vorne hängt derselbe Kasten, Junge. Weiche 7 gibt erst nach, wenn wir viermal dieselbe Leitung treffen. In der Kurve siehst du mich am Fenster. Ich halte dir Tafeln hoch.":
    "Hier vorne hängt derselbe Kasten, Junge. Weiche sieben gibt erst nach, wenn wir viermal dieselbe Leitung treffen. In der Kurve siehst du mich am Fenster. Ich halte dir Tafeln hoch.",
  "Der Glühwein kommt heiß auf den Tisch. Um 23:47, keine Minute früher.":
    "Der Glühwein kommt heiß auf den Tisch. Um dreiundzwanzig Uhr siebenundvierzig, keine Minute früher.",
  "Die Klöße kommen heiß auf den Tisch. Um 23:47, keine Minute früher.":
    "Die Klöße kommen heiß auf den Tisch. Um dreiundzwanzig Uhr siebenundvierzig, keine Minute früher.",
  "Unter dem Hebel klappt ein Kasten auf. Vier Gläser, vier kleine Hebel. Und Seite 7 aus dem Dienstbuch.":
    "Unter dem Hebel klappt ein Kasten auf. Vier Gläser, vier kleine Hebel. Und Seite sieben aus dem Dienstbuch.",
  "Erst der Kasten unter dem roten Hebel. Weiche 7 ist noch verriegelt.":
    "Erst der Kasten unter dem roten Hebel. Weiche sieben ist noch verriegelt.",
  "Sechs Fenster sind hell. Die Bahnhofsuhr zeigt 23:46. Jetzt fehlt nur noch der Zug.":
    "Sechs Fenster sind hell. Die Bahnhofsuhr zeigt dreiundzwanzig Uhr sechsundvierzig. Jetzt fehlt nur noch der Zug.",
  "Sechs Fenster sind hell. Die Bahnhofsuhr zeigt 23:47. Genau wie bei Herrn Tick. Jetzt fehlen nur noch wir zwei.":
    "Sechs Fenster sind hell. Die Bahnhofsuhr zeigt dreiundzwanzig Uhr siebenundvierzig. Genau wie bei Herrn Tick. Jetzt fehlen nur noch wir zwei.",
  "Zu früh. Erst die dritte kleine Tafel nach Stein 23.":
    "Zu früh. Erst die dritte kleine Tafel nach Stein dreiundzwanzig.",
  "Das Fahrgastbuch. Abteil 3: „Bitte nicht wecken.“":
    "Das Fahrgastbuch. Abteil drei: „Bitte nicht wecken.“",
  "Abteil 4. Herr K. hat hier gewohnt. Das Bett ist gemacht.":
    "Abteil vier. Herr K. hat hier gewohnt. Das Bett ist gemacht.",
  "Der Puppenhaus-Bahnhof. Die Uhr steht auf 23:47.":
    "Der Puppenhaus-Bahnhof. Die Uhr steht auf dreiundzwanzig Uhr siebenundvierzig.",
};
