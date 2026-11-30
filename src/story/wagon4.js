import { BILL_SPOT, CUP_X, GLASS_BASE, GLASS_X, POISON_GLASS, drawRegister, registerSpots, SEAT_SLOTS, drawBill, drawMenu, drawNameCard, drawSeatingPlan, drawTray } from './art/wagon4.js';
import { finishWagon, hintFor, inTunnel, skipIntro, tunnels, waitForTunnel, wagonIntro } from './wagonCommon.js';

// ============================================================================================
//  WAGEN 4 – Der Speisewagen (Koch Bruno)
// ============================================================================================
//
// Am Ende von Wagen 3 stand in einem Brief: „Morgen verschwindet jemand. Achte auf die Gläser.“
// Koch Bruno deckt jede Runde für sechs Tische – für Gäste, die nie kommen. Jemand hat die
// Namenskärtchen vertauscht, und Bruno weiß nicht mehr, wer wo sitzt.
//
// DIE RÄTSEL
//   1. Tischordnung: Bruno erinnert sich in Bruchstücken (Gespräch), dazu Spuren an den Stühlen
//      (grüner Strickschal = Frau Ilse, Fliegerbrille = J.). Lösung:
//         Tisch 1 (hinten links)  Herr Tick      Tisch 4 (hinten rechts)  Herr Moll
//         Tisch 2 (Mitte links)   Frau Ilse      Tisch 5 (Mitte rechts)   J.
//         Tisch 3 (vorne links)   Herr K.        Tisch 6 (vorne rechts)   Dame mit Tochter
//   2. Das vergiftete Glas: Im ersten Tunnel schleicht jemand ans Tablett. Danach riecht Glas 5
//      nach Bittermandel. Bruno serviert „vorne rechts anfangen, rechts nach hinten, links wieder
//      nach vorne“, Kakao für die, die zu jung für Wein sind (J. an Tisch 5, die Tochter an Tisch 6):
//      Glas 1 Dame (6), J. übersprungen, Glas 2 Moll (4), Glas 3 Tick (1), Glas 4 Ilse (2),
//      Glas 5 Herr K. (3). Das muss man selbst ausrechnen und Bruno sagen („Das Giftglas ist für …“).
//   3. Bruno lässt niemanden ans Tablett. Nur wenn die Räder in der Kurve quietschen, dreht er sich
//      zum Herd und hält sich die Ohren zu – dann nimmt Joseph Glas 5 und die Rechnung darunter.
//   4. Die Kasse muss stimmen: 7 Personen × (3 + 9 + 2) = 98, Wein 5 × 4 = 20, Kakao 2 × 2 = 4
//      → 122 an der Registrierkasse → die Tür entriegelt sich.
//
// Ergebnis: Das Opfer sollte Herr K. sein.

const SOLUTION = ['tick', 'ilse', 'k', 'moll', 'j', 'lady']; // Tisch 1 … 6
const START = ['k', 'j', 'tick', 'lady', 'moll', 'ilse'];    // so liegen die Kärtchen am Anfang
const NAMES = { tick: 'Herr Tick', ilse: 'Frau Ilse', k: 'Herr K.', moll: 'Herr Moll', j: 'J.', lady: 'Dame mit Tochter' };
const REGISTER_CODE = '122';
const POISON = POISON_GLASS; // das fünfte Glas (gezählt ab 0: 4)

