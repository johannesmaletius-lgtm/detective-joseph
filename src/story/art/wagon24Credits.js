// Wagen 24: Abspann nach der letzten Kerze – im Stil „Firefly Pointillism“ aus Lemo-Opuscar
// (github.com/lemomo-ai/lemo-opuscar, styles/firefly-pointillism/STYLE.md).
//
// Regeln aus dem Stil, hier übernommen:
// - Alles ist aus weichen, atmenden Lichtpunkten auf Schwarz (mehr als die Hälfte des Bilds bleibt dunkel).
// - Erhaltung: EIN Vorrat an Punkten für den ganzen Film; jeder Punkt ist immer etwas – Schnee wird zum Ring
//   der Ringbahn, der Ring zur Bahnhofsuhr, der übrige Schnee zur Schrift. Übergänge nur im Medium
//   (Wirbel-Sammeln, Identitätstausch), keine Schnitte.
// - Anfang „das führende Licht“: die eben angezündete Kerze bleibt als hellster Punkt, während die Stube
//   dunkel wird; sie wird zur Spitze des Rings und am Ende zum Stirnlicht der Lok.
// - Jede Rolle hat EINE Farbe: Wagen bernsteinwarm (Hauptfigur), Ring/Uhr und Schrift helles Gold,
//   Schnee kalt und nur schwach (unter 5 % des Bilds). Kein reines Weiß, kein sattes Rot oder Blau.
// - „Synchrones Aufblitzen“, wenn alle 24 Wagen leuchten; die Schrift landet links in leerem Himmel,
//   auf einem gezitterten Raster abgetastet, und steht danach still. Ende: „Ausgehen“ bis auf Glut.
// Ablauf (FILM_LENGTH s): Stube wird dunkel, Schnee → Ring mit 24 Wagen, die nacheinander aufleuchten →
// alle blitzen → der Ring wird zur Bahnhofsuhr (23:47), die Wagen fahren als Zug in den Bahnhof →
// „Alle sind angekommen.“ → Ausgehen.
// Eigener Code (kein Code aus dem Repo übernommen). Gerechnet wie im Stil mit Unschärfe-Stufen, aber billig
// für das iPad: Jeder Punkt wird in ZWEI kleine Lichtpuffer gespritzt (halbe und achtel Auflösung,
// Float32), einmal pro Bild abgebildet (1 − e^−x, Tabelle) und weich hochskaliert übereinandergelegt –
// zwei putImageData und zwei drawImage pro Bild, kein Weichzeichner, kein Zurücklesen.

import { TREE_TOP, drawFinal } from './wagon24.js';

const W = 1280;
const H = 720;
export const CREDITS_LENGTH = 16.6;

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v) => { const x = clamp(v); return x * x * x * (x * (x * 6 - 15) + 10); };

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Farben (linear, aus der Farbtabelle des Stils)
const WARM = [1.0, 0.74, 0.34];   // Wagen
const GOLD = [1.0, 0.9, 0.58];    // Ring, Uhr, Schrift
const COLD = [0.86, 0.9, 1.0];    // Schnee
const GUIDE = [1.0, 0.82, 0.5];   // das führende Licht

// Bühne
const RING = { x: 640, y: 330, rx: 430, ry: 172 };
const CLOCK = { x: 1010, y: 226, r: 92 };
const TRACK_Y = 576;
const PLATFORM_Y = 606;
const TITLE = { x: 84, y: 96, text: 'Alle sind angekommen.' };

// Zeitplan
const T = {
  gather: 1.5,      // Schnee sammelt sich zum Ring
  firstWagon: 4.5,  // erster Wagen leuchtet
  wagonStep: 0.15,
  flash: 8.35,      // alle blitzen
  swap: 8.9,        // Ring → Uhr, Wagen → Zug
  arrive: 11.9,     // der Zug steht
  title: 11.4,      // Schnee → Schrift
  out: 15.0,        // Ausgehen
};

// ---------------------------------------------------------------- Punkte anlegen

