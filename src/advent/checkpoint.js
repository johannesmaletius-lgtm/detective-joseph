import { TEST_MODE } from '../config.js';
import { captureWagon23Progress, restoreWagon23Progress } from '../story/wagon23Progress.js';

// Zwischenstand für die langen Wagen (Tür 23 und 24). Sonst beginnt ein verlassener Wagen von vorn.
//
// Gemerkt wird nur auf diesem Gerät und nur der letzte Stand: Merker des Drehbuchs (story.flags),
// Gegenstände und die Notizen aus diesem Wagen. In Tür 23 zusätzlich stabile Rätselzustände.
// Im Test-Modus nur, solange der Tab offen ist.
//   saveCheckpoint(story)                     merken (nach jedem Abschnitt)
//   if (await offerCheckpoint(story)) …       am Anfang: „Weiter, wo ich war“ – true, wenn wiederhergestellt
//   clearCheckpoint(story)                    Wagen geschafft

const KEY = 'detective-joseph:zwischenstand';
const storage = () => (TEST_MODE ? sessionStorage : localStorage);
const player = (story) => story.game.account?.name ?? '';

export function saveCheckpoint(story) {
  const { startedAt, ...flags } = story.flags;
  try {
    storage().setItem(KEY, JSON.stringify({
      door: story.door,
      player: player(story),
      played: performance.now() - (startedAt ?? performance.now()),
      flags,
      ...(story.door === 23 ? { puzzles23: captureWagon23Progress(story.pieces) } : {}),
      items: story.game.inventory.items,
      notes: story.game.notebook.entries.filter((entry) => !entry.carried).map(({ lap, text }) => ({ lap, text })),
    }));
  } catch {
    // Speichern nicht möglich – das Spiel läuft trotzdem weiter
  }
}

// Nur den Stand dieses Wagens löschen (wer zwischendurch einen alten Wagen spielt, behält den von Tür 23)
export function clearCheckpoint(story) {
  try {
    if (JSON.parse(storage().getItem(KEY))?.door === story.door) storage().removeItem(KEY);
  } catch {
    // nichts
  }
}

export async function offerCheckpoint(story) {
  let saved = null;
  try {
    saved = JSON.parse(storage().getItem(KEY));
  } catch {
    // nicht lesbar → von vorn
  }
  if (!saved?.flags || saved.door !== story.door || saved.player !== player(story)) return false;
  story.game.overlay.fade = 0;
  const choice = await story.game.views.dialogue.open({ options: ['Weiter, wo ich war.', 'Noch einmal von vorn.'] });
  if (choice === 1) {
    clearCheckpoint(story);
    return false;
  }
  Object.assign(story.flags, saved.flags, { startedAt: performance.now() - saved.played });
  if (story.door === 23) Object.assign(story.pieces ??= {}, restoreWagon23Progress(saved.puzzles23, story.flags));
  story.game.inventory.clear(saved.items);
  for (const { lap, text } of saved.notes) story.game.notebook.add(text, lap);
  story.game.notebook.unread = 0;
  return true;
}