export const wagon4 = {
  flags: {},
  startItems: ['flashlight', 'knife'],
  recap: [
    'Wagen 1: Aufgewacht in einem Nachtzug, der im Kreis fährt. In jedem Tunnel springt alles zurück – nur was ich bei mir trage, bleibt.',
    'Meine eigene Akte: Fall „Der verschwundene Nachtzug“. Im Tunnel verschwindet jede Runde ein Fahrgast.',
    'Wagen 3: Ein Brief an J. aus „Runde 108“: „Morgen verschwindet jemand. Achte auf die Gläser.“',
  ],

  setup(story) {
    story.flags.cluesHeard = 0;
  },

  async intro(story) {
    await wagonIntro(story, {
      number: 4,
      title: 'Der Speisewagen',
      lines: [
        'Der Speisewagen. Es riecht nach Braten und Kerzenwachs.',
        '„Achte auf die Gläser“, stand in dem Brief. Hier stehen jede Menge Gläser.',
      ],
    });
  },

  skipIntro: (story) => skipIntro(story),

  // ---------------------------------------------------------------- Anklickbare Stellen
  hotspots: {
    bruno: {
      look: (story) => story.say(story.flags.metBruno
        ? 'Bruno. Er rührt in seinen Töpfen, als käme gleich der ganze Zug zum Essen.'
        : 'Ein Koch mit gewaltigem Schnurrbart. Er sieht aus, als hätte er seit Jahren nicht geschlafen.'),
      use: (story) => talkToBruno(story),
      items: {
        poisonGlass: (story) => showGlassToBruno(story),
        bill: 'Bruno: „Meine Rechnung! Rechnen müssen Sie selbst, junger Mann – ich hab zu tun.“',
        menu: 'Bruno: „Die Karte kenne ich auswendig. Seit hundert Runden dieselbe.“',
        flashlight: 'Ich leuchte ihm nicht ins Gesicht. Er hat ein Messer in der Hand.',
        knife: 'Lieber nicht. Bruno hat das größere Messer.',
      },
    },

    tray: {
      look: (story) => story.say(story.flags.glassTaken
        ? 'Die Gläser auf der Durchreiche. Eins fehlt – das habe ich.'
        : 'Auf der Durchreiche steht ein Tablett: fünf Gläser Rotwein, zwei Tassen Kakao.'),
      use: (story) => openTray(story),
    },

    menu: {
      look: 'Eine Speisekarte, am Schrank festgesteckt.',
      use: (story) => readMenu(story),
    },

    register: {
      look: async (story) => {
        await story.say('Eine prächtige Registrierkasse aus Messing. Drei Reihen Tasten, eine Kurbel.');
        if (story.flags.registerOpen) await story.say('Die Kasse stimmt. Die Tür ist entriegelt.');
        else if (story.flags.heardRegisterRule) await story.say('„Die Tür geht erst auf, wenn die Kasse stimmt“, sagt Bruno.');
      },
      use: (story) => useRegister(story),
      items: {
        bill: (story) => useRegister(story),
        knife: 'Die Kasse aufbrechen? Bruno steht direkt daneben.',
      },
    },

    door: {
      look: 'Die Tür nach vorne. Kein Schloss, kein Griff – nur ein Riegel, der mit einem Kabel zur Kasse führt.',
      use: (story) => tryDoor(story),
      items: { knife: 'Der Riegel sitzt innen. Da komme ich nicht ran.' },
    },

    scarf: {
      look: async (story) => {
        await story.say('Ein grüner Schal über der Stuhllehne. Selbstgestrickt – und noch nicht fertig. Die Stricknadeln stecken noch drin.');
        story.flags.sawScarf = true;
        story.note('Am Tisch Mitte links (Tisch 2) hängt ein halb fertiger, grüner Strickschal.');
      },
      use: 'Der gehört jemandem, der gerne strickt. Ich lasse ihn hängen.',
    },
    goggles: {
      look: async (story) => {
        await story.say('Eine Fliegerbrille, über die Stuhllehne gehängt. Genau wie meine …');
        await story.say('Ich taste nach meiner Stirn. Meine ist noch da. Dann gehört die hier … einem anderen J.?');
        story.flags.sawGoggles = true;
        story.note('Am Tisch Mitte rechts (Tisch 5) hängt eine Fliegerbrille – genau wie meine.');
      },
      use: 'Ich habe schon eine. Ich lasse sie hängen.',
    },
    coatBrown: { look: 'Ein brauner Wollmantel. In der Tasche nur Krümel.', use: 'Nur Krümel in den Taschen.' },
    coatGrey: {
      look: 'Ein grauer Damenmantel. In der Tasche ein kleiner, roter Kinderhandschuh und ein Zettel: „Mira – nicht wieder den Hasen liegen lassen! Papa wartet am Bahnsteig.“',
      use: 'Ein Kinderhandschuh in der Manteltasche. Eine Mutter mit Kind also.',
    },
    towel: { look: 'Ein Geschirrtuch. Brunos wahrscheinlich.', use: 'Das gehört in die Küche.' },

    tableLH: table(0),
    tableLM: table(1),
    tableLV: table(2),
    tableRH: table(3),
    tableRM: table(4),
    tableRV: table(5),

    kitchen: {
      look: 'Brunos Küche: Töpfe, Pfannen, ein Herd, auf dem etwas brodelt. Es riecht wunderbar.',
      use: 'Bruno würde mich mit dem Kochlöffel verjagen.',
    },
    cabinet: { look: 'Ein Schrank voller Tischdecken und Kerzen.', use: 'Tischdecken, Servietten, Kerzen. Nichts für mich.' },
    jar: { look: 'Wieder ein Glas mit grün leuchtender Flüssigkeit. „Probe 41“. Wie im ersten Abteil.' },
    window: {
      look: (story) => story.say(story.isDark ? 'Draußen nur Tunnelwand.' : 'Draußen Schnee, Wald – und der Turm mit dem roten Licht. Immer derselbe.'),
      use: (story) => waitForTunnel(story, 'Ich schaue kurz hinaus und warte auf den Tunnel …'),
    },
  },

  items: {
    bill: { look: (story) => readBill(story) },
    menu: { look: (story) => readMenu(story) },
  },

  hint: (story) => hintFor(story, currentGoal(story)),

  onSqueal(story) {
    if (story.flags.registerOpen) return;
    story.character('bruno').act('ears', Math.max(0.5, story.squealUntil - story.motion.time));
    if (!story.flags.squealSeen && story.flags.trayGuarded && !story.isBusy) {
      story.flags.squealSeen = true;
      story.respond(async () => {
        await story.speakAs('bruno', 'Aaah, dieses Quietschen! Meine armen Ohren!');
        await story.say('Er kneift die Augen zu und hält sich die Ohren zu. Jetzt sieht er nicht zum Tablett …');
      });
    }
  },

  async onTunnel(story, inside) {
    if (inside) {
      story.flags.tunnels = tunnels(story) + 1;
      story.game.closeViewsInDark();
      if (story.flags.tunnels === 1) {
        await story.idle();
        story.sound('footsteps');
        await story.wait(1.2);
        story.sound('glass');
        await story.speakAs('bruno', 'He! Wer ist da an meinem Tablett?!');
        await story.say('Da war jemand! Direkt neben mir, im Dunkeln.');
      }
      return;
    }
    // nach dem Tunnel: Das Glas, das Joseph mitgenommen hat, steht wieder auf dem Tablett
    if (story.flags.tunnels === 1) {
      story.flags.poisoned = true;
      await story.idle();
      await story.speakAs('bruno', 'Licht! Na also. Wo war ich … ach ja, der Wein.');
      story.note('Im ersten Tunnel war jemand im Dunkeln an Brunos Tablett mit den Gläsern.');
    }
    if (story.flags.glassTaken && !story.flags.glassBack) {
      story.flags.glassBack = true;
      await story.idle();
      await story.say('Auf dem Tablett stehen wieder fünf Gläser. Das fünfte ist zurück – obwohl ich es bei mir trage.');
    }
  },
};

