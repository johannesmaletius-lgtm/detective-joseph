// Wagen 10: kurze Zwischensequenz beim Betreten – im Stil „Oscilloscope Math“ aus Lemo-Opuscar
// (github.com/lemomo-ai/lemo-opuscar, styles/oscilloscope-math/STYLE.md), passend zum Lautsprecherwagen:
// Die Stimme des Schaffners als grüner Elektronenstrahl auf einem Leuchtschirm.
//
// Regeln aus dem Stil, hier übernommen:
// - Licht statt Farbe: alles leuchtet (Kern + weicher Schein), nichts ist flächig gefüllt; neue Punkte weiß-heiß.
// - Eine Phosphorfarbe (grün) für das Signal, blasser für Raster und Text; Bernstein NUR für Messungen.
// - Der Bildschirm ist Glas vor einer Welt: Anzeigen und Untertitel stehen fest, das Signal läuft dahinter.
// - Anzeigen rechnen live aus dem, was gezeichnet ist (die Lautstärke ist die echte Hüllkurve des Strahls).
// - Übergänge kommen aus dem Gerät: Einschalten (Punkt → Linie → Raster), STOP, das Signal formt sich zu
//   etwas Neuem (hier: zum Totenkopf des Schaffners), am Ende Ausschalten (Bild → Linie → Punkt).
// Gerechnet wird in Echtzeit auf dem Canvas, ohne Weichzeichner (iPad): Schein = breite, blasse Linie unter
// einer schmalen hellen.

export const FILM_LENGTH = 9.6;

// Zeitpunkte (Sekunden), an denen das Drehbuch Geräusche spielt
export const FILM_CUES = [
  { at: 0.5, sound: 'power' },
  { at: 1.7, sound: 'speaker' },
  { at: 4.4, sound: 'click' },
  { at: 5.6, sound: 'dread' },
  { at: 8.15, sound: 'lightsOff' },
];

const SCREEN = '#010402';
const BEAM = '77, 255, 136';     // #4DFF88
const TEXT = '141, 255, 176';    // #8DFFB0
const HOT = '230, 255, 236';     // #E6FFEC
const AMBER = '255, 181, 71';    // #FFB547
const MONO = '"Courier New", Courier, monospace';
const SERIF = 'Georgia, "Times New Roman", serif';

// Bildschirm (Raster 10 × 8 Teile)
const SX = 200, SY = 92, SW = 880, SH = 512, DIV = SW / 10;
const CY = SY + SH / 2;
const N = 260; // Punkte auf der Strahllinie
const STOP = 4.4; // hier hält das Signal an (mitten in der Durchsage)

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v) => v * v * (3 - 2 * v);
const span = (t, a, b) => clamp((t - a) / (b - a));

// Silben der Durchsage „Nächster Halt: der Tunnel.“ – Lautstärke über die Zeit (die Hüllkurve)
const SYLLABLES = [[0.0, 0.28, 1], [0.32, 0.55, 0.8], [0.72, 1.02, 0.95], [1.06, 1.22, 0.6], [1.5, 1.72, 0.7], [1.76, 2.0, 1], [2.04, 2.36, 0.75]];
function envelope(s) {
  let e = 0.03;
  for (const [a, b, k] of SYLLABLES) {
    if (s < a || s > b) continue;
    const u = (s - a) / (b - a);
    e = Math.max(e, k * Math.sin(Math.PI * u) ** 0.7);
  }
  return e;
}

// Die Strahllinie als Stimme: Grundton + Obertöne, gewichtet mit der Hüllkurve. x = 0 … 1 über den Schirm.
function voiceY(x, time) {
  const s = time - 1.9 - (1 - x) * 0.9; // läuft von rechts nach links durch
  const e = envelope(s);
  const w = Math.sin(x * 92 + time * 31) * 0.55 + Math.sin(x * 211 - time * 47) * 0.3 + Math.sin(x * 37 + time * 13) * 0.25;
  return -e * w * SH * 0.34;
}

// Umriss des Totenkopfs (wie auf den Bildschirmen im Zug) als eine geschlossene Linie aus N Punkten
const SKULL = (() => {
  const pts = [];
  const cx = 640, cy = CY - 30, r = 150;
  const path = [];
  // Schädeldach: großer Bogen von links unten über oben nach rechts unten
  for (let i = 0; i <= 60; i++) {
    const a = Math.PI * 0.82 + (i / 60) * Math.PI * 1.36;
    path.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.95]);
  }
  // rechte Wange und Kiefer
  path.push([cx + 112, cy + 120], [cx + 96, cy + 150], [cx + 76, cy + 196]);
  // Zähne (Zickzack) von rechts nach links
  for (let i = 0; i <= 8; i++) path.push([cx + 76 - i * 19, cy + 196 + (i % 2 ? 22 : 0)]);
  path.push([cx - 96, cy + 150], [cx - 112, cy + 120]);
  path.push(path[0]);
  // gleichmäßig auf N Punkte verteilen
  const lengths = [0];
  for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = lengths[lengths.length - 1];
  let j = 1;
  for (let i = 0; i < N; i++) {
    const d = (i / (N - 1)) * total;
    while (j < path.length - 1 && lengths[j] < d) j++;
    const u = (d - lengths[j - 1]) / (lengths[j] - lengths[j - 1] || 1);
    pts.push([path[j - 1][0] + (path[j][0] - path[j - 1][0]) * u, path[j - 1][1] + (path[j][1] - path[j - 1][1]) * u]);
  }
  return pts;
})();

