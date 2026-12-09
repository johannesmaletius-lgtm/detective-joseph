// Wagen 14: kurze Zwischensequenz beim Betreten – im Stil „1920s Newsreel“ aus Lemo-Opuscar
// (github.com/lemomo-ai/lemo-opuscar, styles/newsreel/STYLE.md), passend zum Zeitungswagen.
// Variante aus dem Stil (§ 11): stumme Wochenschau, sachlicher Ton (kein Witz – es geht um ein Unglück).
//
// Regeln aus dem Stil, hier übernommen:
// - Bildfenster 1,37 : 1 mit runden Ecken, außen reines Schwarz; nichts wird außerhalb gezeichnet.
// - Zwei Ebenen: das Bild (Zeitungen, Signet) bekommt den Filmlook – warmes Silber, Vignette, Flackern,
//   Bildstand-Wackeln, Kratzer, Staub; die Schrift (Ortskarte, Zwischentitel) steht ruhig und scharf.
// - Nur Silber, keine Farbe. Schrift creme auf fast schwarz, Rahmen 2 px creme.
// - Signet: zwei Suchscheinwerfer, Strahlenkranz, Drahtglobus, Name landet mit Überschwingen, Iris schließt.
// - Die drehende Zeitung: wächst mit u^2.3, Drehung klingt mit (1−u)^1.25 über 2,5 Umdrehungen ab,
//   Geisterbilder als Bewegungsunschärfe, Aufprall mit gedämpftem Ruck und 3 % Nachfedern, dann heranfahren.
// - Fettstift-Kringel auf dem eingefrorenen Bild (das Beweisstück), Ortskarte „ORT · DATUM“ oben links.
// - Jeder Übergang nur einmal: Iris, harte Diagonal-Wischblende, am Ende reißt der Film (Brandloch).
// Die Zeitung vom 25. verrät die Schlagzeile nicht: Dort sind die Wörter schon herausgeschnitten.
// Gerechnet wird in Echtzeit auf dem Canvas; die Zeitungen werden einmal vorgezeichnet (iPad).

import { SERIF } from './common.js';

export const FILM_LENGTH = 11.4;

// Zeitpunkte (Sekunden), an denen das Drehbuch Geräusche spielt
export const FILM_CUES = [
  { at: 0.05, sound: 'projector' },
  { at: 0.3, sound: 'lightsOn' },
  { at: 1.3, sound: 'projector' },
  { at: 2.6, sound: 'projector' },
  { at: 3.1, sound: 'flutter' },
  { at: 4.15, sound: 'thud' },
  { at: 3.9, sound: 'projector' },
  { at: 5.55, sound: 'stamp' },
  { at: 5.2, sound: 'projector' },
  { at: 6.1, sound: 'flutter' },
  { at: 6.5, sound: 'projector' },
  { at: 7.15, sound: 'thud' },
  { at: 7.8, sound: 'projector' },
  { at: 7.9, sound: 'rub' },
  { at: 8.25, sound: 'rub' },
  { at: 8.6, sound: 'dread' },
  { at: 9.1, sound: 'projector' },
  { at: 10.15, sound: 'lightsOff' },
];

// Bildfenster 1,37 : 1 im 1280 × 720-Bild
const GH = 720, GW = Math.round(GH * 1.37), GX = (1280 - GW) / 2, GY = 0, RAD = 18;
const CX = GX + GW / 2, CY = GY + GH / 2;
const CREAM = '#f3eee4', CREAM2 = '#d6cfc0', BOX = 'rgba(12, 11, 10, 0.82)';
const DECO = '"Didot", "Bodoni MT", "Playfair Display", Georgia, serif';
const CARD = '"Oswald", "Bebas Neue", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);
const backOut = (v) => 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2;
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x) => {
  const i = Math.floor(x), f = x - i;
  return hash(i) + (hash(i + 1) - hash(i)) * ease(f);
};

// Abschnitte
const IDENT = [0.15, 2.85];
const PAPER1 = [2.85, 5.75]; // 24. Dezember
const WIPE = 5.75;
const PAPER2 = [5.75, 10.15]; // 25. Dezember
const BURN = 10.0;

// ---------------------------------------------------------------- Die Zeitungen (einmal vorgezeichnet)