let points = null;
function build() {
  if (points) return points;
  const r = rng(2412);
  const list = [];
  const add = (group, extra = {}) => {
    const p = {
      group,
      sx: r() * 1340 - 30, sy: r() * 760, sv: 16 + r() * 30, sd: r(), // Schnee: Start, Fallgeschwindigkeit, Tiefe
      phase: r() * Math.PI * 2, breathe: 0.5 + r() * 1.2, sparkle: r() < 0.04 ? 2.2 : 1,
      delay: r() * 0.8, jx: (r() - 0.5) * 2, jy: (r() - 0.5) * 2,
      ...extra,
    };
    list.push(p);
    return p;
  };
  // das führende Licht
  add('guide', { delay: 0 });
  // Ring → Uhr (+ Bahnsteig)
  for (let i = 0; i < 300; i++) add('ring', { i });
  // 24 Wagen × 10 Punkte
  for (let k = 0; k < 24; k++) for (let j = 0; j < 10; j++) add('wagon', { k, u: (j % 5) - 2, v: j < 5 ? -1 : 1 });
  // Zeiger
  for (let i = 0; i < 40; i++) add('hand', { i });
  // Schnee, der Schnee bleibt (leise, im Hintergrund)
  for (let i = 0; i < 150; i++) add('flake');
  // Schrift (vorher Schnee): auf einem gezitterten Raster abgetastet
  for (const [x, y] of sampleTitle()) add('title', { tx: x, ty: y });
  points = list;
  return list;
}

function sampleTitle() {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 130;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.font = 'italic 600 68px Georgia, "Times New Roman", serif';
  g.textBaseline = 'alphabetic';
  g.fillText(TITLE.text, 6, 86);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const r = rng(47);
  const out = [];
  const step = 3.3;
  for (let y = 0; y < c.height; y += step) {
    for (let x = 0; x < c.width; x += step) {
      const px = Math.round(x + (r() - 0.5) * 1.4), py = Math.round(y + (r() - 0.5) * 1.4);
      if (px < 0 || py < 0 || px >= c.width || py >= c.height) continue;
      if (data[(py * c.width + px) * 4 + 3] > 120) out.push([TITLE.x + px, TITLE.y + py - 60]);
    }
  }
  return out.slice(0, 1100);
}

// ---------------------------------------------------------------- Lagen

function snow(p, t) {
  const depth = p.sd;
  const y = ((p.sy + t * p.sv * (0.6 + depth)) % 780) - 30;
  const x = p.sx + Math.sin(t * (0.3 + depth * 0.5) + p.phase) * 18 * (0.5 + depth);
  return [x, y];
}

function ellipsePoint(a, grow = 0) {
  return [RING.x + Math.cos(a) * (RING.rx + grow), RING.y + Math.sin(a) * (RING.ry + grow * 0.4)];
}

// Wagen k auf dem Ring (im Uhrzeigersinn ab oben), Punkt (u, v) quer/längs
function wagonOnRing(p) {
  const a = -Math.PI / 2 + ((p.k + 0.5) / 24) * Math.PI * 2;
  const [cx, cy] = ellipsePoint(a);
  // Richtung der Bahn
  const tx = -Math.sin(a) * RING.rx, ty = Math.cos(a) * RING.ry;
  const len = Math.hypot(tx, ty);
  const ux = tx / len, uy = ty / len;
  return [cx + ux * p.u * 6 - uy * p.v * 4, cy + uy * p.u * 6 + ux * p.v * 4];
}

function trainX(t) {
  return 470 + smooth((t - (T.swap + 0.4)) / (T.arrive - T.swap - 0.4)) * 720;
}
function wagonInTrain(p, t) {
  const x = trainX(t) - p.k * 31 + p.u * 5.4;
  return [x, TRACK_Y + p.v * 4.5];
}

function clockPoint(p) {
  const { x, y, r } = CLOCK;
  const i = p.i;
  if (i < 200) {
    const a = (i / 200) * Math.PI * 2;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  }
  if (i < 260) {
    const j = i - 200, tick = Math.floor(j / 5), s = (j % 5) / 4;
    const a = (tick / 12) * Math.PI * 2;
    const rr = r * (0.74 + s * 0.16);
    return [x + Math.sin(a) * rr, y - Math.cos(a) * rr];
  }
  // Bahnsteigkante unter dem Zug
  const j = i - 260;
  return [640 + j * 15 + p.jx * 2, PLATFORM_Y + p.jy];
}

function handPoint(p) {
  const { x, y, r } = CLOCK;
  const hour = ((11 + 47 / 60) / 12) * Math.PI * 2;
  const minute = (47 / 60) * Math.PI * 2;
  const [a, len, n, k] = p.i < 15 ? [hour, r * 0.5, 15, p.i] : [minute, r * 0.82, 25, p.i - 15];
  const s = (k + 1) / n;
  return [x + Math.sin(a) * len * s, y - Math.cos(a) * len * s];
}

