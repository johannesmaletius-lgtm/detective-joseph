import {
  HAND, INK, PRINT, RED, SERIF, TYPEWRITER, brassPlate, cachedLayer, drawFilePage, drawPicture, fineGrain, glow, grain, line, plank, rivet,
  roundedRect, screw, seeded, text, vignette, woodFrame, filteredPicture,
} from './common.js';

// Gezeichnetes für Wagen 2 (Gepäckwagen): Kofferanhänger, Kofferstapel mit Kreidefeldern, Gepäckwaage, Aktenseiten.

// ---------------------------------------------------------------- Kofferanhänger
// In zeitlicher Reihenfolge ergeben die Anfangsbuchstaben: W E I C H E S I E B E N
// Nachtzug über Mitternacht: Die Anhänger tragen Datum und Zeit – manche Zeiten sind in Worten
// geschrieben. Wer nur nach der Uhrzeit sortiert, stellt die Abfahrten nach Mitternacht falsch nach vorn.
export const TAGS = [
  { id: 't1', city: 'Wien', date: '23.12.', time: '21:05' },
  { id: 't2', city: 'Essen', date: '23.12.', time: 'halb zehn abends' },
  { id: 't3', city: 'Innsbruck', date: '23.12.', time: '21:50' },
  { id: 't4', city: 'Chur', date: '23.12.', time: '22:15' },
  { id: 't5', city: 'Hamburg', date: '23.12.', time: '22:40' },
  { id: 't6', city: 'Erfurt', date: '23.12.', time: 'zehn nach elf abends' },
  { id: 't7', city: 'Stuttgart', date: '23.12.', time: 'Viertel vor Mitternacht' },
  { id: 't8', city: 'Ingolstadt', date: '24.12.', time: '00:20' },
  { id: 't9', city: 'Emden', date: '24.12.', time: '00:55' },
  { id: 't10', city: 'Bremen', date: '24.12.', time: 'halb zwei nachts' },
  { id: 't11', city: 'Eisenach', date: '24.12.', time: '02:05' },
  { id: 't12', city: 'Nürnberg', date: '24.12.', time: '02:40' },
];
export const TAG_ORDER = TAGS.map((tag) => tag.id);

// Die Anhänger hängen anfangs durcheinander am Brett (drei Reihen à vier Haken)
const SHUFFLED = ['t7', 't2', 't11', 't5', 't9', 't1', 't12', 't4', 't3', 't10', 't6', 't8'];
export function tagTokens() {
  return SHUFFLED.map((id, i) => {
    const tag = TAGS.find((t) => t.id === id);
    return { id, w: 96, h: 120, label: `${tag.city}, ${tag.date}, ${/^\d/.test(tag.time) ? `${tag.time} Uhr` : tag.time}`, home: { x: 250 + (i % 6) * 156, y: 170 + Math.floor(i / 6) * 150 }, tag };
  });
}
export const TAG_SLOTS = Array.from({ length: 12 }, (_, i) => ({ x: 120 + i * 88, y: 474, w: 82, h: 120, label: String(i + 1) }));

// Brett im Gepäckwagen: oben hängen die Anhänger durcheinander, unten die Hakenleiste mit 1–12
function paintTagBoard(c) {
  plank(c, 0, 0, 1280, 720, { tone: [60, 38, 22], seed: 21, vertical: true, knots: 0 });
  vignette(c, 0, 0, 1280, 720, 0.6);
  woodFrame(c, 80, 60, 1120, 600, { border: 28, tone: [120, 76, 40], seed: 22 });
  // Bretter der Rückwand (waagerecht, mit Fugen)
  for (let k = 0; k < 6; k++) plank(c, 108, 88 + k * 91, 1064, 91, { tone: [150, 104, 60], seed: 30 + k, knots: 1 });
  for (let k = 1; k < 6; k++) {
    c.fillStyle = 'rgba(30, 14, 4, 0.55)';
    c.fillRect(108, 88 + k * 91, 1064, 2);
    c.fillStyle = 'rgba(255, 226, 170, 0.18)';
    c.fillRect(108, 90 + k * 91, 1064, 1);
  }
  fineGrain(c, 108, 88, 1064, 544, { seed: 23, count: 0.003 });
  glow(c, 420, 160, 560, '255, 220, 160', 0.14);
  // Haken für die losen Anhänger (zwei Reihen à sechs)
  for (let i = 0; i < 12; i++) hook(c, 250 + (i % 6) * 156, 170 + Math.floor(i / 6) * 150 - 66);
  // Kreidestrich und Hakenleiste unten
  c.fillStyle = 'rgba(30, 18, 8, 0.5)';
  c.fillRect(108, 440, 1064, 2);
  const rail = c.createLinearGradient(0, 466, 0, 482);
  rail.addColorStop(0, '#f2d98c');
  rail.addColorStop(0.5, '#b08a3a');
  rail.addColorStop(1, '#5a3e12');
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.5)';
  c.shadowBlur = 8;
  c.shadowOffsetY = 4;
  c.fillStyle = rail;
  roundedRect(c, 112, 466, 1056, 14, 5);
  c.fill();
  c.restore();
  for (const x of [130, 640, 1150]) screw(c, x, 473, 5, x * 0.02);
  for (const slot of TAG_SLOTS) hook(c, slot.x + slot.w / 2, slot.y + 2);
  brassPlate(c, 360, 422, 560, 30);
  text(c, 'Kofferanhänger – in der Reihenfolge der Abfahrt aufhängen', 640, 443, { font: `bold 15px ${PRINT}`, color: '#3a2a10', align: 'center' });
}

