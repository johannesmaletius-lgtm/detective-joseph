// Nur stabile Rätselzustände speichern – keine gehaltenen Karten, animierten Figuren, Timer oder Tweens.
// Alte Spielstände ohne puzzles24 öffnen wie bisher den zuletzt gespeicherten Abschnitt.
import { saveCheckpoint } from '../advent/checkpoint.js';

const clone = (value) => JSON.parse(JSON.stringify(value));
const pick = (state, keys) => Object.fromEntries(keys.filter((key) => state[key] !== undefined).map((key) => [key, state[key] instanceof Set ? [...state[key]] : clone(state[key])]));
const KEYS = {
  menu: ['plan', 'solved'],
  knit: ['red', 'crosses', 'crossing', 'solved'],
  report: ['gaps', 'fixed', 'wrong', 'reading', 'solved'],
  sheets: ['sheets', 'solved'],
  flag: ['slots', 'test', 'marks', 'solved'],
  platform: ['places', 'said', 'solved'],
  lantern: ['gate', 'lantern', 'ticks', 'history', 'solved'],
  duo: ['board', 'solved'],
};

export function capture24(pieces = {}) {
  return Object.fromEntries(Object.entries(KEYS).filter(([id]) => pieces[id]).map(([id, keys]) => [id, pick(pieces[id], keys)]));
}

export function hydrate24(saved = {}) {
  const pieces = capture24(saved);
  if (pieces.knit) {
    pieces.knit.red = new Set(pieces.knit.red ?? []);
    pieces.knit.crosses = new Set(pieces.knit.crosses ?? []);
  }
  if (pieces.lantern) {
    pieces.lantern.gate = new Set(pieces.lantern.gate ?? []);
    pieces.lantern.history ??= [];
  }
  return pieces;
}

export function save24(story) {
  story.flags.puzzles24 = capture24(story.pieces);
  saveCheckpoint(story);
}

export function restore24(story) {
  story.pieces = hydrate24(story.flags.puzzles24);
}
