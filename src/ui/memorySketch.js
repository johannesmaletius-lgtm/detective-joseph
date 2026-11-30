import { COLORS, HAND, drawPaper } from './text.js';

// Josephs Skizzenblatt (Zahnrad → „Wo ich schon war“): Er zeichnet mit Bleistift jeden Wagen auf,
// in dem er schon war, und schreibt darunter, wer dort war. Wagen, in denen er noch nicht war,
// fehlen auf dem Blatt – es füllt sich Tag für Tag. Jeder Wagen hat seinen festen Platz (Tür 1 oben links).
//
// Wer war da? kind: 'person' (Strichmännchen), 'voice' (nur eine Stimme), 'glimpse' (nur kurz gesehen, gestrichelt)

export const WHO = {
  1: { note: 'niemand – nur ich' },
  2: { note: 'niemand', extra: 'ein Stoffhase im Regal' },
  3: { note: 'niemand', extra: 'ein Brief an J.' },
  4: { people: [{ name: 'Koch Bruno' }] },
  5: { people: [{ name: 'Oma Ilse', extra: '(schläft)' }] },
  6: { people: [{ name: 'eine Stimme', kind: 'voice' }], extra: '„Nur gegen Fundschein.“' },
  7: { people: [{ name: 'Herr K.' }, { name: 'Barkeeper' }] },
  8: { people: [{ name: 'Gestalt mit meiner Mütze', kind: 'glimpse' }] },
  9: { people: [{ name: 'mein Spiegelbild', kind: 'glimpse' }, { name: 'Mädchen mit Hase', kind: 'glimpse' }] },
  10: { people: [{ name: 'Stimme des Schaffners', kind: 'voice' }] },
  11: { people: [{ name: 'Herr Tick' }] },
  12: { people: [{ name: 'Herr Moll' }] },
  13: { note: 'niemand', extra: 'Gedenktafel' },
  14: { note: 'niemand', extra: 'Zeitung vom 25.12.' },
  15: { people: [{ name: 'Mira' }] },
  16: { note: 'niemand', extra: 'Funk vom Bahnhof' },
  17: { people: [{ name: 'der andere Joseph', kind: 'glimpse' }] },
  18: { people: [{ name: 'Stimme des Schaffners', kind: 'voice' }] },
  19: { note: 'niemand', extra: 'ein Film' },
  20: { people: [{ name: 'Mira' }] },
  21: { people: [{ name: 'der Heizer' }] },
  22: { people: [{ name: 'der andere Joseph' }] },
  23: { people: [{ name: 'Herr Tick' }] },
  24: { people: [{ name: 'alle' }, { name: 'Mira' }, { name: 'der andere Joseph' }], note: 'alle Fahrgäste, Mira', extra: 'und der andere Joseph' },
};

const COLUMNS = 6;
const ROW_HEIGHT = 108;
const BOX = { width: 124, height: 36 };
const PENCIL = 'rgba(58, 48, 40, 0.88)';
const PENCIL_LIGHT = 'rgba(58, 48, 40, 0.45)';
const RED = '#7a2a22';

// Platz eines Wagens auf dem Blatt (fest, auch wenn die Nachbarn noch fehlen)
export function sketchCell(area, door) {
  const cellWidth = (area.width - 100) / COLUMNS;
  const column = (door - 1) % COLUMNS;
  const row = Math.floor((door - 1) / COLUMNS);
  const x = area.x + 50 + column * cellWidth;
  const y = area.y + 82 + row * ROW_HEIGHT;
  return { x: x + (cellWidth - BOX.width) / 2, y, width: BOX.width, height: ROW_HEIGHT - 8, cellX: x, cellWidth };
}

