// Wagen 21: kurze Zwischensequenz, wenn der Heizer das Foto aus dem Spind holt – im Stil „Scratch Film“ aus
// Lemo-Opuscar (github.com/lemomo-ai/lemo-opuscar, styles/scratch-film/STYLE.md). Die Nadel-Linie, die Farbe
// und die Schraffur sind nach demo/js/base.js des Stils gebaut (MIT, Copyright (c) 2026 SecondFirst Pty Ltd,
// trading as LemoLab) und für das iPad vereinfacht.
//
// Die Erinnerung des Heizers ritzt sich in schwarze Emulsion: Schienen, die alte Lok, der Heizer mit Schaufel,
// ein junger Schaffner mit Mütze – ein Blitzlicht – und das Bild wird zum Foto. Keine Dienstnummer im Film
// (das Abzeichen am Ärmel bleibt leer): Die Nummer steht nur auf dem Foto selbst.
//
// Regeln aus dem Stil, hier übernommen:
// - Schwarz ist der Grund, Licht ist ein Schnitt: alles Helle ist eine geritzte Linie in einer Cremefarbe,
//   helle Flächen sind Schraffur, nie flächig gefüllt.
// - Die Linie kocht: 15 Zeichnungen pro Sekunde, jede mit neuem Zittern der Hand, mehrere fast parallele Striche.
// - Der Schnitt ist sichtbar: Linien entstehen hinter einem glühenden Punkt.
// - Eine Farbe, eine Sache: Orange ist Feuer/Glut (Feuerbüchse, Lampe), Rot nur das Halstuch des Heizers.
// - „Hatching is light“: Das Blitzlicht ist eine Schraffur über allem, die Figuren bleiben als Schatten ausgespart.
// - Übergänge im Medium: kein Weißblitz als Schnitt; am Ende verlöscht alles bis auf einen Glutpunkt.
// iPad: Gezeichnet wird nur bei jeder neuen Zeichnung (15/s) in eine vorbereitete Fläche; das fertige Bild
// kocht über vier einmal gezeichnete Fassungen; Halo = verkleinerte Kopie, hell darübergelegt (kein Weichzeichner).

export const FILM_LENGTH = 10.4;

// Zeitpunkte (Sekunden), an denen das Drehbuch Geräusche spielt
export const FILM_CUES = [
  { at: 0.35, sound: 'needle' },
  { at: 1.45, sound: 'needle' },
  { at: 2.9, sound: 'hiss' },
  { at: 3.4, sound: 'needle' },
  { at: 4.5, sound: 'needle' },
  { at: 6.55, sound: 'flash' },
];

const W = 1280, H = 720;
const CREAM = '#fff4dc', FIRE = '#ff8a1c', SCARF = '#ff3220', LAMP = '#ffc81c';
const FONT = '800 34px "Jost", "Futura", "Trebuchet MS", sans-serif';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);
const eo = (v) => 1 - (1 - clamp(v)) ** 3;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = rng(1);
const rr = (a, b) => a + (b - a) * R();

// ---------------------------------------------------------------- Die Zeichnung (Bildkoordinaten)
const circle = (cx, cy, r, ry = r, a0 = 0, a1 = Math.PI * 2, n = 28) => {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]);
  }
  return pts;
};
const shift = (pts, dx, dy, k = 1) => pts.map(([x, y]) => [dx + x * k, dy + y * k]);

const RAIL_Y = 560;
const RAILS = [
  { pts: [[-20, RAIL_Y], [1300, RAIL_Y + 4]], w: 4 },
  { pts: [[-20, RAIL_Y + 16], [1300, RAIL_Y + 22]], w: 2.5 },
];

