import { BRIDGE, BRIDGE_COLUMNS, BRIDGE_ROWS, BRIDGE_START, CHAMBERS, FIGURES, TRACK_ROOM, TRACK_START, TRAILS, canSlide, isTraced, treadOn, tryStep, withPiece } from './wagon23Puzzles.js';

// Nur die ruhigen, logischen Zustände der Nahansichten. Keine Animationsobjekte, Promises,
// Timer, DOM-Objekte, Koordinaten während einer Bewegung oder Funktionen im Speicherstand.
// Version getrennt vom allgemeinen Zwischenstand: ältere Spielstände bleiben gültig.
const VERSION = 1;
const MAX_UNDO = 64;
const isInt = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const array = (value) => Array.isArray(value) ? value : [];
const idSet = (value, allowed) => new Set(array(value).filter(allowed));
const cellList = (value, allowed) => [...idSet(value, allowed)];

function trailProgress(key, saved) {
  const trail = TRAILS[key];
  const path = [];
  for (const cell of array(saved?.path)) {
    if (!cell || !isInt(cell.r, 1, trail.rows.length - 1) || !isInt(cell.c, 0, trail.rows[0].length - 1) ||
        tryStep(trail, path, cell) !== 'step') return { path: [] };
    path.push({ r: cell.r, c: cell.c });
  }
  return { path };
}

function strokeProgress(saved) {
  if (!saved || !isInt(saved.level, 0, FIGURES.length - 1)) return null;
  const figure = FIGURES[saved.level];
  const gap = figure.gaps?.includes(saved.gap) ? saved.gap : null;
  const full = withPiece(figure, gap);
  const trail = [];
  for (const id of array(saved.trail)) {
    if (typeof id !== 'string' || !Object.hasOwn(figure.points, id) || !canSlide(full, trail, id)) {
      trail.length = 0;
      break;
    }
    trail.push(id);
  }
  // Ein vollendetes Bild wird durch den nächsten Level-Merker gespeichert, nie als fertige
  // Nahansicht, die sich nach dem Laden nicht noch einmal erfolgreich schließen ließe.
  if (isTraced(full, trail)) trail.length = 0;
  return { level: saved.level, trail, gap, time: 0, done: 0, drag: false, lastSpot: null, said: [] };
}

const freeCell = (rows, id) => isInt(id, 0, rows.length * rows[0].length - 1) &&
  rows[Math.floor(id / rows[0].length)][id % rows[0].length] === '.';

function chamberProgress(saved, level) {
  if (!saved || saved.level !== level || !isInt(level, 0, CHAMBERS.length - 1)) return null;
  const allowed = (id) => freeCell(CHAMBERS[level], id);
  const lamps = idSet(saved.lamps, allowed);
  const marks = idSet(saved.marks, (id) => allowed(id) && !lamps.has(id));
  const past = array(saved.past).slice(-MAX_UNDO).filter((entry) => Array.isArray(entry) && entry.length === 2)
    .map(([l, m]) => {
      const known = idSet(l, allowed);
      return [[...known], cellList(m, (id) => allowed(id) && !known.has(id))];
    });
  return { level, lamps: new Map([...lamps].map((id) => [id, 1])), marks,
    glow: [], past, chalk: Boolean(saved.chalk), time: 0, done: 0 };
}

function bridgeProgress(saved) {
  if (!saved) return null;
  const isCell = (id) => isInt(id, 0, BRIDGE_COLUMNS * BRIDGE_ROWS - 1);
  const open = idSet(saved.open, (id) => isCell(id) && !BRIDGE.includes(id));
  // Startfeld und seine sichere Nachbarschaft sind auch in alten Ständen immer offen.
  treadOn(BRIDGE, open, BRIDGE_START);
  const broken = idSet(saved.broken, (id) => isCell(id) && BRIDGE.includes(id));
  const marks = idSet(saved.marks, (id) => isCell(id) && !open.has(id) && !broken.has(id));
  return { bridge: BRIDGE, open, broken, marks, chalk: Boolean(saved.chalk), shake: 0 };
}

