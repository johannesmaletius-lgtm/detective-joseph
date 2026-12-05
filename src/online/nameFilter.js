// Unanständige Wörter und Namen in Spielernamen.
//
//   isBadName('Joseph')  → false
//
// Benutzt beim Konto-Anlegen (loginForm.js – solche Namen kann man nicht nehmen) und in Bestenliste und
// Rangliste auf der Endkarte (andere Spieler mit solchen Namen werden ausgeblendet).
// Der Name wird vorher vereinfacht: klein, Umlaute ausgeschrieben, 0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s,
// alles außer Buchstaben weg, doppelte Buchstaben einfach („Fiiiick“, „F.i.c.k“, „5chei55e“ fallen auch auf).

// Teile, die nirgends in einem harmlosen Namen vorkommen – irgendwo im Namen gefunden = gesperrt.
// (schon vereinfacht geschrieben: keine doppelten Buchstaben, keine Umlaute)
const ANYWHERE = [
  // deutsch
  'fick', 'fotze', 'votze', 'muschi', 'schwanz', 'pimel', 'penis', 'vagina', 'titen', 'arschloch', 'arschgeige',
  'arschfick', 'scheis', 'schise', 'kacke', 'pise', 'wichs', 'wixe', 'hure', 'schlampe', 'bums', 'porno',
  'sperma', 'sex', 'orgasm', 'dildo', 'onanie', 'masturb', 'vergewalt', 'pedo', 'paedo', 'kinderf',
  'schwuchtel', 'spast', 'misgeburt', 'hurensohn', 'neger', 'nigga', 'niger', 'kanake', 'zigeuner', 'judensau',
  'behindert', 'mongo',
  // englisch
  'fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'cock', 'dick', 'pussy', 'boob', 'tits', 'fag', 'blowjob',
  'rape', 'anus', 'buthole', 'jerkof', 'cum', 'motherf', 'retard', 'bastard', 'ashole', 'wanker', 'twat',
  // Namen und Zeichen
  'hitler', 'adolf', 'goebels', 'gobels', 'himler', 'goering', 'mengele', 'eichman', 'nazi', 'heil',
  'hakenkreuz', 'fuehrer', 'fuhrer', 'reichsf', 'waffens', 'gestapo', 'nsdap', 'hamas', 'binladen', 'osama',
  'stalin', 'mussolini', 'polpot', 'breivik',
];

// Kurze Wörter, die nur als ganzes Wort im Namen gesperrt sind – sonst trifft es harmlose Namen
// (Anna, Hans, Kassandra, Sauer …).
const WHOLE_WORD = [
  'arsch', 'as', 'ass', 'anal', 'titte', 'tite', 'tit', 'sau', 'drecksau', 'schwein', 'idiot', 'depp', 'trottel',
  'bloed', 'blod', 'opfer', 'loser', 'nutte', 'nuten', 'hoe', 'ss', 'sa', 'hh', 'npd', 'sieg', 'penner', 'pisser',
  'kacker', 'wixer', 'wichser', 'schwul', 'homo', 'lesbe', 'gay', 'isis', 'taliban', 'putin',
];

// Diese harmlosen Wörter/Namen enthalten zufällig etwas aus ANYWHERE – sie werden vorher herausgenommen.
const HARMLESS = [
  'heiler', 'heilig', 'heilbron', 'heilman', 'heilen', 'theil', 'cumin', 'cumber', 'cumulus', 'scunthorpe',
  'dickens', 'dickinson', 'hitchcock', 'cockpit', 'peacock', 'hancock', 'babcock', 'susex', 'esex', 'midlesex',
  'adolfo', 'documen', 'circum', 'bumstead', 'therapist', 'drape', 'grape', 'rapeseed', 'scrape', 'pedro',
  'pedal', 'speedo', 'torpedo', 'orthopedi', 'encyclopedi', 'uranus', 'janus', 'manus', 'kanus', 'nigeria',
  'lokfuehrer', 'lokfuhrer', 'zugfuehrer', 'zugfuhrer', 'fuehrerschein', 'reisefuehrer', 'mongolei',
];

export function simplify(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[0@41!3$57|]/g, (c) => ({ 0: 'o', '@': 'a', 4: 'a', 1: 'i', '!': 'i', '|': 'i', 3: 'e', $: 's', 5: 's', 7: 't' })[c]);
}

const squeeze = (text) => text.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');

export function isBadName(name) {
  const simple = simplify(name);
  let joined = squeeze(simple);
  for (const word of HARMLESS) joined = joined.split(squeeze(word)).join('_');
  if (ANYWHERE.some((part) => joined.includes(squeeze(part)))) return true;
  const words = simple.split(/[^a-z]+/).filter(Boolean).map(squeeze);
  const whole = WHOLE_WORD.map(squeeze);
  return words.some((word) => whole.includes(word)) || /k\W*k\W*k/.test(simple);
}
