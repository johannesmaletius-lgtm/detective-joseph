import { INK, PRINT, SERIF, cachedLayer, drawPicture, glow, line, picture, text, filteredPicture } from './common.js';
import { inSight } from '../finalePuzzles.js';

// Gezeichnetes für Tür 24 (Heiligabend): Lautsprecheranlage mit 24 Wagen, der Blick aus dem Fenster
// auf die Kilometersteine, das Entgleisen und das Schlussbild (ChatGPT-Bild) mit Wanduhr und Kerze.

// ---------------------------------------------------------------- Lautsprecheranlage
// In diesen Wagen sitzt noch jemand: Bruno (4), Ilse (5), Barkeeper (7), Moll (12), Heizer (21) – und Mira,
// die man im Spielzimmer (15) oder im Packwagen (20) rufen kann (genau einen der beiden Wagen wählen).
export const OCCUPIED = [4, 5, 7, 12, 21];
export const MIRA_WAGONS = [15, 20];
const NAMES = ['Abteil', 'Gepäck', 'Post', 'Speise', 'Schlaf', 'Fundbüro', 'Bar', 'Kino', 'Spiegel', 'Lautspr.', 'Uhren', 'Musik',
  'Kapelle', 'Zeitung', 'Spielzi.', 'Funk', 'Glashaus', 'Schaffner', 'Foto', 'Pack', 'Kessel', 'Lok', 'Gang', '—'];

// Drehpunkt jedes Kippschalters und Mitte seines Schildchens im Bild lautsprecher.webp (1672 × 941)
const S = 1280 / 1672;
const PANEL = 'assets/closeups/lautsprecher.webp';
function switchAt(n) {
  const i = n - 1;
  const row = Math.floor(i / 8), col = i % 8;
  const x = row < 2 ? 372 + col * 134.7 : 397 + col * 147.7;
  const y = [135, 320, 500][row];
  const plate = [211, 398, 580][row];
  return { x: x * S, y: y * S, plate: plate * S };
}

// Drehpunkt eines Kippschalters (für Funken und Lämpchen)
export function panelSwitch(n) {
  return switchAt(n);
}

function switchRect(n) {
  const s = switchAt(n);
  return { x: s.x - 42, y: s.y - 44, w: 84, h: s.plate + 16 - (s.y - 44) };
}

export function panelSpots() {
  return [
    ...Array.from({ length: 23 }, (_, i) => ({ id: `w${i + 1}`, ...switchRect(i + 1), label: `Wagen ${i + 1}` })),
    { id: 'speak', cx: 705 * S, cy: 740 * S, r: 72, label: 'Durchsage sprechen' },
  ];
}

// Das Pult wird nur neu gemalt, wenn sich ein Schalter ändert: einmal in Bildschirmauflösung auf eine
// eigene Fläche, danach in jedem Bild nur noch 1:1 kopiert. (Vorher wurde das große Foto in jedem Bild
// neu herunterskaliert – das ruckelte.)
let panelCache = { key: '', canvas: null };
export function drawPanel(ctx, { on }) {
  const image = picture(PANEL);
  if (!image.complete || !image.naturalWidth) return;
  const scale = Math.max(1, ctx.getTransform().a);
  const key = `${scale}|${[...on].sort((a, b) => a - b).join(',')}|${document.fonts?.status}`;
  if (panelCache.key !== key) {
    const canvas = panelCache.canvas ?? document.createElement('canvas');
    canvas.width = Math.round(1280 * scale);
    canvas.height = Math.round(720 * scale);
    const c = canvas.getContext('2d');
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.imageSmoothingQuality = 'high';
    paintPanel(c, image, on);
    panelCache = { key, canvas };
  }
  ctx.drawImage(panelCache.canvas, 0, 0, 1280, 720);
}