const PW = 520, PH = 700;
let papers = null;

function makePaper(holes) {
  const canvas = document.createElement('canvas');
  canvas.width = PW;
  canvas.height = PH;
  const c = canvas.getContext('2d');
  c.fillStyle = '#e4ddcd';
  c.fillRect(0, 0, PW, PH);
  // Papierfasern und Flecken
  for (let i = 0; i < 900; i++) {
    c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,255,255' : '90,80,60'}, ${0.05 + hash(i + 3) * 0.06})`;
    c.fillRect(hash(i + 7) * PW, hash(i + 11) * PH, 1 + hash(i + 13) * 2, 1);
  }
  const ink = '#1f1b16';
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.font = `bold 50px ${SERIF}`;
  c.fillText('RINGBAHN-KURIER', PW / 2, 66);
  c.font = `italic 17px ${SERIF}`;
  c.fillText(holes ? 'Freitag, 25. Dezember · Weihnachtsausgabe' : 'Donnerstag, 24. Dezember · Heiligabend', PW / 2, 94);
  c.fillRect(20, 104, PW - 40, 3);
  c.fillRect(20, 110, PW - 40, 1);
  // Schlagzeile
  c.font = `bold 46px ${SERIF}`;
  if (holes) {
    // Die Wörter sind herausgeschnitten: nur „IM“ steht noch, sonst Löcher mit ausgefransten Rändern
    c.fillText('IM', PW / 2 + 22, 160);
    cutOut(c, 34, 122, 196, 50);
    cutOut(c, 330, 122, 156, 50);
    cutOut(c, 110, 180, 300, 52);
  } else {
    c.fillText('ZUG 24 FÄHRT IN', PW / 2, 160);
    c.fillText('DIE HEILIGE NACHT', PW / 2, 214);
  }
  c.fillRect(20, 236, PW - 40, 1);
  // Foto (Rasterpunkte)
  const fx = 24, fy = 252, fw = 270, fh = 190;
  c.fillStyle = '#9a9488';
  c.fillRect(fx, fy, fw, fh);
  for (let y = 0; y < fh; y += 5) {
    for (let x = 0; x < fw; x += 5) {
      const u = x / fw, v = y / fh;
      // ein Zug im Schnee (24.) bzw. ein Bahnsteig bei Nacht (25.)
      let d = holes ? 0.75 - v * 0.2 : 0.35 + v * 0.3;
      if (!holes && v > 0.5 && v < 0.78 && u > 0.08 && u < 0.92) d = 0.85;
      if (!holes && v > 0.55 && v < 0.62 && u > 0.12 && u < 0.9 && (Math.floor(u * 14) % 2)) d = 0.2;
      if (holes && u > 0.2 && u < 0.3 && v > 0.1 && v < 0.3) d = 0.25 + Math.hypot(u - 0.25, v - 0.2) * 2; // Uhr
      if (holes && u > 0.58 && u < 0.64 && v > 0.45 && v < 0.85) d = 0.95; // eine Gestalt
      c.fillStyle = ink;
      c.beginPath();
      c.arc(fx + x + 2.5, fy + y + 2.5, 2.6 * clamp(d), 0, Math.PI * 2);
      c.fill();
    }
  }
  c.strokeStyle = ink;
  c.lineWidth = 1.5;
  c.strokeRect(fx, fy, fw, fh);
  // Textspalten als graue Zeilen
  const column = (x, y, w, rows, seed) => {
    for (let r = 0; r < rows; r++) {
      const len = r === rows - 1 ? 0.5 : 0.82 + hash(seed + r) * 0.18;
      c.fillStyle = 'rgba(40, 34, 28, 0.62)';
      c.fillRect(x, y + r * 13, w * len, 5);
    }
  };
  column(310, 256, 186, 14, 1);
  if (holes) cutOut(c, 380, 360, 70, 13);
  column(24, 460, 140, 16, 40);
  column(180, 460, 140, 16, 70);
  column(336, 460, 160, 16, 100);
  c.fillStyle = ink;
  c.font = `bold 15px ${SERIF}`;
  c.textAlign = 'left';
  c.fillText(holes ? 'Die Suche im Berg dauert an' : 'Abfahrt am Abend · Weihnachtsfeier an Bord', 24, 452);
  // Falz
  const g = c.createLinearGradient(0, PH / 2 - 10, 0, PH / 2 + 10);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, PH / 2 - 10, PW, 20);
  return silver(canvas);
}

