// Wagen 16: Der Funkspruch jener Nacht als kurzer Film – im Stil „Paper-cut Lightbox“ aus Lemo-Opuscar
// (github.com/lemomo-ai/lemo-opuscar, styles/paper-lantern/STYLE.md). Läuft, während die Stimme des
// Schaffners durch die Kopfhörer kommt und Joseph versteht, was sie bedeutet.
//
// Regeln aus dem Stil, hier übernommen:
// - Alles ist Papier in einem flachen Kasten: flache Schichten, je eine Farbe, Fasern, oben ein warmer
//   Lichtrand, unten ein dunkler Saum, und jede Schicht wirft einen weichen Schatten auf die dahinter.
// - Hinten hell und kühl, vorn fast schwarz (die Werteleiter IST die Tiefe). Eine Temperatur: kalte Nacht.
// - Licht ist warm (Bernstein) und das einzige Gesättigte – plus EIN Akzent: das rote Licht des Turms.
// - Bewegung wie Papier am Stab: Schichten gleiten, ein Arm dreht sich am Gelenk, Licht geht an.
//   Kein Verformen. Kamera: kurze Fahrten, Parallaxe nach Tiefe, leichtes Handzittern.
// - „Darkness and one hole“: Anfang mit einem roten Lichtpunkt, der sich zum Turmlicht weitet; dann geht
//   die Lampe an – Himmel, Schicht für Schicht, dann die Fenster. „Two windows, one light“: Bahnhofsfenster
//   und Zugfenster teilen dasselbe Licht, der Funk zieht als Lichtbogen vom Turm hinüber.
// - Ende: „Die Lampe geht aus“ – alles wird zugleich dunkel, nur das rote Turmlicht bleibt kurz.
// Bewusst NICHT aus der Demo des Stils (ein Nachtzug): keine Fenster, die Wagen für Wagen angehen oder
// ausgehen, kein Tunnel, keine Namensschilder. Keine Uhrzeit im Bild (der Türcode 2341 bleibt ein Rätsel).
// Eigener Code (kein Code aus dem Repo übernommen), nur Canvas 2D: Schichten werden einmal gebacken,
// pro Bild nur kopiert; Schein = vorbereitetes Bildchen, keine Filter oder Weichzeichner pro Bild (iPad).
//
// Ablauf folgt den Sätzen: film.stage(n) beim n-ten Satz (0–3), film.end() nach dem letzten.
//   0  Bahnhof im Schnee, der Schaffner allein am Funkgerät, der Funk geht über den Turm hinaus
//   1  die Kamera fährt an sein Fenster heran
//   2  Fahrt nach rechts: der Zug, alle Fenster warm (die Feier), nur der Funkraum ist dunkel
//   3  heran an das Fenster der Feier, in dem einer mit Schaffnermütze das Glas hebt

const W = 1280;
const H = 720;
const AMBER = '255, 184, 98';
const RED = '255, 70, 52';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const span = (t, a, b) => smooth((t - a) / (b - a));

// ---------------------------------------------------------------- Welt
// Weltkoordinaten = Spielbild bei Kamera 0. Jede Schicht hat eine Tiefe p (0 = ganz hinten, 1 = vorn):
// Kamerafahrt und Heranfahren bewegen nahe Schichten stärker.
const GROUND = 520;        // Bahnsteig- und Gleishöhe in der Zugschicht
const TOWER = { x: 860, top: 160 }; // top = Plattform; das rote Licht sitzt auf dem Stab darüber
const STATION_WINDOW = { x: 262, y: 404, w: 118, h: 92 };
const TRAIN_X = 1230;

// Zugwagen: Fenster [x, y, w, h], was darin ist
const CARS = [
  { x: TRAIN_X, w: 190, kind: 'loco' },
  { x: TRAIN_X + 198, w: 196, kind: 'radio' },
  { x: TRAIN_X + 402, w: 300, kind: 'party' },
  { x: TRAIN_X + 710, w: 250, kind: 'guests' },
];