// ============================================================================================
//  Bruno
// ============================================================================================

async function talkToBruno(story) {
  const f = story.flags;
  if (!f.metBruno) {
    f.metBruno = true;
    await story.say('Guten Abend …?');
    await story.speakAs('bruno', 'Ah! Ein Gast! Endlich! Bruno, Koch des Speisewagens. Setzen Sie sich, setzen Sie sich!');
    await story.speakAs('bruno', 'Ach nein, warten Sie – die Kärtchen! Jemand hat alle Namenskärtchen vertauscht.');
    await story.speakAs('bruno', 'Und ich weiß nicht mehr, wer wo sitzt. Jede Runde decke ich neu, und jede Runde vergesse ich es wieder.');
    story.note('Koch Bruno deckt sechs Tische fürs Weihnachtsmenü. Jemand hat die Namenskärtchen vertauscht – Bruno weiß nicht mehr, wer wo sitzt.');
  }
  for (;;) {
    const topics = [
      { id: 'who', text: 'Wer sitzt denn wo?', done: f.cluesHeard >= 6 },
      { id: 'order', text: 'Wie servieren Sie den Wein?', done: f.heardOrder, when: Boolean(f.seatingDone) },
      { id: 'victim', text: 'Ich weiß, für wen das Giftglas ist.', when: Boolean(f.seatingDone && f.sniffedPoison && f.heardOrder && !f.victimKnown) },
      { id: 'door', text: 'Wie komme ich durch die Tür nach vorne?', done: f.heardRegisterRule },
      { id: 'guests', text: 'Wo sind Ihre Gäste?', done: f.askedGuests },
      { id: 'bye', text: 'Ich sehe mich weiter um.' },
    ].filter((topic) => topic.when !== false);
    const choice = await story.choose(topics);
    const topic = topics[choice]?.id ?? 'bye';
    if (topic === 'bye') return;
    if (topic === 'who') await brunoRemembers(story);
    if (topic === 'order') await brunoOrder(story);
    if (topic === 'victim') await nameVictim(story);
    if (topic === 'door') await brunoDoor(story);
    if (topic === 'guests') await brunoGuests(story);
  }
}