// ein herausgeschnittenes Loch: leicht schiefe Schnittkanten, dahinter Schwarz
function cutOut(c, x, y, w, h) {
  c.save();
  c.fillStyle = '#060504';
  c.beginPath();
  c.moveTo(x + hash(x) * 3, y + hash(y) * 3);
  c.lineTo(x + w - hash(x + 1) * 3, y + hash(y + 1) * 4);
  c.lineTo(x + w - hash(x + 2) * 4, y + h - hash(y + 2) * 3);
  c.lineTo(x + hash(x + 3) * 4, y + h - hash(y + 3) * 2);
  c.closePath();
  c.fill();
  c.restore();
}

// Grundgradierung aus dem Stil: Graustufen → Kontrast strecken → sanfte S-Kurve → 14 … 238, warmes Silber
function silver(canvas) {
  const c = canvas.getContext('2d');
  const img = c.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let x = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    x = clamp((x - 0.03) / 0.94);
    x += 0.18 * (x - 0.5) * (1 - Math.abs(2 * x - 1));
    const v = 28 + x * 210;
    d[i] = v * 0.94 + 23 * 0.06 * 4;
    d[i + 1] = v * 0.905 + 20 * 0.06 * 4;
    d[i + 2] = v * 0.84 + 15 * 0.06 * 4;
  }
  c.putImageData(img, 0, 0);
  return canvas;
}

// ---------------------------------------------------------------- Bildebene

function gate(ctx) {
  ctx.beginPath();
  ctx.roundRect(GX, GY, GW, GH, RAD);
}