// Der letzte stabile Zustand vor dem Abholen eines Wagens. Ein Rückgängig entspricht
// genau einem Rangierzug: solange beladen, kehrt die Lore auf ihr ursprüngliches Gleis.
export const turntableSnapshot = (state) => ({
  tracks: { ...state.tracks }, disc: state.disc, load: state.load ? { ...state.load } : null,
  sortedSaid: Boolean(state.sortedSaid),
});

export function rememberTurntable(state) {
  (state.past ??= []).push(turntableSnapshot(state));
  if (state.past.length > MAX_UNDO) state.past.shift();
}

export function undoTurntable(state) {
  const before = state.past?.pop();
  if (!before) return false;
  Object.assign(state, turntableSnapshot(before));
  return true;
}

function safeTurntable(saved) {
  if (!saved || !saved.tracks || !Number.isFinite(saved.disc) || Math.abs(saved.disc) > 500) return null;
  const tracks = {};
  for (const id of Object.keys(TRACK_ROOM)) {
    const cars = saved.tracks[id];
    if (typeof cars !== 'string' || cars.length > TRACK_ROOM[id] || /[^SKFHD]/.test(cars) ||
        ((id === '4' || id === '10') && cars.includes('S')) || (id === '10' && cars.includes('K'))) return null;
    tracks[id] = cars;
  }
  const load = saved.load ?? null;
  if (load && (typeof load.car !== 'string' || !/^[SKFHD]$/.test(load.car) ||
      ![load.x, load.y, load.angle].every(Number.isFinite) || load.x < 0 || load.x > 1280 ||
      load.y < 0 || load.y > 720 || Math.abs(load.angle) > 500)) return null;
  const allCars = (Object.values(tracks).join('') + (load?.car ?? '')).split('').sort().join('');
  if (allCars !== Object.values(TRACK_START).join('').split('').sort().join('')) return null;
  return turntableSnapshot({ ...saved, tracks, load });
}

export function captureWagon23Progress(pieces = {}) {
  const out = { version: VERSION };
  if (pieces.trails) out.trails = Object.fromEntries(Object.keys(TRAILS).filter((key) => pieces.trails[key])
    .map((key) => [key, trailProgress(key, pieces.trails[key])]));
  if (pieces.stroke) {
    const s = pieces.stroke;
    out.stroke = { level: s.level, trail: [...s.trail], gap: s.gap };
  }
  if (pieces.chamber) {
    const s = pieces.chamber;
    out.chamber = { level: s.level, lamps: [...s.lamps.keys()], marks: [...s.marks],
      past: array(s.past).slice(-MAX_UNDO), chalk: s.chalk };
  }
  if (pieces.bridge) {
    const s = pieces.bridge;
    out.bridge = { open: [...s.open], broken: [...s.broken], marks: [...s.marks], chalk: s.chalk };
  }
  if (pieces.turntable) out.turntable = { ...turntableSnapshot(pieces.turntable),
    past: array(pieces.turntable.past).slice(-MAX_UNDO).map(turntableSnapshot) };
  return out;
}

export function restoreWagon23Progress(saved, flags = {}) {
  if (saved?.version !== VERSION) return {};
  const out = {};
  if (saved.trails) out.trails = Object.fromEntries(Object.keys(TRAILS).filter((key) => saved.trails[key])
    .map((key) => [key, trailProgress(key, saved.trails[key])]));
  const stroke = strokeProgress(saved.stroke);
  if (stroke) out.stroke = stroke;
  const chamber = chamberProgress(saved.chamber, flags.chambers ?? 0);
  if (chamber) out.chamber = chamber;
  const bridge = bridgeProgress(saved.bridge);
  if (bridge) out.bridge = bridge;
  const turntable = safeTurntable(saved.turntable);
  if (turntable) out.turntable = { ...turntable,
    past: array(saved.turntable.past).slice(-MAX_UNDO).map(safeTurntable).filter((p) => p && !p.load) };
  return out;
}