export function drawSketchSheet(ctx, area, { doors, current, hovered }) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
  drawPaper(ctx, area.x, area.y, area.width, area.height);
  drawGrid(ctx, area);

  ctx.fillStyle = COLORS.ink;
  ctx.font = `28px ${HAND}`;
  ctx.fillText('Wo ich schon war – und wer da war', area.x + 50, area.y + 46);
  ctx.font = `16px ${HAND}`;
  ctx.fillStyle = PENCIL_LIGHT;
  ctx.textAlign = 'right';
  ctx.fillText(current ? `Gerade bin ich in Wagen ${current}.` : 'Klick auf einen Wagen: noch einmal hinsehen.', area.x + area.width - 50, area.y + 44);
  ctx.textAlign = 'left';

  // Schienen je Reihe, nur so weit, wie Joseph schon gekommen ist
  const known = [...doors, ...(current ? [current] : [])];
  const furthest = Math.max(0, ...known);
  for (let row = 0; row * COLUMNS < furthest; row += 1) {
    const first = sketchCell(area, row * COLUMNS + 1);
    const lastDoor = Math.min(furthest, (row + 1) * COLUMNS);
    const last = sketchCell(area, lastDoor);
    const ty = first.y + BOX.height + 6;
    sketchLine(ctx, [[first.cellX + 4, ty], [last.cellX + last.cellWidth - 4, ty]], row * 31 + 3, PENCIL_LIGHT, 1.2);
    for (let sx = first.cellX + 10; sx < last.cellX + last.cellWidth - 6; sx += 14) {
      sketchLine(ctx, [[sx, ty - 3], [sx - 2, ty + 3]], sx, PENCIL_LIGHT, 1);
    }
  }

  for (const door of doors) drawWagon(ctx, area, door, door === hovered);
  if (current) drawCurrent(ctx, area, current);
  ctx.restore();
}

