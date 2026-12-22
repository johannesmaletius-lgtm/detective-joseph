import { loadImage } from '../core/assets.js';
import { COLORS, FONTS, drawPaper, outlinedText, roundedRect, wrapText } from './text.js';
import { formatTime } from '../online/playTime.js';
import { isBadName } from '../online/nameFilter.js';
import { countsForList } from '../online/leaderboard.js';

// Alles, was sich über das ganze Bild legt:
// - Abblenden ins Schwarze und wieder zurück
// - Karten, die man wegklickt: Titelbild, Schrift auf Josephs Unterarm, ein Brief, das Ende
//
//   await overlay.fadeTo(1, 1.5);                  // 1,5 Sekunden lang schwarz werden
//   await overlay.showCard({ kind: 'paper', lines: ['…'] });
//   await overlay.showCard({ draw: (ctx, card) => { … } });   // selbst gezeichnete Karte (siehe cards.js)
//   const i = await overlay.showCard({ kind: 'title', …, options: ['Neues Spiel', 'Weiterspielen'] });
//                                                  // mit Knöpfen: Ergebnis ist der angeklickte Knopf (0, 1 …)

export class Overlay {
  constructor() {
    this.fade = 0;      // 0 = klar, 1 = ganz schwarz
    this.fading = null; // { from, to, duration, age, resolve }
    this.card = null;   // { kind, …, age, resolve }
    this.hover = null;  // Knopf unter der Maus (setzt das Spiel)
  }

  get blocksInput() {
    return this.card !== null;
  }

  fadeTo(target, duration = 1) {
    this.fading?.resolve();
    return new Promise((resolve) => {
      this.fading = { from: this.fade, to: target, duration, age: 0, resolve };
    });
  }

  showCard(card) {
    this.card?.resolve();
    return new Promise((resolve) => {
      this.card = { ...card, age: 0, resolve };
    });
  }

  // Ein Klick schließt die Karte (erst nach einer kleinen Pause, damit man sie nicht aus Versehen überspringt).
  // Hat die Karte Knöpfe, schließt nur ein Klick auf einen Knopf.
  handleClick(point) {
    if (!this.card || this.card.age < 0.6 || this.card.sticky) return; // sticky: nur Hintergrund (z. B. hinter dem Login)
    let result;
    if (this.card.options) {
      result = this.buttons().findIndex((button) => point && inside(point, button));
      if (result < 0) return;
    }
    const { resolve } = this.card;
    this.card = null;
    resolve(result);
  }

  // Knöpfe einer Karte (unten in der Mitte, untereinander)
  buttons() {
    const options = this.card?.options ?? [];
    return options.map((label, i) => ({ label, x: 640 - 290, y: 466 + i * 62, width: 580, height: 48 }));
  }

  optionAt(point) {
    if (!this.card?.options || this.card.age < 0.6) return null;
    return this.buttons().find((button) => inside(point, button))?.label ?? null;
  }

  update(dt) {
    if (this.fading) {
      const f = this.fading;
      f.age += dt;
      const t = Math.min(1, f.age / f.duration);
      this.fade = f.from + (f.to - f.from) * t;
      if (t >= 1) {
        this.fading = null;
        f.resolve();
      }
    }
    if (this.card) this.card.age += dt;
  }