// Bruno erinnert sich in Bruchstücken – bei jeder Frage an zwei mehr
const CLUES = [
  {
    say: ['Herr Tick sitzt hinten – so nah an der Tür wie möglich. Er will immer als Erster raus.', 'Und auf der Küchenseite, damit er sein Essen als Erster bekommt.'],
    note: 'Bruno: Herr Tick sitzt hinten (nah an der Tür) und auf der Küchenseite (links).',
  },
  {
    say: ['Herr Moll sitzt Herrn Tick genau gegenüber, über den Gang. Die beiden streiten jede Runde über den Takt der Räder.'],
    note: 'Bruno: Herr Moll sitzt Herrn Tick genau gegenüber, auf der anderen Seite des Gangs.',
  },
  {
    say: ['Frau Ilse strickt. Immer. Sogar zwischen Suppe und Braten. Immer grüne Wolle.'],
    note: 'Bruno: Frau Ilse strickt immer – mit grüner Wolle.',
  },
  {
    say: ['Die Dame mit ihrer Kleinen sitzt auf der rechten Seite, weit weg vom Küchendunst.', 'Aber nicht neben Herrn Moll! Der summt beim Essen, das kann die Kleine nicht leiden.'],
    note: 'Bruno: Die Dame mit Tochter sitzt rechts – aber nicht direkt neben Herrn Moll.',
  },
  {
    say: ['Der junge Herr J. trägt eine Fliegerbrille. So wie Sie, ha!', 'Er bekommt Kakao. Für Wein ist er zu jung – siebzehn, glaube ich.'],
    note: 'Bruno: J. trägt eine Fliegerbrille wie ich. Er ist erst siebzehn und bekommt Kakao statt Wein.',
  },
  {
    say: ['Und Herr K.? Der sagt jede Runde: „Mir egal, wo ich sitze.“ Er nimmt den Platz, der übrig bleibt.'],
    note: 'Bruno: Herr K. nimmt den Platz, der übrig bleibt.',
  },
];

async function brunoRemembers(story) {
  const f = story.flags;
  if (f.cluesHeard >= CLUES.length) {
    await story.speakAs('bruno', 'Mehr weiß ich nicht. Steht doch alles in Ihrem Büchlein, oder?');
    return;
  }
  await story.speakAs('bruno', 'Wer wo sitzt … Lassen Sie mich nachdenken …');
  for (const clue of CLUES.slice(f.cluesHeard, f.cluesHeard + 2)) {
    for (const line of clue.say) await story.speakAs('bruno', line);
    story.note(clue.note);
  }
  f.cluesHeard = Math.min(CLUES.length, f.cluesHeard + 2);
  if (f.cluesHeard < CLUES.length) await story.speakAs('bruno', 'Da war noch mehr … fragen Sie mich gleich noch mal.');
  else {
    await story.speakAs('bruno', 'Das ist alles. Ordnen Sie die Kärtchen? Meine Hände sind voller Bratensoße.');
    story.note('Die Kärtchen liegen auf den Tischen. Wenn ich auf einen Tisch klicke, kann ich sie neu verteilen.');
  }
}

async function brunoOrder(story) {
  story.flags.heardOrder = true;
  await story.speakAs('bruno', 'Immer gleich: Die Gläser stehen auf dem Tablett in der Reihenfolge, in der ich sie bringe.');
  await story.speakAs('bruno', 'Ich fange vorne rechts an und gehe auf der rechten Seite nach hinten. Dann auf der linken Seite wieder nach vorne.');
  await story.speakAs('bruno', 'Wer zu jung für Wein ist, kriegt Kakao – der kommt zuletzt.');
  story.note('Bruno serviert die fünf Weingläser vom Tablett der Reihe nach: Er fängt vorne rechts an, geht rechts nach hinten und links wieder nach vorne. Wer Kakao bekommt, wird beim Wein übersprungen.');
  await checkVictim(story);
}

async function brunoDoor(story) {
  story.flags.heardRegisterRule = true;
  await story.speakAs('bruno', 'Die Tür? Die geht erst auf, wenn die Kasse stimmt. Vorschrift vom Schaffner!');
  await story.speakAs('bruno', 'Das ganze Weihnachtsmenü, für alle Gäste, auf Heller und Pfennig. Die Rechnung schreibe ich, sobald ich weiß, wer wo sitzt.');
  story.note('Bruno: Die Tür nach vorne geht erst auf, wenn die Kasse stimmt – die Summe des ganzen Weihnachtsmenüs für alle Gäste.');
}

async function brunoGuests(story) {
  story.flags.askedGuests = true;
  await story.speakAs('bruno', 'Die kommen gleich! … Glaube ich.');
  await story.speakAs('bruno', 'Wissen Sie, manchmal kommt es mir vor, als hätte ich dieses Essen schon hundertmal gekocht. Für niemanden.');
  await story.say('Hundertmal dasselbe Essen. Wie die Runden.');
}

