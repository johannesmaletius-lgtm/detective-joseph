// Wagen 24: Der Abschied als kurzer Film – im Stil „Shadow Puppetry“ aus Lemo-Opuscar
// (github.com/lemomo-ai/lemo-opuscar, styles/shadow-puppet/STYLE.md). Läuft, während Joseph erzählt, wie die
// Fahrgäste nach der letzten Durchsage einer nach dem anderen ruhig zum Tunnel gehen.
//
// Regeln aus dem Stil, hier übernommen:
// - Ein Tuch, hinten Lampen; Figuren aus durchscheinend gefärbter Haut werden ans Tuch gedrückt. Alle Farbe
//   kommt DURCH das Licht: Jedes Teil wird mit „multiply“ aufs leuchtende Tuch gelegt – Löcher bleiben hell,
//   Überlappungen werden von selbst dunkler.
// - Geschnitzt statt flächig: Muster aus Löchern (Halbmonde, Rauten, Münzlöcher), dunkle Umrisslinie an jedem
//   Teil, Nieten an den Gelenken. Gesichter „offen geschnitten“ (freundliche Figuren).
// - Figuren sind Gelenkpuppen im Profil: Rumpf, Kopf mit großer Kopfbedeckung, Arme und Beine als eigene
//   Teile, die sich nur DREHEN (Beine pendeln beim Gehen); jede Puppe zittert leicht in der Hand,
//   graue Führungsstäbe ragen vom Hals und von der Hand nach unten.
// - Struktur „eine Prozession“ (aus der Variationsliste des Stils): Koch Bruno, der Barkeeper, Herr Moll und
//   der Heizer steigen aus dem Zug und gehen ins Licht des Tunnels; der Heizer bleibt kurz stehen, dreht sich
//   um und winkt (er zwinkert Joseph zu). Ankunft: „aufs Tuch gedrückt“ (groß und blass → scharf),
//   Abgang: „vom Tuch gehoben“ (wächst, verblasst im Licht).
// - Anfang „ein Loch aus Licht“: Das Tuch ist dunkel, nur die Tunnelöffnung glüht, dann flammt die Lampe mit
//   Überschwingen auf. Ende „die Lampe wird weggetragen“: das Tuch wird dunkel, die Tunnelöffnung zuletzt.
// - Farbstoffe: Zinnober, Ocker, Malachit, Pflaume + rohe Haut + Tusche. Warmes Licht, nie weiß.
// - Untertitel (Josephs Sätze) stehen unten auf dem dunklen Lacksockel der Bühne.
// Eigener Code (kein Code aus dem Repo übernommen), nur Canvas 2D: Tuch, Licht und Kulissen werden einmal
// gebacken, jedes Puppenteil einmal als Bildchen; pro Bild nur Kopieren mit Drehung, keine Filter oder
// Weichzeichner (iPad).

const W = 1280;
const H = 720;
const CLOTH = { x: 46, y: 36, w: 1188, h: 572 };
const GROUND = 562;               // Fußlinie der Puppen
const DOOR_X = 352;               // Tür des Zugs (links)
const TUNNEL = { x: 1052, top: 262, half: 92 }; // Tunnelöffnung (Mitte, Scheitel, halbe Breite)
const WALK_END = 1040;            // hier verschwinden sie im Licht
const SPEED = 128;                // Pixel pro Sekunde

export const FILM_LENGTH = 13.6;

// Wer wann losgeht (Sekunden), der Heizer bleibt unterwegs stehen und winkt
const CAST = [
  { kind: 'cook', start: 1.25 },
  { kind: 'barkeeper', start: 2.75 },
  { kind: 'moll', start: 4.25 },
  { kind: 'stoker', start: 5.75, pauseAt: 690, pause: 1.3 },
];