function beam(ctx, pts, alpha = 1, width = 2.4) {
  if (pts.length < 2) return;
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  };
  ctx.lineJoin = ctx.lineCap = 'round';
  trace();
  ctx.strokeStyle = `rgba(${BEAM}, ${0.12 * alpha})`;
  ctx.lineWidth = width * 6;
  ctx.stroke();
  ctx.strokeStyle = `rgba(${BEAM}, ${0.28 * alpha})`;
  ctx.lineWidth = width * 2.6;
  ctx.stroke();
  ctx.strokeStyle = `rgba(${BEAM}, ${0.95 * alpha})`;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = `rgba(${HOT}, ${0.55 * alpha})`;
  ctx.lineWidth = width * 0.4;
  ctx.stroke();
}

function hotDot(ctx, x, y, r, alpha = 1) {
  ctx.fillStyle = `rgba(${BEAM}, ${0.18 * alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(${HOT}, ${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function graticule(ctx, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(${TEXT}, ${0.32 * alpha})`;
  for (let i = 0; i <= 10; i++) for (let y = SY; y <= SY + SH; y += DIV / 5) ctx.fillRect(SX + i * DIV - 1, y - 1, 2, 2);
  for (let j = 0; j <= 8; j++) for (let x = SX; x <= SX + SW; x += DIV / 5) ctx.fillRect(x - 1, SY + j * DIV - 1, 2, 2);
  ctx.strokeStyle = `rgba(${TEXT}, ${0.42 * alpha})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(SX, CY);
  ctx.lineTo(SX + SW, CY);
  ctx.moveTo(640, SY);
  ctx.lineTo(640, SY + SH);
  for (let x = SX; x <= SX + SW; x += DIV / 5) {
    ctx.moveTo(x, CY - 5);
    ctx.lineTo(x, CY + 5);
  }
  ctx.stroke();
  ctx.restore();
}

// Text, den der Strahl Buchstabe für Buchstabe schreibt (der neueste Buchstabe glüht weiß)
function typed(ctx, str, x, y, progress, { font = `bold 19px ${MONO}`, color = TEXT, align = 'left', alpha = 1 } = {}) {
  const n = Math.floor(clamp(progress) * str.length);
  if (n <= 0) return;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = `rgba(${color}, ${alpha})`;
  const shown = str.slice(0, n);
  ctx.fillText(shown, x, y);
  if (n < str.length && align === 'left') {
    const w = ctx.measureText(shown).width;
    ctx.fillStyle = `rgba(${HOT}, ${alpha})`;
    ctx.fillText(str[n], x + w, y);
  }
}

function subtitle(ctx, line, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(1, 4, 2, ${0.7 * alpha})`;
  ctx.fillRect(SX + 8, SY + SH - 70, 560, 56);
  ctx.fillStyle = `rgba(${TEXT}, ${0.9 * alpha})`;
  ctx.fillRect(SX + 18, SY + SH - 60, 3, 36);
  ctx.font = `italic 28px ${SERIF}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgba(${TEXT}, ${alpha})`;
  ctx.fillText(line, SX + 32, SY + SH - 42);
  ctx.restore();
}

