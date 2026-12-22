// Die Spielzeit ist eine Empfehlung, kein Echtzeitlimit. Nur die beiden langen
// Kalendertüren erhalten den Hinweis auf ihrem normalen Startbild.
const ESTIMATE = { 23: '45–60 Minuten', 24: '60–90 Minuten' };

export function wagonStartCard(number, title) {
  const card = { kind: 'title', title: `Wagen ${number}`, subtitle: title, continueText: 'Klicken zum Starten' };
  const estimate = ESTIMATE[number];
  if (!estimate) return card;
  return {
    ...card,
    notice: {
      heading: 'Nimm dir ausreichend Zeit',
      message: 'Dieser Wagen ist deutlich länger als die bisherigen.',
      estimate: `Empfohlene Spielzeit: etwa ${estimate}.`,
      pause: 'Du kannst deinen Spielstand auch später fortsetzen.',
    },
    options: ['Wagen starten'],
    continueText: 'Starte den Wagen, wenn du bereit bist.',
  };
}