// Übergang mit Wirbel: von → zu, k = 0…1, die Punkte drehen sich auf dem Weg um ihr Ziel
function swirl(from, to, k, turn = 1.4) {
  if (k <= 0) return from;
  if (k >= 1) return to;
  const dx = from[0] - to[0], dy = from[1] - to[1];
  const a = turn * (1 - k), s = 1 - k;
  return [to[0] + (dx * Math.cos(a) - dy * Math.sin(a)) * s, to[1] + (dx * Math.sin(a) + dy * Math.cos(a)) * s];
}
const over = (t, at, dur, p) => smooth((t - at - p.delay) / dur);

// Lage, Farbe, Helligkeit und Unschärfe (0 = scharf, 1 = großer weicher Fleck) eines Punkts
function state(p, t) {
  const breathe = 1 + 0.22 * Math.sin(t * p.breathe + p.phase);
  let pos, color, e, blur;
  const snowE = 0.012 + p.sd * p.sd * 0.07; // die meisten Flocken sind weit weg und schwach
  const snowBlur = 1 - p.sd;
  switch (p.group) {
    case 'guide': {
      const top = [RING.x, RING.y - RING.ry];
      const head = [trainX(t) + 14, TRACK_Y - 2];
      const k1 = smooth((t - 1.6) / 2.2), k2 = smooth((t - T.swap) / 1.6);
      const arc = Math.sin(k1 * Math.PI) * -60;
      pos = k2 > 0 ? swirl(top, head, k2, 0.6) : [TREE_TOP[0] + (top[0] - TREE_TOP[0]) * k1, TREE_TOP[1] + 6 + (top[1] - TREE_TOP[1] - 6) * k1 + arc];
      color = GUIDE;
      e = 2.6 + 0.3 * Math.sin(t * 2.1);
      blur = 0.1;
      break;
    }
    case 'ring': {
      const k1 = over(t, T.gather, 2.0, p);
      const k2 = over(t, T.swap, 1.8, p);
      const onRing = ellipsePoint((p.i / 300) * Math.PI * 2 - Math.PI / 2, 9);
      pos = k2 > 0 ? swirl(onRing, clockPoint(p), k2, 1.1) : swirl(snow(p, T.gather + p.delay), onRing, k1);
      if (k1 <= 0) pos = snow(p, t);
      color = k1 > 0.5 ? GOLD : COLD;
      e = snowE + (0.2 - snowE) * k1 + 0.22 * k2;
      blur = snowBlur * (1 - k1);
      break;
    }
    case 'wagon': {
      const k1 = over(t, T.gather + 0.3, 2.0, p);
      const k2 = over(t, T.swap, 1.4, p);
      pos = k1 <= 0 ? snow(p, t) : swirl(snow(p, T.gather + 0.3 + p.delay), wagonOnRing(p), k1);
      if (k2 > 0) pos = swirl(wagonOnRing(p), wagonInTrain(p, t), k2, 0.9);
      color = k1 > 0.5 ? WARM : COLD;
      const litAt = T.firstWagon + p.k * T.wagonStep;
      const lit = t >= litAt ? 0.85 + 1.6 * Math.exp(-(t - litAt) * 5) : 0;
      // synchrones Aufblitzen: eine Welle läuft den Ring entlang
      const ripple = 1.6 * Math.exp(-(((t - T.flash - p.k * 0.018) / 0.09) ** 2));
      e = snowE + (0.14 - snowE) * k1 + lit + ripple;
      blur = snowBlur * (1 - k1);
      break;
    }
    case 'hand': {
      const k = over(t, T.swap + 0.6, 1.6, p);
      pos = k <= 0 ? snow(p, t) : swirl(snow(p, T.swap + 0.6 + p.delay), handPoint(p), k, 1.8);
      color = k > 0.5 ? GOLD : COLD;
      e = snowE + (0.55 - snowE) * k;
      blur = snowBlur * (1 - k);
      break;
    }
    case 'flake':
      pos = snow(p, t);
      color = COLD;
      e = snowE * 0.9;
      blur = snowBlur;
      break;
    default: { // Schnee → Schrift
      const k = over(t, T.title, 1.7, p);
      pos = k <= 0 ? snow(p, t) : swirl(snow(p, T.title + p.delay), [p.tx, p.ty], k, 1.2);
      color = k > 0.5 ? GOLD : COLD;
      const landed = T.title + p.delay + 1.7;
      const flash = t > landed ? 1.2 * Math.exp(-(t - landed) * 6) : 0;
      e = snowE + (0.34 - snowE) * k + flash;
      blur = snowBlur * (1 - k);
      if (k >= 1) pos = [p.tx + Math.sin(t * 3 + p.phase) * 0.25, p.ty]; // steht still, nur ein Hauch
    }
  }
  // Anfang: Schnee blendet ein; Ende: Ausgehen bis auf Glut
  const fadeIn = p.group === 'guide' ? 1 : smooth((t - 0.3) / 1.4);
  const out = 1 - 0.97 * smooth((t - T.out) / 1.4);
  return { x: pos[0], y: pos[1], color, e: e * breathe * p.sparkle * fadeIn * out, blur };
}