const DYE = {
  vermilion: '#c4482c',
  ochre: '#cf9a3c',
  malachite: '#3f8a58',
  plum: '#7c3a55',
  hide: '#e4c48e',
  ink: '#2a1609',
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

// ---------------------------------------------------------------- Haut: Färben, Struktur, Schnitzen

let hideTexture = null;
function hideGrain() {
  if (hideTexture) return hideTexture;
  hideTexture = canvas(256, 256);
  const c = hideTexture.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 256, 256);
  const r = rng(77);
  for (let i = 0; i < 90; i++) { // Flecken
    const x = r() * 256, y = r() * 256, rad = 10 + r() * 40;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(120, 70, 30, ${0.05 + r() * 0.09})`);
    g.addColorStop(1, 'rgba(120, 70, 30, 0)');
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  c.strokeStyle = 'rgba(90, 50, 20, 0.12)'; // Fasern
  c.lineWidth = 0.8;
  for (let i = 0; i < 260; i++) {
    const x = r() * 256, y = r() * 256, a = r() * Math.PI;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * (4 + r() * 12), y + Math.sin(a) * (4 + r() * 12));
    c.stroke();
  }
  return hideTexture;
}

// Ein Stück Haut: Umriss füllen, Struktur einfärben, Löcher schneiden, Umrisslinie (alles auf ctx)
//   shape(ctx) legt den Pfad an; holes(ctx) legt Lochpfade an (werden ausgeschnitten und umrandet)
function hidePiece(ctx, shape, dye, holes, { line = 1.8, ink = DYE.ink } = {}) {
  ctx.save();
  ctx.beginPath();
  shape(ctx);
  ctx.fillStyle = dye;
  ctx.fill();
  ctx.clip();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = ctx.createPattern(hideGrain(), 'repeat');
  ctx.fillRect(-400, -400, 800, 800);
  ctx.restore();
  if (holes) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.beginPath();
    holes(ctx);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = line * 0.7;
    ctx.beginPath();
    holes(ctx);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = line;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  shape(ctx);
  ctx.stroke();
  ctx.restore();
}

// Lochmuster
function crescents(ctx, x, y, w, h, size) {
  for (let row = 0, yy = y; yy < y + h; row++, yy += size * 1.1) {
    for (let xx = x + (row % 2 ? size * 0.6 : 0); xx < x + w; xx += size * 1.25) {
      ctx.moveTo(xx + size * 0.5, yy);
      ctx.arc(xx, yy, size * 0.5, 0, Math.PI);
      ctx.arc(xx, yy + size * 0.12, size * 0.3, Math.PI, 0, true);
      ctx.closePath();
    }
  }
}
function coins(ctx, x, y, w, h, size) {
  for (let yy = y; yy < y + h; yy += size * 1.6) {
    for (let xx = x; xx < x + w; xx += size * 1.6) {
      ctx.moveTo(xx + size / 2, yy);
      ctx.arc(xx, yy, size / 2, 0, Math.PI * 2);
    }
  }
}
function diamonds(ctx, x, y, w, h, size) {
  for (let yy = y; yy < y + h; yy += size) {
    for (let xx = x; xx < x + w; xx += size) {
      const s = size * 0.36;
      ctx.moveTo(xx, yy - s);
      ctx.lineTo(xx + s, yy);
      ctx.lineTo(xx, yy + s);
      ctx.lineTo(xx - s, yy);
      ctx.closePath();
    }
  }
}
function slits(ctx, x, y, w, h, n) {
  for (let i = 0; i < n; i++) {
    const xx = x + (i + 0.5) * (w / n);
    ctx.moveTo(xx - 1.4, y);
    ctx.lineTo(xx + 1.4, y);
    ctx.lineTo(xx, y + h);
    ctx.closePath();
  }
}

function rivet(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = DYE.ink;
  ctx.beginPath();
  ctx.arc(x, y, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2dcae';
  ctx.beginPath();
  ctx.arc(x, y, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- Puppenteile (je ein Bildchen)
// Ein Teil wird in doppelter Auflösung gebacken: box = [links, oben, Breite, Höhe] um den Drehpunkt (0, 0).
const RES = 2;
function part(box, paint) {
  const [x, y, w, h] = box;
  const c = canvas(w * RES, h * RES);
  const g = c.getContext('2d');
  g.scale(RES, RES);
  g.translate(-x, -y);
  paint(g);
  return { c, x, y, w, h };
}

// Bein: Drehpunkt Hüfte, zeigt nach unten (Länge 78), Stiefel nach rechts
function leg(dye, { boot = DYE.ink, skirt = false } = {}) {
  return part([-20, -8, 52, 96], (g) => {
    hidePiece(g, (c) => {
      c.moveTo(-11, -4);
      c.lineTo(11, -4);
      c.lineTo(8, 62);
      c.lineTo(-8, 62);
      c.closePath();
    }, dye, skirt ? null : (c) => slits(c, -7, 10, 14, 30, 3));
    hidePiece(g, (c) => {
      c.moveTo(-9, 60);
      c.lineTo(8, 60);
      c.quadraticCurveTo(26, 66, 26, 78);
      c.lineTo(-10, 78);
      c.closePath();
    }, boot);
    rivet(g, 0, 0);
  });
}

// Arm: Drehpunkt Schulter, hängt nach unten (Länge 66), Hand aus roher Haut; prop zeichnet etwas in die Hand
function arm(dye, prop) {
  return part([-60, -60, 140, 170], (g) => {
    hidePiece(g, (c) => {
      c.moveTo(-8, -6);
      c.lineTo(9, -6);
      c.lineTo(8, 50);
      c.lineTo(-7, 50);
      c.closePath();
    }, dye, (c) => crescents(c, -3, 12, 8, 28, 6));
    prop?.(g);
    hidePiece(g, (c) => {
      c.ellipse(1, 57, 7, 9, 0, 0, Math.PI * 2);
    }, DYE.hide);
    rivet(g, 0, 0);
  });
}

// Kopf im Profil nach rechts, Drehpunkt Hals; hat(g) zeichnet die Kopfbedeckung
function head(hat, { beard = false, bun = false } = {}) {
  return part([-60, -150, 120, 170], (g) => {
    if (bun) hidePiece(g, (c) => c.arc(-17, -44, 9, 0, Math.PI * 2), '#9a8a7a');
    hidePiece(g, (c) => {
      c.moveTo(-14, 0);
      c.lineTo(-17, -30);
      c.quadraticCurveTo(-16, -52, 4, -54);
      c.quadraticCurveTo(18, -52, 19, -38);
      c.lineTo(25, -28); // Nase
      c.lineTo(19, -24);
      c.quadraticCurveTo(20, -14, 14, -10);
      c.quadraticCurveTo(6, -4, 4, 0);
      c.closePath();
    }, DYE.hide, (c) => {
      // offen geschnittenes Gesicht: innen am Profil entlang ausgeschnitten, nur ein schmaler Rand bleibt
      c.moveTo(0, -47);
      c.quadraticCurveTo(12, -47, 14.5, -38);
      c.lineTo(19, -29);
      c.lineTo(15, -26.5);
      c.quadraticCurveTo(15.5, -16, 10.5, -13);
      c.quadraticCurveTo(5, -9, 1, -12);
      c.quadraticCurveTo(-4, -24, -3, -36);
      c.quadraticCurveTo(-3, -44, 0, -47);
      c.closePath();
    });
    // Braue, Auge und Mund als Stege, die über das offene Gesicht laufen
    g.strokeStyle = DYE.ink;
    g.lineCap = 'round';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-3, -37);
    g.quadraticCurveTo(7, -41, 15, -37);
    g.stroke();
    g.fillStyle = DYE.ink;
    g.beginPath();
    g.ellipse(9.5, -32, 3.2, 2, 0, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(9.5, -32);
    g.lineTo(-2, -30);
    g.moveTo(8, -18);
    g.quadraticCurveTo(12, -17, 15, -19);
    g.lineTo(1, -16);
    g.stroke();
    if (beard) {
      hidePiece(g, (c) => {
        c.moveTo(8, -20);
        c.quadraticCurveTo(22, -22, 22, -16);
        c.quadraticCurveTo(14, -15, 8, -17);
        c.closePath();
      }, DYE.ink);
    }
    hat?.(g);
  });
}

// Rumpf: Drehpunkt Hüfte, Schulter bei (0, -70)
function torso(paint) {
  return part([-60, -110, 120, 150], paint);
}

const PUPPETS = {};
function buildPuppets() {
  // Koch Bruno: Zinnober-Jacke, Schürze aus roher Haut mit Münzlöchern, hohe Kochmütze, Kelle in der Hand
  PUPPETS.cook = {
    scale: 1.04,
    legs: leg('#5a3a22'),
    body: torso((g) => {
      hidePiece(g, (c) => {
        c.moveTo(-20, 2);
        c.quadraticCurveTo(-26, -40, -18, -72);
        c.lineTo(14, -74);
        c.quadraticCurveTo(36, -40, 26, 2);
        c.closePath();
      }, DYE.vermilion, (c) => crescents(c, -12, -64, 22, 10, 7));
      hidePiece(g, (c) => {
        c.moveTo(-2, -50);
        c.quadraticCurveTo(30, -46, 32, -6);
        c.lineTo(28, 22);
        c.lineTo(-4, 22);
        c.closePath();
      }, DYE.hide, (c) => coins(c, 8, -38, 18, 50, 6));
      rivet(g, 0, 0);
    }),
    head: head((g) => {
      hidePiece(g, (c) => {
        c.moveTo(-16, -50);
        c.lineTo(-20, -84);
        c.quadraticCurveTo(-24, -112, 0, -110);
        c.quadraticCurveTo(26, -112, 22, -84);
        c.lineTo(18, -50);
        c.closePath();
      }, DYE.hide, (c) => slits(c, -14, -96, 32, 36, 4));
    }, { beard: true }),
    armBack: arm(DYE.vermilion),
    armFront: arm(DYE.vermilion, (g) => {
      hidePiece(g, (c) => { // Schöpfkelle
        c.moveTo(-2, 56);
        c.lineTo(34, 18);
        c.lineTo(38, 22);
        c.lineTo(2, 60);
        c.closePath();
        c.moveTo(44, 10);
        c.arc(38, 14, 9, -0.6, Math.PI * 1.4, true);
        c.closePath();
      }, DYE.ochre);
    }),
  };

  // Barkeeper: Malachit-Weste über weißem Hemd (Streifen), Fliege, glattes Haar, Tablett mit Glas
  PUPPETS.barkeeper = {
    scale: 1,
    legs: leg(DYE.ink, { boot: '#1a0c04' }),
    body: torso((g) => {
      hidePiece(g, (c) => {
        c.moveTo(-15, 2);
        c.lineTo(-17, -72);
        c.lineTo(15, -72);
        c.lineTo(17, 2);
        c.closePath();
      }, DYE.hide, (c) => slits(c, -12, -64, 24, 50, 5));
      hidePiece(g, (c) => {
        c.moveTo(-16, 4);
        c.lineTo(-16, -60);
        c.lineTo(2, -44);
        c.lineTo(17, -60);
        c.lineTo(17, 4);
        c.closePath();
      }, DYE.malachite, (c) => diamonds(c, -10, -30, 24, 30, 9));
      hidePiece(g, (c) => { // Fliege
        c.moveTo(4, -70);
        c.lineTo(16, -76);
        c.lineTo(16, -64);
        c.closePath();
      }, DYE.ink);
      rivet(g, 0, 0);
    }),
    head: head((g) => {
      hidePiece(g, (c) => {
        c.moveTo(-18, -26);
        c.quadraticCurveTo(-22, -60, 4, -58);
        c.quadraticCurveTo(20, -56, 20, -44);
        c.quadraticCurveTo(4, -50, -8, -42);
        c.lineTo(-12, -24);
        c.closePath();
      }, DYE.ink);
    }),
    armBack: arm(DYE.hide),
    armFront: arm(DYE.hide, (g) => {
      // Tablett und Glas – der Arm ist nach vorn gedreht: lokales +x zeigt im Bild nach oben, +y nach vorn
      hidePiece(g, (c) => {
        c.rect(1, 34, 5, 50);
        c.moveTo(6, 52);
        c.lineTo(24, 49);
        c.lineTo(24, 63);
        c.lineTo(6, 60);
        c.closePath();
      }, DYE.ochre, (c) => c.rect(14, 53, 6, 6));
    }),
    frontArmAngle: -1.45, // hält das Tablett vor sich
  };

  // Herr Moll: langer Pflaumenmantel, Ocker-Schal, Zylinder, Notenrolle unter dem Arm
  PUPPETS.moll = {
    scale: 1.1,
    legs: leg('#3a2418'),
    body: torso((g) => {
      hidePiece(g, (c) => {
        c.moveTo(-18, 36);
        c.lineTo(-17, -72);
        c.lineTo(15, -72);
        c.lineTo(24, 36);
        c.closePath();
      }, DYE.plum, (c) => { crescents(c, -10, -40, 24, 60, 8); });
      hidePiece(g, (c) => { // Schal
        c.moveTo(-14, -74);
        c.lineTo(16, -74);
        c.lineTo(18, -62);
        c.lineTo(-12, -60);
        c.closePath();
        c.moveTo(8, -64);
        c.lineTo(16, -64);
        c.lineTo(14, -28);
        c.lineTo(6, -30);
        c.closePath();
      }, DYE.ochre, (c) => slits(c, 8, -30, 6, 5, 2));
      rivet(g, 0, 0);
    }),
    head: head((g) => {
      hidePiece(g, (c) => {
        c.rect(-24, -56, 46, 6);
        c.rect(-15, -96, 28, 42);
      }, DYE.ink, (c) => coins(c, -6, -84, 14, 18, 6));
    }, { beard: true }),
    armBack: arm(DYE.plum, (g) => {
      hidePiece(g, (c) => c.rect(-24, 40, 46, 10), DYE.hide, (c) => slits(c, -20, 42, 38, 6, 6));
    }),
    armFront: arm(DYE.plum),
    backArmAngle: 0.5,
  };

  // Der Heizer: Ocker-Latzhose mit Flicken, Mütze, Schaufel über der Schulter
  PUPPETS.stoker = {
    scale: 1.02,
    legs: leg(DYE.ochre, { boot: '#2a1609' }),
    body: torso((g) => {
      hidePiece(g, (c) => {
        c.moveTo(-17, 2);
        c.lineTo(-18, -72);
        c.lineTo(16, -72);
        c.lineTo(19, 2);
        c.closePath();
      }, '#7a4a2a');
      hidePiece(g, (c) => {
        c.moveTo(-16, 4);
        c.lineTo(-12, -54);
        c.lineTo(12, -54);
        c.lineTo(18, 4);
        c.closePath();
      }, DYE.ochre, (c) => { diamonds(c, -6, -42, 18, 36, 10); });
      rivet(g, 0, 0);
    }),
    head: head((g) => {
      hidePiece(g, (c) => {
        c.moveTo(-18, -44);
        c.quadraticCurveTo(-16, -66, 4, -64);
        c.quadraticCurveTo(20, -62, 20, -48);
        c.lineTo(36, -46);
        c.lineTo(34, -42);
        c.lineTo(-18, -42);
        c.closePath();
      }, DYE.ink, (c) => coins(c, -4, -54, 12, 6, 5));
    }, { beard: true }),
    armBack: arm('#7a4a2a'),
    armFront: arm('#7a4a2a', (g) => {
      hidePiece(g, (c) => { // Schaufel (Stiel nach hinten oben, Blatt hinten)
        c.moveTo(-2, 54);
        c.lineTo(-54, -36);
        c.lineTo(-50, -38);
        c.lineTo(2, 52);
        c.closePath();
        c.moveTo(-50, -40);
        c.lineTo(-58, -66);
        c.lineTo(-38, -72);
        c.lineTo(-40, -44);
        c.closePath();
      }, '#5a4a3a', (c) => coins(c, -50, -60, 8, 14, 5));
    }),
    frontArmAngle: -2.4, // Schaufel auf der Schulter
  };
}

// ---------------------------------------------------------------- Bühne: Tuch, Licht, Kulissen (einmal gebacken)

let stage = null;
let tunnelGlow = null;
let frame = null;
function prepare() {
  if (stage) return;
  buildPuppets();
  // Licht: zwei Lampen hinter dem Tuch – die helle im Tunnel, eine schwächere links oben
  stage = canvas(W, H);
  const c = stage.getContext('2d');
  c.fillStyle = '#2a1408';
  c.fillRect(0, 0, W, H);
  c.save();
  c.beginPath();
  c.rect(CLOTH.x, CLOTH.y, CLOTH.w, CLOTH.h);
  c.clip();
  c.fillStyle = '#6a3c1a';
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col] of [[TUNNEL.x, 470, 900, 'rgba(255, 196, 120, 0.85)'], [TUNNEL.x, 470, 260, 'rgba(255, 226, 170, 0.6)'], [420, 260, 760, 'rgba(240, 170, 100, 0.55)']]) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
  // Tuch: Webstruktur und Flecken
  c.globalCompositeOperation = 'multiply';
  const r = rng(24);
  c.fillStyle = 'rgba(150, 120, 90, 0.08)';
  for (let y = CLOTH.y; y < CLOTH.y + CLOTH.h; y += 3) c.fillRect(CLOTH.x, y, CLOTH.w, 1);
  for (let x = CLOTH.x; x < CLOTH.x + CLOTH.w; x += 3) c.fillRect(x, CLOTH.y, 1, CLOTH.h);
  for (let i = 0; i < 40; i++) {
    const x = CLOTH.x + r() * CLOTH.w, y = CLOTH.y + r() * CLOTH.h, rad = 40 + r() * 120;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(170, 130, 90, ${0.08 + r() * 0.1})`);
    g.addColorStop(1, 'rgba(170, 130, 90, 0)');
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // dunklere Ränder (warm, nie grau)
  const edge = c.createRadialGradient(640, 330, 380, 640, 330, 820);
  edge.addColorStop(0, 'rgba(255, 255, 255, 1)');
  edge.addColorStop(1, 'rgba(120, 60, 25, 1)');
  c.fillStyle = edge;
  c.fillRect(0, 0, W, H);

  // Kulissen: geschnitzte Teile, aufs Tuch gelegt (multiply)
  const piece = (paint) => {
    const p = canvas(W, H);
    paint(p.getContext('2d'));
    c.drawImage(p, 0, 0);
  };
  // Girlande oben mit Sternlöchern
  piece((g) => hidePiece(g, (s) => {
    s.moveTo(CLOTH.x, CLOTH.y);
    s.lineTo(CLOTH.x + CLOTH.w, CLOTH.y);
    s.lineTo(CLOTH.x + CLOTH.w, CLOTH.y + 30);
    for (let x = CLOTH.x + CLOTH.w; x > CLOTH.x; x -= 66) s.quadraticCurveTo(x - 33, CLOTH.y + 78, x - 66, CLOTH.y + 30);
    s.closePath();
  }, DYE.malachite, (s) => {
    crescents(s, CLOTH.x + 20, CLOTH.y + 10, CLOTH.w - 30, 18, 10);
    for (let x = CLOTH.x + 33; x < CLOTH.x + CLOTH.w; x += 132) star(s, x, CLOTH.y + 44, 9);
  }));
  // großer Stern über der Mitte (an der Girlande)
  piece((g) => hidePiece(g, (s) => star(s, 700, 150, 46), DYE.ochre, (s) => { star(s, 700, 150, 22); coins(s, 700, 150, 1, 1, 7); }));
  piece((g) => { g.strokeStyle = DYE.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(700, 70); g.lineTo(700, 104); g.stroke(); });
  // Boden: Schneewehen mit Halbmondmuster, Gleis
  piece((g) => hidePiece(g, (s) => {
    s.moveTo(CLOTH.x, GROUND + 4);
    for (let x = CLOTH.x; x <= CLOTH.x + CLOTH.w; x += 90) s.quadraticCurveTo(x + 45, GROUND - 6, x + 90, GROUND + 4);
    s.lineTo(CLOTH.x + CLOTH.w, CLOTH.y + CLOTH.h);
    s.lineTo(CLOTH.x, CLOTH.y + CLOTH.h);
    s.closePath();
  }, '#8a6a4a', (s) => crescents(s, CLOTH.x + 10, GROUND + 14, CLOTH.w - 20, 20, 12)));
  piece((g) => { g.fillStyle = DYE.ink; g.fillRect(CLOTH.x, GROUND + 26, TUNNEL.x - CLOTH.x, 3); for (let x = CLOTH.x + 10; x < TUNNEL.x; x += 26) g.fillRect(x, GROUND + 24, 10, 8); });
  // Tannen
  for (const [x, h] of [[560, 120], [618, 86], [880, 140]]) {
    piece((g) => hidePiece(g, (s) => {
      for (let i = 0; i < 3; i++) {
        const top = GROUND - h + i * h * 0.28, half = 18 + i * 16;
        s.moveTo(x, top);
        s.lineTo(x + half, top + h * 0.4);
        s.lineTo(x - half, top + h * 0.4);
        s.closePath();
      }
      s.rect(x - 4, GROUND - 12, 8, 14);
    }, DYE.malachite, (s) => crescents(s, x - 20, GROUND - h * 0.5, 40, h * 0.4, 7)));
  }
  // Tunnelportal: Ziegelbogen (Ocker, Halbmondreihen), die Öffnung ist ein Loch
  piece((g) => hidePiece(g, (s) => {
    s.moveTo(TUNNEL.x - 150, GROUND + 6);
    s.lineTo(TUNNEL.x - 150, TUNNEL.top - 10);
    s.quadraticCurveTo(TUNNEL.x, TUNNEL.top - 170, TUNNEL.x + 150, TUNNEL.top - 10);
    s.lineTo(TUNNEL.x + 150, GROUND + 6);
    s.closePath();
  }, '#8a5a30', (s) => {
    s.moveTo(TUNNEL.x - TUNNEL.half, GROUND + 6);
    s.lineTo(TUNNEL.x - TUNNEL.half, TUNNEL.top + 70);
    s.quadraticCurveTo(TUNNEL.x, TUNNEL.top - 40, TUNNEL.x + TUNNEL.half, TUNNEL.top + 70);
    s.lineTo(TUNNEL.x + TUNNEL.half, GROUND + 6);
    s.closePath();
    crescents(s, TUNNEL.x - 136, TUNNEL.top + 40, 48, GROUND - TUNNEL.top - 50, 10);
    crescents(s, TUNNEL.x + 92, TUNNEL.top + 40, 48, GROUND - TUNNEL.top - 50, 10);
  }));
  // Der Zug (links): ein Wagen in Zinnober mit Gitterfenstern, die offene Tür, ein Stück Malachit-Wagen
  piece((g) => hidePiece(g, (s) => {
    s.rect(CLOTH.x - 10, GROUND - 170, 130, 150);
  }, DYE.malachite, (s) => diamonds(s, CLOTH.x + 20, GROUND - 140, 80, 60, 14)));
  piece((g) => hidePiece(g, (s) => {
    s.moveTo(CLOTH.x + 128, GROUND - 22);
    s.lineTo(CLOTH.x + 128, GROUND - 176);
    s.quadraticCurveTo(250, GROUND - 200, DOOR_X + 30, GROUND - 176);
    s.lineTo(DOOR_X + 30, GROUND - 22);
    s.closePath();
  }, DYE.vermilion, (s) => {
    for (const wx of [CLOTH.x + 150, CLOTH.x + 216]) { s.rect(wx, GROUND - 150, 50, 54); }
    s.rect(DOOR_X - 18, GROUND - 160, 40, 138); // offene Tür
    crescents(s, CLOTH.x + 146, GROUND - 76, 130, 30, 8);
  }));
  piece((g) => {
    for (const [wx] of [[CLOTH.x + 150], [CLOTH.x + 216]]) hidePiece(g, (s) => { s.rect(wx, GROUND - 150, 50, 54); }, DYE.ochre, (s) => diamonds(s, wx + 6, GROUND - 144, 44, 46, 11));
    for (const x of [CLOTH.x + 160, CLOTH.x + 290]) hidePiece(g, (s) => s.arc(x, GROUND - 14, 18, 0, Math.PI * 2), DYE.ink, (s) => coins(s, x, GROUND - 14, 1, 1, 10));
  });
  c.restore();

  // Schein der Tunnelöffnung (wird über die Puppen gelegt, damit sie im Licht verblassen)
  tunnelGlow = canvas(400, 400);
  const tg = tunnelGlow.getContext('2d');
  const gg = tg.createRadialGradient(200, 200, 0, 200, 200, 200);
  gg.addColorStop(0, 'rgba(255, 236, 196, 0.9)');
  gg.addColorStop(0.35, 'rgba(255, 210, 150, 0.35)');
  gg.addColorStop(1, 'rgba(255, 190, 120, 0)');
  tg.fillStyle = gg;
  tg.fillRect(0, 0, 400, 400);

  // Bühnenrahmen aus Lack mit Goldlinie, unten ein breiter Sockel (dort stehen die Untertitel)
  frame = canvas(W, H);
  const f = frame.getContext('2d');
  f.fillStyle = '#2b0f08';
  f.fillRect(0, 0, W, H);
  f.clearRect(CLOTH.x, CLOTH.y, CLOTH.w, CLOTH.h);
  const lac = f.createLinearGradient(0, CLOTH.y + CLOTH.h, 0, H);
  lac.addColorStop(0, '#3a160b');
  lac.addColorStop(1, '#120503');
  f.fillStyle = lac;
  f.fillRect(0, CLOTH.y + CLOTH.h, W, H - CLOTH.y - CLOTH.h);
  f.strokeStyle = '#b8873a';
  f.lineWidth = 2;
  f.strokeRect(CLOTH.x - 7, CLOTH.y - 7, CLOTH.w + 14, CLOTH.h + 14);
  f.strokeStyle = 'rgba(184, 135, 58, 0.45)';
  f.lineWidth = 1;
  f.strokeRect(CLOTH.x - 14, CLOTH.y - 14, CLOTH.w + 28, CLOTH.h + 28);
  // Wolkenkragen-Ecken
  f.fillStyle = '#b8873a';
  for (const [x, y] of [[CLOTH.x - 7, CLOTH.y - 7], [CLOTH.x + CLOTH.w + 7, CLOTH.y - 7], [CLOTH.x - 7, CLOTH.y + CLOTH.h + 7], [CLOTH.x + CLOTH.w + 7, CLOTH.y + CLOTH.h + 7]]) {
    f.beginPath();
    f.arc(x, y, 6, 0, Math.PI * 2);
    f.fill();
  }
  // Der Rahmen liegt außerhalb des Tuchs, die Puppen bleiben im Tuch: also gleich in die Bühne backen
  // (eine ganze Bildfläche weniger pro Bild)
  c.drawImage(frame, 0, 0);
}