// Messinghaken (Öse für den Anhänger bei y + 12)
function hook(c, x, y) {
  rivet(c, x, y, 5.5, [176, 140, 64]);
  c.strokeStyle = '#7a5a20';
  c.lineWidth = 3.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y + 10);
  c.arc(x + 5, y + 10, 5, Math.PI, 0, true);
  c.stroke();
  c.strokeStyle = 'rgba(255, 236, 170, 0.6)';
  c.lineWidth = 1;
  line(c, x - 1, y + 1, x - 1, y + 9);
}

export function drawTagBoard(ctx) {
  ctx.drawImage(cachedLayer('w2-tagboard', paintTagBoard), 0, 0, 1280, 720);
}

// Ein Anhänger ändert sich nie: einmal gemalt (mit Schatten), dann nur noch als Bild verschoben
export function drawTag(ctx, token, x, y) {
  const { w, h, tag } = token;
  const pad = 24;
  const sprite = cachedLayer(`w2-tag-${tag.city}-${tag.time}-${w}x${h}`, (c) => {
    c.translate(w / 2 + pad, h / 2 + pad);
    paintTag(c, token);
  }, w + pad * 2, h + pad * 2);
  ctx.drawImage(sprite, x - w / 2 - pad, y - h / 2 - pad, w + pad * 2, h + pad * 2);
}

function paintTag(ctx, token) {
  const { w, h, tag } = token;
  ctx.save();
  // Schnur zur Öse
  ctx.strokeStyle = '#d8cfb4';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -h / 2 + 14);
  ctx.lineTo(0, -h / 2 - 6);
  ctx.lineTo(4, -h / 2 + 14);
  ctx.stroke();
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 16, -h / 2);
    ctx.lineTo(w / 2 - 16, -h / 2);
    ctx.lineTo(w / 2, -h / 2 + 16);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.lineTo(-w / 2, -h / 2 + 16);
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 5;
  const card = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  card.addColorStop(0, '#f2dfaa');
  card.addColorStop(1, '#d4b878');
  ctx.fillStyle = card;
  shape();
  ctx.fill();
  ctx.restore();
  ctx.save();
  shape();
  ctx.clip();
  grain(ctx, -w / 2, -h / 2, w, h, { seed: tag.time.charCodeAt(1) * 7 + tag.city.length, count: 70, alpha: 0.12 });
  ctx.restore();
  ctx.strokeStyle = 'rgba(120, 88, 34, 0.8)';
  ctx.lineWidth = 1.5;
  shape();
  ctx.stroke();
  // Messingöse
  ctx.strokeStyle = '#a8822e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -h / 2 + 14, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3a2810';
  ctx.beginPath();
  ctx.arc(0, -h / 2 + 14, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = RED;
  ctx.fillRect(-w / 2, -h / 2 + 28, w, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.fillRect(-w / 2, -h / 2 + 28, w, 2);
  text(ctx, 'RINGBAHN', 0, -h / 2 + 41, { font: `bold 12px ${PRINT}`, color: '#fff3d6', align: 'center' });
  text(ctx, tag.city, 0, 4, { font: `bold ${tag.city.length > 8 ? 15 : 18}px ${TYPEWRITER}`, align: 'center' });
  ctx.strokeStyle = 'rgba(80, 60, 30, 0.35)';
  ctx.lineWidth = 1;
  line(ctx, -w / 2 + 10, 12, w / 2 - 10, 12);
  text(ctx, `Abfahrt ${tag.date}`, 0, 27, { font: `12px ${PRINT}`, align: 'center' });
  if (/^\d/.test(tag.time)) {
    text(ctx, tag.time, 0, 50, { font: `bold 20px ${HAND}`, color: '#27408f', align: 'center' });
  } else {
    // Zeit in Worten, auf zwei Zeilen
    const words = tag.time.split(' ');
    const first = words.slice(0, words.length - 1).join(' '), second = words.at(-1);
    text(ctx, first, 0, 40, { font: `bold 14px ${HAND}`, color: '#27408f', align: 'center' });
    text(ctx, second, 0, 53, { font: `bold 14px ${HAND}`, color: '#27408f', align: 'center' });
  }
  ctx.restore();
}

// ---------------------------------------------------------------- Kofferstapel (Türme von Hanoi)
// piles = [[5, 4, 3, 2, 1], [], []] – Koffergröße 1 (klein) … 5 (groß), letzter Eintrag liegt oben
export const PILE_X = [330, 640, 950];
const PILE_Y = 600;
const CASE_COLORS = ['#a8432a', '#4f6b86', '#c9a24a', '#7b2f22', '#5a2e1c'];

// Über welchem der drei Plätze steht die Maus (oder -1)?
export function pileAt(x) {
  const i = PILE_X.findIndex((px) => Math.abs(x - px) <= 150);
  return i;
}

export function pileSpots() {
  return PILE_X.map((x, i) => ({ id: `pile${i}`, x: x - 150, y: 150, w: 300, h: 480, label: ['Stapel', 'Kreidefeld links', 'Kreidefeld rechts'][i] }));
}

export function drawStack(ctx, { piles, held, moves, mouse }) {
  // Hintergrund: der Gepäckwagen selbst, abgedunkelt – davor die Dielen mit den Kreidefeldern
  ctx.save();
  ctx.beginPath();
  ctx.rect(80, 80, 1120, 580);
  ctx.clip();
  filteredPicture(ctx, 'assets/scenes/wagon-02/background.webp', 'blur(3px) brightness(0.45)', 0, -60, 1280, 720);
  // Dielenboden in Perspektive
  const floorTop = 470;
  const floor = ctx.createLinearGradient(0, floorTop, 0, 660);
  floor.addColorStop(0, '#5a3418');
  floor.addColorStop(1, '#2a160a');
  ctx.fillStyle = floor;
  ctx.fillRect(80, floorTop, 1120, 190);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let k = -8; k <= 8; k++) line(ctx, 640 + k * 60, floorTop, 640 + k * 150, 660);
  for (const y of [500, 540, 590, 650]) line(ctx, 80, y, 1200, y);
  glow(ctx, 640, 140, 620, '255, 200, 120', 0.18);
  ctx.restore();
  ctx.strokeStyle = '#2a160a';
  ctx.lineWidth = 6;
  ctx.strokeRect(80, 80, 1120, 580);

  // Koffer in der Hand: über welchem Platz schwebt er, passt er dort hin?
  const over = held && mouse ? pileAt(mouse.x) : -1;
  const fits = over >= 0 && (!piles[over].length || piles[over].at(-1) > held.size);
  PILE_X.forEach((x, i) => {
    if (held && i === over && over !== held.from) {
      ctx.save();
      ctx.fillStyle = fits ? 'rgba(120, 230, 130, 0.16)' : 'rgba(240, 90, 70, 0.18)';
      ctx.fillRect(x - 150, 150, 300, PILE_Y + 40 - 150);
      ctx.strokeStyle = fits ? 'rgba(150, 240, 150, 0.8)' : 'rgba(255, 120, 100, 0.8)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(x - 150, 150, 300, PILE_Y + 40 - 150);
      ctx.restore();
    }
    if (i > 0) chalkRect(ctx, x - 140, PILE_Y - 8, 280, 38, i);
    else {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.ellipse(x, PILE_Y + 10, 150, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, ['Stapel', 'Kreidefeld', 'Kreidefeld'][i], x, PILE_Y + 64, { font: `bold 20px ${HAND}`, color: '#f1e8d0', align: 'center' });
    let y = PILE_Y;
    for (const size of piles[i]) y -= drawCase(ctx, x, y, size);
  });
  if (held) {
    // folgt der Maus (zwischen den Plätzen frei, über einem Platz mittig darüber)
    const x = over >= 0 ? PILE_X[over] : Math.max(200, Math.min(1080, mouse?.x ?? PILE_X[held.from]));
    drawCase(ctx, x, 230, held.size, true);
    if (over >= 0 && over !== held.from && !fits) text(ctx, 'zu groß für den kleinen Koffer darunter', PILE_X[over], 140, { font: `bold 17px ${HAND}`, color: '#ffb0a0', align: 'center' });
  }
  text(ctx, `Züge: ${moves}`, 1170, 120, { font: `bold 20px ${HAND}`, color: '#f1e0b8', align: 'right' });
}

// Ein Rechteck aus Kreide: leicht schief, mit rauer Linie
function chalkRect(ctx, x, y, w, h, seed) {
  ctx.save();
  ctx.strokeStyle = 'rgba(240, 236, 225, 0.8)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const jitter = (k) => Math.sin(seed * 12.9 + k * 7.3) * 3;
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    ctx.moveTo(x + jitter(1 + pass), y + jitter(2));
    ctx.lineTo(x + w + jitter(3), y + jitter(4 + pass));
    ctx.lineTo(x + w + jitter(5 + pass), y + h + jitter(6));
    ctx.lineTo(x + jitter(7), y + h + jitter(8 + pass));
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 0.45;
  }
  ctx.restore();
}