function paintPanel(ctx, image, on) {
  ctx.drawImage(image, 0, 0, 1280, 720);
  for (let n = 1; n <= 23; n++) {
    const s = switchAt(n);
    // Schildchen: Nummer und Wagen
    // lange Namen (Fundbüro, Schaffner, …) etwas kleiner, damit sie auf dem Schildchen bleiben
    const label = `${n} ${NAMES[n - 1]}`;
    ctx.font = `bold 11px ${PRINT}`;
    const size = Math.min(11, (11 * 52) / ctx.measureText(label).width);
    text(ctx, label, s.x, s.plate + 4, { font: `bold ${size.toFixed(1)}px ${PRINT}`, color: '#3a2410', align: 'center' });
    if (!on.includes(n)) continue;
    // eingeschaltet: Schalter senkrecht gespiegelt, der Hebel zeigt nach oben
    const hw = 38, hh = 43;
    const sx = image.naturalWidth / 1280;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(1, -1);
    ctx.drawImage(image, (s.x - hw) * sx, (s.y - hh) * sx, hw * 2 * sx, hh * 2 * sx, -hw, -hh, hw * 2, hh * 2);
    ctx.restore();
    // oben lag nach dem Spiegeln die Kante des Schildchens: dort wieder das ungespiegelte Holz
    ctx.drawImage(image, (s.x - hw) * sx, (s.y - hh) * sx, hw * 2 * sx, 7 * sx, s.x - hw, s.y - hh, hw * 2, 7);
    glow(ctx, s.x + 30, s.y - 30, 18, '120, 255, 140', 0.8);
    ctx.fillStyle = '#7dff8a';
    ctx.beginPath();
    ctx.arc(s.x + 30, s.y - 30, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- Kilometersteine am Fenster
// t = Sekunden seit Beginn. Alle 1,1 s zieht eine Tafel vorbei, alle 100 m: Nur die vollen Kilometer (23, 24)
// stehen als große Steine mit Zahl da, dazwischen kleine Tafeln ohne Zahl – man muss mitzählen.
// 23,0 · (neun Tafeln) · 24,0 · 24,1 … 24,7 = die siebte Tafel nach dem Stein „24“.
export const STONE_EVERY = 1.1;
export const PRACTICE_TARGET = 3;
export const FINAL_TARGET = 17;
export const LAST_CHANCE = (FINAL_TARGET + 1) * STONE_EVERY; // die siebte Tafel ist vollständig vorbeigezogen
export function stoneAt(t) {
  const index = Math.floor(t / STONE_EVERY);
  const phase = (t % STONE_EVERY) / STONE_EVERY;
  return { index, km: (23 + index * 0.1).toFixed(1).replace('.', ','), phase, full: index % 10 === 0 };
}

// Probe und Ernstfall teilen dieselbe Auswertung, auch für Randtreffer.
// Die Richtung bezieht sich auf den Zeitpunkt, nicht nur auf die Nummer der Tafel.
export function signalResult(t, target) {
  const { index, phase } = stoneAt(t);
  if (index < target) return 'early';
  if (index > target) return 'late';
  if (inSight(phase)) return 'ok';
  return phase <= 0.15 ? 'edgeEarly' : 'edgeLate';
}

// Ein neutraler Taktgeber: JEDE sichtbare Tafel (auch die vollen Steine), niemals die Lösung.
export function visibleMarker(t) {
  const { index, phase } = stoneAt(t);
  return inSight(phase) ? index : null;
}

export const PADDLE_SPOT = { id: 'paddle', x: 960, y: 560, w: 250, h: 120, label: 'Miras Kelle heben!' };

// Fensterausschnitt (Blick hinaus in den Tunnel)
const WIN = { x: 150, y: 64, w: 980, h: 452 };
const SPEED = { wall: 420, ground: 980 }; // Pixel pro Sekunde: die Wand weiter weg, das Gleis ganz nah
// Stöße beim Entgleisen: [Sekunden nach dem Hebelzug, Stärke] – Hebel, Kreischen, zweimal Krachen
export const KICKS = [[0.05, 0.35], [0.5, 0.45], [1.4, 1], [2.3, 0.8]];

// Kleiner, fester Zufall (immer dieselben Werte für dieselbe Zahl)
function noise(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Der Blick aus dem Fenster: gemauerter Tunnel, Lampen, Kabel, Schotter, Gleis – und die Kilometersteine.
// derail = Sekunden seit dem Hebelzug (oder null): dann rüttelt, kippt und sprüht alles.
export function drawWindowRun(ctx, { t, raised, derail = null }) {
  const d = derail ?? -1;
  const chaos = d < 0 ? 0 : Math.min(1, d / 2.2);           // 0 … 1: wie wild es zugeht
  const shake = 1.6 + chaos * 26;
  // harte Stöße beim Hebelzug und bei jedem Krachen (klingen schnell ab)
  const kick = d < 0 ? 0 : KICKS.reduce((sum, [at, k]) => sum + (d >= at ? k * Math.exp(-(d - at) * 9) : 0), 0);
  const jx = (noise(Math.floor(t * 30)) - 0.5) * shake * (d < 0 ? 0.4 : 1) + kick * 38;
  const jy = Math.sin(t * 31) * shake * 0.5 + (noise(Math.floor(t * 30) + 7) - 0.5) * shake * 0.6 - kick * 22;
  const tilt = chaos * chaos * 0.2 + kick * 0.03;

  // ---- Wand des Schaffnerabteils (dunkles, poliertes Holz) ----
  const wall = ctx.createLinearGradient(0, 0, 0, 720);
  wall.addColorStop(0, '#2a160c');
  wall.addColorStop(0.5, '#3b2012');
  wall.addColorStop(1, '#1e0f07');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < 1280; x += 160) line(ctx, x, 0, x, 720);
  glow(ctx, 640, 300, 700, '255, 170, 90', 0.08);

  ctx.save();
  ctx.translate(640 + jx, 290 + jy);
  ctx.rotate(tilt);
  ctx.translate(-640, -290);

  // ---- Blick hinaus ----
  ctx.save();
  roundRect(ctx, WIN.x, WIN.y, WIN.w, WIN.h, 34);
  ctx.clip();
  drawTunnel(ctx, t, d);
  drawStone(ctx, t);
  if (d >= 0) drawSparks(ctx, t, d);
  // Spiegelung in der Scheibe, Beschlag am Rand
  const glass = ctx.createLinearGradient(WIN.x, WIN.y, WIN.x + WIN.w, WIN.y + WIN.h);
  glass.addColorStop(0, 'rgba(255, 230, 200, 0.10)');
  glass.addColorStop(0.35, 'rgba(255, 230, 200, 0)');
  glass.addColorStop(0.55, 'rgba(255, 230, 200, 0.05)');
  glass.addColorStop(0.6, 'rgba(255, 230, 200, 0)');
  ctx.fillStyle = glass;
  ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  const fog = ctx.createRadialGradient(640, 290, 260, 640, 290, 640);
  fog.addColorStop(0, 'rgba(200, 210, 220, 0)');
  fog.addColorStop(1, 'rgba(200, 210, 220, 0.16)');
  ctx.fillStyle = fog;
  ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  if (d > 1.5) drawCracks(ctx, Math.min(1, (d - 1.5) / 0.5));
  ctx.restore();

  // ---- Fensterrahmen aus Messing, Vorhänge, Fensterbank ----
  ctx.save();
  roundRect(ctx, WIN.x, WIN.y, WIN.w, WIN.h, 34);
  ctx.lineWidth = 26;
  ctx.strokeStyle = '#6b4a1c';
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#c9a24c';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 240, 190, 0.6)';
  roundRect(ctx, WIN.x - 4, WIN.y - 4, WIN.w + 8, WIN.h + 8, 38);
  ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const x = WIN.x + 20 + (i * (WIN.w - 40)) / 13;
    rivet(ctx, x, WIN.y - 1);
    rivet(ctx, x, WIN.y + WIN.h + 1);
  }
  ctx.restore();
  curtain(ctx, 30, 1, t, chaos);
  curtain(ctx, 1250, -1, t, chaos);
  // Fensterbank
  const sill = ctx.createLinearGradient(0, 528, 0, 560);
  sill.addColorStop(0, '#7a4a24');
  sill.addColorStop(1, '#3a200e');
  ctx.fillStyle = sill;
  ctx.fillRect(110, 528, 1060, 30);
  ctx.fillStyle = 'rgba(255, 220, 160, 0.25)';
  ctx.fillRect(110, 528, 1060, 3);
  ctx.restore();

  // ---- Miras Kelle (liegt bereit oder wird gehoben) ----
  drawPaddle(ctx, raised, t, d);

  // ---- Glassplitter fliegen ins Abteil (wenn die Scheibe springt) ----
  if (d > 1.62) drawShards(ctx, d - 1.62);

  if (d < 0) {
    text(ctx, '„Bei 24,7 – nicht früher, nicht später.“', 520, 603, { font: `italic 22px ${SERIF}`, color: '#f1e0b8', align: 'center' });
    // Nicht die Nummer verraten: nur anzeigen, ob die jeweilige Tafel vollständig im Fenster steht.
    const marker = visibleMarker(t);
    const visible = marker !== null;
    ctx.fillStyle = visible ? '#ffdfa0' : '#765b43';
    ctx.beginPath();
    ctx.arc(325, 642, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, visible ? 'Im Sichtfenster' : 'Am Fensterrand', 342, 648, { font: `bold 20px ${PRINT}`, color: visible ? '#ffdfa0' : '#bdac8f' });
    text(ctx, 'Jede Tafel zählt.', 700, 648, { font: `20px ${PRINT}`, color: '#e1cda8', align: 'center' });
  }

  // ---- Weißer Blitz am Ende ----
  if (d > 2.6) {
    ctx.fillStyle = `rgba(255, 250, 240, ${Math.min(1, (d - 2.6) / 0.45)})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function rivet(ctx, x, y) {
  const g = ctx.createRadialGradient(x - 1.5, y - 1.5, 0, x, y, 5);
  g.addColorStop(0, '#fff2c0');
  g.addColorStop(1, '#7a5a20');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function curtain(ctx, x, dir, t, chaos) {
  const sway = Math.sin(t * 1.3) * 4 + chaos * Math.sin(t * 9) * 30;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const fx = x + dir * i * 26;
    const g = ctx.createLinearGradient(fx - 14, 0, fx + 14, 0);
    g.addColorStop(0, '#4a0d10');
    g.addColorStop(0.5, '#9c2228');
    g.addColorStop(1, '#4a0d10');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(fx - 16, 20);
    ctx.quadraticCurveTo(fx + sway * 0.3, 300, fx - 16 + sway, 560);
    ctx.lineTo(fx + 16 + sway, 560);
    ctx.quadraticCurveTo(fx + 30 + sway * 0.3, 300, fx + 16, 20);
    ctx.closePath();
    ctx.fill();
  }
  // Raffhalter aus Messing
  ctx.fillStyle = '#c9a24c';
  ctx.fillRect(x + dir * 20 - 40, 300, 80, 10);
  ctx.restore();
  ctx.fillStyle = '#2a1408';
  ctx.fillRect(0, 0, 1280, 22);
}

// Der Tunnel draußen: gewölbte Ziegelwand, Lampen in festen Abständen, Kabel, Schotter und Gleis
function drawTunnel(ctx, t, d) {
  const { x, y, w, h } = WIN;
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#07060a');
  sky.addColorStop(0.45, '#1c1612');
  sky.addColorStop(0.75, '#120e0b');
  sky.addColorStop(1, '#090706');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  // Ziegel (Wand, mittlere Entfernung)
  const wallTop = y + 30, wallBottom = y + 300;
  const off = (t * SPEED.wall) % 64;
  for (let row = 0, yy = wallTop; yy < wallBottom; row++, yy += 22) {
    const shift = row % 2 ? 32 : 0;
    for (let xx = x - 64 - off + shift; xx < x + w + 64; xx += 64) {
      const n = noise(Math.floor((xx + t * SPEED.wall) / 64) * 13 + row * 7);
      const v = 34 + n * 22;
      ctx.fillStyle = `rgb(${v + 14}, ${v}, ${v - 8})`;
      ctx.fillRect(xx + 2, yy + 2, 60, 18);
    }
  }
  // Wölbung: oben und unten dunkler
  const vault = ctx.createLinearGradient(0, wallTop, 0, wallBottom);
  vault.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  vault.addColorStop(0.35, 'rgba(0, 0, 0, 0.25)');
  vault.addColorStop(0.7, 'rgba(0, 0, 0, 0.2)');
  vault.addColorStop(1, 'rgba(0, 0, 0, 0.75)');
  ctx.fillStyle = vault;
  ctx.fillRect(x, wallTop, w, wallBottom - wallTop);

  // Kabel an der Wand
  ctx.strokeStyle = 'rgba(20, 16, 12, 0.95)';
  ctx.lineWidth = 4;
  for (const cy of [wallTop + 150, wallTop + 162]) {
    ctx.beginPath();
    for (let xx = x; xx <= x + w; xx += 20) {
      const sag = Math.sin(((xx + t * SPEED.wall) / 180) * Math.PI) * 5;
      if (xx === x) ctx.moveTo(xx, cy + sag);
      else ctx.lineTo(xx, cy + sag);
    }
    ctx.stroke();
  }

  // Tunnellampen (in festen Abständen, mit Lichtkegel auf der Wand)
  const spacing = 300;
  const lampOff = (t * SPEED.wall) % spacing;
  for (let lx = x - lampOff + spacing; lx < x + w + spacing; lx += spacing) {
    const id = Math.floor((lx + t * SPEED.wall) / spacing);
    const dead = noise(id * 3.3) < 0.18 || (d > 0.4 && noise(id * 7.7) < (d - 0.4) / 1.8); // beim Entgleisen geht eine nach der anderen aus
    const flicker = dead ? 0 : 0.85 + noise(Math.floor(t * 20) + id) * 0.15 + (d > 0 ? Math.sin(t * 40) * 0.3 : 0);
    const ly = wallTop + 70;
    if (flicker > 0) {
      glow(ctx, lx, ly + 60, 190, '255, 190, 110', 0.22 * flicker);
      glow(ctx, lx, ly, 46, '255, 225, 160', 0.9 * flicker);
    }
    ctx.fillStyle = '#1a1410';
    ctx.fillRect(lx - 10, ly - 18, 20, 8);
    ctx.fillStyle = flicker > 0 ? '#ffe3a0' : '#3a3530';
    ctx.beginPath();
    ctx.arc(lx, ly, 8, 0, Math.PI * 2);
    ctx.fill();
    // Bewegungsunschärfe im Licht
    if (flicker > 0) {
      const streak = ctx.createLinearGradient(lx - 60, 0, lx + 10, 0);
      streak.addColorStop(0, 'rgba(255, 220, 150, 0)');
      streak.addColorStop(1, `rgba(255, 220, 150, ${0.35 * flicker})`);
      ctx.fillStyle = streak;
      ctx.fillRect(lx - 60, ly - 4, 70, 8);
    }
  }

  // Schotterbett und Gleis (ganz nah, sehr schnell)
  const groundTop = y + 330;
  const ballast = ctx.createLinearGradient(0, groundTop, 0, y + h);
  ballast.addColorStop(0, '#2b2620');
  ballast.addColorStop(1, '#14110e');
  ctx.fillStyle = ballast;
  ctx.fillRect(x, groundTop, w, y + h - groundTop);
  const gOff = (t * SPEED.ground) % 46;
  for (let xx = x - gOff; xx < x + w + 46; xx += 46) {
    const n = noise(Math.floor((xx + t * SPEED.ground) / 46));
    ctx.fillStyle = `rgba(${70 + n * 40}, ${62 + n * 30}, ${52 + n * 20}, 0.55)`;
    ctx.fillRect(xx, groundTop + 50 + n * 40, 38, 6); // verwischte Schwellenköpfe
  }
  // Schiene im Licht
  ctx.fillStyle = '#5b5550';
  ctx.fillRect(x, groundTop + 34, w, 9);
  ctx.fillStyle = 'rgba(255, 220, 170, 0.55)';
  ctx.fillRect(x, groundTop + 34, w, 2);
}

// Der Kilometerstein, der gerade vorbeizieht (ganz vorn, leicht verwischt)
function drawStone(ctx, t) {
  const { km, phase, full } = stoneAt(t);
  const sx = WIN.x + WIN.w + 90 - phase * (WIN.w + 260);
  const top = WIN.y + 262;
  if (!full) return drawPost(ctx, sx, top);
  for (let ghost = 3; ghost >= 0; ghost--) {
    ctx.globalAlpha = ghost === 0 ? 1 : 0.12;
    const gx = sx + ghost * 16;
    const body = ctx.createLinearGradient(gx - 46, 0, gx + 46, 0);
    body.addColorStop(0, '#9c978c');
    body.addColorStop(0.35, '#ece8dc');
    body.addColorStop(1, '#a7a296');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(gx - 46, top + 150);
    ctx.lineTo(gx - 46, top + 40);
    ctx.arc(gx, top + 40, 46, Math.PI, 0);
    ctx.lineTo(gx + 46, top + 150);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(40, 30, 20, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(sx - 34, top + 44, 68, 40);
  text(ctx, km.split(',')[0], sx, top + 76, { font: `bold 34px ${SERIF}`, color: INK, align: 'center' });
  text(ctx, 'km', sx, top + 104, { font: `16px ${SERIF}`, color: 'rgba(43, 33, 24, 0.7)', align: 'center' });
  // Licht der Zugfenster streift den Stein
  glow(ctx, sx, top + 70, 90, '255, 210, 140', 0.18);
}

// Kleine Tafel alle 100 m: weißer Pfosten mit schwarzem Band, ohne Zahl (verrußt) – nur zum Mitzählen
function drawPost(ctx, sx, top) {
  for (let ghost = 3; ghost >= 0; ghost--) {
    ctx.globalAlpha = ghost === 0 ? 1 : 0.12;
    const gx = sx + ghost * 16;
    const body = ctx.createLinearGradient(gx - 14, 0, gx + 14, 0);
    body.addColorStop(0, '#9c978c');
    body.addColorStop(0.4, '#ece8dc');
    body.addColorStop(1, '#a7a296');
    ctx.fillStyle = body;
    ctx.fillRect(gx - 14, top + 70, 28, 80);
    ctx.fillStyle = '#26221e';
    ctx.fillRect(gx - 14, top + 92, 28, 12);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(30, 24, 18, 0.35)'; // Ruß obendrauf
  ctx.fillRect(sx - 14, top + 70, 28, 6);
  glow(ctx, sx, top + 100, 50, '255, 210, 140', 0.14);
}

// Funken der Räder beim Entgleisen
function drawSparks(ctx, t, d) {
  const count = Math.floor(30 + Math.min(1, d / 1.5) * 140);
  for (let i = 0; i < count; i++) {
    const life = (t * 2.2 + noise(i)) % 1;
    const sx = WIN.x + noise(i * 2.1) * WIN.w;
    const sy = WIN.y + WIN.h - 20 - life * (120 + noise(i * 5.7) * 260);
    const len = 10 + noise(i * 9.1) * 26;
    ctx.strokeStyle = `rgba(255, ${180 + noise(i) * 70}, 90, ${1 - life})`;
    ctx.lineWidth = 2;
    line(ctx, sx, sy, sx - len, sy + len * 0.35);
  }
  glow(ctx, 640, WIN.y + WIN.h, 520, '255, 170, 60', 0.25 + Math.sin(t * 50) * 0.1);
}

// Sprünge im Glas
function drawCracks(ctx, amount) {
  const cx = 820, cy = 210;
  ctx.strokeStyle = `rgba(235, 240, 245, ${0.7 * amount})`;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + noise(i) * 0.4;
    const len = (120 + noise(i * 4.4) * 260) * amount;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    let px = cx, py = cy;
    for (let k = 1; k <= 4; k++) {
      px = cx + Math.cos(a + (noise(i * 10 + k) - 0.5) * 0.4) * (len * k) / 4;
      py = cy + Math.sin(a + (noise(i * 20 + k) - 0.5) * 0.4) * (len * k) / 4;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 26 * amount, 0, Math.PI * 2);
  ctx.stroke();
}

// Glassplitter: springen vom Mittelpunkt der Sprünge ab, fliegen auf den Betrachter zu (werden größer),
// drehen sich und fallen. Rein aus der Zeit gerechnet (Wurfparabel), kein Zustand – wie eine kleine
// Physik (Idee aus React Three Rapier, hier ohne Bibliothek in Canvas nachgebaut).
const SHARDS = Array.from({ length: 30 }, (_, i) => {
  const a = noise(i * 3.7) * Math.PI * 2;
  const speed = 260 + noise(i * 5.1) * 520;
  return {
    vx: Math.cos(a) * speed, vy: Math.sin(a) * speed * 0.8 - 120,
    spin: (noise(i * 2.3) - 0.5) * 16, size: 8 + noise(i * 9.4) * 22, grow: 0.6 + noise(i * 1.9) * 1.6,
    shape: [0, 1, 2].map((k) => [Math.cos(k * 2.1 + noise(i + k)) * (0.6 + noise(i * 4 + k) * 0.5), Math.sin(k * 2.1 + noise(i + k)) * (0.6 + noise(i * 6 + k) * 0.5)]),
  };
});
function drawShards(ctx, s) {
  if (s > 1.3) return;
  const cx = 820, cy = 210;
  ctx.save();
  for (const p of SHARDS) {
    const x = cx + p.vx * s, y = cy + p.vy * s + 900 * s * s;
    const k = p.size * (1 + p.grow * s * 2);
    const alpha = Math.max(0, 1 - s / 1.3);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.spin * s);
    ctx.beginPath();
    p.shape.forEach(([px, py], i) => (i ? ctx.lineTo(px * k, py * k) : ctx.moveTo(px * k, py * k)));
    ctx.closePath();
    ctx.fillStyle = `rgba(210, 228, 240, ${0.22 * alpha})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 * alpha})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// Miras Pappkelle: rot-weiße Scheibe am Stiel. Liegt auf der Fensterbank – oder wird hochgehalten.
function drawPaddle(ctx, raised, t, d) {
  ctx.save();
  if (raised) {
    const wobble = d >= 0 ? Math.sin(t * 22) * 0.12 : 0;
    ctx.translate(1085, 470);
    ctx.rotate(-0.15 + wobble);
    ctx.fillStyle = '#c9a070';
    ctx.fillRect(-8, 0, 16, 190);
    disc(ctx, 0, -70, 80);
    // Hand (Ärmel der Schaffnerjacke)
    ctx.fillStyle = '#1f2a44';
    ctx.fillRect(-34, 150, 68, 80);
    ctx.fillStyle = '#e2b48c';
    ctx.beginPath();
    ctx.ellipse(0, 150, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const pulse = 0.5 + Math.sin(t * 4) * 0.5;
    glow(ctx, PADDLE_SPOT.x + 125, PADDLE_SPOT.y + 60, 150, '255, 210, 120', 0.12 + pulse * 0.1);
    ctx.translate(PADDLE_SPOT.x + 70, PADDLE_SPOT.y + 66);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#c9a070';
    ctx.fillRect(40, -8, 150, 16);
    ctx.scale(1, 0.8);
    disc(ctx, 0, 0, 52);
    ctx.restore();
    ctx.save();
    text(ctx, 'Kelle heben!', PADDLE_SPOT.x + 175, PADDLE_SPOT.y + 30, { font: `bold 20px ${PRINT}`, color: '#ffe7a0', align: 'center' });
  }
  ctx.restore();
}

function disc(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.arc(x + 4, y + 6, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4efe4';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c4262e';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4efe4';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  // Miras Kinderschrift
  text(ctx, 'Papa', x, y + 6, { font: `bold ${Math.round(r * 0.3)}px ${PRINT}`, color: '#c4262e', align: 'center' });
}

// ---------------------------------------------------------------- Stille, Schnee
// Nach dem Entgleisen: Schnee fällt auf Schwarz, langsam erscheinen draußen die Lichter.
export const HANDS_ART = 'assets/scenes/wagon-24/hands.webp';
export function prepareHands() { picture(HANDS_ART); }
export function drawSnow(ctx, { time, handAt = null }) {
  ctx.fillStyle = '#05060a';
  ctx.fillRect(0, 0, 1280, 720);
  const reveal = Math.max(0, Math.min(1, (time - 1.5) / 5));
  if (reveal > 0) {
    ctx.save();
    ctx.globalAlpha = reveal * 0.55;
    filteredPicture(ctx, 'assets/photos/ausgang.webp', 'blur(2px)', 0, 0, 1280, 720);
    ctx.restore();
  }
  if (handAt !== null) {
    const hands = picture(HANDS_ART);
    if (hands.complete && hands.naturalWidth) {
      const t = Math.max(0, Math.min(1, (time - handAt) / 1.1));
      ctx.save();
      ctx.globalAlpha = t * t * (3 - 2 * t);
      const zoom = 1 + Math.min(0.018, (time - handAt) * 0.0025);
      const w = 1280 * zoom, h = 720 * zoom;
      ctx.drawImage(hands, (1280 - w) / 2, (720 - h) / 2, w, h);
      ctx.restore();
    }
  }
  for (let i = 0; i < 220; i++) {
    const depth = 0.3 + noise(i * 1.7) * 0.7;
    const speed = 30 + depth * 70;
    const sx = (noise(i) * 1400 + Math.sin(time * 0.6 + i) * 24 * depth) % 1300 - 10;
    const sy = ((noise(i * 3.1) * 760 + time * speed) % 760) - 20;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + depth * 0.55})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.8 + depth * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // weich vom weißen Blitz ins Dunkel
  if (time < 1.2) {
    ctx.fillStyle = `rgba(255, 250, 240, ${1 - time / 1.2})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
}

// ---------------------------------------------------------------- Schlussbild
// Wanduhr (der ovale Rahmen) zeigt die Uhrzeit nach der Ankunft; oben auf dem Baum die letzte, noch nicht brennende Kerze.
export const FINAL_Y = -10;
// Die unbeleuchtete Spitze bleibt eindeutig, der Trefferbereich ist auch auf dem iPad komfortabel.
export const CANDLE_SPOT = { id: 'candle', x: 503, y: 6, w: 96, h: 104, label: 'Die letzte Kerze anzünden' };

export function drawFinal(ctx, { lit, time, readyAt = null, hour = 23, minute = 47 }) {
  drawPicture(ctx, 'assets/photos/schluss.webp', 0, FINAL_Y, 1280, 853);
  drawWallClock(ctx, 706, 128 + FINAL_Y, 56, 61, time, minute, hour);
  // Kerze
  if (lit) {
    const flicker = 1 + Math.sin(time * 18) * 0.12;
    glow(ctx, 551, 40 + FINAL_Y, 60 * flicker, '255, 210, 120', 0.7);
    ctx.fillStyle = '#ffd36b';
    ctx.beginPath();
    ctx.ellipse(551, 38 + FINAL_Y, 6, 14 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (readyAt !== null && time - readyAt > 6) {
    // Dezenter Lichtreflex am Kerzenhalter, erst wenn Joseph ausgeredet hat und der Spieler Zeit hatte.
    // Er bleibt ein Lichtreflex und darf nicht wie eine bereits brennende Flamme aussehen.
    const a = 0.15 + 0.12 * (1 + Math.cos(time * 2));
    ctx.save();
    ctx.strokeStyle = `rgba(255, 232, 175, ${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(551, 79 + FINAL_Y, 15, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}


// Alte Wanduhr im ovalen Rahmen: vergilbtes Zifferblatt, römische Ziffern, Minutenring,
// gebläute Zeiger mit Herzspitze, Messingkappe, tickender Sekundenzeiger, Glasreflex.
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

function drawWallClock(ctx, cx, cy, rx, ry, time = 0, atMinute = 47, atHour = 23) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const R = rx;
  // Zifferblatt: warmes Elfenbein, zur Mitte heller (Licht von Baum und Lampe)
  const face = ctx.createRadialGradient(-R * 0.25, -R * 0.2, R * 0.1, 0, 0, R);
  face.addColorStop(0, '#f3e2bd');
  face.addColorStop(0.7, '#e3cc9c');
  face.addColorStop(1, '#bf9c66');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Schatten des Rahmens am oberen Rand
  const shade = ctx.createRadialGradient(0, R * 0.25, R * 0.75, 0, 0, R * 1.15);
  shade.addColorStop(0, 'rgba(60, 30, 10, 0)');
  shade.addColorStop(1, 'rgba(60, 30, 10, 0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.restore();

  const brown = '#2b1c12';
  // Ringe
  ctx.strokeStyle = brown;
  ctx.lineWidth = 0.9;
  for (const r of [R * 0.93, R * 0.84]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Minutenstriche zwischen den äußeren Ringen
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const big = i % 5 === 0;
    ctx.lineWidth = big ? 1.8 : 0.8;
    const r0 = big ? R * 0.82 : R * 0.86;
    line(ctx, Math.sin(a) * r0, -Math.cos(a) * r0, Math.sin(a) * R * 0.93, -Math.cos(a) * R * 0.93);
  }
  // Römische Ziffern, aufrecht
  ctx.fillStyle = brown;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(Math.sin(a) * R * 0.68, -Math.cos(a) * R * 0.68);
    ctx.font = `bold ${i % 3 === 0 ? 12 : 10.5}px ${SERIF}`;
    ctx.scale(i === 4 || i === 8 ? 0.82 : 0.9, 1);
    ctx.fillText(ROMAN[i], 0, 0);
    ctx.restore();
  }
  // kleine Signatur
  ctx.font = `italic 6px ${SERIF}`;
  ctx.fillStyle = 'rgba(43, 28, 18, 0.75)';
  ctx.fillText('Ringbahn', 0, R * 0.3);

  // Zeiger: 23 Uhr und atMinute, Sekunden ticken
  const hand = (angle, len, tail, width, tip) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = '#1d2433';
    ctx.strokeStyle = '#1d2433';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    line(ctx, 0, tail, 0, -len * 0.62);
    // Herzspitze (Breguet)
    ctx.beginPath();
    ctx.arc(0, -len * 0.7, tip, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d3a6';
    ctx.beginPath();
    ctx.arc(0, -len * 0.7, tip * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d2433';
    ctx.beginPath();
    ctx.moveTo(-width * 0.9, -len * 0.76);
    ctx.lineTo(0, -len);
    ctx.lineTo(width * 0.9, -len * 0.76);
    ctx.fill();
    ctx.restore();
  };
  const sec = Math.floor(time) % 60;
  const minute = atMinute + time / 60;
  ctx.save();
  ctx.shadowColor = 'rgba(40, 20, 5, 0.35)';
  ctx.shadowOffsetX = 1.5;
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 2;
  hand((((atHour % 12) + minute / 60) / 12) * Math.PI * 2, R * 0.55, R * 0.1, 3, 4.2);
  hand((minute / 60) * Math.PI * 2, R * 0.86, R * 0.14, 2, 3.4);
  // Sekundenzeiger, dünn und rötlich-messing
  ctx.save();
  ctx.rotate((sec / 60) * Math.PI * 2);
  ctx.strokeStyle = '#8a2a1a';
  ctx.lineWidth = 0.9;
  line(ctx, 0, R * 0.2, 0, -R * 0.88);
  ctx.restore();
  ctx.restore();
  // Messingkappe
  const cap = ctx.createRadialGradient(-1, -1, 0.5, 0, 0, 4);
  cap.addColorStop(0, '#fff0b8');
  cap.addColorStop(1, '#9a6a24');
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Glas: weicher Lichtreflex oben links
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.clip();
  const gloss = ctx.createLinearGradient(-R, -R, R * 0.2, R * 0.2);
  gloss.addColorStop(0, 'rgba(255, 250, 235, 0.38)');
  gloss.addColorStop(0.45, 'rgba(255, 250, 235, 0.06)');
  gloss.addColorStop(0.5, 'rgba(255, 250, 235, 0)');
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.ellipse(-R * 0.35, -R * 0.45, R * 0.75, R * 0.38, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}


// ---------------------------------------------------------------- Das Türfenster während der Durchsage
// Hinter dem Fenster der Tür (Gang zum nächsten Wagen) gehen Fahrgäste vorbei: jeweils ein warmer
// Lichtschein und darin ihr Schattenriss (Kopf und Schultern im Profil). passes = [{ start, kind }].
export const DOOR_WINDOW = { x: 594, y: 146, w: 102, h: 80, r: 12 };
const PASS_TIME = 1.7;

export function drawDoorPasses(ctx, passes, time) {
  const { x, y, w, h, r } = DOOR_WINDOW;
  const active = passes.filter((p) => time >= p.start && time < p.start + PASS_TIME);
  if (!active.length) return;
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  for (const pass of active) {
    const u = (time - pass.start) / PASS_TIME;
    const light = Math.sin(Math.PI * u);
    // warmes Licht im Gang (eine Laterne, die mitgetragen wird)
    const gx = x + w * (1.2 - u * 1.4);
    glow(ctx, gx, y + h * 0.55, 90, '255, 196, 120', 0.55 * light);
    // der Schattenriss geht von rechts nach links vorbei, leicht auf und ab
    const sx = x + w + 40 - u * (w + 80);
    const sy = y + h + 6 + Math.abs(Math.sin(u * Math.PI * 5)) * -3;
    bust(ctx, sx, sy, pass.kind, `rgba(14, 8, 4, ${0.45 + 0.5 * light})`);
  }
  ctx.restore();
}

// Kopf und Schultern im Profil (nach links), Unterkante bei y
function bust(ctx, x, y, kind, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 34, 22, 0, Math.PI, 0);               // Schultern
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 40, 14, 17, 0, 0, Math.PI * 2);         // Kopf
  ctx.fill();
  ctx.beginPath();                                            // Nase nach links
  ctx.moveTo(x - 13, y - 44);
  ctx.lineTo(x - 19, y - 37);
  ctx.lineTo(x - 12, y - 34);
  ctx.fill();
  ctx.fillRect(x - 6, y - 26, 12, 10);                        // Hals
  if (kind === 'cap') {                                       // Mütze (Heizer)
    ctx.beginPath();
    ctx.ellipse(x + 1, y - 54, 16, 7, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 24, y - 54, 14, 4);
  } else if (kind === 'toque') {                              // Kochmütze (Bruno)
    ctx.beginPath();
    ctx.ellipse(x + 2, y - 70, 17, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 12, y - 64, 26, 14);
  } else if (kind === 'hat') {                                // Hut (Herr Moll)
    ctx.fillRect(x - 20, y - 54, 40, 4);
    ctx.fillRect(x - 12, y - 72, 24, 19);
  } else if (kind === 'bun') {                                // Haarknoten und Tuch (Oma Ilse)
    ctx.beginPath();
    ctx.arc(x + 12, y - 52, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y - 8, 38, 24, 0, Math.PI, 0);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- Leben in der Stube
// Schlussbild (assets/photos/schluss.webp, gezeichnet bei y = FINAL_Y): die gemalten Kerzen am Baum flackern,
// draußen im Fenster schneit es, die Tischlampe glimmt. Die Kerzen leuchten im Takt der Schlussmusik
// (assets/music/ende.beats.json, librosa: tools/music-beats.py ende) – abwechselnd in zwei Gruppen.
// Wird die letzte Kerze angezündet, läuft ein goldener Schein von der Spitze den Baum hinunter.
export const TREE_CANDLES = [[590, 159], [499, 191], [630, 261], [474, 286], [569, 386], [441, 421]]; // Flammenspitzen
export const TREE_TOP = [551, 31];
export const TREE_STAR = [555, 216];
// Fensterscheiben (draußen schneit es) – nur dort, wo weder Vorhang noch Joseph davor sind
const PANES = [[222, 0, 56, 62], [296, 0, 86, 72], [222, 75, 56, 76], [296, 79, 86, 76], [222, 165, 40, 26], [338, 163, 44, 120]];

function flameGlow(ctx) {
  glow(ctx, 48, 48, 48, '255, 190, 90', 0.55);
  glow(ctx, 48, 48, 14, '255, 240, 200', 0.9);
}

export function drawStubeLife(ctx, { time, lit, litAt = null, beat = null }) {
  // Schnee vor dem Fenster
  ctx.save();
  ctx.beginPath();
  for (const [px, py, pw, ph] of PANES) ctx.rect(px, py + FINAL_Y + 10, pw, ph);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 46; i++) {
    const depth = 0.4 + noise(i * 2.9) * 0.6;
    const fx = 214 + ((noise(i) * 180 + Math.sin(time * 0.7 + i) * 8 * depth + time * 6) % 180);
    const fy = ((noise(i * 5.3) * 300 + time * (18 + depth * 26)) % 300);
    ctx.beginPath();
    ctx.arc(fx, fy, 0.7 + depth * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Kerzen: Flackern, Takt, goldener Schein nach dem Anzünden
  const sprite = cachedLayer('w24-flame', flameGlow, 96, 96);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const since = litAt === null ? -1 : time - litAt;
  const candles = lit ? [TREE_TOP, ...TREE_CANDLES] : TREE_CANDLES;
  candles.forEach(([cx, cy], i) => {
    const y = cy + FINAL_Y + 10;
    let k = 0.22 + 0.08 * Math.sin(time * (9 + i * 1.7) + i) * Math.sin(time * (3.1 + i * 0.6));
    if (beat) {
      const on = (i + beat.index) % 2 === 0;
      k += on ? 0.22 * Math.exp(-beat.age * 4) * (0.4 + 0.6 * beat.strength) : 0;
    }
    if (since >= 0) {
      // der Schein erreicht jede Kerze je nach Abstand zur Spitze
      const reach = Math.hypot(cx - TREE_TOP[0], cy - TREE_TOP[1]) / 380;
      const wave = since - reach;
      if (wave > 0) k += 0.9 * Math.exp(-wave * 2.2) + 0.1;
    }
    const size = 40 + 70 * k;
    ctx.globalAlpha = Math.min(1, k);
    ctx.drawImage(sprite, cx - size / 2, y - size / 2 + 4, size, size);
  });
  // der Strohstern glänzt auf, wenn der Schein vorbeikommt
  if (since >= 0) {
    const wave = since - Math.hypot(TREE_STAR[0] - TREE_TOP[0], TREE_STAR[1] - TREE_TOP[1]) / 380;
    if (wave > 0) {
      ctx.globalAlpha = Math.min(1, 0.8 * Math.exp(-wave * 1.6));
      ctx.drawImage(sprite, TREE_STAR[0] - 70, TREE_STAR[1] + FINAL_Y + 10 - 70, 140, 140);
    }
  }
  // die Tischlampe links glimmt ruhig
  ctx.globalAlpha = 0.18 + 0.04 * Math.sin(time * 1.3);
  ctx.drawImage(sprite, -40, 400, 180, 180);
  ctx.restore();
}