// Kameraeinstellungen je Abschnitt: was in der Zugschicht (p = 0,75) in der Bildmitte steht, und zoom
const STAGE_P = 0.75;
const aim = (x, y, zoom) => ({ x: 640 + (x - 640) / STAGE_P, y: 360 + (y - 360) / STAGE_P, zoom });
const SHOTS = [
  aim(560, 370, 1.0),     // Bahnhof, Turm, Funk
  aim(262, 410, 1.45),    // an das Fenster des Schaffners heran
  aim(1590, 390, 1.0),    // der Zug
  aim(1775, 440, 1.5),   // das Fenster der Feier
];

// ---------------------------------------------------------------- Papier backen

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

// Pseudozufall mit Startwert (jede Schicht sieht jedes Mal gleich aus)
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(clamp(v * k, 0, 255));
  return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

// Eine Papierschicht: shape(c) malt den Umriss (beliebige Farbe, Löcher mit destination-out).
// Ergebnis: { lit, dark } – beleuchtet und unbeleuchtet, beide mit Rand, Saum, Fasern und Schatten.
function paperLayer(w, h, color, shape, { seed = 1, rim = 0.55, translucent = 0, shadow = 0.4 } = {}) {
  const mask = canvas(w, h);
  const m = mask.getContext('2d');
  m.fillStyle = '#000';
  shape(m);

  const tinted = (fill) => {
    const t = canvas(w, h);
    const c = t.getContext('2d');
    c.drawImage(mask, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = fill;
    c.fillRect(0, 0, w, h);
    return t;
  };

  const bake = (lit) => {
    const out = canvas(w, h);
    const c = out.getContext('2d');
    // Schatten auf die Schicht dahinter (weich, einmal beim Backen)
    if (shadow > 0) {
      c.save();
      c.shadowColor = `rgba(2, 4, 14, ${shadow * (lit ? 1 : 0.5)})`;
      c.shadowBlur = 14;
      c.shadowOffsetX = 7;
      c.shadowOffsetY = 9;
      c.drawImage(tinted('#000'), 0, 0);
      c.restore();
      c.globalCompositeOperation = 'destination-out';
      c.drawImage(mask, 0, 0);
      c.globalCompositeOperation = 'source-over';
    }
    // warmer Lichtrand oben
    if (lit && rim > 0) {
      c.globalAlpha = rim;
      c.drawImage(tinted(`rgb(${AMBER})`), 0, -2);
      c.globalAlpha = 1;
    }
    c.drawImage(tinted(lit ? color : shade(color, 0.22)), 0, 0);
    // Fasern und Pulpe (nur auf dem Papier)
    const r = rng(seed);
    c.save();
    c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < (w * h) / 900; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.06)';
      c.fillRect(r() * w, r() * h, 1 + r() * 7, 1);
    }
    // durchscheinendes Licht: wolkige, warme Flecken (nur hintere Schichten)
    if (lit && translucent > 0) {
      for (let i = 0; i < (w * h) / 26000; i++) {
        const x = r() * w, y = r() * h, rad = 30 + r() * 90;
        const g = c.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, `rgba(${AMBER}, ${translucent * (0.4 + r() * 0.6)})`);
        g.addColorStop(1, `rgba(${AMBER}, 0)`);
        c.fillStyle = g;
        c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }
    c.restore();
    // dunkler Saum unten: Papier, unter dem 3 px tiefer kein Papier mehr ist
    const band = tinted('rgba(0, 0, 0, 0.45)');
    const b = band.getContext('2d');
    b.globalCompositeOperation = 'destination-out';
    b.drawImage(mask, 0, -3);
    c.drawImage(band, 0, 0);
    return out;
  };
  return { lit: bake(true), dark: bake(false), w, h };
}

// ---------------------------------------------------------------- Formen

function hills(c, w, base, amp, seed, step = 60) {
  const r = rng(seed);
  c.beginPath();
  c.moveTo(0, c.canvas.height);
  for (let x = 0; x <= w + step; x += step) c.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin(x * 0.004 + seed)) - r() * amp * 0.35);
  c.lineTo(w, c.canvas.height);
  c.closePath();
  c.fill();
}

function fir(c, x, y, h) {
  const w = h * 0.42;
  c.beginPath();
  c.moveTo(x, y - h);
  for (let i = 0; i < 4; i++) {
    const yy = y - h + (h * (i + 1)) / 4;
    const ww = (w * (i + 1.4)) / 5.4;
    c.lineTo(x + ww, yy);
    c.lineTo(x + ww * 0.45, yy);
  }
  c.lineTo(x + w * 0.12, y);
  c.lineTo(x - w * 0.12, y);
  for (let i = 3; i >= 0; i--) {
    const yy = y - h + (h * (i + 1)) / 4;
    const ww = (w * (i + 1.4)) / 5.4;
    c.lineTo(x - ww * 0.45, yy);
    c.lineTo(x - ww, yy);
  }
  c.closePath();
  c.fill();
}