function star(s, x, y, r) {
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    if (i === 0) s.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else s.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  s.closePath();
}

// ---------------------------------------------------------------- Puppe zeichnen

function drawPart(ctx, p, x, y, angle, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  ctx.drawImage(p.c, p.x, p.y, p.w, p.h);
  ctx.restore();
}

// Lage einer Puppe zur Zeit t: { x, phase, turn (0…1 Kopf zurück), wave, alpha, grow }
function poseOf(member, t) {
  const since = t - member.start;
  if (since < 0) return null;
  const walk = DOOR_X + 10;
  let dist = since * SPEED;
  let turn = 0, wave = 0;
  if (member.pauseAt) {
    const reachPause = (member.pauseAt - walk) / SPEED;
    if (since > reachPause) {
      const inPause = since - reachPause;
      if (inPause < member.pause) {
        dist = member.pauseAt - walk;
        const k = inPause / member.pause;
        turn = smooth(k / 0.2) * (1 - smooth((k - 0.8) / 0.2));
        wave = turn * Math.sin(inPause * 11);
      } else dist = member.pauseAt - walk + (inPause - member.pause) * SPEED;
    }
  }
  const x = walk + dist;
  const into = (x - WALK_END) / 60; // im Tunnel: wächst und verblasst
  if (into > 1) return null;
  const enter = clamp(since / 0.5);
  return {
    x,
    phase: dist / 26,
    moving: !turn,
    turn,
    wave,
    alpha: enter * (1 - smooth(into)),
    grow: 1 + (1 - enter) * 0.14 + Math.max(0, into) * 0.25,
  };
}