// Strahlenkranz, Suchscheinwerfer und Drahtglobus (Signet)
function ident(ctx, t) {
  ctx.fillStyle = '#17140f';
  ctx.fillRect(GX, GY, GW, GH);
  // Strahlenkranz dreht sich langsam
  ctx.save();
  ctx.translate(CX, CY + 40);
  ctx.rotate(t * 0.12);
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(120, 112, 98, 0.22)' : 'rgba(60, 55, 46, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 900, (i / 36) * Math.PI * 2, ((i + 1) / 36) * Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // zwei Scheinwerfer, die gegeneinander schwenken (mit Blitz beim Einschalten)
  const on = span(t, IDENT[0], IDENT[0] + 0.12);
  for (const side of [-1, 1]) {
    const a = -Math.PI / 2 + side * (0.5 - 0.35 * Math.sin(t * 1.6 + (side > 0 ? 0.6 : 0)));
    const bx = CX + side * GW * 0.36, by = GY + GH;
    const grad = ctx.createLinearGradient(bx, by, bx + Math.cos(a) * 760, by + Math.sin(a) * 760);
    grad.addColorStop(0, `rgba(255, 252, 240, ${0.5 * on})`);
    grad.addColorStop(1, 'rgba(255, 252, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a - 0.07) * 900, by + Math.sin(a - 0.07) * 900);
    ctx.lineTo(bx + Math.cos(a + 0.07) * 900, by + Math.sin(a + 0.07) * 900);
    ctx.closePath();
    ctx.fill();
  }
  // Drahtglobus wächst und dreht sich
  const r = 150 * backOut(span(t, 0.3, 1.1));
  if (r > 1) {
    ctx.save();
    ctx.translate(CX, CY + 40);
    ctx.strokeStyle = 'rgba(235, 228, 214, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 6; i++) {
      const y = r * (i / 3 - 1);
      ctx.beginPath();
      ctx.ellipse(0, y, Math.sqrt(Math.max(0, r * r - y * y)), r * 0.08, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const k = Math.cos(((i / 6) + t * 0.25) * Math.PI);
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.abs(k) * r, r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // ein Ring wie Gleise um den Globus
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.35, r * 0.32, -0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Name landet mit Überschwingen
  const land = backOut(span(t, 0.9, 1.45));
  if (land > 0) {
    ctx.save();
    ctx.translate(CX, CY - 40);
    ctx.scale(0.6 + land * 0.4, 0.6 + land * 0.4);
    ctx.globalAlpha = clamp(land * 1.5);
    decoTitle(ctx, 'RINGBAHN-KURIER', 0, 0, 74);
    ctx.font = `600 26px ${CARD}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = CREAM2;
    ctx.letterSpacing = '10px';
    ctx.fillText('W O C H E N S C H A U', 0, 56);
    ctx.letterSpacing = '0px';
    ctx.restore();
  }
  // Iris schließt sich auf den Globus
  const iris = span(t, IDENT[1] - 0.45, IDENT[1]);
  if (iris > 0) {
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.rect(GX, GY, GW, GH);
    ctx.arc(CX, CY + 40, Math.max(0, (1 - ease(iris)) * 700), 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();
  }
}

// Art-déco-Silberschrift mit hartem „Metall“-Bruch in der Mitte und schwarzem Rand
function decoTitle(ctx, text, x, y, size) {
  ctx.font = `bold ${size}px ${DECO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.49, '#d9d4ca');
  g.addColorStop(0.5, '#9e978a');
  g.addColorStop(1, '#efebe2');
  ctx.lineWidth = size * 0.12;
  ctx.strokeStyle = '#000';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = g;
  ctx.fillText(text, x, y);
  ctx.textBaseline = 'alphabetic';
}

// Die drehende Zeitung: wächst, dreht 2,5-mal, schlägt auf, federt nach, fährt dann langsam heran
function spinningPaper(ctx, t, start, image, focus, onPaper) {
  const spin = 1.25, u = span(t, start, start + spin);
  const after = t - start - spin;
  const draw = (k, alpha) => {
    const grow = 0.04 + 0.96 * Math.pow(k, 2.3);
    const turn = Math.pow(1 - k, 1.25) * Math.PI * 5;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(CX, CY);
    ctx.rotate(turn);
    ctx.scale(grow, grow);
    ctx.drawImage(image, -PW / 2, -PH / 2);
    ctx.restore();
  };
  if (u < 1) {
    // drei Geisterbilder, je 18 ms dahinter
    for (let g = 3; g >= 1; g--) draw(span(t - g * 0.018, start, start + spin), 0.18);
    draw(u, 1);
    return;
  }
  // Aufprall: gedämpfter Ruck nach unten, 3 % Nachfedern, dann langsam heranfahren (zum Ausschnitt `focus`)
  const jolt = Math.exp(-after * 9) * Math.sin(after * 38) * 16;
  const bounce = 1 + Math.exp(-after * 10) * Math.sin(after * 30) * 0.03;
  const push = ease(span(after, 0.35, 2.4));
  const zoom = bounce * (1 + push * (focus.zoom - 1));
  ctx.save();
  ctx.translate(CX - focus.dx * push * zoom, CY + jolt - focus.dy * push * zoom);
  ctx.scale(zoom, zoom);
  ctx.drawImage(image, -PW / 2, -PH / 2);
  onPaper?.(ctx); // in Zeitungs-Koordinaten (Mitte = 0, 0), fährt mit
  ctx.restore();
}

// Fettstift-Kringel (zittrig, zweimal herum, mit Überstand) – wird in `draw` Sekunden gezogen
function pencilRing(ctx, x, y, rx, ry, progress, seed) {
  if (progress <= 0) return;
  const steps = Math.floor(90 * progress);
  ctx.save();
  ctx.strokeStyle = 'rgba(250, 248, 240, 0.92)';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = -2.4 + (i / 90) * Math.PI * 2 * 1.15;
    const wob = 1 + (noise(i * 0.25 + seed) - 0.5) * 0.08 + i * 0.0009;
    const px = x + Math.cos(a) * rx * wob, py = y + Math.sin(a) * ry * wob;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- Filmlook (nur Bildebene)

function filmLook(ctx, t) {
  const frame = Math.floor(t * 24);
  // Flackern ±3,5 % pro Bild + langsames Pumpen
  const flicker = (hash(frame) - 0.5) * 0.07 + Math.sin(t * Math.PI * 6) * 0.015;
  ctx.fillStyle = flicker > 0 ? `rgba(255, 250, 235, ${flicker})` : `rgba(0, 0, 0, ${-flicker})`;
  ctx.fillRect(GX, GY, GW, GH);
  // warmes Silber
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(GX, GY, GW, GH);
  ctx.globalCompositeOperation = 'source-over';
  // Vignette
  const v = ctx.createRadialGradient(CX, CY, GH * 0.42, CX, CY, GH * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = v;
  ctx.fillRect(GX, GY, GW, GH);
  // Kratzer: 0–3 senkrechte Linien, je 9 Bilder lang
  const block = Math.floor(frame / 9);
  const scratches = Math.floor(hash(block * 3.1) * 4);
  for (let i = 0; i < scratches; i++) {
    const x = GX + hash(block * 7 + i) * GW;
    ctx.fillStyle = hash(block + i * 5) > 0.5 ? 'rgba(255,255,245,0.35)' : 'rgba(0,0,0,0.4)';
    ctx.fillRect(x + Math.sin(frame * 0.7 + i) * 2, GY, 1.4, GH);
  }
  // Staub: 0–4 Flusen, je ein Bild
  const specks = Math.floor(hash(frame * 1.7) * 5);
  for (let i = 0; i < specks; i++) {
    const x = GX + hash(frame * 13 + i) * GW, y = GY + hash(frame * 17 + i) * GH;
    ctx.fillStyle = hash(frame + i * 9) > 0.4 ? 'rgba(10,8,6,0.75)' : 'rgba(255,255,250,0.6)';
    ctx.beginPath();
    ctx.ellipse(x, y, 1.5 + hash(i + frame) * 3.5, 1 + hash(i * 3 + frame) * 2, hash(i) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- Schriftebene (ruhig und scharf)

// Ortskarte oben links: dunkler Kasten mit Rahmen, wird von links nach rechts aufgezogen
function placeCard(ctx, t, start, end, line1, line2) {
  const open = ease(span(t, start, start + 0.22));
  const fade = 1 - span(t, end - 0.15, end);
  if (open <= 0 || fade <= 0) return;
  const x = GX + 40, y = 44, h = line2 ? 92 : 58;
  ctx.save();
  ctx.font = `600 26px ${CARD}`;
  ctx.letterSpacing = '4px';
  const w = Math.max(260, ctx.measureText(line1).width + 44);
  ctx.letterSpacing = '0px';
  ctx.globalAlpha = fade;
  ctx.beginPath();
  ctx.rect(x, y, w * open, h);
  ctx.clip();
  ctx.fillStyle = BOX;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  ctx.fillStyle = CREAM;
  ctx.font = `600 26px ${CARD}`;
  ctx.letterSpacing = '4px';
  ctx.textAlign = 'left';
  ctx.fillText(line1, x + 20, y + 38);
  ctx.letterSpacing = '0px';
  if (line2) {
    ctx.fillStyle = CREAM2;
    ctx.font = `italic 22px ${SERIF}`;
    ctx.fillText(line2, x + 20, y + 72);
  }
  ctx.restore();
}

// Untertitel-Streifen unten im Bildfenster (stumme Wochenschau: der Zwischentext steht hier)
function subtitle(ctx, t, start, end, text) {
  const a = span(t, start - 0.25, start) * (1 - span(t, end - 0.2, end));
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, GH - 150, 0, GH);
  g.addColorStop(0, 'rgba(10,9,8,0)');
  g.addColorStop(0.35, 'rgba(10,9,8,0.94)');
  g.addColorStop(1, 'rgba(10,9,8,0.96)');
  ctx.fillStyle = g;
  ctx.fillRect(GX, GH - 150, GW, 150);
  ctx.font = `italic 34px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#000';
  ctx.strokeText(text, CX, GH - 48);
  ctx.fillStyle = CREAM;
  ctx.fillText(text, CX, GH - 48);
  ctx.restore();
}

// ---------------------------------------------------------------- Ende: der Film reißt und brennt durch

function burn(ctx, t) {
  const u = span(t, BURN, BURN + 1.0);
  if (u <= 0) return;
  // das Bild bleibt stehen, wird heller, ein Brandloch frisst sich von der Mitte aus durch
  ctx.fillStyle = `rgba(255, 246, 220, ${0.5 * span(u, 0, 0.3)})`;
  ctx.fillRect(GX, GY, GW, GH);
  const r = Math.pow(u, 1.6) * 760;
  const bx = CX + 70, by = CY - 30;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const rr = r * (0.82 + noise(i * 0.7 + 3) * 0.36);
    if (i === 0) ctx.moveTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr);
    else ctx.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr);
  }
  ctx.closePath();
  // glühender Rand, innen Weiß (Projektorlicht ohne Film)
  ctx.lineWidth = 18;
  ctx.strokeStyle = 'rgba(120, 60, 20, 0.85)';
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255, 200, 120, 0.9)';
  ctx.stroke();
  ctx.fillStyle = '#fffaf0';
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- Bild für Bild

export function drawFilm(ctx, t) {
  papers ??= { day24: makePaper(false), day25: makePaper(true) };
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 1280, 720);
  if (t < IDENT[0]) {
    // Kohlebogen zündet: kurzer Blitz
    ctx.fillStyle = `rgba(255, 250, 230, ${hash(Math.floor(t * 48)) * 0.4})`;
    gate(ctx);
    ctx.fill();
    return;
  }
  const after = 1 - span(t, BURN + 1.0, BURN + 1.4);
  if (after <= 0) return;
  ctx.save();
  gate(ctx);
  ctx.clip();
  // Bildstand wackelt (±1,6 / ±2,2 px)
  ctx.save();
  ctx.translate((noise(t * 7) - 0.5) * 3.2, (noise(t * 6 + 40) - 0.5) * 4.4);
  if (t < IDENT[1]) {
    ident(ctx, t);
  } else {
    // Hintergrund: dunkler Redaktionstisch
    ctx.fillStyle = '#1c1915';
    ctx.fillRect(GX - 10, GY - 10, GW + 20, GH + 20);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.015 + hash(i) * 0.02})`;
      ctx.fillRect(GX, GY + i * 54 + hash(i + 2) * 20, GW, 2);
    }
    if (t < WIPE + 0.12) {
      spinningPaper(ctx, t, PAPER1[0] + 0.1, papers.day24, { zoom: 1.35, dx: 0, dy: -150 });
    }
    if (t >= WIPE) {
      ctx.save();
      // harte Diagonal-Wischblende mit hellem 6-px-Rand
      const w = span(t, WIPE, WIPE + 0.28);
      if (w < 1) {
        const edge = GX - 300 + w * (GW + 600);
        ctx.beginPath();
        ctx.moveTo(GX - 300, GY);
        ctx.lineTo(edge, GY);
        ctx.lineTo(edge - 200, GY + GH);
        ctx.lineTo(GX - 300, GY + GH);
        ctx.closePath();
        ctx.clip();
      }
      ctx.fillStyle = '#1c1915';
      ctx.fillRect(GX - 10, GY - 10, GW + 20, GH + 20);
      // Standbild + Ruck, dann Fettstift-Kringel um die Löcher in der Schlagzeile (fährt mit der Zeitung)
      const ringT = 7.85;
      spinningPaper(ctx, t, PAPER2[0] + 0.15, papers.day25, { zoom: 1.6, dx: 0, dy: -170 }, (c) => {
        pencilRing(c, 0, -173, 262, 82, span(t, ringT, ringT + 0.7), 5);
      });
      ctx.restore();
      if (w < 1) {
        const edge = GX - 300 + w * (GW + 600);
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.9)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(edge, GY);
        ctx.lineTo(edge - 200, GY + GH);
        ctx.stroke();
      }
      if (t > 7.75 && t < 7.85) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(GX, GY, GW, GH);
      }
    }
  }
  filmLook(ctx, t);
  burn(ctx, t);
  ctx.restore();
  // Schriftebene
  if (t >= IDENT[1] && t < BURN) {
    placeCard(ctx, t, PAPER1[0] + 0.2, WIPE, 'HAUPTBAHNHOF · 24. DEZ.', 'Heiligabend, am Abend');
    placeCard(ctx, t, PAPER2[0] + 0.35, BURN, 'AM MORGEN DANACH · 25. DEZ.', 'Die Weihnachtsausgabe');
    subtitle(ctx, t, 8.7, BURN + 0.1, 'Wer hat die Wörter herausgeschnitten?');
  }
  ctx.restore();
  if (after < 1) {
    ctx.fillStyle = `rgba(0,0,0,${1 - after})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
}