function rect(c, x, y, w, h) {
  c.fillRect(x, y, w, h);
}

function hole(c, x, y, w, h) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillRect(x, y, w, h);
  c.restore();
}

// Kopf + Rumpf eines Scherenschnitt-Menschen (Fuß bei x/y), mit oder ohne Schirmmütze, Arm mit Glas
function person(c, x, y, s, { cap = false, glass = 0, hat = false } = {}) {
  c.beginPath();
  c.ellipse(x, y - 52 * s, 9 * s, 10 * s, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(x - 15 * s, y);
  c.quadraticCurveTo(x - 17 * s, y - 36 * s, x - 6 * s, y - 40 * s);
  c.lineTo(x + 6 * s, y - 40 * s);
  c.quadraticCurveTo(x + 17 * s, y - 36 * s, x + 15 * s, y);
  c.closePath();
  c.fill();
  if (cap) {
    rect(c, x - 10 * s, y - 66 * s, 20 * s, 7 * s);
    c.beginPath();
    c.moveTo(x - 4 * s, y - 59 * s);
    c.lineTo(x + 16 * s, y - 58 * s);
    c.lineTo(x + 4 * s, y - 62 * s);
    c.fill();
  }
  if (hat) {
    c.beginPath();
    c.ellipse(x, y - 60 * s, 8 * s, 4 * s, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (glass) {
    // erhobener Arm mit Glas (glass = 1 rechts, −1 links)
    c.save();
    c.translate(x + glass * 8 * s, y - 36 * s);
    c.rotate(glass * -0.9);
    rect(c, -2.5 * s, -24 * s, 5 * s, 24 * s);
    c.beginPath();
    c.moveTo(-5 * s, -36 * s);
    c.lineTo(5 * s, -36 * s);
    c.lineTo(1 * s, -27 * s);
    c.lineTo(1 * s, -24 * s);
    c.lineTo(-1 * s, -24 * s);
    c.lineTo(-1 * s, -27 * s);
    c.closePath();
    c.fill();
    c.restore();
  }
}

// ---------------------------------------------------------------- Schichten

let layers = null;
let glowSprite = null;

function makeGlow() {
  const c = canvas(128, 128);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.25, 'rgba(255, 255, 255, 0.45)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return c;
}

// Schein in einer Farbe: das weiße Bildchen einmal je Farbe eingefärbt
const tintedGlows = {};
function glowOf(rgbText) {
  if (tintedGlows[rgbText]) return tintedGlows[rgbText];
  glowSprite ??= makeGlow();
  const c = canvas(128, 128);
  const g = c.getContext('2d');
  g.drawImage(glowSprite, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = `rgb(${rgbText})`;
  g.fillRect(0, 0, 128, 128);
  tintedGlows[rgbText] = c;
  return c;
}

function prepare() {
  if (layers) return layers;
  const L = {};

  // Himmel: hinten, hell und kühl, warmes Licht scheint durch die Pulpe, Sterne als feine Löcher
  {
    const w = 1700, h = 560;
    const sky = canvas(w, h);
    const c = sky.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a1330');
    g.addColorStop(1, '#22356a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const r = rng(16);
    for (let i = 0; i < 46; i++) {
      const x = 40 + r() * (w - 80), y = 20 + r() * 300;
      const g2 = c.createRadialGradient(x, y, 0, x, y, 70 + r() * 110);
      g2.addColorStop(0, `rgba(${AMBER}, ${0.035 + r() * 0.05})`);
      g2.addColorStop(1, `rgba(${AMBER}, 0)`);
      c.fillStyle = g2;
      c.fillRect(x - 200, y - 200, 400, 400);
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(255, 236, 200, ${0.35 + r() * 0.5})`;
      const s = r() < 0.15 ? 2 : 1.2;
      c.fillRect(r() * w, r() * 330, s, s);
    }
    // die Lampe hinter dem Papier: warmer Schein oben in der Mitte (eingebacken)
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.16;
    c.drawImage(glowOf(AMBER), 20 + 210, -300, 1240, 840);
    L.sky = { lit: sky, dark: null, w, h, ox: -210, oy: 0, p: 0.1 };
  }

  // ferne Hügel mit Tannen
  L.far = {
    ...paperLayer(2500, 260, '#6a86c2', (c) => {
      hills(c, 2500, 120, 55, 3, 80);
      for (let x = 30; x < 2500; x += 46 + (x % 37)) fir(c, x, 128 - 30 * Math.sin(x * 0.004 + 3), 26 + (x % 19));
    }, { seed: 31, translucent: 0.05, shadow: 0.3 }),
    ox: -300, oy: 330, p: 0.3,
  };

  // Turm (Mitte des Kreises) mit Gittermast, dazu der Hügel davor
  {
    const ox = -400, oy = 100, base = 400; // Hügelkante in der Schicht (Welt: 500)
    L.tower = {
      ...paperLayer(2800, 620, '#3f5a92', (c) => {
        hills(c, 2800, base, 30, 7, 90);
        const tx = TOWER.x - ox, top = TOWER.top - oy, foot = base + 20, sections = 11;
        const half = (y) => 6 + (40 * (y - top)) / (foot - top);
        c.beginPath();
        c.moveTo(tx - half(top), top);
        c.lineTo(tx + half(top), top);
        c.lineTo(tx + half(foot), foot);
        c.lineTo(tx - half(foot), foot);
        c.closePath();
        c.fill();
        // Gitter als Löcher, Querstreben stehen lassen
        const step = (foot - top - 10) / sections;
        c.save();
        c.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < sections; i++) {
          const y0 = top + 8 + i * step, y1 = y0 + step - 5;
          c.beginPath();
          c.moveTo(tx - half(y0) + 3.5, y0);
          c.lineTo(tx + half(y0) - 3.5, y0);
          c.lineTo(tx + half(y1) - 3.5, y1);
          c.lineTo(tx - half(y1) + 3.5, y1);
          c.closePath();
          c.fill();
        }
        c.restore();
        for (let i = 0; i < sections; i++) {
          const y0 = top + 8 + i * step, y1 = y0 + step - 5;
          c.lineWidth = 2.5;
          c.strokeStyle = '#000';
          c.beginPath();
          c.moveTo(tx - half(y0) + 3, y0);
          c.lineTo(tx + half(y1) - 3, y1);
          c.moveTo(tx + half(y0) - 3, y0);
          c.lineTo(tx - half(y1) + 3, y1);
          c.stroke();
        }
        // Plattform und Antennenstab oben
        rect(c, tx - 14, top - 6, 28, 6);
        rect(c, tx - 2, top - 34, 4, 30);
        for (let x = 60; x < 2800; x += 70 + (x % 41)) if (Math.abs(x - tx) > 90) fir(c, x, base - 18 * Math.sin(x * 0.0043 + 7), 36 + (x % 23));
      }, { seed: 47, translucent: 0.03 }),
      ox, oy, p: 0.45,
    };
  }

  // Mitte: verschneite Böschung mit Tannen und Telegrafenleitung vom Bahnhof zum Turm
  L.mid = {
    ...paperLayer(3200, 300, '#2c4378', (c) => {
      hills(c, 3200, 130, 26, 11, 70);
      for (let x = 20; x < 3200; x += 58 + (x % 31)) fir(c, x, 140 - 14 * Math.sin(x * 0.005 + 11), 52 + (x % 29));
    }, { seed: 59 }),
    ox: -500, oy: 380, p: 0.6,
  };

  // Bahnhof (links) und Zug (rechts) auf einer Schicht – „zwei Fenster, ein Licht“
  {
    const ox = -420, oy = 250, w = 3000, h = 470;
    const X = (x) => x - ox, Y = (y) => y - oy;
    L.stage = {
      ...paperLayer(w, h, '#18244a', (c) => {
        // Bahnsteig und Gleis
        rect(c, 0, Y(GROUND), w, h - Y(GROUND));
        rect(c, X(-420), Y(GROUND - 24), X(720), 24);
        // Bahnhofshaus mit Vordach, Schornstein und Antenne
        const hx = X(150), hy = Y(GROUND - 24);
        rect(c, hx, hy - 170, 320, 170);
        c.beginPath();
        c.moveTo(hx - 40, hy - 170);
        c.lineTo(hx + 160, hy - 250);
        c.lineTo(hx + 360, hy - 170);
        c.closePath();
        c.fill();
        rect(c, hx + 250, hy - 262, 22, 70);
        rect(c, hx + 60, hy - 330, 4, 120);
        rect(c, hx + 44, hy - 318, 36, 3);
        rect(c, hx + 50, hy - 300, 24, 3);
        // Vordach mit Pfosten
        rect(c, hx + 320, hy - 120, 190, 10);
        rect(c, hx + 494, hy - 120, 8, 120);
        // Laterne am Pfosten
        rect(c, hx + 470, hy - 150, 22, 30);
        // Tür
        rect(c, hx + 30, hy - 110, 6, 110);
        // Fenster des Funkers (Loch), Sprossen, darin der Schaffner am Funkgerät
        const wx = X(STATION_WINDOW.x - STATION_WINDOW.w / 2), wy = Y(STATION_WINDOW.y - STATION_WINDOW.h / 2);
        hole(c, wx, wy, STATION_WINDOW.w, STATION_WINDOW.h);
        rect(c, wx + STATION_WINDOW.w / 2 - 2, wy, 4, STATION_WINDOW.h);
        rect(c, wx, wy + 40, STATION_WINDOW.w, 3);
        // Funkgerät auf dem Tisch
        rect(c, wx + 66, wy + 60, 44, 26);
        rect(c, wx + 6, wy + 84, STATION_WINDOW.w - 12, 8);
        rect(c, wx + 96, wy + 44, 3, 18);
        // der Schaffner, sitzend, Rücken zur Seite, Mütze
        person(c, wx + 42, wy + 98, 0.95, { cap: true });
        // Telegrafenmasten am Bahnsteig
        for (const x of [-300, -60, 720]) {
          rect(c, X(x), Y(GROUND - 210), 6, 190);
          rect(c, X(x) - 16, Y(GROUND - 200), 38, 4);
        }
        // Zug: Wagen mit Fenstern
        for (const car of CARS) {
          const cx = X(car.x), top = Y(GROUND - 150);
          if (car.kind === 'loco') {
            rect(c, cx + 40, top + 30, car.w - 40, 108);
            rect(c, cx, top + 70, 60, 68);
            rect(c, cx + 18, top + 20, 26, 54);
            c.beginPath();
            c.moveTo(cx + 12, top + 20);
            c.lineTo(cx + 50, top + 20);
            c.lineTo(cx + 44, top + 10);
            c.lineTo(cx + 18, top + 10);
            c.fill();
            rect(c, cx + 120, top + 10, car.w - 120, 30);
            hole(c, cx + 140, top + 52, 34, 34);
          } else {
            c.beginPath();
            c.moveTo(cx, top + 26);
            c.quadraticCurveTo(cx + car.w / 2, top, cx + car.w, top + 26);
            c.lineTo(cx + car.w, top + 138);
            c.lineTo(cx, top + 138);
            c.closePath();
            c.fill();
            const n = Math.floor((car.w - 24) / 54);
            for (let i = 0; i < n; i++) {
              const fx = cx + 18 + i * ((car.w - 36) / n), fw = (car.w - 36) / n - 14;
              hole(c, fx, top + 48, fw, 46);
              // was im Fenster steht (Papier im Loch)
              if (car.kind === 'party') {
                if (i === 2) person(c, fx + fw * 0.45, top + 94, 0.62, { cap: true, glass: 1 });
                else if (i === 0) {
                  // kleiner Weihnachtsbaum
                  c.beginPath();
                  c.moveTo(fx + fw / 2, top + 54);
                  c.lineTo(fx + fw / 2 + 15, top + 92);
                  c.lineTo(fx + fw / 2 - 15, top + 92);
                  c.closePath();
                  c.fill();
                } else person(c, fx + fw * (i % 2 ? 0.35 : 0.6), top + 94, 0.58, { glass: i % 2 ? 1 : -1, hat: i === 3 });
              } else if (car.kind === 'guests') {
                if (i % 2 === 0) person(c, fx + fw * 0.5, top + 94, 0.58, { glass: i === 0 ? 1 : -1 });
              } else if (car.kind === 'radio') {
                // Funkraum: Funkgerät mit Röhren und die Tasse, sonst leer
                if (i === 1) {
                  rect(c, fx + 4, top + 80, fw - 8, 4);
                  rect(c, fx + 6, top + 64, 22, 16);
                  for (let k = 0; k < 3; k++) rect(c, fx + 9 + k * 6, top + 58, 3, 6);
                  rect(c, fx + fw - 14, top + 72, 8, 8);
                }
              }
            }
            rect(c, cx + 8, top + 136, car.w - 16, 10);
          }
          // Räder
          for (let k = 0; k < Math.floor(car.w / 46); k++) {
            c.beginPath();
            c.arc(cx + 24 + k * 46, Y(GROUND) - 4, 13, 0, Math.PI * 2);
            c.fill();
          }
        }
      }, { seed: 73, shadow: 0.5 }),
      ox, oy, p: 0.75,
    };
  }

  // vorn: fast schwarze Schneewehe mit Tannen
  L.front = {
    ...paperLayer(3500, 220, '#070b1c', (c) => {
      hills(c, 3500, 150, 40, 19, 55);
      for (const x of [80, 250, 1180, 1500, 2050, 2480, 2900, 3300]) fir(c, x, 170, 150 + (x % 60));
    }, { seed: 97, rim: 0.35, shadow: 0.6 }),
    ox: -520, oy: 540, p: 1,
  };

  // Lichter hinter den Löchern (Fenster der Schicht „stage“), in Weltkoordinaten
  const windows = [];
  windows.push({ x: STATION_WINDOW.x - STATION_WINDOW.w / 2, y: STATION_WINDOW.y - STATION_WINDOW.h / 2, w: STATION_WINDOW.w, h: STATION_WINDOW.h, warm: 1, at: 1.0 });
  for (const car of CARS) {
    const top = GROUND - 150;
    if (car.kind === 'loco') {
      windows.push({ x: car.x + 140, y: top + 52, w: 34, h: 34, warm: 0.7, at: 0 });
      continue;
    }
    const n = Math.floor((car.w - 24) / 54);
    for (let i = 0; i < n; i++) {
      const fx = car.x + 18 + i * ((car.w - 36) / n), fw = (car.w - 36) / n - 14;
      windows.push({ x: fx, y: top + 48, w: fw, h: 46, warm: car.kind === 'radio' ? 0 : 1, at: 0, party: car.kind === 'party' && i === 2 });
    }
  }
  L.windows = windows;

  // Schein der Fenster und der Laterne über dem Papier – in die beleuchtete Zugschicht eingebacken
  {
    const c = L.stage.lit.getContext('2d');
    c.globalAlpha = 0.2;
    for (const win of windows) {
      if (!win.warm) continue;
      const r = (win.w + win.h) * 0.9;
      c.drawImage(glowOf(AMBER), win.x + win.w / 2 - L.stage.ox - r, win.y + win.h / 2 - L.stage.oy - r, r * 2, r * 2);
    }
    c.globalAlpha = 0.32;
    c.drawImage(glowOf(AMBER), 631 - L.stage.ox - 60, GROUND - 159 - L.stage.oy - 60, 120, 120);
    c.globalAlpha = 1;
  }

  // Schneeflocken (Papierpunkte), fest verteilt, fallen langsam
  const r = rng(5);
  L.snow = Array.from({ length: 46 }, () => ({ x: r() * 1500 - 110, y: r() * 720, s: 1.5 + r() * 2.5, v: 14 + r() * 22, ph: r() * 6 }));

  layers = L;
  return L;
}

// ---------------------------------------------------------------- Film

export function createRadioFilm({ onLight = () => {}, onArc = () => {}, onOff = () => {} } = {}) {
  let t = 0;
  const at = [0, Infinity, Infinity, Infinity, Infinity]; // Beginn der Abschnitte 0–3, Ende
  let current = 0;
  const cam = { ...SHOTS[0] };
  let lightCue = 0;
  let nextArc = 2.6;
  const arcs = [];
  let offCue = false;

  const local = (n) => t - at[n];

  function lamp() {
    // Lampe: Himmel (0,8 s), dann Schichten im Abstand von 0,4 s, dann Fenster
    const on = local(0) - 0.8;
    return {
      sky: span(on, 0, 0.8),
      far: span(on, 0.4, 1.2),
      tower: span(on, 0.8, 1.6),
      mid: span(on, 1.2, 2.0),
      stage: span(on, 1.6, 2.4),
      front: span(on, 2.0, 2.8),
      windows: span(on, 2.4, 3.0),
    };
  }

  return {
    get finished() {
      return t - at[4] > 3.2;
    },
    stage(n) {
      if (n > current) {
        for (let i = current + 1; i <= n; i++) at[i] = Math.max(t, at[i - 1] + 0.01);
        current = n;
      }
    },
    end() {
      this.stage(4);
    },
    update(dt) {
      prepare();
      t += dt;
      // Kamera gleitet weich zur Einstellung des Abschnitts
      const shot = SHOTS[Math.min(current, 3)];
      const k = 1 - Math.exp(-dt / 0.75);
      cam.x += (shot.x - cam.x) * k;
      cam.y += (shot.y - cam.y) * k;
      cam.zoom += (shot.zoom - cam.zoom) * k;
      if (lightCue === 0 && local(0) > 0.8) { lightCue = 1; onLight(); }
      // Funkbögen vom Turm, solange gefunkt wird (bis zum Ende)
      if (t > nextArc && at[4] === Infinity) {
        arcs.push(t);
        onArc(arcs.length);
        nextArc = t + 1.25;
      }
      while (arcs.length && t - arcs[0] > 3.4) arcs.shift();
      if (!offCue && local(4) > 0.2) { offCue = true; onOff(); }
    },
    draw(ctx) {
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      const L = layers;
      if (!L) return ctx.restore();

      const light = lamp();
      const off = span(local(4), 0.2, 1.2);     // die Lampe geht aus
      const black = span(local(4), 1.8, 3.0);    // zuletzt auch das Turmlicht
      const shakeX = Math.sin(t * 0.7) * 1.2 + Math.sin(t * 1.9) * 0.5;
      const shakeY = Math.cos(t * 0.9) * 0.9;

      // Weltpunkt einer Schicht → Bildschirm
      const toScreen = (p, x, y) => {
        const z = 1 + (cam.zoom - 1) * p;
        const cx = 640 + (cam.x - 640) * p, cy = 360 + (cam.y - 360) * p;
        return { x: (x - cx) * z + 640 + shakeX * p, y: (y - cy) * z + 360 + shakeY * p, z };
      };
      const drawLayer = (layer, k) => {
        const a = toScreen(layer.p, layer.ox, layer.oy);
        const w = layer.w * a.z, h = layer.h * a.z;
        const lit = k * (1 - off);
        if (layer.dark && lit < 0.999) ctx.drawImage(layer.dark, a.x, a.y, w, h);
        if (lit > 0.001) {
          ctx.globalAlpha = lit;
          ctx.drawImage(layer.lit, a.x, a.y, w, h);
          ctx.globalAlpha = 1;
        }
      };

      // Himmel (ohne Licht fast schwarz)
      {
        const a = toScreen(L.sky.p, L.sky.ox, L.sky.oy);
        ctx.globalAlpha = 0.08 + 0.92 * light.sky * (1 - off);
        ctx.drawImage(L.sky.lit, a.x, a.y, L.sky.w * a.z, L.sky.h * a.z);
        ctx.globalAlpha = 1;
      }
      drawLayer(L.far, light.far);
      drawLayer(L.tower, light.tower);

      // rotes Turmlicht (der Akzent): am Anfang der Lichtpunkt, der sich weitet
      {
        const p = toScreen(L.tower.p, TOWER.x, TOWER.top - 36);
        const open = span(local(0), 0.0, 1.0);
        const blink = 0.65 + 0.35 * (Math.sin(t * 3.2) > 0 ? 1 : 0.35);
        const fade = 1 - black;
        const size = (10 + 60 * open) * p.z;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fade * blink * (0.5 + 0.5 * open);
        ctx.drawImage(glowOf(RED), p.x - size, p.y - size, size * 2, size * 2);
        ctx.globalAlpha = fade * blink;
        ctx.drawImage(glowOf('255, 220, 200'), p.x - 5 * p.z, p.y - 5 * p.z, 10 * p.z, 10 * p.z);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }

      // Funkbögen: Lichtbögen vom Turm, die nach rechts zum Zug ziehen und vergehen
      if (arcs.length) {
        const p = toScreen(L.tower.p, TOWER.x, TOWER.top - 36);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (const born of arcs) {
          const age = t - born;
          const radius = (30 + age * 330) * p.z;
          const a = (1 - age / 3.4) * (1 - off) * light.windows;
          if (a <= 0) continue;
          for (const [width, alpha] of [[10, 0.12], [3, 0.55]]) {
            ctx.strokeStyle = `rgba(${AMBER}, ${alpha * a})`;
            ctx.lineWidth = width * p.z;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius, -0.32, 0.5);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      drawLayer(L.mid, light.mid);

      // Fensterlicht hinter der Bahnhof-/Zugschicht (scheint durch die Löcher)
      {
        const lit = light.windows * (1 - off);
        for (const win of L.windows) {
          const a = toScreen(L.stage.p, win.x, win.y);
          const w = win.w * a.z, h = win.h * a.z;
          if (win.warm > 0) {
            const flick = 1 + 0.05 * Math.sin(t * 7.3 + win.x) * Math.sin(t * 3.1);
            const k = lit * win.warm * flick;
            ctx.fillStyle = `rgb(${Math.round(20 + 235 * k)}, ${Math.round(24 + 160 * k)}, ${Math.round(40 + 58 * k)})`;
          } else {
            ctx.fillStyle = '#0b1128'; // der Funkraum: dunkel
          }
          ctx.fillRect(a.x - 1, a.y - 1, w + 2, h + 2);
        }
        // im dunklen Funkraum glimmen nur die Röhren
        const radio = L.windows.find((win) => win.warm === 0 && win.x > CARS[1].x + 60);
        if (radio) {
          const a = toScreen(L.stage.p, radio.x + 22, radio.y + 14);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.6 * lit * (0.8 + 0.2 * Math.sin(t * 9));
          ctx.drawImage(glowOf('255, 140, 60'), a.x - 18 * a.z, a.y - 14 * a.z, 36 * a.z, 28 * a.z);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
        // Arm des Schaffners mit dem Mikrofon (Gelenk an der Schulter, dreht sich beim Sprechen)
        const sw = STATION_WINDOW;
        const shoulder = toScreen(L.stage.p, sw.x - sw.w / 2 + 48, sw.y - sw.h / 2 + 64);
        const talk = current <= 1 && at[4] === Infinity ? Math.sin(t * 5.1) * Math.sin(t * 2.3) : 0;
        ctx.save();
        ctx.translate(shoulder.x, shoulder.y);
        ctx.scale(shoulder.z, shoulder.z);
        ctx.rotate(-1.15 + talk * 0.12);
        ctx.fillStyle = '#18244a';
        ctx.fillRect(-3, -2, 26, 6);
        ctx.beginPath();
        ctx.ellipse(27, 1, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      drawLayer(L.stage, light.stage);

      // Schnee: Papierpunkte, die langsam fallen (zwischen Zug und vorderster Schicht)
      {
        const k = light.stage * (1 - off);
        if (k > 0.01) {
          ctx.fillStyle = `rgba(214, 226, 250, ${0.75 * k})`;
          for (const f of L.snow) {
            const y = (f.y + t * f.v) % 760 - 20;
            const x = f.x + Math.sin(t * 0.6 + f.ph) * 8 - (cam.x - SHOTS[0].x) * 0.85;
            const xx = ((x % 1500) + 1500) % 1500 - 110;
            ctx.fillRect(xx, y, f.s, f.s);
          }
        }
      }

      drawLayer(L.front, light.front);

      // Vignette (vorbereitet) und zum Schluss Dunkel
      ctx.drawImage(vignette(), 0, 0);
      if (black > 0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${black})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    },
  };
}

let vignetteCanvas = null;
function vignette() {
  if (vignetteCanvas) return vignetteCanvas;
  vignetteCanvas = canvas(W, H);
  const c = vignetteCanvas.getContext('2d');
  const g = c.createRadialGradient(640, 360, 260, 640, 360, 800);
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  return vignetteCanvas;
}

// Vorab backen (z. B. während die Morsezeichen laufen), damit der Film ohne Ruckeln anfängt
export function prepareRadioFilm() {
  prepare();
}
