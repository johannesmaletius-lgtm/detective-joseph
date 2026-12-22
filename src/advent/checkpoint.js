import { TEST_MODE } from '../config.js';
import { captureWagon23Progress, restoreWagon23Progress } from '../story/wagon23Progress.js';

// Zwischenstand für die langen Wagen (Tür 23 und 24). Sonst beginnt ein verlassener Wagen von vorn.
//
// Gemerkt wird nur auf diesem Gerät, getrennt nach Wagen und Spieler: Merker des Drehbuchs (story.flags),
// Gegenstände und die Notizen aus diesem Wagen. In Tür 23 und 24 zusätzlich stabile Rätselzustände.
// Im Test-Modus nur, solange der Tab offen ist.
//   saveCheckpoint(story)                     merken (nach jedem Abschnitt)
//   if (await offerCheckpoint(story)) …       am Anfang: „Weiter, wo ich war“ – true, wenn wiederhergestellt
//   clearCheckpoint(story)                    Wagen geschafft

const KEY = 'detective-joseph:zwischenstand';
const storage = () => (TEST_MODE ? sessionStorage : localStorage);
const player = (story) => story.game.account?.name ?? '';
export const checkpointKey = (story) => `${KEY}:${story.door}:${encodeURIComponent(player(story))}`;
const matches = (saved, story) => saved?.flags && saved.door === story.door && saved.player === player(story);

// Frühere Versionen hatten nur einen Schlüssel; Altstände weiter lesen, aber nicht überschreiben,
// wenn ein Spieler freiwillig den anderen Wagen erneut besucht.
function readCheckpoint(story) {
  const box = storage();
  const read = (key) => { try { return JSON.parse(box.getItem(key)); } catch { return null; } };
  const scoped = read(checkpointKey(story));
  if (matches(scoped, story)) return scoped;
  const legacy = read(KEY);
  return matches(legacy, story) ? legacy : null;
}
function clearLegacy(story) {
  try {
    const box = storage();
    if (matches(JSON.parse(box.getItem(KEY)), story)) box.removeItem(KEY);
  } catch { /* Alte oder nicht zugängliche Daten bleiben unangetastet. */ }
}

export function saveCheckpoint(story) {
  const { startedAt, ...flags } = story.flags;
  try {
    storage().setItem(checkpointKey(story), JSON.stringify({
      door: story.door,
      player: player(story),
      played: performance.now() - (startedAt ?? performance.now()),
      flags,
      ...(story.door === 23 ? { puzzles23: captureWagon23Progress(story.pieces) } : {}),
      items: story.game.inventory.items,
      notes: story.game.notebook.entries.filter((entry) => !entry.carried).map(({ lap, text }) => ({ lap, text })),
    }));
    clearLegacy(story);
  } catch {
    // Speichern nicht möglich – das Spiel läuft trotzdem weiter
  }
}

// Nur den Stand dieses Wagens löschen (wer zwischendurch einen alten Wagen spielt, behält den von Tür 23)
export function clearCheckpoint(story) {
  try {
    storage().removeItem(checkpointKey(story));
    clearLegacy(story);
  } catch {
    // nichts
  }
}

export async function offerCheckpoint(story) {
  let saved = null;
  try {
    saved = readCheckpoint(story);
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
  // Einen alten Schlüssel sofort in den getrennten Speicher übernehmen. Nicht neu erfundene
  // Rätselzustände abspeichern: der Wagen stellt diese selbst erst nach dem Aufruf wieder her.
  try { storage().setItem(checkpointKey(story), JSON.stringify(saved)); clearLegacy(story); } catch { /* trotzdem laden */ }
  return true;
}