const WHEELS = [[460, 512, 46], [580, 512, 46], [700, 512, 46], [830, 530, 28]];
const LOCO = [
  { pts: [[240, 490], [905, 490]], w: 3.4 }, // Umlaufblech
  { pts: [[392, 385], [862, 385]], w: 3.2 }, // Kessel oben
  { pts: [[392, 478], [862, 478]], w: 2.6 }, // Kessel unten
  { pts: circle(862, 432, 22, 48, -Math.PI / 2, Math.PI / 2, 16), w: 3 }, // Rauchkammer vorn
  { pts: [[800, 385], [806, 332], [792, 312], [848, 312], [834, 332], [840, 385]], w: 3.2 }, // Schornstein
  { pts: circle(640, 385, 30, 30, Math.PI, Math.PI * 2, 14), w: 2.8 }, // Dom
  { pts: [[250, 490], [250, 300], [236, 296], [410, 288], [400, 300], [392, 490]], w: 3.4 }, // Führerhaus
  { pts: [[276, 332], [362, 330], [364, 398], [278, 400], [276, 332]], w: 2.2 }, // Fenster
  ...WHEELS.map(([x, y, r]) => ({ pts: circle(x, y, r, r), w: r > 40 ? 3 : 2.4 })),
  ...WHEELS.slice(0, 3).flatMap(([x, y, r]) => [0, 1, 2].map((k) => ({ pts: [[x + Math.cos(k * 1.05) * r * 0.9, y + Math.sin(k * 1.05) * r * 0.9], [x - Math.cos(k * 1.05) * r * 0.9, y - Math.sin(k * 1.05) * r * 0.9]], w: 1.4 }))),
  { pts: [[452, 528], [708, 528]], w: 3 }, // Kuppelstange
  { pts: [[905, 492], [948, 556], [872, 556]], w: 2.6 }, // Schienenräumer
  { pts: circle(884, 404, 11, 11), w: 2 }, // Lampe
];

// Figuren: Umriss (für die Aussparung) + Linien; Füße auf y = 0, nach oben negativ
const HEIZER_BODY = [[-20, -190], [-56, -176], [-64, -110], [-52, -104], [-46, -60], [-42, 0], [-12, 0], [-8, -66], [8, -66], [12, 0], [42, 0], [46, -60], [52, -104], [64, -110], [56, -176], [20, -190]];
const HEIZER = {
  x: 520, y: 652, k: 1.05,
  body: HEIZER_BODY,
  head: [0, -218, 27, 30],
  lines: [
    { pts: [...HEIZER_BODY, HEIZER_BODY[0]], w: 3 },
    { pts: circle(0, -218, 27, 30), w: 3 },
    { pts: [[-16, -204], [-6, -208], [0, -205], [6, -208], [16, -204]], w: 3.4 }, // Schnurrbart
    { pts: [[-9, -224], [-7, -222]], w: 3 }, { pts: [[9, -224], [7, -222]], w: 3 }, // Augen
    { pts: [[-30, -186], [-22, -60]], w: 1.8 }, { pts: [[30, -186], [22, -60]], w: 1.8 }, // Hosenträger
    { pts: [[-92, -176], [-92, -28]], w: 3.2 }, // Schaufelstiel
    { pts: [[-104, -176], [-80, -176]], w: 2.6 }, // Griff
    { pts: [[-106, -28], [-78, -28], [-80, 8], [-104, 8], [-106, -28]], w: 2.6 }, // Schaufelblatt
    { pts: [[-60, -112], [-88, -120]], w: 2.4 }, // Hand am Stiel
    { pts: [[54, -172], [86, -182], [112, -176]], w: 2.8 }, // Arm um die Schulter des jungen Schaffners
  ],
  scarf: [[-20, -190], [20, -190], [0, -166]],
};
const CONDUCTOR_BODY = [[-14, -186], [-40, -174], [-46, -100], [-36, -98], [-32, -60], [-28, 0], [-6, 0], [-4, -62], [4, -62], [6, 0], [28, 0], [32, -60], [36, -98], [46, -100], [40, -174], [14, -186]];
const CONDUCTOR = {
  x: 676, y: 652, k: 1.0,
  body: CONDUCTOR_BODY,
  head: [0, -210, 22, 25],
  lines: [
    { pts: [...CONDUCTOR_BODY, CONDUCTOR_BODY[0]], w: 2.8 },
    { pts: circle(0, -210, 22, 25), w: 2.8 },
    { pts: [[-24, -222], [-22, -246], [22, -246], [24, -222], [-24, -222]], w: 2.8 }, // Mütze
    { pts: [[24, -222], [40, -217]], w: 3.2 }, // Schirm
    { pts: [[-6, -214], [-4, -212]], w: 2.6 }, { pts: [[8, -214], [10, -212]], w: 2.6 },
    { pts: [[-7, -199], [0, -196], [8, -199]], w: 1.8 }, // Lächeln
    ...[-168, -148, -128, -108].map((y) => ({ pts: circle(0, y, 3, 3, 0, Math.PI * 2, 6), w: 1.6 })), // Knöpfe
    { pts: [[-46, -158], [-32, -160], [-31, -146], [-45, -144], [-46, -158]], w: 1.8 }, // Abzeichen am Ärmel (leer)
  ],
};