function roundedBox(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Zeichnet einen Lederkoffer, Unterkante bei y. Ergebnis: Höhe (inklusive Griff)
function drawCase(ctx, x, y, size, lifted = false) {
  const w = 80 + size * 36, h = 40 + size * 6;
  const left = x - w / 2, top = y - h;
  const color = CASE_COLORS[size - 1];
  ctx.save();
  if (lifted) {
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 16;
  }
  // Griff oben
  ctx.strokeStyle = '#2a170b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 16, top + 2);
  ctx.quadraticCurveTo(x, top - 16, x + 16, top + 2);
  ctx.stroke();
  // Korpus mit Ledergradient
  const leather = ctx.createLinearGradient(0, top, 0, y);
  leather.addColorStop(0, lighten(color, 40));
  leather.addColorStop(0.45, color);
  leather.addColorStop(1, lighten(color, -45));
  ctx.fillStyle = leather;
  roundedBox(ctx, left, top, w, h, 8);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(25, 12, 5, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Naht und Deckelkante
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(255, 230, 190, 0.35)';
  ctx.lineWidth = 1.2;
  roundedBox(ctx, left + 5, top + 5, w - 10, h - 10, 5);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(20, 10, 4, 0.55)';
  ctx.lineWidth = 2;
  line(ctx, left + 4, top + h * 0.32, left + w - 4, top + h * 0.32);
  // Lederriemen
  for (const sx of [left + w * 0.22, left + w * 0.78]) {
    ctx.fillStyle = lighten(color, -60);
    ctx.fillRect(sx - 6, top, 12, h);
    ctx.fillStyle = '#d9b25a';
    ctx.fillRect(sx - 8, top + h * 0.32 - 5, 16, 10);
    ctx.fillStyle = 'rgba(40, 25, 5, 0.7)';
    ctx.fillRect(sx - 4, top + h * 0.32 - 2, 8, 4);
  }
  // Messingecken
  ctx.fillStyle = '#c9a24c';
  for (const [cx, cy, sx, sy] of [[left, top, 1, 1], [left + w, top, -1, 1], [left, y, 1, -1], [left + w, y, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + sx * 12, cy);
    ctx.lineTo(cx, cy + sy * 12);
    ctx.closePath();
    ctx.fill();
  }
  // Schloss
  ctx.fillStyle = '#e0bc62';
  ctx.fillRect(x - 9, top + h * 0.32 - 6, 18, 12);
  // Aufkleber: kleine Koffer „GLAS!“, große alte Reiseetiketten
  if (size <= 2) {
    ctx.save();
    ctx.translate(x + w * 0.05, top + h * 0.62);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(-4, -9, 44, 18);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-4, -9, 44, 18);
    text(ctx, 'GLAS!', 18, 5, { font: `bold 11px ${PRINT}`, color: RED, align: 'center' });
    ctx.restore();
  } else {
    const labels = [['#e6c76a', 'WIEN'], ['#9fc0d8', 'CHUR'], ['#e09a7a', 'ESSEN']];
    const [bg, city] = labels[size - 3];
    ctx.save();
    ctx.translate(left + w * 0.5, top + h * 0.66);
    ctx.rotate(0.06 * (size % 2 ? 1 : -1));
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, city, 0, 4, { font: `bold 10px ${PRINT}`, color: '#3a2412', align: 'center' });
    ctx.restore();
  }
  ctx.restore();
  return h + 2;
}

function lighten(hex, amount) {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amount));
  return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}