  draw(ctx) {
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${this.fade})`;
      ctx.fillRect(0, 0, 1280, 720);
    }
    const card = this.card;
    if (!card) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, card.age / 0.35);
    if (card.kind === 'title') drawTitle(ctx, card);
    if (card.kind === 'hand') drawHand(ctx, card);
    if (card.kind === 'paper') drawLetter(ctx, card);
    if (card.kind === 'end') drawEnd(ctx, card);
    if (card.draw) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.fillRect(0, 0, 1280, 720);
      card.draw(ctx, card);
    }
    if (card.options) {
      for (const button of this.buttons()) {
        roundedRect(ctx, button.x, button.y, button.width, button.height, 10);
        ctx.fillStyle = button.label === this.hover ? 'rgba(110, 70, 26, 0.95)' : 'rgba(40, 24, 12, 0.85)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = COLORS.brass;
        ctx.stroke();
        ctx.font = 'bold 20px "Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = COLORS.joseph;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(button.label, 640, button.y + button.height / 2 + 1);
      }
    }
    if (card.age > 1.2 && !card.sticky) {
      // dunkler Streifen unten, damit der Hinweis nicht auf der Hilfezeile einer offenen Ansicht liegt
      if (card.kind !== 'end') {
        const shade = ctx.createLinearGradient(0, 650, 0, 720);
        shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
        shade.addColorStop(0.45, 'rgba(0, 0, 0, 0.85)');
        shade.addColorStop(1, 'rgba(0, 0, 0, 0.95)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 650, 1280, 70);
      }
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(card.age * 3);
      ctx.font = FONTS.small;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      outlinedText(ctx, card.continueText ?? 'Klicken zum Weiterspielen', 640, 690, COLORS.joseph, 4);
    }
    ctx.restore();
  }
}

function drawTitle(ctx, { title, subtitle, age, notice }) {
  const night = ctx.createLinearGradient(0, 0, 0, 720);
  night.addColorStop(0, '#05040c');
  night.addColorStop(1, '#0d0a1c');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, 1280, 720);

  // Die Ringbahn von oben: ein Gleiskreis, in der Mitte das rote Licht des Turms, ein Zug dreht seine Runden
  const cx = 640, cy = 350, rx = 430, ry = 190;
  ctx.save();
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.22)';
  ctx.lineWidth = 2;
  for (const grow of [-7, 7]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + grow, ry + grow * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.16)';
  for (let i = 0; i < 90; i++) { // Schwellen
    const a = (i / 90) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (rx - 11), cy + Math.sin(a) * (ry - 5));
    ctx.lineTo(cx + Math.cos(a) * (rx + 11), cy + Math.sin(a) * (ry + 5));
    ctx.stroke();
  }
  const turn = age * 0.35;
  for (let i = 0; i < 5; i++) { // fünf erleuchtete Wagen
    const a = turn - i * 0.085;
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 26);
    glow.addColorStop(0, `rgba(255, 205, 120, ${i === 0 ? 0.95 : 0.6})`);
    glow.addColorStop(1, 'rgba(255, 205, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 26, y - 26, 52, 52);
  }
  const blink = Math.max(0, Math.sin(age * 2.4)) ** 6;
  const red = ctx.createRadialGradient(cx, cy - 122, 0, cx, cy - 122, 60);
  red.addColorStop(0, `rgba(255, 70, 60, ${0.25 + 0.6 * blink})`);
  red.addColorStop(1, 'rgba(255, 70, 60, 0)');
  ctx.fillStyle = red;
  ctx.fillRect(cx - 60, cy - 182, 120, 120);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = FONTS.title;
  ctx.fillStyle = COLORS.brass;
  ctx.fillText(title, 640, notice ? 180 : 320);
  ctx.font = FONTS.subtitle;
  ctx.fillStyle = '#c9b48f';
  ctx.fillText(subtitle, 640, notice ? 247 : 386);

  if (notice) {
    // Deutlich sichtbar, aber passend zum ruhigen Titelbild. Der Startknopf
    // der Overlay-Karte liegt darunter (y=466), ohne sich mit Text zu überdecken.
    roundedRect(ctx, 210, 293, 860, 151, 14);
    ctx.fillStyle = 'rgba(24, 15, 11, 0.94)';
    ctx.fill();
    ctx.strokeStyle = COLORS.brass;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.brass;
    ctx.font = 'bold 22px "Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(notice.heading, 640, 318);
    ctx.font = FONTS.subtitle;
    ctx.fillStyle = '#ffe5ae';
    ctx.fillText(notice.estimate, 640, 352);
    ctx.font = '20px "Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.joseph;
    ctx.fillText(notice.message, 640, 390);
    ctx.fillText(notice.pause, 640, 420);
  }
}

// Josephs Unterarm mit der Schrift "Nicht einschlafen" (die Schrift ist Teil des Bildes)
const ARM = 'assets/ui/arm.png';
let armImage = null;
loadImage(ARM).then((image) => { armImage = image; });

function drawHand(ctx) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  if (armImage) ctx.drawImage(armImage, (1280 - armImage.width) / 2, 330 - armImage.height / 2);
}

// Ein handgeschriebenes Blatt. Jede Zeile in "lines" ist ein Absatz; das Blatt wächst mit dem Text.
function drawLetter(ctx, { lines, signature, wide = false }) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.font = FONTS.hand;
  const textWidth = wide ? 850 : 500;
  const rows = lines.flatMap((line, i) => [...wrapText(ctx, line, textWidth), ...(i < lines.length - 1 ? [''] : [])]);
  const rowHeight = (row) => (row === '' ? (wide ? 10 : 14) : (wide ? 31 : 34));
  const textHeight = rows.reduce((sum, row) => sum + rowHeight(row), 0) + (signature ? 46 : 0);
  const height = Math.max(380, textHeight + 90);
  drawPaper(ctx, 640 - (textWidth + 100) / 2, 348 - height / 2, textWidth + 100, height, -0.02);
  ctx.save();
  ctx.translate(640, 348);
  ctx.rotate(-0.02);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  let y = -height / 2 + 44;
  for (const row of rows) {
    ctx.fillText(row, -textWidth / 2, y);
    y += rowHeight(row);
  }
  if (signature) {
    ctx.textAlign = 'right';
    ctx.fillText(signature, textWidth / 2, y + 10);
  }
  ctx.restore();
}

function drawEnd(ctx, { title, lines, preview, ranking, age }) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = FONTS.subtitle;
  // lange Zeilen umbrechen statt am Bildrand abschneiden
  const rows = lines.flatMap((line) => wrapText(ctx, line, 1120));
  const top = preview ? (rows.length > 3 ? 96 : 120) : 270;
  ctx.font = FONTS.title;
  ctx.fillStyle = COLORS.brass;
  ctx.fillText(title, 640, top);
  ctx.font = FONTS.subtitle;
  ctx.fillStyle = '#c9b48f';
  const gap = preview && rows.length > 3 ? 36 : 42;
  rows.forEach((line, i) => ctx.fillText(line, 640, top + 80 + i * gap));
  if (preview) drawPreview(ctx, preview, age, top + 80 + rows.length * gap);
  if (ranking?.entries?.length) {
    if (preview) drawRanking(ctx, ranking, age, 986, 300);
    else drawRanking(ctx, ranking, age, 640 - RANKING_WIDTH / 2, top + 100 + rows.length * gap);
  }
}

// Rangliste des Wagens auf der Endkarte: wer ihn schon geschafft hat, wie schnell (erster Durchgang), mein Platz.
// ranking = { door, total, place, seconds, entries: [{ name, seconds, place, me }] } (public.dj_finish / dj_ranking)
const RANKING_WIDTH = 270;
const RANKING_ROWS = 7;
function drawRanking(ctx, { door, total, place, seconds, entries }, age, x, y) {
  // unanständige Namen (nameFilter.js) und unglaubhaft schnelle Zeiten (leaderboard.js) anderer ausblenden
  entries = entries.filter((entry) => entry.me || (!isBadName(entry.name) && countsForList(door, entry.seconds)));
  // Plätze danach neu zählen (gleiche Zeit = gleicher Platz)
  entries = entries.map((entry, i) => ({ ...entry, place: i && entry.seconds === entries[i - 1].seconds ? null : i + 1 }));
  entries.forEach((entry, i) => entry.place ??= entries[i - 1].place);
  total = entries.length;
  place = entries.find((entry) => entry.me)?.place ?? place;
  const mine = entries.find((entry) => entry.me);
  let shown = entries.slice(0, RANKING_ROWS);
  const gap = mine && !shown.includes(mine);
  if (gap) shown = [...entries.slice(0, RANKING_ROWS - 1), mine];
  const rowHeight = 27;
  const height = 52 + (shown.length + (gap ? 0.6 : 0)) * rowHeight + (mine ? 66 : 10);
  ctx.save();
  ctx.globalAlpha *= Math.min(1, Math.max(0, (age - 1.4) / 1));
  roundedRect(ctx, x, y, RANKING_WIDTH, height, 12);
  ctx.fillStyle = 'rgba(30, 18, 10, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = FONTS.label;
  ctx.fillStyle = COLORS.brass;
  ctx.fillText('Bestzeiten in diesem Wagen', x + RANKING_WIDTH / 2, y + 26);
  let rowY = y + 58;
  shown.forEach((entry, i) => {
    if (gap && i === shown.length - 1) {
      ctx.fillStyle = 'rgba(201, 180, 143, 0.6)';
      ctx.textAlign = 'center';
      ctx.fillText('…', x + RANKING_WIDTH / 2, rowY - 6);
      rowY += rowHeight * 0.6;
    }
    if (entry.me) {
      roundedRect(ctx, x + 8, rowY - rowHeight / 2 + 1, RANKING_WIDTH - 16, rowHeight - 2, 6);
      ctx.fillStyle = 'rgba(217, 164, 65, 0.28)';
      ctx.fill();
    }
    ctx.font = entry.me ? `bold ${FONTS.small}` : FONTS.small;
    ctx.fillStyle = entry.me ? '#fff3cf' : '#e8d6ad';
    ctx.textAlign = 'right';
    ctx.fillText(`${entry.place}.`, x + 42, rowY);
    ctx.textAlign = 'left';
    ctx.fillText(fitText(ctx, entry.name, RANKING_WIDTH - 140), x + 52, rowY);
    ctx.textAlign = 'right';
    ctx.fillText(formatTime(entry.seconds), x + RANKING_WIDTH - 18, rowY);
    rowY += rowHeight;
  });
  if (mine) {
    ctx.textAlign = 'center';
    ctx.font = FONTS.label;
    ctx.fillStyle = '#fff3cf';
    const text = total === 1 ? 'Platz 1 – sonst noch niemand!' : `Du bist auf Platz ${place} von ${total}.`;
    ctx.fillText(fitText(ctx, text, RANKING_WIDTH - 20), x + RANKING_WIDTH / 2, rowY + 10);
    ctx.font = FONTS.small;
    ctx.fillStyle = 'rgba(201, 180, 143, 0.8)';
    ctx.fillText(`Deine Zeit: ${formatTime(seconds)}`, x + RANKING_WIDTH / 2, rowY + 38);
  }
  ctx.restore();
}

// Text kürzen, bis er in die Breite passt („Annemarie-Luis…“)
function fitText(ctx, text, width) {
  if (ctx.measureText(text).width <= width) return text;
  let short = text;
  while (short.length > 1 && ctx.measureText(`${short}…`).width > width) short = short.slice(0, -1);
  return `${short}…`;
}

// Das Vorschaubild abgedunkelt und entfärbt – einmal vorbereitet (ctx.filter in jedem Bild ruckelt)
const TONED = new WeakMap();
function tonedPreview(canvas) {
  let toned = TONED.get(canvas);
  if (!toned) {
    toned = document.createElement('canvas');
    toned.width = canvas.width;
    toned.height = canvas.height;
    const c = toned.getContext('2d');
    c.filter = 'brightness(0.42) saturate(0.55) sepia(0.2)';
    c.drawImage(canvas, 0, 0);
    TONED.set(canvas, toned);
  }
  return toned;
}

// Vorschau auf den nächsten Wagen: ein dunkler Ausschnitt, der langsam aus dem Schwarz auftaucht und ein wenig wandert
function drawPreview(ctx, { canvas, text, label }, age, below) {
  // Bei langen Endkarten wird der Ausschnitt niedriger, damit der Satz darunter nicht auf „Klicken …“ liegt
  const w = 640, x = 320, y = Math.min(Math.max(below + 10, 330), 420);
  const h = Math.max(130, Math.min(240, 572 - y));
  const show = Math.min(1, Math.max(0, (age - 0.5) / 2.5));
  const drift = Math.sin(age * 0.25) * 0.5 + 0.5;
  const zoom = 1.08;
  const sw = canvas.width / zoom, sh = Math.min(canvas.height, sw * h / w);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.globalAlpha *= show;
  ctx.drawImage(tonedPreview(canvas), (canvas.width - sw) * drift, (canvas.height - sh) / 2, sw, sh, x, y, w, h);
  ctx.fillStyle = 'rgba(8, 10, 30, 0.35)';
  ctx.fillRect(x, y, w, h);
  const shade = ctx.createRadialGradient(640, y + h / 2, 60, 640, y + h / 2, w * 0.58);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(0.55, 'rgba(0, 0, 0, 0.55)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 1)');
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha *= Math.min(1, Math.max(0, (age - 1.2) / 1.2));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = FONTS.small;
  ctx.fillStyle = 'rgba(217, 164, 65, 0.8)';
  ctx.fillText(`${label}:`, 640, y + h + 30);
  ctx.font = FONTS.subtitle;
  ctx.fillStyle = '#c9b48f';
  ctx.fillText(text, 640, y + h + 62);
  ctx.restore();
}

function inside(point, { x, y, width, height }) {
  return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
}