// ---------------------------------------------------------------- Werkzeuge des Stils (nach base.js)
let G = null;

function spline(P, step) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  out.push(P[P.length - 1]);
  return out;
}

// Nadel-Linie: 2–3 fast parallele Striche mit Zittern, ungleich breit, kleine Aussetzer, Überschwinger am Ende.
// Für das iPad: je ~6 Stücke ein Strich (statt einer pro Stück).
function scratch(P, w = 3, col = CREAM, alpha = 1) {
  if (P.length < 2) return;
  const pts = spline(P, 5);
  const jit = clamp(w * 0.7, 0.4, 4);
  const passes = w > 1.6 ? 3 : 2;
  G.strokeStyle = col;
  G.lineCap = 'round';
  G.lineJoin = 'round';
  for (let pass = 0; pass < passes; pass++) {
    const off = (pass === 0 ? 0 : rr(-1, 1)) * jit, drift = rr(-1, 1) * jit * 0.6, ph = R() * 100;
    G.globalAlpha = alpha * (pass === 0 ? 0.95 : 0.45 + R() * 0.4);
    for (let i = 1; i < pts.length; i += 6) {
      if (R() < 0.04) continue; // Aussetzer
      G.lineWidth = Math.max(0.6, w * (pass === 0 ? 1 : 0.45) * (0.6 + R() * 0.7));
      G.beginPath();
      for (let j = i - 1; j <= Math.min(pts.length - 1, i + 5); j++) {
        const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const o = off + drift * Math.sin((j / pts.length) * 6 + ph) + (R() - 0.5) * jit * 0.35;
        const x = pts[j][0] - (dy / l) * o, y = pts[j][1] + (dx / l) * o;
        if (j === i - 1) G.moveTo(x, y);
        else G.lineTo(x, y);
      }
      G.stroke();
    }
  }
  if (R() < 0.5 && pts.length > 6) {
    const e = pts[pts.length - 1], d = pts[pts.length - 6];
    const dx = e[0] - d[0], dy = e[1] - d[1], l = Math.hypot(dx, dy) || 1, k = rr(4, 12);
    G.globalAlpha = 0.7 * alpha;
    G.lineWidth = Math.max(0.6, w * 0.3);
    G.beginPath();
    G.moveTo(e[0], e[1]);
    G.lineTo(e[0] + (dx / l) * k, e[1] + (dy / l) * k);
    G.stroke();
  }
  G.globalAlpha = 1;
}

// Schraffur: hin und her über die Fläche, über den Rand hinaus (Farbe oder Licht)
function hatch(poly, col, { gap = 8, alpha = 0.6, angle = rr(-0.6, 0.6), lw = [1.2, 3.2], strands = 2 } = {}) {
  let cx = 0, cy = 0;
  poly.forEach(([x, y]) => { cx += x; cy += y; });
  cx /= poly.length;
  cy /= poly.length;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const proj = poly.map(([x, y]) => [(x - cx) * ca + (y - cy) * sa, -(x - cx) * sa + (y - cy) * ca]);
  let lo = Infinity, hi = -Infinity;
  proj.forEach(([, d]) => { lo = Math.min(lo, d); hi = Math.max(hi, d); });
  const spanAt = (d) => {
    let a = Infinity, b = -Infinity, c = 0;
    for (let i = 0; i < proj.length; i++) {
      const p = proj[i], q = proj[(i + 1) % proj.length];
      if ((p[1] - d) * (q[1] - d) <= 0 && p[1] !== q[1]) {
        const x = p[0] + ((d - p[1]) / (q[1] - p[1])) * (q[0] - p[0]);
        a = Math.min(a, x);
        b = Math.max(b, x);
        c++;
      }
    }
    return c < 2 ? null : [a, b];
  };
  const over = Math.min(12, gap * 1.5);
  const zig = [];
  let flip = 0;
  for (let d = lo + gap * R(); d < hi; d += gap * rr(0.6, 1.4)) {
    const s = spanAt(d);
    if (!s) continue;
    const t0 = s[0] - rr(0, over), t1 = s[1] + rr(0, over);
    const ends = flip ? [t1, t0] : [t0, t1];
    for (const t of ends) zig.push([cx + t * ca - d * sa, cy + t * sa + d * ca]);
    flip ^= 1;
  }
  G.strokeStyle = col;
  G.lineJoin = 'round';
  for (let s = 0; s < strands; s++) {
    const o = rr(-2, 2);
    G.lineWidth = rr(lw[0], lw[1]);
    G.globalAlpha = alpha * rr(0.45, 0.9);
    G.beginPath();
    zig.forEach(([x, y], i) => (i ? G.lineTo(x + o, y - o) : G.moveTo(x + o, y - o)));
    G.stroke();
  }
  G.globalAlpha = 1;
}