async function showGlassToBruno(story) {
  if (story.flags.showedGlass) return story.speakAs('bruno', 'Nehmen Sie das weg! Ich will es nicht sehen!');
  story.flags.showedGlass = true;
  if (!story.flags.victimKnown) {
    story.flags.showedGlass = false;
    await story.say('Erst will ich wissen, wer dieses Glas bekommen hätte. Dann zeige ich es Bruno.');
    return;
  }
  await story.say('Bruno, riechen Sie mal. Das ist das Glas für Tisch drei.');
  story.sound('sniff');
  await story.wait(0.8);
  await story.speakAs('bruno', 'Bittermandel?! In MEINEM Wein?');
  await story.speakAs('bruno', 'Der Wein … den hat mir ein junger Mann gebracht. Mit Schal und Fliegerbrille. „Ein Geschenk vom Schaffner, für Tisch drei“, hat er gesagt.');
  await story.say('Ein junger Mann mit Schal und Fliegerbrille? Das klingt wie … ich.');
  story.note('Bruno: Den Wein brachte ihm ein junger Mann mit Schal und Fliegerbrille – „ein Geschenk vom Schaffner, für Tisch drei“. Das klingt wie ich.');
}

// ============================================================================================
//  Tische und Tischordnung
// ============================================================================================

function table(index) {
  return {
    look: async (story) => {
      const card = currentCard(story, index);
      await story.say(`Tisch ${index + 1}. Gedeckt für ${index === 5 ? 'zwei' : 'einen'}. Auf dem Kärtchen steht: „${NAMES[card]}“.`);
      if (!story.flags.seatingDone && !story.flags.cardsNoticed) {
        story.flags.cardsNoticed = true;
        await story.say('Bruno sagt, die Kärtchen sind vertauscht.');
      }
    },
    use: (story) => openSeating(story),
  };
}

function currentCard(story, index) {
  const placement = story.flags.seatingDone ? SOLUTION : (story.game.views.arrange.memory.seating ? placementFromMemory(story) : START);
  return placement[index];
}

function placementFromMemory(story) {
  const memory = story.game.views.arrange.memory.seating;
  return SEAT_SLOTS.map((_, i) => Object.keys(memory).find((id) => memory[id].slot === i) ?? START[i]);
}

async function openSeating(story) {
  if (inTunnel(story)) return story.say('Im Dunkeln kann ich die Kärtchen nicht lesen.');
  if (story.flags.seatingDone) return story.say('Die Kärtchen liegen richtig. Bruno ist glücklich.');
  if (!story.flags.metBruno) await story.say('Namenskärtchen. Vielleicht weiß der Koch, wer wo sitzt.');
  const solved = await story.view('arrange', {
    id: 'seating',
    title: 'Die Namenskärtchen',
    slots: SEAT_SLOTS,
    tokens: START.map((id, i) => ({ id, label: NAMES[id], w: 120, h: 44, slot: i })),
    drawBackground: drawSeatingPlan,
    drawToken: drawNameCard,
    check: (placement) => placement.every((id, i) => id === SOLUTION[i]),
    help: 'Kärtchen auf einen anderen Tisch ziehen oder anklicken, dann Tisch anklicken (sie tauschen)  ·  Rechtsklick: zurück',
  });
  if (!solved) return;
  story.flags.seatingDone = true;
  await story.cutscene(async () => {
    await story.say('So müsste es stimmen.');
    await story.speakAs('bruno', 'Ja! JA! Genau so! Herr Tick hinten links, Frau Ilse, dann Herr K. vorne links …');
    await story.speakAs('bruno', 'Herr Moll, der junge J., und vorne rechts die Dame mit der Kleinen. Jetzt weiß ich es wieder!');
    await story.speakAs('bruno', 'Dann schreibe ich schnell die Rechnung … so … und unter das Tablett damit, wie immer.');
  });
  story.note('Tischordnung gelöst: Tisch 1 Herr Tick, 2 Frau Ilse, 3 Herr K. (vorne links), 4 Herr Moll, 5 J., 6 Dame mit Tochter. Bruno hat die Rechnung unter das Tablett gelegt.');
  await checkVictim(story);
}

// ============================================================================================
//  Tablett, Gläser, Rechnung
// ============================================================================================

async function openTray(story) {
  if (inTunnel(story)) return story.say('Im Dunkeln stoße ich nur die Gläser um.');
  const f = story.flags;
  const spots = () => [
    ...GLASS_X.map((x, i) => (i === POISON && f.glassTaken && !f.glassBack ? null : { id: `glass${i}`, x: x - 46, y: GLASS_BASE - 184, w: 92, h: 190, label: `Glas ${i + 1}` })).filter(Boolean),
    ...CUP_X.map((x, i) => ({ id: `cup${i}`, x: x - 50, y: 470 + i * 6, w: 104, h: 96, label: 'Kakao' })),
    ...(f.seatingDone && !f.billTaken ? [{ id: 'bill', ...BILL_SPOT, label: 'Rechnung' }] : []),
  ];
  await story.view('picture', {
    draw: (ctx) => drawTray(ctx, { taken: f.glassTaken && !f.glassBack, bill: f.seatingDone && !f.billTaken }),
    spots,
    area: { x: 40, y: 40, w: 1200, h: 650 },
    help: 'Klicken: an einem Glas riechen oder es nehmen  ·  Rechtsklick: zurück',
    onClick: (spot, view) => clickTray(story, spot, view),
  });
}