// ---------------------------------------------------------------- Lichtpuffer

const AW = 640, AH = 360, BW = 160, BH = 90;
let buffers = null;
const LUT = new Uint8ClampedArray(2048);
function setup() {
  if (buffers) return buffers;
  for (let i = 0; i < LUT.length; i++) LUT[i] = Math.round(255 * Math.pow(1 - Math.exp(-(i / 256)), 1 / 2.2));
  const make = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const image = ctx.createImageData(w, h);
    return { w, h, c, ctx, image, data: image.data, words: new Uint32Array(image.data.buffer) };
  };
  buffers = { a: make(AW, AH), b: make(BW, BH) };
  return buffers;
}

// bilinear in den Puffer spritzen: jeder Punkt wird für sich abgebildet (1 − e^−x, Tabelle) und dann
// aufaddiert (Uint8ClampedArray kappt bei 255) – so braucht es keinen Durchlauf über alle Bildpunkte.
function splat(buf, x, y, r, g, b, exposure) {
  const { w, h, data } = buf;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  if (x0 < 0 || y0 < 0 || x0 >= w - 1 || y0 >= h - 1) return;
  const fx = x - x0, fy = y - y0;
  const weights = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
  const idx = [(y0 * w + x0) * 4, (y0 * w + x0 + 1) * 4, ((y0 + 1) * w + x0) * 4, ((y0 + 1) * w + x0 + 1) * 4];
  for (let k = 0; k < 4; k++) {
    const q = weights[k] * exposure, i = idx[k];
    data[i] += LUT[Math.min(2047, (r * q) | 0)];
    data[i + 1] += LUT[Math.min(2047, (g * q) | 0)];
    data[i + 2] += LUT[Math.min(2047, (b * q) | 0)];
  }
}

// ---------------------------------------------------------------- Film

export function createCreditsFilm({ onWagon = () => {}, onFlash = () => {}, onClock = () => {}, onTitle = () => {}, onGather = () => {} } = {}) {
  const list = build();
  const { a, b } = setup();
  let t = 0;
  let wagons = 0;
  const fired = new Set();
  const once = (key, cond, fn) => {
    if (cond && !fired.has(key)) {
      fired.add(key);
      fn();
    }
  };
  return {
    get finished() { return t >= CREDITS_LENGTH; },
    update(dt) {
      t += dt;
      once('gather', t > T.gather, onGather);
      while (wagons < 24 && t >= T.firstWagon + wagons * T.wagonStep) onWagon(wagons++);
      once('flash', t > T.flash, onFlash);
      once('clock', t > T.swap + 2.2, onClock);
      once('title', t > T.title + 2.2, onTitle);
    },
    draw(ctx) {
      a.words.fill(0xff000000); // schwarz, deckend (alle Bildpunkte auf einmal)
      b.words.fill(0xff000000);
      for (const p of list) {
        const s = state(p, t);
        if (s.e < 0.004) continue;
        const [r, g, bl] = s.color;
        const sharp = s.e * (1 - s.blur);
        const soft = s.e * (0.16 + s.blur * 0.9);
        if (sharp > 0.002) splat(a, s.x / 2, s.y / 2, r * sharp, g * sharp, bl * sharp, 330);
        splat(b, s.x / 8, s.y / 8, r * soft, g * soft, bl * soft, 46);
      }
      a.ctx.putImageData(a.image, 0, 0);
      b.ctx.putImageData(b.image, 0, 0);
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      // Anfang: die Stube wird dunkel, nur die Kerze bleibt
      const room = 1 - smooth(t / 1.6);
      if (room > 0) {
        ctx.globalAlpha = room;
        drawFinal(ctx, { lit: true, time: t }); // mit Wanduhr und brennender Kerze
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(b.c, 0, 0, W, H);
      ctx.drawImage(a.c, 0, 0, W, H);
      ctx.restore();
    },
  };
}

// Vorab anlegen (Punkte, Schrift abtasten, Puffer), damit der Film ohne Hänger beginnt
export function prepareCreditsFilm() {
  build();
  setup();
}
