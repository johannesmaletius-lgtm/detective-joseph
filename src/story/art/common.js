// Zeichenhilfen für die gezeichneten Blätter und Nahansichten ab Wagen 4.

import { paintCanvas } from '../../core/paint.js';

export const PRINT = '"Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';
export const TYPEWRITER = '"Courier New", "Courier", monospace';
export const HAND = '"Noteworthy", "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';
export const INK = '#2b2118';
export const BLUE_INK = '#27408f';
export const RED = '#b3261e';

export function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

// Ein Blatt Papier mit Schatten, leicht gedreht. inner(ctx) zeichnet mit (0, 0) = linke obere Ecke.
export function sheet(ctx, x, y, w, h, { angle = 0, color = '#f1e5c6', shade = '#ddc999', inner } = {}) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.translate(-w / 2, -h / 2);
  // Der weiche Schatten wird nur einmal gemalt (shadowBlur in jedem Bild ruckelt auf dem iPad)
  ctx.drawImage(sheetShadow(w, h), -SHEET_PAD, -SHEET_PAD, w + 2 * SHEET_PAD, h + 2 * SHEET_PAD);
  const gradient = ctx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, shade);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  inner?.(ctx);
  ctx.restore();
}

const SHEET_PAD = 48;
const SHEET_SHADOWS = new Map();
function sheetShadow(w, h) {
  const key = `${Math.round(w)}x${Math.round(h)}`;
  let canvas = SHEET_SHADOWS.get(key);
  if (!canvas) {
    const zoom = 2; // doppelte Auflösung, damit der Schatten auf Retina nicht pixelig wird
    canvas = document.createElement('canvas');
    canvas.width = Math.ceil((w + 2 * SHEET_PAD) * zoom);
    canvas.height = Math.ceil((h + 2 * SHEET_PAD) * zoom);
    const c = canvas.getContext('2d');
    c.shadowColor = 'rgba(0, 0, 0, 0.55)';
    c.shadowBlur = 24 * zoom;      // shadowBlur und -Offset gelten in Pixeln, nicht in Spielkoordinaten
    c.shadowOffsetY = 8 * zoom;
    c.fillStyle = '#000';
    c.fillRect(SHEET_PAD * zoom, SHEET_PAD * zoom, w * zoom, h * zoom);
    SHEET_SHADOWS.set(key, canvas);
  }
  return canvas;
}

// Text-Helfer: setzt Schrift, Farbe und Ausrichtung in einem
export function text(ctx, value, x, y, { font = `20px ${HAND}`, color = INK, align = 'left', baseline = 'alphabetic' } = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y);
}

// Verwischte Stelle (Kaffeefleck, Wasser, Fett)
export function smudge(ctx, x, y, w, h, color = 'rgba(120, 80, 40, 0.55)') {
  ctx.save();
  const gradient = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, Math.max(w, h) / 2);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(120, 80, 40, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  ctx.restore();
}