async function clickTray(story, spot, view) {
  const f = story.flags;
  if (spot.id.startsWith('cup')) return story.say('Heißer Kakao. Riecht nach Weihnachten.');
  const index = Number(spot.id.slice(5));
  // Nehmen geht nur, wenn Bruno nicht hinsieht
  const take = spot.id === 'bill' || (index === POISON && f.poisoned && f.sniffedPoison);
  if (take) {
    if (!story.squealing) {
      f.trayGuarded = true;
      view.close();
      await story.speakAs('bruno', 'Finger weg von meinem Tablett! Das geht gleich raus!');
      if (!f.squealSeen) await story.say('Er lässt das Tablett keine Sekunde aus den Augen. Ich muss warten, bis er abgelenkt ist.');
      story.note('Bruno lässt mich nichts vom Tablett nehmen. Ich muss abwarten, bis er abgelenkt ist.');
      return;
    }
    if (spot.id === 'bill') return takeBill(story);
    return takeGlass(story);
  }
  story.sound('sniff');
  await story.wait(0.6);
  if (index === POISON && f.poisoned) {
    f.sniffedPoison = true;
    story.sound('dread');
    await story.say('Rotwein … und noch etwas. Bittermandel!');
    await story.say('Das ist Gift. Jemand hat Glas fünf vergiftet – im Dunkeln, im Tunnel.');
    story.note('Glas 5 auf Brunos Tablett riecht nach Bittermandel: Gift! Wer bekommt dieses Glas?');
    await checkVictim(story);
    return;
  }
  await story.say(f.poisoned ? 'Ganz normaler Rotwein.' : 'Rotwein. Riecht ganz normal.');
}

async function takeGlass(story) {
  const f = story.flags;
  if (story.has('poisonGlass')) return story.say('Das Giftglas habe ich schon.');
  f.glassTaken = true;
  f.glassBack = false;
  story.sound('glass');
  story.give('poisonGlass');
  await story.say('Schnell – das Giftglas weg! Bruno merkt nichts.');
  if (f.seatingDone && !f.billTaken) await story.say('Und darunter klemmt die Rechnung.');
}

async function takeBill(story) {
  story.flags.billTaken = true;
  story.sound('paper');
  story.give('bill');
  await story.say('Die Rechnung! Bruno hält sich immer noch die Ohren zu.');
  story.note('Ich habe Brunos Rechnung. Die Summe ist verwischt – ich muss sie selbst ausrechnen.');
}

// Hat Joseph alles beisammen, um auszurechnen, wer das Giftglas bekommen hätte? Ausrechnen muss er
// (die Spielerin) es selbst – und es dann Bruno sagen.
async function checkVictim(story) {
  const f = story.flags;
  if (f.victimReady || f.victimKnown || !f.seatingDone || !f.sniffedPoison || !f.heardOrder) return;
  f.victimReady = true;
  await story.say('Ich weiß, wer wo sitzt, wie Bruno serviert und welches Glas vergiftet ist. Damit kann ich ausrechnen, wer Glas fünf bekommt.');
  story.note('Wer bekommt Glas 5? Tischordnung, Brunos Reihenfolge und den Kakao zusammennehmen – und es dann Bruno sagen.');
}

// „Das Giftglas ist für …“ – Joseph nennt Bruno einen Namen
async function nameVictim(story) {
  const f = story.flags;
  const people = ['tick', 'ilse', 'k', 'moll', 'j', 'lady'];
  const choice = await story.choose([
    'Für Herrn Tick.', 'Für Frau Ilse.', 'Für Herrn K.', 'Für Herrn Moll.', 'Für J.', 'Für die Dame mit der Tochter.',
    'Ich zähle lieber noch mal nach.',
  ]);
  const who = people[choice];
  if (!who) return;
  if (who !== 'k') {
    await story.speakAs('bruno', 'Was reden Sie da? So serviere ich nicht. Zählen Sie noch mal nach – vorne rechts fange ich an!');
    return;
  }
  f.victimKnown = true;
  await story.cutscene(async () => {
    await story.say('Vorne rechts die Dame: Glas eins. J. kriegt Kakao. Herr Moll: Glas zwei. Dann links nach vorne: Herr Tick drei, Frau Ilse vier …');
    story.sound('dread');
    await story.say('… und Glas fünf an Tisch drei. Herr K. Das vergiftete Glas ist für Herrn K.!');
    await story.speakAs('bruno', 'Für Herrn K.? Aber … warum denn?');
  });
  story.note('Das Giftglas (Glas 5) geht an Tisch 3 – an Herrn K. Jemand will Herrn K. loswerden.');
}