// Glühender Punkt der Nadel, mit Spänen
function hotPoint(x, y, size = 1) {
  glowAt(x, y, 34 * size, '255, 214, 150', 0.55);
  G.fillStyle = '#fff';
  G.beginPath();
  G.arc(x, y, 3.2 * size, 0, Math.PI * 2);
  G.fill();
  G.fillStyle = CREAM;
  for (let i = 0; i < 4; i++) {
    const a = rr(0, Math.PI * 2), d = rr(6, 18);
    G.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.6, 1.6);
  }
}
function glowAt(x, y, r, rgb, a) {
  const g = G.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${a})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  G.fillStyle = g;
  G.fillRect(x - r, y - r, r * 2, r * 2);
}

// Eine Gruppe von Linien, die zwischen t0 und t1 hinter dem glühenden Punkt entsteht. Gibt die Spitze zurück.
function cutIn(list, p, { dx = 0, dy = 0, k = 1 } = {}) {
  const lines = list.map((l) => ({ ...l, pts: shift(l.pts, dx, dy, k) }));
  const lengths = lines.map((l) => l.pts.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - l.pts[i][0], q[1] - l.pts[i][1]), 0));
  const total = lengths.reduce((a, b) => a + b, 0);
  let left = total * p, tip = null;
  lines.forEach((l, i) => {
    if (left <= 0) return;
    if (left >= lengths[i]) {
      scratch(l.pts, l.w * k);
      left -= lengths[i];
      return;
    }
    // nur ein Stück dieser Linie
    const part = [l.pts[0]];
    let rest = left;
    for (let j = 1; j < l.pts.length && rest > 0; j++) {
      const a = l.pts[j - 1], b = l.pts[j], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (rest >= d) part.push(b);
      else part.push([a[0] + ((b[0] - a[0]) * rest) / d, a[1] + ((b[1] - a[1]) * rest) / d]);
      rest -= d;
    }
    scratch(part, l.w * k);
    tip = part[part.length - 1];
    left = 0;
  });
  return tip;
}

const figurePoly = (f) => [...shift(f.body, f.x, f.y, f.k)];
const headOf = (f) => ({ x: f.x + f.head[0] * f.k, y: f.y + f.head[1] * f.k, r: f.head[2] * f.k, ry: f.head[3] * f.k });

// Figur: schwarz ausgespart (verdeckt die Lok), dann geritzt
function figure(f, p) {
  if (p <= 0) return null;
  G.fillStyle = '#050403';
  G.globalAlpha = clamp(p * 3);
  G.beginPath();
  figurePoly(f).forEach(([x, y], i) => (i ? G.lineTo(x, y) : G.moveTo(x, y)));
  G.closePath();
  const h = headOf(f);
  G.moveTo(h.x + h.r, h.y);
  G.ellipse(h.x, h.y, h.r, h.ry, 0, 0, Math.PI * 2);
  G.fill('nonzero');
  G.globalAlpha = 1;
  return cutIn(f.lines, p, { dx: f.x, dy: f.y, k: f.k });
}