// Holzfläche als Hintergrund einer Nahansicht
export function wood(ctx, x, y, w, h, tone = [96, 56, 28]) {
  const [r, g, b] = tone;
  const gradient = ctx.createLinearGradient(x, y, x, y + h);
  gradient.addColorStop(0, `rgb(${r + 20}, ${g + 14}, ${b + 8})`);
  gradient.addColorStop(1, `rgb(${r - 20}, ${g - 14}, ${b - 8})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = `rgba(${r - 50}, ${g - 34}, ${b - 20}, 0.35)`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < h; i += 13) {
    ctx.beginPath();
    ctx.moveTo(x, y + i);
    for (let j = 0; j <= w; j += 40) ctx.lineTo(x + j, y + i + Math.sin((j + i * 7) * 0.02) * 3);
    ctx.stroke();
  }
}

// Kleine Lampe/Glanz: weicher Lichtfleck
export function glow(ctx, x, y, r, color = '255, 220, 150', strength = 0.4) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, `rgba(${color}, ${strength})`);
  gradient.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// Ein Bild (z. B. ein Foto von ChatGPT) für Karten und Nahansichten. Wird beim ersten Aufruf geladen;
// bis es da ist, zeichnet drawPicture einfach nichts.
const PICTURES = {};
export function picture(src) {
  if (!PICTURES[src]) {
    const image = new Image();
    image.src = src;
    PICTURES[src] = image;
  }
  return PICTURES[src];
}

// Bild mit Filter (blur, brightness, sepia …): der Filter läuft nur EINMAL, danach wird das fertige Bild
// wiederverwendet. ctx.filter in jedem Bild ist sehr teuer und lässt Nahansichten ruckeln (docs/ruckeln.md).
const FILTERED = new Map();
export function filteredPicture(ctx, src, filter, x, y, w, h) {
  const ready = filteredCanvas(src, filter, w, h);
  if (ready) ctx.drawImage(ready, x, y, w, h);
}

// Die vorbereitete Fläche von filteredPicture selbst (doppelte Auflösung) – z. B. um nur einen Ausschnitt zu malen
export function filteredCanvas(src, filter, w, h) {
  const image = typeof src === 'string' ? picture(src) : src;
  if (!(image?.complete && image.naturalWidth)) return null;
  const key = `${image.src}|${filter}|${Math.round(w)}x${Math.round(h)}`;
  let ready = FILTERED.get(key);
  if (!ready) {
    // doppelte Auflösung (scharfe Bildschirme); Weichzeichner-Radien zählen in Pixeln der Fläche, also mit verdoppeln
    ready = paintCanvas(Math.round(w), Math.round(h), (c) => {
      c.filter = filter.replace(/blur\(([\d.]+)px\)/g, (_, r) => `blur(${r * 2}px)`);
      c.drawImage(image, 0, 0, w, h);
    });
    FILTERED.set(key, ready);
  }
  return ready;
}

// Nur einen Ausschnitt (x, y, w, h – Bildschirmpunkte) einer vorbereiteten Fläche malen, die als Ganzes
// bei (left, top) in der Größe fullW × fullH läge. Viel billiger, als die ganze Fläche zu malen,
// wenn nur ein kleines Stück davon zu sehen ist.
export function drawPart(ctx, canvas, left, top, fullW, fullH, x, y, w, h) {
  const s = canvas.width / fullW;
  const x0 = Math.max(x, left), y0 = Math.max(y, top);
  const x1 = Math.min(x + w, left + fullW), y1 = Math.min(y + h, top + fullH);
  if (x1 <= x0 || y1 <= y0) return;
  ctx.drawImage(canvas, (x0 - left) * s, (y0 - top) * s, (x1 - x0) * s, (y1 - y0) * s, x0, y0, x1 - x0, y1 - y0);
}

export function drawPicture(ctx, src, x, y, w, h) {
  const image = picture(src);
  if (image.complete && image.naturalWidth) ctx.drawImage(image, x, y, w, h);
}

// Ein Foto mit weißem Rand und Schatten (leicht gedreht)
export function photoCard(ctx, src, cx, cy, w, h, angle = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28);
  ctx.shadowColor = 'transparent';
  drawPicture(ctx, src, -w / 2, -h / 2, w, h);
  ctx.restore();
}

// Mehrzeiliger Text mit Zeilenumbruch. Ergebnis: y unter der letzten Zeile
export function paragraph(ctx, value, x, y, width, { font = `20px ${HAND}`, color = INK, lineHeight = 26, align = 'left' } = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  for (const block of String(value).split('\n')) {
    let row = '';
    for (const word of block.split(' ')) {
      const test = row ? `${row} ${word}` : word;
      if (ctx.measureText(test).width > width && row) {
        ctx.fillText(row, x, y);
        y += lineHeight;
        row = word;
      } else row = test;
    }
    ctx.fillText(row, x, y);
    y += lineHeight;
  }
  return y;
}

// Ein Blatt aus Josephs Akte (Seite n), Text in seiner Handschrift
export function drawFilePage(ctx, { x = 330, y = 40, w = 620, h = 640, angle = 0, page, title = 'AKTE J. – DIE RINGBAHN', lines = [] }) {
  sheet(ctx, x, y, w, h, {
    angle,
    color: '#efe4c4',
    shade: '#d9c79a',
    inner: (c) => {
      c.strokeStyle = 'rgba(39, 64, 143, 0.25)';
      c.lineWidth = 1;
      for (let ly = 120; ly < h - 20; ly += 30) line(c, 30, ly, w - 30, ly);
      c.strokeStyle = 'rgba(179, 38, 30, 0.45)';
      line(c, 70, 0, 70, h);
      text(c, title, w / 2, 52, { font: `bold 26px ${TYPEWRITER}`, align: 'center' });
      if (page) text(c, `Seite ${page}`, w - 40, 86, { font: `18px ${TYPEWRITER}`, align: 'right' });
      let ly = 140;
      for (const value of lines) ly = paragraph(c, value, 84, ly, w - 120, { font: `21px ${HAND}`, color: BLUE_INK, lineHeight: 30 });
    },
  });
}

// ---------------------------------------------------------------- Hilfen für aufwendigere Nahansichten

// Ein gemaltes Bild nur einmal zeichnen und danach wiederverwenden (spart Arbeit in jedem Bild).
const LAYERS = new Map();
export function cachedLayer(key, draw, w = 1280, h = 720) {
  if (!LAYERS.has(key)) LAYERS.set(key, paintCanvas(w, h, draw));
  return LAYERS.get(key);
}

// Zufallszahlen, die bei jedem Aufruf gleich ausfallen (für Maserung, Körnung, Kratzer)
export function seeded(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Rechteck mit runden Ecken als Pfad
export function rrect(ctx, x, y, w, h, r = 6) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Feine Körnung (Staub, Papierfasern, Filmkorn)
export function grain(ctx, x, y, w, h, { seed = 7, count = 400, alpha = 0.08, light = false, size = 1.4 } = {}) {
  const random = seeded(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const a = alpha * (0.4 + random() * 0.6);
    ctx.fillStyle = light ? `rgba(255, 250, 235, ${a})` : `rgba(20, 12, 6, ${a})`;
    const s = size * (0.5 + random());
    ctx.fillRect(x + random() * w, y + random() * h, s, s);
  }
  ctx.restore();
}

// Schraube mit Schlitz
export function screw(ctx, x, y, r = 5, angle = 0.6) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, 0.5, x, y, r);
  g.addColorStop(0, '#f4ead0');
  g.addColorStop(0.5, '#a89a7a');
  g.addColorStop(1, '#4a4232');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 24, 16, 0.85)';
  ctx.lineWidth = Math.max(1, r * 0.28);
  line(ctx, x - Math.cos(angle) * r * 0.8, y - Math.sin(angle) * r * 0.8, x + Math.cos(angle) * r * 0.8, y + Math.sin(angle) * r * 0.8);
}

// Weicher Schatten unter einem Gegenstand
export function contactShadow(ctx, cx, cy, rx, ry, alpha = 0.45) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// Aufwendige, unveränderliche Flächen nur einmal zeichnen und danach als Bild wiederverwenden.
// draw(c) zeichnet mit (0, 0) = linke obere Ecke der Fläche.
const CACHE = {};
export function cached(key, w, h, draw) {
  let entry = CACHE[key];
  if (!entry) {
    entry = document.createElement('canvas');
    entry.width = Math.ceil(w);
    entry.height = Math.ceil(h);
    draw(entry.getContext('2d'));
    CACHE[key] = entry;
  }
  return entry;
}

// Rechteck mit runden Ecken als Pfad
export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Feines Rauschen (Anteil der Fläche) über einer Fläche (Papier, Kork, Holz): viele winzige helle und dunkle Punkte
export function fineGrain(ctx, x, y, w, h, { seed = 3, count = 0.004, dark = 0.12, light = 0.08, size = 1.6 } = {}) {
  const r = seeded(seed);
  const n = Math.round(w * h * count);
  for (let i = 0; i < n; i++) {
    const on = r() < 0.5;
    ctx.fillStyle = on ? `rgba(0, 0, 0, ${dark * r()})` : `rgba(255, 255, 255, ${light * r()})`;
    const s = size * (0.5 + r());
    ctx.fillRect(x + r() * w, y + r() * h, s, s);
  }
}

// Vignette: Ränder einer Fläche abdunkeln
export function vignette(ctx, x, y, w, h, strength = 0.55) {
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.hypot(w, h) * 0.6);
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, `rgba(0, 0, 0, ${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

// Holzbrett mit Maserung, Astlöchern und Lichtkante (aufwendiger als wood(), am besten mit cached())
export function plank(ctx, x, y, w, h, { tone = [120, 74, 38], seed = 5, vertical = false, knots = 1 } = {}) {
  const [r0, g0, b0] = tone;
  const r = seeded(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const shift = (r() - 0.5) * 24;
  const base = vertical ? ctx.createLinearGradient(x, y, x + w, y) : ctx.createLinearGradient(x, y, x, y + h);
  base.addColorStop(0, `rgb(${r0 + 18 + shift}, ${g0 + 12 + shift * 0.7}, ${b0 + 6 + shift * 0.4})`);
  base.addColorStop(0.5, `rgb(${r0 + shift}, ${g0 + shift * 0.7}, ${b0 + shift * 0.4})`);
  base.addColorStop(1, `rgb(${r0 - 16 + shift}, ${g0 - 12 + shift * 0.7}, ${b0 - 8 + shift * 0.4})`);
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  // Maserung: lange, leicht wellige Linien
  const along = vertical ? h : w, across = vertical ? w : h;
  const lines = Math.max(4, Math.round(across / 4));
  for (let i = 0; i < lines; i++) {
    const offset = (i + r() * 0.8) * (across / lines);
    const amp = 1 + r() * 3, freq = 0.004 + r() * 0.01, phase = r() * 6;
    ctx.strokeStyle = r() < 0.5 ? `rgba(40, 20, 6, ${0.08 + r() * 0.16})` : `rgba(255, 220, 170, ${0.03 + r() * 0.06})`;
    ctx.lineWidth = 0.6 + r() * 1.4;
    ctx.beginPath();
    for (let t = -10; t <= along + 10; t += 12) {
      const o = offset + Math.sin(t * freq + phase) * amp;
      if (vertical) ctx.lineTo(x + o, y + t); else ctx.lineTo(x + t, y + o);
    }
    ctx.stroke();
  }
  // Astlöcher mit Ringen
  for (let k = 0; k < knots; k++) {
    if (r() < 0.35) continue;
    const kx = vertical ? x + across * (0.3 + r() * 0.4) : x + along * (0.15 + r() * 0.7);
    const ky = vertical ? y + along * (0.15 + r() * 0.7) : y + across * (0.3 + r() * 0.4);
    const kr = 3 + r() * Math.min(7, across * 0.12);
    for (let ring = 3; ring >= 0; ring--) {
      ctx.strokeStyle = `rgba(50, 24, 8, ${0.12 + (3 - ring) * 0.08})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (vertical) ctx.ellipse(kx, ky, kr + ring * 2.2, (kr + ring * 2.2) * 2.4, 0, 0, Math.PI * 2);
      else ctx.ellipse(kx, ky, (kr + ring * 2.2) * 2.4, kr + ring * 2.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(45, 22, 8, 0.55)';
    ctx.beginPath();
    ctx.ellipse(kx, ky, vertical ? kr * 0.6 : kr * 1.3, vertical ? kr * 1.3 : kr * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Ein Nagel- oder Nietkopf
export function rivet(ctx, x, y, r = 4, metal = [150, 140, 120]) {
  const [mr, mg, mb] = metal;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, `rgb(${Math.min(255, mr + 80)}, ${Math.min(255, mg + 80)}, ${Math.min(255, mb + 80)})`);
  g.addColorStop(0.6, `rgb(${mr}, ${mg}, ${mb})`);
  g.addColorStop(1, `rgb(${mr - 70}, ${mg - 70}, ${mb - 70})`);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.arc(x + r * 0.3, y + r * 0.4, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Messingschild mit Doppelrand und zwei Nieten (Text setzt der Aufrufer darauf)
export function brassPlate(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#f2d98c');
  g.addColorStop(0.5, '#c9a24a');
  g.addColorStop(1, '#8a6a24');
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = g;
  roundedRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(70, 50, 14, 0.7)';
  ctx.lineWidth = 1;
  roundedRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 3);
  ctx.stroke();
  rivet(ctx, x + 8, y + h / 2, 2.5, [150, 120, 50]);
  rivet(ctx, x + w - 8, y + h / 2, 2.5, [150, 120, 50]);
}

// Holzrahmen (Gehrung, Lichtkante, Schatten nach außen) um eine Fläche; innen bleibt frei
export function woodFrame(ctx, x, y, w, h, { border = 30, tone = [126, 80, 42], seed = 1 } = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#3a2412';
  ctx.fillRect(x, y, w, border);
  ctx.fillRect(x, y + h - border, w, border);
  ctx.fillRect(x, y, border, h);
  ctx.fillRect(x + w - border, y, border, h);
  ctx.restore();
  const [r, g, b] = tone;
  plank(ctx, x, y, w, border, { tone: [r + 6, g + 4, b + 2], seed });
  plank(ctx, x, y + h - border, w, border, { tone: [r - 6, g - 4, b - 2], seed: seed + 1 });
  plank(ctx, x, y, border, h, { tone, seed: seed + 2, vertical: true });
  plank(ctx, x + w - border, y, border, h, { tone, seed: seed + 3, vertical: true });
  ctx.strokeStyle = 'rgba(20, 10, 4, 0.6)';
  ctx.lineWidth = 1.5;
  for (const [x0, y0, x1, y1] of [[x, y, x + border, y + border], [x + w, y, x + w - border, y + border], [x, y + h, x + border, y + h - border], [x + w, y + h, x + w - border, y + h - border]]) line(ctx, x0, y0, x1, y1);
  ctx.strokeStyle = 'rgba(255, 220, 160, 0.3)';
  line(ctx, x + 1, y + 1, x + w - 1, y + 1);
  line(ctx, x + 1, y + 1, x + 1, y + h - 1);
  // Schatten des Rahmens auf die Innenfläche
  const ix = x + border, iy = y + border, iw = w - border * 2, ih = h - border * 2;
  const top = ctx.createLinearGradient(0, iy, 0, iy + 22);
  top.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
  top.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(ix, iy, iw, 22);
  const left = ctx.createLinearGradient(ix, 0, ix + 18, 0);
  left.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
  left.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = left;
  ctx.fillRect(ix, iy, 18, ih);
}

// ---------------------------------------------------------------- Papier mit Anmutung
// Ein Blatt, das wie echtes Papier aussieht: Fasern, leicht unregelmäßige Ränder, Altersflecken,
// Faltknicke (folds: { h: [Anteile der Höhe], v: [Anteile der Breite] }), Licht von oben links und
// eine leicht aufgebogene Ecke unten rechts. torn: 'top' = oben vom Block abgerissen (Perforation).
// inner(ctx) zeichnet den Inhalt mit (0, 0) = linke obere Ecke – Knicke und Licht liegen darüber.
//   paper(ctx, 380, 120, 520, 440, { angle: 0.02, folds: { h: [1 / 3, 2 / 3] }, inner: (c) => { … } });
export function paper(ctx, x, y, w, h, { angle = 0, tone = [242, 232, 204], seed = 1, folds = {}, torn = null, curl = true, inner } = {}) {
  const r = seeded(seed);
  // Umriss: kleine Unregelmäßigkeiten, oben evtl. abgerissen
  const outline = [];
  const step = 18;
  for (let px = 0; px <= w; px += step) outline.push([Math.min(px, w), torn === 'top' ? (px / step % 2 ? 3 : 0) + r() * 1.5 : (r() - 0.5) * 1.2]);
  for (let py = step; py <= h; py += step) outline.push([w + (r() - 0.5) * 1.2, Math.min(py, h)]);
  for (let px = w - step; px >= 0; px -= step) outline.push([Math.max(px, 0), h + (r() - 0.5) * 1.2]);
  for (let py = h - step; py > 0; py -= step) outline.push([(r() - 0.5) * 1.2, py]);
  const curlSize = curl ? Math.min(w, h) * 0.07 : 0;
  const path = (c) => {
    c.beginPath();
    outline.forEach(([px, py], i) => {
      // Ecke unten rechts umgeknickt: dort den Umriss abschneiden
      if (curl && px > w - curlSize && py > h - curlSize && px + py > w + h - curlSize) {
        const t = (px + py - (w + h - curlSize));
        px -= t / 2;
        py -= t / 2;
      }
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    });
    c.closePath();
  };
  const [tr, tg, tb] = tone;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.translate(-w / 2, -h / 2);
  // Schatten
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 10;
  path(ctx);
  ctx.fillStyle = `rgb(${tr}, ${tg}, ${tb})`;
  ctx.fill();
  ctx.restore();
  ctx.save();
  path(ctx);
  ctx.clip();
  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, `rgb(${Math.min(255, tr + 8)}, ${Math.min(255, tg + 8)}, ${Math.min(255, tb + 10)})`);
  base.addColorStop(1, `rgb(${tr - 22}, ${tg - 26}, ${tb - 34})`);
  ctx.fillStyle = base;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  // Fasern und Körnung
  fineGrain(ctx, 0, 0, w, h, { seed: seed * 7 + 1, count: 0.01, dark: 0.07, light: 0.1, size: 1.1 });
  ctx.lineWidth = 0.6;
  for (let i = 0; i < w * h / 2600; i++) {
    const fx = r() * w, fy = r() * h, a = r() * Math.PI, l = 3 + r() * 7;
    ctx.strokeStyle = `rgba(120, 100, 70, ${0.06 + r() * 0.08})`;
    line(ctx, fx, fy, fx + Math.cos(a) * l, fy + Math.sin(a) * l);
  }
  // Altersflecken
  for (let i = 0; i < 5; i++) {
    const fx = r() * w, fy = r() * h, fr = 8 + r() * 26;
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
    g.addColorStop(0, `rgba(160, 112, 50, ${0.06 + r() * 0.07})`);
    g.addColorStop(1, 'rgba(160, 112, 50, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
  }
  // vergilbter Rand
  const edge = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.58);
  edge.addColorStop(0, 'rgba(150, 110, 50, 0)');
  edge.addColorStop(1, 'rgba(150, 110, 50, 0.28)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
  inner?.(ctx);
  // Faltknicke: eine Seite etwas dunkler, dunkle Kerbe, helle Kante
  for (const f of folds.h ?? []) {
    const fy = h * f;
    const shade = ctx.createLinearGradient(0, fy - 24, 0, fy + 4);
    shade.addColorStop(0, 'rgba(90, 70, 40, 0)');
    shade.addColorStop(1, 'rgba(90, 70, 40, 0.14)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, fy - 24, w, 28);
    ctx.strokeStyle = 'rgba(90, 70, 40, 0.35)';
    ctx.lineWidth = 1.2;
    line(ctx, 0, fy, w, fy + (r() - 0.5) * 2);
    ctx.strokeStyle = 'rgba(255, 255, 245, 0.55)';
    ctx.lineWidth = 1;
    line(ctx, 0, fy + 1.5, w, fy + 1.5);
  }
  for (const f of folds.v ?? []) {
    const fx = w * f;
    const shade = ctx.createLinearGradient(fx - 24, 0, fx + 4, 0);
    shade.addColorStop(0, 'rgba(90, 70, 40, 0)');
    shade.addColorStop(1, 'rgba(90, 70, 40, 0.12)');
    ctx.fillStyle = shade;
    ctx.fillRect(fx - 24, 0, 28, h);
    ctx.strokeStyle = 'rgba(90, 70, 40, 0.3)';
    ctx.lineWidth = 1.2;
    line(ctx, fx, 0, fx, h);
    ctx.strokeStyle = 'rgba(255, 255, 245, 0.5)';
    line(ctx, fx + 1.5, 0, fx + 1.5, h);
  }
  // Licht von oben links
  const light = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.7);
  light.addColorStop(0, 'rgba(255, 250, 230, 0.18)');
  light.addColorStop(1, 'rgba(255, 250, 230, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  // aufgebogene Ecke unten rechts (Rückseite des Papiers)
  if (curl) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = -2;
    ctx.shadowOffsetY = -2;
    const back = ctx.createLinearGradient(w - curlSize, h - curlSize, w, h);
    back.addColorStop(0, `rgb(${tr - 30}, ${tg - 34}, ${tb - 42})`);
    back.addColorStop(1, `rgb(${tr - 6}, ${tg - 8}, ${tb - 12})`);
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.moveTo(w - curlSize, h);
    ctx.quadraticCurveTo(w - curlSize * 0.75, h - curlSize * 0.75, w - curlSize * 0.98, h - curlSize * 0.98);
    ctx.lineTo(w, h - curlSize);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// Ein Gummistempel: Doppelkreis mit Schrift, leicht schief und ungleichmäßig eingefärbt
export function rubberStamp(ctx, x, y, r, top, middle, { color = '110, 40, 140', angle = -0.2, seed = 3 } = {}) {
  const rnd = seeded(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = `rgba(${color}, 0.6)`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `bold ${Math.round(r * 0.28)}px ${SERIF}`;
  ctx.fillStyle = `rgba(${color}, 0.6)`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Umschrift oben
  [...top].forEach((ch, i, all) => {
    const a = -Math.PI / 2 + (i - (all.length - 1) / 2) * 0.24;
    ctx.save();
    ctx.translate(Math.cos(a) * (r - 13), Math.sin(a) * (r - 13));
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
  ctx.font = `bold ${Math.round(r * 0.36)}px ${SERIF}`;
  ctx.fillText(middle, 0, 4);
  // ungleich eingefärbt: zweiter, versetzter blasser Abdruck
  ctx.globalAlpha = 0.35;
  ctx.translate(1 + rnd(), 1);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}