// Ein Bild der Zwischensequenz zur Zeit t (Sekunden)
export function drawFilm(ctx, t) {
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 1280, 720);

  // Ausschalten: das Bild wird zur Linie, dann zum Punkt
  const off = span(t, 8.1, 8.6), dot = span(t, 8.6, 9.0);
  const squeezeY = 1 - ease(off) * 0.995, squeezeX = 1 - ease(dot) * 0.995;

  // Leuchtschirm: fast schwarz, leicht grüner Schimmer zur Mitte
  const g = ctx.createRadialGradient(640, CY, 40, 640, CY, 620);
  g.addColorStop(0, '#0b2412');
  g.addColorStop(1, SCREEN);
  ctx.fillStyle = g;
  ctx.globalAlpha = clamp(t / 0.6) * (1 - dot);
  ctx.fillRect(0, 0, 1280, 720);
  ctx.globalAlpha = 1;

  if (t >= 9.0) {
    // Nachleuchten des letzten Punkts
    hotDot(ctx, 640, CY, 3, clamp(1 - (t - 9.0) / 0.5));
    ctx.restore();
    return;
  }

  ctx.translate(640, CY);
  ctx.scale(squeezeX, squeezeY);
  ctx.translate(-640, -CY);

  // 1) Einschalten: Punkt → Linie → Raster
  const on = span(t, 0.5, 1.1);
  if (t < 0.5) {
    hotDot(ctx, 640, CY, 3 * clamp(t / 0.3), 1);
  } else if (on < 1) {
    const half = ease(on) * SW / 2;
    beam(ctx, [[640 - half, CY], [640 + half, CY]], 1, 2.6);
    hotDot(ctx, 640 - half, CY, 2.4);
    hotDot(ctx, 640 + half, CY, 2.4);
  }
  graticule(ctx, span(t, 1.0, 1.8));

  // 2) Die Stimme läuft durch (1,7 … 5,0 s), dann STOP, dann formt sie sich zum Totenkopf (5,4 … 6,6 s)
  const morph = ease(span(t, 5.4, 6.6));
  const frozen = Math.min(t, STOP);
  if (on >= 1) {
    const pts = [];
    let peak = 0;
    for (let i = 0; i < N; i++) {
      const x = i / (N - 1);
      const vy = t < 1.7 ? 0 : voiceY(x, frozen) * clamp((t - 1.7) / 0.4);
      peak = Math.max(peak, Math.abs(vy));
      const wx = SX + x * SW, wy = CY + vy;
      // für den Totenkopf: der Strahl läuft einmal um den Umriss
      const [kx, ky] = SKULL[i];
      pts.push([wx + (kx - wx) * morph, wy + (ky - wy) * morph]);
    }
    const flick = t > 6.6 ? 0.82 + 0.18 * Math.sin(t * 41) * Math.sin(t * 7) : 1;
    beam(ctx, pts, flick, 2.4);
    if (t < STOP) hotDot(ctx, pts[N - 1][0], pts[N - 1][1], 2.6);
    // Augen und Nase des Totenkopfs entstehen erst, wenn der Umriss steht
    const eyes = span(t, 6.2, 6.8);
    if (eyes > 0) {
      ctx.globalAlpha = eyes * flick;
      for (const ex of [-56, 56]) {
        const eye = [];
        for (let a = 0; a <= 24; a++) eye.push([640 + ex + Math.cos((a / 24) * Math.PI * 2) * 30 * eyes, CY - 20 + Math.sin((a / 24) * Math.PI * 2) * 36 * eyes]);
        beam(ctx, eye, 1, 2.2);
      }
      beam(ctx, [[640, CY + 36], [626, CY + 72], [654, CY + 72], [640, CY + 36]], 1, 2.2);
      ctx.globalAlpha = 1;
    }

    // Anzeigen fest auf dem Glas – live aus dem Strahl gerechnet
    const hud = span(t, 1.2, 2.2);
    typed(ctx, 'KANAL 10 · LAUTSPRECHERWAGEN', SX + 14, SY - 18, hud * 1.2);
    typed(ctx, 'AUSGANG: ALLE WAGEN', SX + SW - 14, SY - 18, hud, { align: 'right' });
    const level = Math.round((peak / (SH * 0.4)) * 100);
    if (t > 1.7 && t < 8.1) {
      typed(ctx, `PEGEL  = ${String(t < STOP ? level : (stopLevel ??= Math.round((voiceAt(STOP) / (SH * 0.4)) * 100))).padStart(3, ' ')} %`, SX + SW - 14, SY + SH + 34, 1, { align: 'right' });
      typed(ctx, 'ZEIT/DIV = 50 ms', SX + 14, SY + SH + 34, 1);
    }
    // STOP in Bernstein: angehalten, und die Messung zeigt, wer spricht
    if (t > STOP && t < 8.1) {
      typed(ctx, 'STOP', 640, SY - 18, 1, { color: AMBER, align: 'center', font: `bold 22px ${MONO}`, alpha: 0.6 + 0.4 * Math.sin(t * 9) ** 2 });
      const m = span(t, STOP + 0.1, STOP + 0.4) * (1 - span(t, 5.3, 5.7));
      if (m > 0) {
        ctx.strokeStyle = `rgba(${AMBER}, ${0.85 * m})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([8, 6]);
        for (const x of [SX + SW * 0.28, SX + SW * 0.71]) {
          ctx.beginPath();
          ctx.moveTo(x, SY);
          ctx.lineTo(x, SY + SH);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        typed(ctx, 'QUELLE = SCHAFFNER', 640, SY + 40, 1, { color: AMBER, align: 'center', alpha: m });
      }
    }
    subtitle(ctx, '„Nächster Halt: der Tunnel.“', span(t, 2.0, 2.4) * (1 - span(t, 4.2, 4.5)));
    subtitle(ctx, '„Bitte bleiben Sie ruhig sitzen.“', span(t, 6.8, 7.1) * (1 - span(t, 7.9, 8.1)));
  }
  ctx.restore();
}

let stopLevel = null; // Pegel beim Anhalten (einmal ausgerechnet, nicht in jedem Bild)
function voiceAt(time) {
  let peak = 0;
  for (let i = 0; i < N; i += 4) peak = Math.max(peak, Math.abs(voiceY(i / (N - 1), time)));
  return peak;
}