// ---------------------------------------------------------------- Flächen (einmal vorbereitet)
let plates = null; // vier Emulsions-Platten
let paper = null; // Zeichenfläche der aktuellen Zeichnung
let halo = null, haloBig = null;
let still = []; // vier Fassungen des fertigen Bilds (kocht über sie)
let subtitle = null;
let lastStep = -1;

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function prepareFilm() {
  if (plates) return;
  plates = [0, 1, 2, 3].map((k) => {
    const c = canvas(W / 2, H / 2);
    const g = c.getContext('2d');
    R = rng(500 + k);
    g.fillStyle = '#050403';
    g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 26; i++) {
      const x = rr(0, c.width), y = rr(0, c.height), r = rr(30, 140);
      const warm = R() < 0.65;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, warm ? 'rgba(60, 34, 18, 0.22)' : 'rgba(18, 28, 46, 0.2)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Ecken dunkler
    const v = g.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.35, c.width / 2, c.height / 2, c.width * 0.62);
    v.addColorStop(0, 'rgba(0, 0, 0, 0)');
    v.addColorStop(1, 'rgba(0, 0, 0, 0.75)');
    g.fillStyle = v;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  });
  paper = canvas(W, H);
  halo = canvas(W / 8, H / 8);
  haloBig = canvas(W / 4, H / 4);
  // Untertitel: einmal als geritzte Schrift (mit feinen Aussetzern), wird links nach rechts freigelegt
  subtitle = canvas(620, 60);
  const s = subtitle.getContext('2d');
  s.font = FONT;
  s.fillStyle = CREAM;
  s.textBaseline = 'middle';
  s.fillText('Damals. Vor der alten Lok.', 4, 32);
  s.globalCompositeOperation = 'destination-out';
  R = rng(77);
  for (let i = 0; i < 40; i++) s.fillRect(rr(0, 620), rr(10, 54), rr(4, 12), 1.2);
  still = [];
  lastStep = -1;
  warmUp();
}

// Blitz-Schraffur, einmal je Fassung gezeichnet (Bildschirm bei Kamera-Zoom FLASH_ZOOM)
const FLASH_ZOOM = 1.06;
let flashLayers = [];
function flashLayer(k) {
  if (flashLayers[k]) return flashLayers[k];
  const c = canvas(W, H);
  const g = c.getContext('2d');
  const before = G;
  G = g;
  R = rng(900 + k);
  g.translate(640, 400);
  g.scale(FLASH_ZOOM, FLASH_ZOOM);
  g.translate(-600, -470);
  g.beginPath();
  g.rect(-400, -300, 2100, 1400);
  for (const f of [HEIZER, CONDUCTOR]) {
    figurePoly(f).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    const h = headOf(f);
    g.moveTo(h.x + h.r, h.y);
    g.ellipse(h.x, h.y, h.r, h.ry, 0, 0, Math.PI * 2);
  }
  g.clip('evenodd');
  for (let i = 0; i < 3; i++) hatch([[-60, -40], [1260, -40], [1260, 900], [-60, 900]], CREAM, { gap: 7 - i, alpha: 0.55, angle: -0.5 + i * 0.35, lw: [1, 2.6] });
  G = before;
  flashLayers[k] = c;
  return c;
}

// Die fertige Zeichnung in vier Fassungen (die Linie kocht weiter, ohne jedes Mal neu zu zeichnen)
function stillLayer(k) {
  if (still[k]) return still[k];
  const c = canvas(W, H);
  const before = G;
  G = c.getContext('2d');
  R = rng(k * 131 + 11);
  drawScene(STILL_FROM + 0.4);
  G = before;
  still[k] = c;
  return c;
}

// Was der Film später braucht, nach und nach im Hintergrund vorbereiten (kein Hänger mitten im Film)
let warming = false;
function warmUp() {
  if (warming) return;
  warming = true;
  const jobs = [...[0, 1, 2, 3].map((k) => () => stillLayer(k)), ...[0, 1, 2].map((k) => () => flashLayer(k))];
  const next = () => {
    const job = jobs.shift();
    if (!job) return;
    job();
    setTimeout(next, 120);
  };
  setTimeout(next, 300);
}

// ---------------------------------------------------------------- Ein Bild zur Zeit t (Sekunden)
const STILL_FROM = 5.7; // ab hier steht die Zeichnung, sie kocht nur noch