function drawGrid(ctx, area) {
  // ganz feine Karos wie auf Rechenpapier
  ctx.save();
  ctx.strokeStyle = 'rgba(110, 130, 160, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = area.x + 20; x < area.x + area.width - 10; x += 20) {
    ctx.moveTo(x, area.y + 10);
    ctx.lineTo(x, area.y + area.height - 10);
  }
  for (let y = area.y + 20; y < area.y + area.height - 10; y += 20) {
    ctx.moveTo(area.x + 10, y);
    ctx.lineTo(area.x + area.width - 10, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawWagon(ctx, area, door, hovered) {
  const cell = sketchCell(area, door);
  const { x, y } = cell;
  const who = WHO[door] ?? {};
  const seed = door * 17;

  // Wagenkasten mit Dach, Rädern und Kupplung zum Nachbarn
  if (hovered) {
    ctx.fillStyle = 'rgba(217, 164, 65, 0.22)';
    ctx.fillRect(cell.cellX + 2, y - 8, cell.cellWidth - 4, cell.height - 2);
  }
  const ink = hovered ? RED : PENCIL;
  sketchRect(ctx, x, y, BOX.width, BOX.height, seed, ink, 1.6);
  sketchLine(ctx, [[x + 6, y - 4], [x + BOX.width - 6, y - 4]], seed + 1, ink, 1.3);
  for (const wx of [x + 22, x + BOX.width - 22]) {
    ctx.beginPath();
    ctx.arc(wx, y + BOX.height + 3, 4, 0, Math.PI * 2);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  if (door % COLUMNS !== 1) sketchLine(ctx, [[cell.cellX - 2, y + BOX.height / 2 + 6], [x, y + BOX.height / 2 + 6]], seed + 2, ink, 1.3);

  // Nummer oben links im Wagen
  ctx.font = `bold 15px ${HAND}`;
  ctx.fillStyle = ink;
  ctx.fillText(String(door), x + 5, y + 15);

  // Figuren im Wagen
  const people = who.people ?? [];
  const shown = people.slice(0, 3);
  shown.forEach((person, i) => {
    const px = x + BOX.width / 2 + (i - (shown.length - 1) / 2) * 26 + 6;
    if (person.kind === 'voice') drawVoice(ctx, px, y + BOX.height / 2 + 2, ink);
    else drawFigure(ctx, px, y + BOX.height - 3, ink, person.kind === 'glimpse', seed + i);
  });

  // Darunter: Name des Wagens und wer da war
  const midX = cell.cellX + cell.cellWidth / 2;
  ctx.textAlign = 'center';
  ctx.font = `17px ${HAND}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(fit(ctx, wagonName(door), cell.cellWidth - 6), midX, y + BOX.height + 24);
  ctx.font = `14px ${HAND}`;
  ctx.fillStyle = RED;
  const line = who.note ?? people.map((p) => p.name + (p.extra ? ` ${p.extra}` : '')).join(', ');
  const rows = splitTwo(ctx, line, cell.cellWidth - 8).map((text) => ({ text, color: RED }));
  if (who.extra && rows.length < 2) rows.push({ text: who.extra, color: PENCIL_LIGHT });
  rows.forEach(({ text, color }, i) => {
    ctx.fillStyle = color;
    ctx.fillText(fit(ctx, text, cell.cellWidth - 4), midX, y + BOX.height + 41 + i * 15);
  });
  ctx.textAlign = 'left';
}

function drawCurrent(ctx, area, door) {
  const cell = sketchCell(area, door);
  ctx.save();
  ctx.setLineDash([5, 5]);
  sketchRect(ctx, cell.x, cell.y, BOX.width, BOX.height, door * 17, PENCIL_LIGHT, 1.4);
  ctx.restore();
  ctx.font = `bold 15px ${HAND}`;
  ctx.fillStyle = PENCIL_LIGHT;
  ctx.fillText(String(door), cell.x + 5, cell.y + 15);
  ctx.textAlign = 'center';
  ctx.font = `15px ${HAND}`;
  ctx.fillStyle = RED;
  ctx.fillText('hier bin ich', cell.cellX + cell.cellWidth / 2, cell.y + BOX.height / 2 + 6);
  ctx.textAlign = 'left';
}

// Strichmännchen, gestrichelt = nur kurz gesehen
function drawFigure(ctx, x, feet, ink, glimpse, seed) {
  ctx.save();
  if (glimpse) ctx.setLineDash([2, 3]);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, feet - 21, 3.5, 0, Math.PI * 2);
  ctx.stroke();
  const wobble = (seeded(seed) - 0.5) * 2;
  sketchLine(ctx, [[x, feet - 17], [x + wobble, feet - 8]], seed + 1, ink, 1.4);
  sketchLine(ctx, [[x - 4, feet], [x + wobble, feet - 8], [x + 4, feet]], seed + 2, ink, 1.4);
  sketchLine(ctx, [[x - 5, feet - 11], [x, feet - 15], [x + 5, feet - 11]], seed + 3, ink, 1.4);
  ctx.restore();
}

// Nur eine Stimme: kleiner Lautsprecher mit Schallbögen
function drawVoice(ctx, x, y, ink) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 3);
  ctx.lineTo(x - 6, y - 3);
  ctx.lineTo(x, y - 8);
  ctx.lineTo(x, y + 8);
  ctx.lineTo(x - 6, y + 3);
  ctx.lineTo(x - 10, y + 3);
  ctx.closePath();
  ctx.stroke();
  for (const r of [5, 9]) {
    ctx.beginPath();
    ctx.arc(x + 2, y, r, -0.7, 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

// Bleistiftstrich: leicht zittrig, zweimal übereinander
function sketchLine(ctx, points, seed, color, width) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass += 1) {
    ctx.globalAlpha = pass === 0 ? 1 : 0.45;
    ctx.beginPath();
    points.forEach(([px, py], i) => {
      const dx = (seeded(seed + i * 7 + pass * 13) - 0.5) * 1.6;
      const dy = (seeded(seed + i * 11 + pass * 5) - 0.5) * 1.6;
      if (i === 0) ctx.moveTo(px + dx, py + dy);
      else ctx.lineTo(px + dx, py + dy);
    });
    ctx.stroke();
  }
  ctx.restore();
}

function sketchRect(ctx, x, y, w, h, seed, color, width) {
  sketchLine(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y + 1]], seed, color, width);
}

function wagonName(door) {
  return NAMES[door - 1] ?? `Wagen ${door}`;
}

// Kurze Namen, wie Joseph sie hinschreibt
const NAMES = [
  'Mein Abteil', 'Gepäckwagen', 'Postwagen', 'Speisewagen', 'Schlafwagen', 'Fundbüro',
  'Barwagen', 'Bordkino', 'Spiegelwagen', 'Lautsprecher', 'Uhrenwagen', 'Musiksalon',
  'Kapelle', 'Zeitungswagen', 'Spielzimmer', 'Funkraum', 'Gewächshaus', 'Schaffnerabteil',
  'Fotolabor', 'Packwagen', 'Kesselwagen', 'Die Lok', 'Wartungsgang', 'Heiligabend',
];

// Text auf höchstens zwei Zeilen verteilen
function splitTwo(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return [text];
  const words = text.split(' ');
  let first = '';
  for (let i = 0; i < words.length; i += 1) {
    const test = first ? `${first} ${words[i]}` : words[i];
    if (first && ctx.measureText(test).width > maxWidth) return [first, words.slice(i).join(' ')];
    first = test;
  }
  return [first];
}

// Kürzt mit „…“, falls nötig
function fit(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function seeded(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