async function readMenu(story) {
  story.sound('paper');
  await story.card({ draw: drawMenu });
  if (story.flags.menuRead) return;
  story.flags.menuRead = true;
  if (!story.has('menu')) story.give('menu');
  story.note('Speisekarte: Suppe 3, Braten 9, Pudding 2, Rotwein 4, Kakao 2, Kaffee 1 Mark. Wein nur für Erwachsene.');
}

async function readBill(story) {
  story.sound('paper');
  await story.card({ draw: drawBill });
  if (story.flags.billRead) return;
  story.flags.billRead = true;
  await story.say('Die Summe ist verwischt. Rotwein, wie passend.');
  story.note('Rechnung: 6 Tische, an jedem 1 Gast, an Tisch 6 die Dame mit Tochter. Für jeden Suppe, Braten, Pudding und ein Getränk (Wein oder Kakao). Die Summe ist verwischt.');
}

// ============================================================================================
//  Kasse und Tür
// ============================================================================================

async function useRegister(story) {
  if (story.flags.registerOpen) return story.say('Die Kasse stimmt schon. Die Tür ist offen.');
  if (inTunnel(story)) return story.say('Im Dunkeln sehe ich die Tasten nicht.');
  const f = story.flags;
  f.registerDigits ??= [0, 0, 0];
  let tries = 0;
  const opened = await story.view('picture', {
    state: { digits: f.registerDigits, crank: 0, turning: 0, shake: 0, drawer: 0 },
    draw: (ctx, view) => drawRegister(ctx, view.state, story.scene.background),
    spots: registerSpots(),
    update: (dt, view) => {
      const s = view.state;
      s.shake = Math.max(0, s.shake - dt * 2.5);
      if (s.turning > 0) {
        s.crank = Math.min(1, s.crank + dt * 1.6);
        if (s.crank >= 1) s.turning = 0;
      }
      if (s.opening) s.drawer = Math.min(1, s.drawer + dt * 4);
    },
    help: 'Tasten: Betrag einstellen  ·  Kurbel: abrechnen  ·  Rechtsklick: zurück',
    opaque: true,
    onClick: async (spot, view) => {
      const s = view.state;
      if (s.opening) return;
      if (spot.id.startsWith('key')) {
        const row = Number(spot.id[3]), digit = Number(spot.id[4]);
        s.digits[row] = digit;
        story.sound('click');
        return;
      }
      // Kurbel: einmal herumdrehen, dann zeigt sich, ob die Kasse stimmt
      s.crank = 0;
      s.turning = 1;
      story.sound('wheel');
      await story.wait(0.65);
      tries += 1;
      if (s.digits.join('') === REGISTER_CODE) {
        s.opening = true;
        story.sound('register');
        await story.wait(1.1);
        view.close(true);
      } else {
        s.shake = 1;
        story.sound('wrong');
      }
    },
  });
  if (opened) {
    f.registerOpen = true;
    await story.wait(0.3);
    story.sound('unlock');
    await story.speakAs('bruno', 'Hundertzweiundzwanzig Mark! Die Kasse stimmt! Hören Sie? Die Tür ist auf.');
    story.note('Die Kasse stimmt: 122 Mark. Die Tür nach vorne ist entriegelt.');
    return;
  }
  if (tries === 0 || inTunnel(story)) return;
  await story.speakAs('bruno', f.billRead ? 'Falsch! Rechnen Sie noch mal nach – für jeden Gast!' : 'Was tippen Sie da? Erst die Rechnung, dann die Kasse!');
}

async function tryDoor(story) {
  if (!story.flags.registerOpen) {
    await story.say('Zu. Der Riegel rührt sich nicht.');
    if (!story.flags.heardRegisterRule) await story.say('Ein Kabel führt vom Riegel zur Registrierkasse. Seltsam.');
    return;
  }
  if (!story.flags.victimKnown) {
    await story.say('Die Tür ist offen. Aber erst will ich wissen, wem das Gift gilt – und es Bruno sagen.');
    return;
  }
  await story.cutscene(async () => {
    await story.speakAs('bruno', 'Sie gehen? Aber das Essen …');
    await story.say('Bruno – wenn Herr K. kommt: Geben Sie ihm kein Glas von diesem Tablett.');
    await story.speakAs('bruno', 'Herr K.? Der schläft doch im Schlafwagen, Abteil vier. Er kommt jede Runde zu spät.');
    story.note('Herr K. schläft im Schlafwagen, Abteil 4. Ich muss ihn finden, bevor er sein Glas trinkt.');
    story.sound('door');
    await story.wait(0.8);
    await finishWagon(story, {
      number: 4,
      title: 'Ende von Wagen 4',
      lines: ['Das vergiftete Glas war für Herrn K. bestimmt.'],
      nextTitle: 'im Schlafwagen',
    });
  });
}