function drawPuppet(ctx, member, pose, t, seed) {
  const P = PUPPETS[member.kind];
  const s = P.scale * pose.grow * 1.34;
  // Zittern der Hand: wenige Pixel, langsam
  const tremor = Math.sin(t * 1.7 + seed) * 0.016 + Math.sin(t * 3.3 + seed * 2) * 0.008;
  const bob = pose.moving ? -Math.abs(Math.sin(pose.phase)) * 4 : 0;
  const swing = pose.moving ? Math.sin(pose.phase) : 0;
  const hipY = GROUND - 82 * s + bob;
  ctx.save();
  ctx.globalAlpha = pose.alpha;
  ctx.translate(pose.x, hipY);
  ctx.rotate(tremor);
  ctx.scale(s, s);
  // Führungsstäbe (grau, vom Hals und von der vorderen Hand schräg nach unten aus dem Bild)
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = pose.alpha * 0.28;
  ctx.strokeStyle = '#3a2a1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -76);
  ctx.lineTo(-60, 260);
  ctx.moveTo(10, -10);
  ctx.lineTo(40, 260);
  ctx.stroke();
  ctx.restore();
  const backArm = P.backArmAngle ?? -swing * 0.38;
  const frontArm = P.frontArmAngle ?? swing * 0.38;
  // hinten nach vorn: hinterer Arm, hinteres Bein, Rumpf, vorderes Bein, Kopf, vorderer Arm
  const waveArm = pose.wave ? -2.4 + pose.wave * 0.35 : backArm;
  drawPart(ctx, P.armBack, 0, -66, pose.turn ? waveArm : backArm);
  drawPart(ctx, P.legs, -4, 0, -swing * 0.42);
  drawPart(ctx, P.body, 0, 0, 0);
  drawPart(ctx, P.legs, 4, 0, swing * 0.42);
  drawPart(ctx, P.head, 0, -76, (pose.turn ? 0.08 : 0) + tremor * 0.5, pose.turn > 0.5 ? -1 : 1);
  drawPart(ctx, P.armFront, 2, -66, frontArm);
  ctx.restore();
}