// ---------------------------------------------------------------- Gepäckwaage
// kg = was auf der Waage liegt (0 = leer). Die Nadel dreht sich langsam dorthin (shown).
// Über der Nadelspitze liegt eine Lupe mit feiner Teilung (0,1 kg), damit man 19,3 wirklich ablesen kann.
const DIAL = { cx: 627, cy: 213, r: 128 };
const LENS = { r: 58, zoom: 3.4, inset: 13 }; // klein genug, dass die Nadel bis zur Lupe sichtbar bleibt
const dialAngle = (kg) => (-240 + (kg / 50) * 300) * Math.PI / 180;

export function drawScale(ctx, { shown, loaded }) {
  drawPicture(ctx, 'assets/closeups/waage.webp', 0, 0, 1280, 720);
  drawDial(ctx, shown, false);
  if (loaded) ctx.drawImage(cachedLayer('w2-heavy-case', paintHeavyCase), 0, 0, 1280, 720);
  if (shown > 0) drawLens(ctx, shown);
}

// Zifferblatt mit Nadel. fine = Ansicht durch die Lupe: Striche alle 0,1 kg, Zahlen an jedem Kilo, feine Nadel.
function drawDial(ctx, shown, fine) {
  // Skala ohne Lupe: einmal gemalt (über 100 Striche), dann wiederverwendet
  if (fine) paintDialFace(ctx, true);
  else ctx.drawImage(cachedLayer('w2-dial-face', (c) => paintDialFace(c, false)), 0, 0, 1280, 720);
  drawNeedle(ctx, shown, fine);
}

function paintDialFace(ctx, fine) {
  const { cx, cy, r } = DIAL;
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.strokeStyle = INK;
  const step = fine ? 0.1 : 0.5;
  for (let i = 0; i <= 50 / step + 0.001; i++) {
    const kg = Math.round(i * step * 10) / 10;
    const whole = Math.abs(kg - Math.round(kg)) < 0.001;
    const five = whole && Math.round(kg) % 5 === 0;
    const half = Math.abs(kg * 2 - Math.round(kg * 2)) < 0.001;
    if (!fine && !half) continue;
    let len, width;
    if (fine) {
      len = five ? 22 : whole ? 17 : half ? 11 : 6;
      width = whole ? 0.75 : 0.4;
    } else {
      len = five ? 22 : whole ? 13 : 7;
      width = five ? 3 : whole ? 1.6 : 1;
    }
    const a = dialAngle(kg);
    ctx.lineWidth = width;
    line(ctx, cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len), cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
    if (fine && whole) {
      text(ctx, String(Math.round(kg)), cx + Math.cos(a) * (r - 27), cy + Math.sin(a) * (r - 27) + 1.6, { font: `bold 5px ${PRINT}`, align: 'center' });
    }
    if (!fine && whole && Math.round(kg) % 10 === 0) {
      text(ctx, String(Math.round(kg)), cx + Math.cos(a) * (r - 40), cy + Math.sin(a) * (r - 40) + 7, { font: `bold 19px ${SERIF}`, align: 'center' });
    }
  }
  if (!fine) {
    // feine Doppellinie am Skalenrand
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, dialAngle(0), dialAngle(50));
    ctx.stroke();
    text(ctx, 'kg', cx, cy + 60, { font: `italic bold 21px ${SERIF}`, align: 'center' });
    text(ctx, 'RINGBAHN', cx, cy + 86, { font: `bold 10px ${PRINT}`, align: 'center', color: '#5a4630' });
    text(ctx, 'GEPÄCKWAAGE · 50 kg', cx, cy + 99, { font: `8px ${PRINT}`, align: 'center', color: '#5a4630' });
  }
  ctx.restore();
}