// ============================================================================================
//  Tipps
// ============================================================================================

function currentGoal(story) {
  const f = story.flags;
  if (!f.metBruno) return { id: 'bruno', lines: ['Der Koch steht neben der Küche. Vielleicht weiß er etwas über die Gläser.', 'Bruno anklicken und mit ihm reden.'] };
  if (!f.seatingDone) {
    if (f.cluesHeard < 6) {
      return { id: `clues${f.cluesHeard}`, lines: [
        'Bruno weiß nicht mehr, wer wo sitzt. Wenn ich ihn frage, fällt ihm vielleicht mehr ein.',
        'Bruno mehrmals fragen: „Wer sitzt denn wo?“ – bei jeder Frage erinnert er sich an mehr.',
      ] };
    }
    return { id: 'seating', lines: [
      'Brunos Erinnerungen stehen im Notizbuch. Dazu die Dinge an den Stühlen: der grüne Strickschal, die Fliegerbrille.',
      'Frau Ilse strickt mit grüner Wolle → Tisch 2. J. trägt eine Fliegerbrille → Tisch 5. Herr Tick sitzt hinten auf der Küchenseite → Tisch 1, Herr Moll gegenüber → Tisch 4.',
      'Die Dame mit Tochter sitzt rechts, aber nicht neben Herrn Moll → Tisch 6. Herr K. bekommt den letzten Platz → Tisch 3. Auf einen Tisch klicken und die Kärtchen tauschen.',
    ] };
  }
  if (!f.poisoned) {
    return { id: 'tunnel', lines: [
      '„Achte auf die Gläser.“ Noch riechen alle Gläser normal. Vielleicht passiert etwas im Tunnel.',
      'Am Fenster kann ich auf den Tunnel warten.',
    ] };
  }
  if (!f.sniffedPoison) return { id: 'sniff', lines: ['Im Tunnel war jemand am Tablett. Ich sollte noch einmal an den Gläsern riechen.', 'Das Tablett ansehen und an den Gläsern riechen.'] };
  if (!f.heardOrder) return { id: 'order', lines: ['Glas 5 ist vergiftet. Aber wer bekommt es? Bruno fragen, wie er den Wein serviert.', 'Bruno fragen, in welcher Reihenfolge er serviert.'] };
  if (!f.victimKnown) {
    return { id: 'victim', lines: [
      'Brunos Weg: vorne rechts anfangen, rechts nach hinten, links wieder nach vorne. Wer Kakao kriegt, wird übersprungen. Wer bekommt das fünfte Glas?',
      'Tisch 6 (Dame) Glas 1, Tisch 5 (J., Kakao) übersprungen, Tisch 4 Glas 2, Tisch 1 Glas 3, Tisch 2 Glas 4 – und Tisch 3 Glas 5. Das Bruno sagen.',
    ] };
  }
  if (!f.billTaken) {
    return { id: 'bill', lines: [
      'Unter dem Tablett liegt Brunos Rechnung. Aber Bruno passt auf.',
      'Wenn die Räder in der Kurve quietschen, hält Bruno sich die Ohren zu. Genau dann ans Tablett!',
      'Das Tablett öffnen und warten, bis das Quietschen kommt – dann schnell auf die Rechnung klicken.',
    ] };
  }
  if (!f.registerOpen) {
    return { id: 'register', lines: [
      'Die Kasse muss stimmen. Auf der Rechnung steht, was jeder bekommt, auf der Speisekarte stehen die Preise.',
      'Wie viele Personen? Sechs Tische, an Tisch 6 zwei. Jeder bekommt Suppe, Braten und Pudding: 3 + 9 + 2 = 14 Mark.',
      'Kakao bekommen die, die zu jung für Wein sind: J. (siebzehn) und die Tochter. Alle anderen bekommen Wein.',
      '7 × 14 = 98. Dazu 5 × Wein zu 4 = 20 und 2 × Kakao zu 2 = 4. Zusammen 122.',
    ] };
  }
  return { id: 'door', lines: ['Die Kasse stimmt. Die Tür nach vorne ist offen.', 'Einfach durch die Tür nach vorne gehen.'] };
}