function drawScene(t) {
  // 1) Schienen
  const rails = eo(span(t, 0.4, 1.4));
  const railTip = cutIn(RAILS.map((r) => ({ ...r, pts: [r.pts[0], [r.pts[0][0] + (r.pts[1][0] - r.pts[0][0]) * rails, r.pts[0][1] + (r.pts[1][1] - r.pts[0][1]) * rails]] })), rails > 0 ? 1 : 0);
  for (let x = 30; x < 1280 * rails; x += 46) scratch([[x, RAIL_Y + 26], [x + 22, RAIL_Y + 30]], 1.4, CREAM, 0.7); // Schwellen
  // 2) Lok
  const loco = span(t, 1.4, 3.4);
  const locoTip = cutIn(LOCO, loco);
  // Glut im Führerhaus und Lampe – die einzige Farbe neben dem Halstuch
  const fire = span(t, 2.8, 3.3);
  if (fire > 0) {
    hatch([[262, 440], [382, 438], [384, 482], [260, 484]], FIRE, { gap: 6, alpha: 0.75 * fire, angle: 0.4 });
    glowAt(322, 462, 70, '255, 138, 28', 0.25 * fire);
    hatch(shift(circle(0, 0, 9, 9, 0, Math.PI * 2, 8), 884, 404), LAMP, { gap: 4, alpha: 0.8 * fire, angle: -0.3 });
    glowAt(884, 404, 40, '255, 200, 28', 0.3 * fire);
  }
  // Dampf aus dem Schornstein: Schraffur-Wolken, die aufsteigen
  const steam = span(t, 2.9, 3.6);
  if (steam > 0) {
    for (let i = 0; i < 3; i++) {
      const age = ((t - 2.9) * 0.35 + i / 3) % 1;
      const cx = 820 - age * 160, cy = 300 - age * 150, r = 18 + age * 46;
      hatch(circle(cx, cy, r, r * 0.7, 0, Math.PI * 2, 10), CREAM, { gap: 9, alpha: 0.5 * steam * (1 - age), lw: [1, 2.2], strands: 1 });
    }
  }
  // 3) Figuren
  const heizerTip = figure(HEIZER, span(t, 3.4, 4.6));
  const condTip = figure(CONDUCTOR, span(t, 4.5, 5.6));
  if (t >= 4.0) hatch(shift(HEIZER.scarf, HEIZER.x, HEIZER.y, HEIZER.k), SCARF, { gap: 4, alpha: 0.85 * span(t, 4.0, 4.3), angle: 0.8 });
  return heizerTip ?? condTip ?? locoTip ?? railTip;
}