// ---------------------------------------------------------------- Film

export function createProcessionFilm({ onStep = () => {}, onLamp = () => {}, onLeave = () => {}, onOff = () => {} } = {}) {
  prepare();
  let t = 0;
  const fired = new Set();
  const once = (key, cond, fn) => {
    if (cond && !fired.has(key)) {
      fired.add(key);
      fn();
    }
  };
  return {
    get finished() { return t >= FILM_LENGTH; },
    update(dt) {
      t += dt;
      once('lamp', t > 0.7, onLamp);
      CAST.forEach((m, i) => {
        once(`step${i}`, t > m.start, () => onStep(i));
        const pose = poseOf(m, t);
        once(`leave${i}`, pose && pose.x > WALK_END, () => onLeave(i));
      });
      once('off', t > FILM_LENGTH - 1.5, onOff);
    },
    draw(ctx) {
      // Licht: anfangs dunkel bis auf die Tunnelöffnung, dann flammt die Lampe auf (Überschwingen);
      // am Ende wird sie weggetragen, die Tunnelöffnung bleibt zuletzt
      const on = t < 0.7 ? 0 : t < 1.3 ? smooth((t - 0.7) / 0.35) * (1 + 0.18 * Math.sin(((t - 0.7) / 0.6) * Math.PI)) : 1;
      const off = smooth((t - (FILM_LENGTH - 1.5)) / 1.1);
      const flicker = 1 + 0.035 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.02 * Math.sin(t * 23);
      const light = clamp(on * (1 - off)) * flicker;

      ctx.save();
      ctx.drawImage(stage, 0, 0, W, H);
      ctx.save();
      ctx.beginPath();
      ctx.rect(CLOTH.x, CLOTH.y, CLOTH.w, CLOTH.h);
      ctx.clip();
      ctx.globalCompositeOperation = 'multiply';
      CAST.forEach((m, i) => {
        const pose = poseOf(m, t);
        if (pose) drawPuppet(ctx, m, pose, t, i * 1.9);
      });
      // Lampe flackert, Dunkel am Anfang/Ende
      ctx.globalCompositeOperation = 'source-over';
      const dark = 1 - Math.min(1, light);
      if (dark > 0.002) {
        ctx.fillStyle = `rgba(14, 6, 2, ${Math.min(0.97, dark * 0.97)})`;
        ctx.fillRect(CLOTH.x, CLOTH.y, CLOTH.w, CLOTH.h);
      }
      if (light > 1) {
        ctx.fillStyle = `rgba(255, 210, 150, ${(light - 1) * 0.5})`;
        ctx.fillRect(CLOTH.x, CLOTH.y, CLOTH.w, CLOTH.h);
      }
      // die Tunnelöffnung glüht immer (das Loch aus Licht), am Anfang allein
      const hole = t < 0.7 ? smooth(t / 0.6) : 1 - smooth((t - (FILM_LENGTH - 0.5)) / 0.5);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(0.55 * hole * flicker);
      ctx.drawImage(tunnelGlow, TUNNEL.x - 170, (TUNNEL.top + GROUND) / 2 - 180, 340, 340);
      ctx.restore();
      // warmer Schein auf der Innenkante des Rahmens
      ctx.globalAlpha = 0.25 * light;
      ctx.strokeStyle = '#ffcf8a';
      ctx.lineWidth = 2;
      ctx.strokeRect(CLOTH.x - 2, CLOTH.y - 2, CLOTH.w + 4, CLOTH.h + 4);
      ctx.restore();
    },
  };
}

// Vorab backen (z. B. während der Durchsage), damit der Film ohne Ruckeln anfängt
export function prepareProcessionFilm() {
  prepare();
}