// Nadel: schlank, mit Gegengewicht und Messingkappe
function drawNeedle(ctx, shown, fine) {
  const { cx, cy, r } = DIAL;
  ctx.save();
  const a = dialAngle(shown);
  const tip = r - (fine ? 6 : 14);
  ctx.translate(cx, cy);
  ctx.rotate(a);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = fine ? 1 : 4;
  ctx.shadowOffsetX = fine ? 0.4 : 2;
  ctx.shadowOffsetY = fine ? 0.6 : 3;
  ctx.fillStyle = '#9e1f17';
  ctx.beginPath();
  ctx.moveTo(tip, 0);
  ctx.lineTo(18, fine ? -0.9 : -3.2);
  ctx.lineTo(-12, fine ? -1.6 : -3.5);
  ctx.lineTo(-12, fine ? 1.6 : 3.5);
  ctx.lineTo(18, fine ? 0.9 : 3.2);
  ctx.closePath();
  ctx.fill();
  // kurzes, rundes Gegengewicht – soll nicht wie eine zweite Spitze aussehen
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#3e2a12';
  ctx.beginPath();
  ctx.arc(-14, 0, fine ? 3 : 8, 0, Math.PI * 2);
  ctx.fill();
  const cap = ctx.createRadialGradient(-3, -3, 1, 0, 0, 11);
  cap.addColorStop(0, '#fbe6a6');
  cap.addColorStop(0.6, '#c39a42');
  cap.addColorStop(1, '#5e4216');
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Lupe über der Nadelspitze: Glas zeigt die Skala vergrößert, Messingfassung, Griff nach außen
function drawLens(ctx, shown) {
  const { cx, cy, r } = DIAL;
  const a = dialAngle(shown);
  const L = { x: cx + Math.cos(a) * (r - LENS.inset), y: cy + Math.sin(a) * (r - LENS.inset) };
  const out = { x: Math.cos(a), y: Math.sin(a) };
  // Griff (unter der Fassung): gedrechseltes Holz mit Messinghülse
  ctx.save();
  ctx.lineCap = 'round';
  const g0 = { x: L.x + out.x * (LENS.r + 4), y: L.y + out.y * (LENS.r + 4) };
  const g1 = { x: L.x + out.x * (LENS.r + 22), y: L.y + out.y * (LENS.r + 22) };
  const g2 = { x: L.x + out.x * (LENS.r + 92), y: L.y + out.y * (LENS.r + 92) };
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 8;
  ctx.strokeStyle = '#3b2210';
  ctx.lineWidth = 18;
  line(ctx, g1.x, g1.y, g2.x, g2.y);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#6b3f1d';
  ctx.lineWidth = 12;
  line(ctx, g1.x, g1.y, g2.x, g2.y);
  ctx.strokeStyle = 'rgba(255, 210, 150, 0.35)';
  ctx.lineWidth = 3;
  line(ctx, g1.x - out.y * 3, g1.y + out.x * 3, g2.x - out.y * 3, g2.y + out.x * 3);
  ctx.strokeStyle = '#b08a3c';
  ctx.lineWidth = 12;
  line(ctx, g0.x, g0.y, g1.x, g1.y);
  ctx.restore();

  // Glas: dieselbe Waage, vergrößert
  ctx.save();
  ctx.beginPath();
  ctx.arc(L.x, L.y, LENS.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(L.x, L.y);
  ctx.scale(LENS.zoom, LENS.zoom);
  ctx.translate(-L.x, -L.y);
  drawPicture(ctx, 'assets/closeups/waage.webp', 0, 0, 1280, 720);
  drawDial(ctx, shown, true);
  ctx.restore();
  // Glanz und Wölbung
  ctx.save();
  ctx.beginPath();
  ctx.arc(L.x, L.y, LENS.r, 0, Math.PI * 2);
  ctx.clip();
  const bulge = ctx.createRadialGradient(L.x, L.y, LENS.r * 0.55, L.x, L.y, LENS.r);
  bulge.addColorStop(0, 'rgba(0, 0, 0, 0)');
  bulge.addColorStop(1, 'rgba(40, 30, 10, 0.35)');
  ctx.fillStyle = bulge;
  ctx.fillRect(L.x - LENS.r, L.y - LENS.r, LENS.r * 2, LENS.r * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(L.x, L.y, LENS.r - 14, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(L.x, L.y, LENS.r - 26, Math.PI * 1.12, Math.PI * 1.3);
  ctx.stroke();
  ctx.restore();
  // Messingfassung
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  const ring = ctx.createLinearGradient(L.x - LENS.r, L.y - LENS.r, L.x + LENS.r, L.y + LENS.r);
  ring.addColorStop(0, '#f6dc92');
  ring.addColorStop(0.45, '#b8893a');
  ring.addColorStop(1, '#5e4216');
  ctx.strokeStyle = ring;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(L.x, L.y, LENS.r + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(40, 26, 8, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(L.x, L.y, LENS.r - 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(L.x, L.y, LENS.r + 9, 0, Math.PI * 2);
  ctx.stroke();
}

// Der schwere unterste Koffer, wie er auf der Plattform der Waage liegt (Vorderseite und Deckel in Aufsicht)
function paintHeavyCase(c) {
  const front = { x: 466, y: 486, w: 328, h: 126 };
  const depth = 34, inset = 20;           // Deckel: so weit nach hinten, so viel schmaler
  const top = front.y - depth;
  const base = '#5a2e1c';
  // Schatten auf der Riffelplatte
  contactShadowLocal(c, front.x + front.w / 2, front.y + front.h + 4, front.w * 0.62, 20, 0.7);

  // Deckel (obere Fläche, in Perspektive)
  c.save();
  c.beginPath();
  c.moveTo(front.x + 10, front.y + 2);
  c.lineTo(front.x + inset + 8, top + 4);
  c.quadraticCurveTo(front.x + inset, top, front.x + inset + 14, top);
  c.lineTo(front.x + front.w - inset - 14, top);
  c.quadraticCurveTo(front.x + front.w - inset, top, front.x + front.w - inset - 8, top + 4);
  c.lineTo(front.x + front.w - 10, front.y + 2);
  c.closePath();
  const lid = c.createLinearGradient(0, top, 0, front.y);
  lid.addColorStop(0, '#8a5232');
  lid.addColorStop(1, '#6b3a22');
  c.fillStyle = lid;
  c.fill();
  c.strokeStyle = 'rgba(20, 8, 2, 0.9)';
  c.lineWidth = 2.5;
  c.stroke();
  c.clip();
  fineGrain(c, front.x, top, front.w, depth + 4, { seed: 21, count: 0.05, dark: 0.25, light: 0.12, size: 1.3 });
  // Licht der Lampe von oben
  const hi = c.createRadialGradient(630, top - 30, 10, 630, top, 260);
  hi.addColorStop(0, 'rgba(255, 220, 150, 0.35)');
  hi.addColorStop(1, 'rgba(255, 220, 150, 0)');
  c.fillStyle = hi;
  c.fillRect(front.x, top, front.w, depth + 4);
  c.restore();

  // Vorderseite
  c.save();
  const leather = c.createLinearGradient(0, front.y, 0, front.y + front.h);
  leather.addColorStop(0, lighten(base, 28));
  leather.addColorStop(0.35, base);
  leather.addColorStop(1, lighten(base, -38));
  c.fillStyle = leather;
  roundedRect(c, front.x, front.y, front.w, front.h, 14);
  c.fill();
  c.strokeStyle = 'rgba(20, 8, 2, 0.95)';
  c.lineWidth = 3;
  c.stroke();
  roundedRect(c, front.x, front.y, front.w, front.h, 14);
  c.clip();
  fineGrain(c, front.x, front.y, front.w, front.h, { seed: 22, count: 0.04, dark: 0.3, light: 0.1, size: 1.4 });
  // abgewetzte Stellen und Kratzer
  const rnd = seeded(5);
  for (let i = 0; i < 9; i++) {
    const x = front.x + 20 + rnd() * (front.w - 40), y = front.y + 20 + rnd() * (front.h - 30);
    c.strokeStyle = `rgba(230, 180, 130, ${0.12 + rnd() * 0.15})`;
    c.lineWidth = 1;
    line(c, x, y, x + 8 + rnd() * 18, y + (rnd() - 0.5) * 6);
  }
  const worn = c.createRadialGradient(front.x + 60, front.y + front.h - 20, 4, front.x + 60, front.y + front.h - 20, 60);
  worn.addColorStop(0, 'rgba(190, 130, 80, 0.28)');
  worn.addColorStop(1, 'rgba(190, 130, 80, 0)');
  c.fillStyle = worn;
  c.fillRect(front.x, front.y, front.w, front.h);
  c.restore();

  // Deckelfuge (Keder) und Naht
  const seamY = front.y + 34;
  c.strokeStyle = 'rgba(15, 6, 2, 0.9)';
  c.lineWidth = 4;
  line(c, front.x + 3, seamY, front.x + front.w - 3, seamY);
  c.strokeStyle = 'rgba(200, 140, 90, 0.35)';
  c.lineWidth = 1.2;
  line(c, front.x + 3, seamY + 3, front.x + front.w - 3, seamY + 3);
  c.setLineDash([5, 4]);
  c.strokeStyle = 'rgba(255, 225, 180, 0.45)';
  c.lineWidth = 1.2;
  roundedRect(c, front.x + 7, front.y + 7, front.w - 14, front.h - 14, 9);
  c.stroke();
  c.setLineDash([]);

  // Aufkleber: dasselbe Etikett wie am untersten Koffer im Stapel (ESSEN)
  sticker(c, front.x + front.w / 2, front.y + 82, -0.06, (k) => {
    k.fillStyle = '#e09a7a';
    k.beginPath();
    k.ellipse(0, 0, 40, 20, 0, 0, Math.PI * 2);
    k.fill();
    k.strokeStyle = '#3a2412';
    k.lineWidth = 1.5;
    k.beginPath();
    k.ellipse(0, 0, 35, 16, 0, 0, Math.PI * 2);
    k.stroke();
    text(k, 'ESSEN', 0, 5, { font: `bold 14px ${PRINT}`, color: '#3a2412', align: 'center' });
  });

  // zwei Lederriemen mit Schnallen, über den Deckel bis nach vorne
  for (const sx of [front.x + 62, front.x + front.w - 62]) {
    const lean = (sx - (front.x + front.w / 2)) / (front.w / 2) * inset;
    c.fillStyle = '#2e170b';
    c.beginPath();
    c.moveTo(sx - 10 - lean * 0.0, front.y);
    c.lineTo(sx - 10 - lean, top);
    c.lineTo(sx + 10 - lean, top);
    c.lineTo(sx + 10, front.y);
    c.closePath();
    c.fill();
    const strap = c.createLinearGradient(sx - 11, 0, sx + 11, 0);
    strap.addColorStop(0, '#2a1409');
    strap.addColorStop(0.5, '#4b2614');
    strap.addColorStop(1, '#2a1409');
    c.fillStyle = strap;
    c.fillRect(sx - 11, front.y - 1, 22, front.h + 1);
    c.setLineDash([3, 3]);
    c.strokeStyle = 'rgba(220, 180, 130, 0.45)';
    c.lineWidth = 1;
    line(c, sx - 8, front.y, sx - 8, front.y + front.h);
    line(c, sx + 8, front.y, sx + 8, front.y + front.h);
    c.setLineDash([]);
    // Schnalle
    c.strokeStyle = '#d8b25c';
    c.lineWidth = 4;
    roundedRect(c, sx - 15, seamY + 6, 30, 22, 4);
    c.stroke();
    c.strokeStyle = '#7a5a20';
    c.lineWidth = 1;
    roundedRect(c, sx - 17, seamY + 4, 34, 26, 5);
    c.stroke();
    c.strokeStyle = '#e8c878';
    c.lineWidth = 2.5;
    line(c, sx, seamY + 8, sx, seamY + 26);
    // Riemenende mit Löchern
    c.fillStyle = '#3a1d0e';
    roundedRect(c, sx - 9, seamY + 30, 18, 36, 8);
    c.fill();
    c.fillStyle = '#120804';
    for (const hy of [seamY + 40, seamY + 50]) {
      c.beginPath();
      c.arc(sx, hy, 2, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Messingschlösser an der Fuge und Mittelschloss
  for (const lx of [front.x + 94, front.x + front.w - 94]) brassLatch(c, lx, seamY, 12);
  brassLatch(c, front.x + front.w / 2, seamY, 18, true);

  // Messingecken mit Nieten (vorne)
  for (const [cx, cy, sx, sy] of [[front.x, front.y, 1, 1], [front.x + front.w, front.y, -1, 1], [front.x, front.y + front.h, 1, -1], [front.x + front.w, front.y + front.h, -1, -1]]) {
    const cap = c.createLinearGradient(cx, cy, cx + sx * 26, cy + sy * 26);
    cap.addColorStop(0, '#f0d488');
    cap.addColorStop(1, '#8a6626');
    c.fillStyle = cap;
    c.beginPath();
    c.moveTo(cx + sx * 1, cy + sy * 14);
    c.quadraticCurveTo(cx + sx * 1, cy + sy * 1, cx + sx * 14, cy + sy * 1);
    c.lineTo(cx + sx * 30, cy + sy * 1);
    c.quadraticCurveTo(cx + sx * 18, cy + sy * 10, cx + sx * 1, cy + sy * 30);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(50, 30, 6, 0.8)';
    c.lineWidth = 1.2;
    c.stroke();
    rivet(c, cx + sx * 8, cy + sy * 8, 2.2, [160, 128, 60]);
  }

  // Tragegriff auf dem Deckel (Leder, an zwei Messingösen)
  const hx = front.x + front.w / 2, hy = top + depth * 0.55;
  for (const dx of [-30, 30]) {
    c.fillStyle = '#c9a24c';
    roundedRect(c, hx + dx - 7, hy - 4, 14, 8, 3);
    c.fill();
    c.strokeStyle = '#5e4216';
    c.lineWidth = 1;
    c.stroke();
  }
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.5)';
  c.shadowBlur = 6;
  c.shadowOffsetY = 3;
  c.strokeStyle = '#2a1409';
  c.lineWidth = 11;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(hx - 28, hy);
  c.bezierCurveTo(hx - 26, hy - 30, hx + 26, hy - 30, hx + 28, hy);
  c.stroke();
  c.restore();
  c.strokeStyle = '#5a2e18';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(hx - 28, hy);
  c.bezierCurveTo(hx - 26, hy - 30, hx + 26, hy - 30, hx + 28, hy);
  c.stroke();
  c.strokeStyle = 'rgba(255, 210, 160, 0.35)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(hx - 24, hy - 4);
  c.bezierCurveTo(hx - 22, hy - 26, hx + 18, hy - 27, hx + 22, hy - 10);
  c.stroke();
  c.lineCap = 'butt';

  // Anhänger am Griff: Pappe an einer Schnur, hängt über die Vorderkante
  c.strokeStyle = '#d8ccb0';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(hx + 18, hy - 12);
  c.quadraticCurveTo(hx + 34, front.y - 6, hx + 38, front.y + 16);
  c.stroke();
  sticker(c, hx + 40, front.y + 38, 0.12, (k) => {
    k.fillStyle = '#e9dcc0';
    k.beginPath();
    k.moveTo(-15, -22);
    k.lineTo(10, -22);
    k.lineTo(15, -16);
    k.lineTo(15, 22);
    k.lineTo(-15, 22);
    k.lineTo(-15, -16);
    k.closePath();
    k.fill();
    k.strokeStyle = 'rgba(90, 70, 40, 0.6)';
    k.lineWidth = 1;
    k.stroke();
    k.fillStyle = '#8a6a3a';
    k.beginPath();
    k.arc(-6, -17, 2.5, 0, Math.PI * 2);
    k.fill();
    text(k, 'Gepäck', 0, -3, { font: `bold 6.5px ${PRINT}`, color: '#5a2010', align: 'center' });
    k.strokeStyle = 'rgba(60, 40, 20, 0.5)';
    k.lineWidth = 0.8;
    for (const ly of [5, 10, 15]) line(k, -11, ly, 11, ly);
  });
}

function sticker(c, x, y, angle, draw) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.shadowColor = 'rgba(0, 0, 0, 0.35)';
  c.shadowBlur = 3;
  c.shadowOffsetY = 1;
  draw(c);
  c.restore();
}

function brassLatch(c, x, y, w, lock = false) {
  const g = c.createLinearGradient(0, y - w * 0.6, 0, y + w * 0.6);
  g.addColorStop(0, '#f6dc92');
  g.addColorStop(0.5, '#c39a42');
  g.addColorStop(1, '#6e4f18');
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.5)';
  c.shadowBlur = 4;
  c.shadowOffsetY = 2;
  c.fillStyle = g;
  roundedRect(c, x - w, y - w * 0.55, w * 2, w * 1.2, 4);
  c.fill();
  c.restore();
  c.strokeStyle = 'rgba(60, 40, 10, 0.8)';
  c.lineWidth = 1;
  roundedRect(c, x - w, y - w * 0.55, w * 2, w * 1.2, 4);
  c.stroke();
  if (lock) {
    c.fillStyle = '#2a1a08';
    c.beginPath();
    c.arc(x, y - 1, 3, 0, Math.PI * 2);
    c.fill();
    c.fillRect(x - 1.2, y, 2.4, 6);
  } else {
    c.strokeStyle = 'rgba(60, 40, 10, 0.8)';
    line(c, x - w + 4, y, x + w - 4, y);
  }
}

function contactShadowLocal(c, cx, cy, rx, ry, alpha) {
  c.save();
  c.translate(cx, cy);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
  g.addColorStop(0.7, `rgba(0, 0, 0, ${alpha * 0.5})`);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}

// ---------------------------------------------------------------- Aktenseiten
export function drawPage1(ctx) {
  drawFilePage(ctx, {
    page: '1 von 3',
    angle: -0.015,
    lines: [
      'Wenn du das liest, bist du wieder eingeschlafen. Ich bin du – nur ein paar Runden früher.',
      'Seite 2 und 3 habe ich im untersten Koffer des Stapels versteckt. Da sucht keiner.',
      'Vorsicht: Die kleinen Koffer sind zerbrechlich (Glas!). NIE einen größeren auf einen kleineren stellen. Abstellen kannst du sie nur auf den zwei Kreidefeldern – oder wieder auf dem Stapel. Und lass die vier anderen ordentlich auf EINEM Feld stehen – der Schaffner zählt jede Runde nach.',
      'Die Tür nach vorne will Zahlen: Wieg den untersten Koffer. Sein Gewicht ist der Code – ohne Komma.',
    ],
  });
}

export function drawPages23(ctx) {
  drawFilePage(ctx, {
    x: 90, y: 50, w: 540, h: 620, angle: -0.03, page: 2,
    lines: [
      'Ich habe gezählt, solange ich konnte. Jede Runde fehlt danach jemand:',
      'Runde 1 – eine Dame mit Hut.',
      'Runde 2 – ein Herr mit Pfeife.',
      'Runde 3 – ein Mann im Wintermantel.',
      '… dann habe ich aufgehört. Ich vergesse es jede Runde wieder.',
    ],
  });
  drawFilePage(ctx, {
    x: 660, y: 60, w: 540, h: 620, angle: 0.025, page: 3,
    lines: [
      'Immer im Tunnel. Immer, wenn das Licht ausgeht.',
      'Niemand schreit. Niemand sucht sie. Am Morgen fährt der Zug weiter, als wäre nichts.',
      'IN JEDER RUNDE VERSCHWINDET IM TUNNEL EIN FAHRGAST.',
      'Im Postwagen liegt ein Brief für dich. Lies ihn.',
    ],
  });
}

function paintSign(c) {
  plank(c, 0, 0, 1280, 720, { tone: [70, 46, 28], seed: 24, vertical: true, knots: 1 });
  for (let x = 50; x < 1280; x += 120) {
    c.fillStyle = 'rgba(0, 0, 0, 0.3)';
    c.fillRect(x, 0, 3, 720);
  }
  glow(c, 640, 240, 500, '255, 214, 150', 0.16);
  vignette(c, 0, 0, 1280, 720, 0.65);
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.75)';
  c.shadowBlur = 28;
  c.shadowOffsetY = 12;
  c.fillStyle = '#2b2118';
  roundedRect(c, 432, 152, 416, 416, 16);
  c.fill();
  c.restore();
  const enamel = c.createLinearGradient(0, 160, 0, 560);
  enamel.addColorStop(0, '#ece4cc');
  enamel.addColorStop(1, '#cfc4a6');
  c.fillStyle = enamel;
  roundedRect(c, 440, 160, 400, 400, 12);
  c.fill();
  fineGrain(c, 440, 160, 400, 400, { seed: 25, count: 0.003, dark: 0.1, light: 0.08 });
  c.strokeStyle = INK;
  c.lineWidth = 4;
  roundedRect(c, 456, 176, 368, 368, 6);
  c.stroke();
  // Rost an den Schraubenlöchern, Glanz oben links
  for (const [x, y] of [[462, 182], [818, 182], [462, 538], [818, 538]]) {
    smudgeRust(c, x, y);
    screw(c, x, y, 7, x * 0.02);
  }
  const sheen = c.createLinearGradient(440, 160, 700, 420);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  c.fillStyle = sheen;
  roundedRect(c, 440, 160, 400, 400, 12);
  c.fill();
}

function smudgeRust(c, x, y) {
  const g = c.createRadialGradient(x + 2, y + 6, 1, x + 2, y + 8, 20);
  g.addColorStop(0, 'rgba(120, 60, 20, 0.5)');
  g.addColorStop(1, 'rgba(120, 60, 20, 0)');
  c.fillStyle = g;
  c.fillRect(x - 20, y - 14, 44, 44);
}

export function drawSign(ctx) {
  ctx.drawImage(cachedLayer('w2-sign', paintSign), 0, 0, 1280, 720);
  text(ctx, 'GEPÄCKWAGEN', 640, 240, { font: `bold 34px ${PRINT}`, align: 'center' });
  text(ctx, 'Abfertigung', 640, 280, { font: `22px ${PRINT}`, align: 'center' });
  ctx.strokeStyle = 'rgba(43, 33, 24, 0.6)';
  ctx.lineWidth = 1.5;
  line(ctx, 520, 304, 760, 304);
  text(ctx, 'Anhänger nach Abfahrt', 640, 360, { font: `20px ${PRINT}`, align: 'center' });
  text(ctx, 'aufhängen – frühe zuerst.', 640, 390, { font: `20px ${PRINT}`, align: 'center' });
  text(ctx, 'Zerbrechliches nach oben!', 640, 460, { font: `bold 20px ${PRINT}`, color: RED, align: 'center' });
}