// Die Zeichnung zur Zeit t in die Fläche „paper“
function render(t, step) {
  const g = paper.getContext('2d');
  G = g;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.drawImage(plates[step % 4], 0, 0, W, H);

  // Kamera: langsam näher; nach dem Blitz zieht sich das Bild zum Foto zusammen
  const push = 1 + 0.06 * ease(span(t, 0, 6.5));
  const shrink = ease(span(t, 7.4, 8.8));
  const zoom = push + (0.6 - push) * shrink;
  const fade = 1 - ease(span(t, 9.0, 9.8));
  g.save();
  g.translate(640, 400);
  g.scale(zoom, zoom);
  g.translate(-600, -470);
  g.globalAlpha = 1;

  // Szene: während sie entsteht live, danach eine der vier fertigen Fassungen (die Linie kocht weiter);
  // sobald der Fotorand kommt, bleibt sie in ihm
  const frame = span(t, 7.6, 8.8);
  if (frame > 0) {
    g.save();
    g.beginPath();
    g.rect(40, 70, 1120, 790);
    g.clip();
  }
  let tip = null;
  if (t < STILL_FROM) {
    R = rng(step * 31 + 7);
    tip = drawScene(t);
  } else {
    const k = step % 4;
    stillLayer(k);
    G = g;
    g.globalAlpha = fade;
    g.drawImage(still[k], 0, 0);
    g.globalAlpha = 1;
  }
  if (frame > 0) g.restore();
  R = rng(step * 17 + 3);

  // Blitzlicht: Schraffur über allem, die Figuren bleiben als Schatten ausgespart (vorbereitete Fassungen)
  const flash = span(t, 6.55, 6.75) * (1 - span(t, 6.9, 8.4));
  if (flash > 0.02) {
    const layer = flashLayer(step % 3);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.translate(640, 400);
    g.scale(zoom / FLASH_ZOOM, zoom / FLASH_ZOOM);
    g.translate(-640, -400);
    g.globalAlpha = Math.min(1, flash * 1.15);
    g.drawImage(layer, 0, 0);
    g.restore();
    g.globalAlpha = 1;
    G = g;
    // die Blitzpfanne oben links
    hotPoint(120, 150, 1 + flash);
  }

  // Fotorand: ritzt sich um das Bild, während es kleiner wird, und verlöscht mit ihm
  if (frame > 0) {
    G = g;
    const border = [[40, 70], [1160, 70], [1160, 860], [40, 860], [40, 70]];
    if (frame < 1) cutIn([{ pts: border, w: 4 / zoom }], eo(frame));
    else scratch(border, 4 / zoom, CREAM, fade);
    for (const [x, y] of border.slice(0, 4)) scratch([[x - 14, y], [x + 14, y]], 2 / zoom, CREAM, 0.6 * frame * fade);
  }
  g.restore();

  // Am Ende verlöscht alles – bis auf die Glut der Feuerbüchse
  if (t > 9.0) {
    const ember = 1 - span(t, 9.8, 10.4);
    const ex = 640 + (322 - 600) * zoom, ey = 400 + (462 - 470) * zoom;
    glowAt(ex, ey, 40, '255, 138, 28', 0.6 * ember);
    g.fillStyle = FIRE;
    g.globalAlpha = ember;
    g.beginPath();
    g.arc(ex, ey, 3, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }

  // Glühender Punkt der Nadel (ohne Kamera: tip ist schon in Bildkoordinaten der Szene)
  const screen = ([x, y]) => [640 + (x - 600) * zoom, 400 + (y - 470) * zoom];
  if (tip && t < STILL_FROM) hotPoint(...screen(tip));
  if (t < 0.4) hotPoint(...screen([20, RAIL_Y]), clamp(t / 0.3));

  // Untertitel unten links, links nach rechts geritzt
  const sub = span(t, 5.6, 6.2), subOut = 1 - span(t, 8.4, 9.0);
  if (sub > 0 && subOut > 0) {
    g.save();
    g.beginPath();
    g.rect(70, 640, 620 * Math.min(1, sub * 1.2), 70);
    g.clip();
    g.globalAlpha = subOut;
    g.drawImage(subtitle, 70 + (R() - 0.5) * 0.8, 648);
    g.restore();
  }

  // Staub und kleine Kringel
  g.fillStyle = CREAM;
  for (let i = 0; i < 7; i++) {
    g.globalAlpha = rr(0.2, 0.6);
    g.fillRect(rr(0, W), rr(0, H), rr(1, 3), rr(1, 3));
  }
  g.globalAlpha = 1;

  // Halo: verkleinerte Kopie, hell darübergelegt
  const h1 = halo.getContext('2d'), h2 = haloBig.getContext('2d');
  h1.clearRect(0, 0, halo.width, halo.height);
  h1.drawImage(paper, 0, 0, halo.width, halo.height);
  h2.clearRect(0, 0, haloBig.width, haloBig.height);
  h2.drawImage(paper, 0, 0, haloBig.width, haloBig.height);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.35;
  g.drawImage(haloBig, 0, 0, W, H);
  g.globalAlpha = 0.45;
  g.drawImage(halo, 0, 0, W, H);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

export function drawFilm(ctx, t) {
  prepareFilm();
  const step = Math.floor(t * 15); // auf Zweien: 15 Zeichnungen pro Sekunde
  if (step !== lastStep) {
    render(t, step);
    lastStep = step;
  }
  // jede Zeichnung etwas anders hell, das Bild wackelt um ein Pixel
  const flicker = 0.9 + 0.1 * ((step * 7919) % 13) / 13;
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = clamp(t / 0.25) * flicker;
  ctx.drawImage(paper, ((step * 31) % 3) - 1, ((step * 17) % 3) - 1);
  ctx.restore();
}

// Neu anfangen (falls der Film noch einmal läuft)
export function resetFilm() {
  lastStep = -1;
}
