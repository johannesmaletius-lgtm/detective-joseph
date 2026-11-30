// Das Bild der Überwachungskamera, die im Tunnel hängt – grün auf schwarz, grob gerastert.
//
// Es wird klein vorgezeichnet (240 × 180) und dann vergrößert: einmal winzig auf dem Bildschirm im
// Abteil, einmal groß in der Nahansicht (siehe crt.js).
//
//   const feed = new CameraFeed({ digit: 5 });
//   feed.update(dt);
//   const picture = feed.render({ train: 0…1, figure: 0…1 });   // ein <canvas>, das man mit drawImage zeichnet
//
// train  = der Zug rauscht gerade durch den Tunnel (0 = nein, 1 = ja)
// figure = jemand steht im Tunnel (0 = niemand, 1 = deutlich zu sehen)

export const FEED = { width: 240, height: 180 };
const VP = { x: 150, y: 78 };       // Fluchtpunkt: das Ende des Tunnels
const HALF_WIDTH = 118;             // halbe Tunnelbreite ganz vorne
const FLOOR = 82;                   // Boden unter dem Fluchtpunkt (ganz vorne)
const FONT = 'bold 10px "Courier New", "Courier", monospace';
const GREEN = (alpha) => `rgba(110, 255, 150, ${alpha})`;
const SCALE = 2;                    // doppelt so fein gerastert wie die Bildmaße
const RINGS = 12;                   // so viele Gewölbe-Ringe bis zum dunklen Ende
const LAMPS = [0.4, 3, 6];            // an diesen Ringen hängt eine Lampe von der Decke

export class CameraFeed {
  constructor({ digit, upsideDown = false }) {
    this.digit = String(digit);
    this.upsideDown = upsideDown;
    this.canvas = null;
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
  }

  render({ train = 0, figure = 0 } = {}) {
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.width = FEED.width * SCALE;
      this.canvas.height = FEED.height * SCALE;
    }
    const ctx = this.canvas.getContext('2d');
    const t = this.time;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.fillStyle = '#021208';
    ctx.fillRect(0, 0, FEED.width, FEED.height);

    ctx.save();
    // Die Kamera hängt kopfüber unter der Tunneldecke: das Bild steht auf dem Kopf (Gleis oben, Lampen unten,
    // die Ziffer an der Wand sieht aus wie ihr Spiegelbild über Kopf – eine 9 wirkt wie eine 6).
    // Nur die Einblendungen der Kamera (Name, Uhr, REC) stehen richtig herum.
    if (this.upsideDown) {
      ctx.translate(FEED.width, FEED.height);
      ctx.rotate(Math.PI);
    }
    if (train > 0) ctx.translate(Math.sin(t * 61) * 1.5 * train, Math.sin(t * 47) * 1.5 * train); // alles wackelt
    this.drawTunnel(ctx, t, train);
    if (figure > 0) this.drawFigure(ctx, figure, t);
    if (train > 0) this.drawTrain(ctx, t, train);
    ctx.restore();

    // Einblendungen der Kamera
    ctx.font = FONT;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = GREEN(0.95);
    ctx.fillText('KAM 1  TUNNEL', 8, 7);
    ctx.fillText('00:00:00', 8, FEED.height - 17); // die Uhr steht
    if (Math.floor(t * 1.2) % 2 === 0) {
      ctx.beginPath();
      ctx.arc(FEED.width - 44, 12, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'right';
    ctx.fillText('REC', FEED.width - 10, 7);
    // Ecken des Sucherrahmens
    ctx.strokeStyle = GREEN(0.6);
    ctx.lineWidth = 1;
    for (const [x, y, dx, dy] of [[6, 22, 1, 1], [FEED.width - 6, 22, -1, 1], [6, FEED.height - 22, 1, -1], [FEED.width - 6, FEED.height - 22, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(x, y + dy * 10);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * 14, y);
      ctx.stroke();
    }

    // Bildstörungen: helle Punkte, Rauschen und ein wandernder Streifen
    ctx.fillStyle = GREEN(0.5);
    for (let i = 0; i < 60; i++) ctx.fillRect(Math.random() * FEED.width, Math.random() * FEED.height, 0.5, 0.5);
    const bar = ((t * 38) % (FEED.height + 60)) - 30;
    ctx.fillStyle = GREEN(0.06);
    ctx.fillRect(0, bar, FEED.width, 22);
    return this.canvas;
  }

  // Die Röhre: gemauertes Gewölbe in Perspektive, Hängelampen, Kabel, Gleis, die große Ziffer an der Wand
  drawTunnel(ctx, t, train) {
    const flicker = 0.8 + 0.2 * Math.sin(t * 23) * Math.sin(t * 7.1);
    // Ringe des Gewölbes: vorne hell, nach hinten dunkler
    for (let k = RINGS; k >= 0; k--) {
      const s = ringScale(k);
      const lit = 1 / (1 + k * 0.35);
      ctx.fillStyle = `rgb(${Math.round(3 + 9 * lit)}, ${Math.round(22 + 60 * lit)}, ${Math.round(10 + 28 * lit)})`;
      arch(ctx, s);
      ctx.fill();
    }
    ctx.fillStyle = '#010502'; // das schwarze Loch am Ende
    arch(ctx, ringScale(RINGS + 2));
    ctx.fill();
    // Licht der Hängelampen auf dem Gewölbe
    LAMPS.forEach((k) => {
      const s = ringScale(k);
      const p = archPoint(s, 0.5);
      const g = ctx.createRadialGradient(p.x, p.y + 14 * s, 0, p.x, p.y + 14 * s, 70 * s);
      g.addColorStop(0, GREEN(0.32 * flicker));
      g.addColorStop(1, GREEN(0));
      ctx.fillStyle = g;
      ctx.fillRect(p.x - 80 * s, p.y - 60 * s, 160 * s, 160 * s);
    });
    // Ziegel: Fugen quer (Ringe) und längs (zum Fluchtpunkt), versetzt
    ctx.lineWidth = 0.5;
    for (let k = 0; k < RINGS; k++) {
      const s0 = ringScale(k), s1 = ringScale(k + 1);
      ctx.strokeStyle = GREEN(0.08 + 0.3 / (1 + k * 0.4));
      arch(ctx, s0, true);
      ctx.stroke();
      const n = 26;
      for (let i = 1; i < n; i++) {
        const u = (i + (k % 2) * 0.5) / n;
        if (u >= 1) continue;
        const a = archPoint(s0, u), b = archPoint(s1, u);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    // Kabelbündel an der rechten Wand, mit Schellen
    ctx.strokeStyle = GREEN(0.45);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k <= RINGS; k++) {
      const p = archPoint(ringScale(k), 0.66);
      if (k === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    // Boden: Schotter, Schwellen, Schienen
    ctx.fillStyle = 'rgba(2, 14, 7, 0.85)';
    ctx.beginPath();
    const fl = archPoint(1.3, 0), fr = archPoint(1.3, 1), bl = archPoint(ringScale(RINGS + 2), 0), br = archPoint(ringScale(RINGS + 2), 1);
    ctx.moveTo(fl.x, fl.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(fr.x, fr.y);
    ctx.lineTo(FEED.width, FEED.height);
    ctx.lineTo(0, FEED.height);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 160; i++) {
      const k = Math.pow(((i * 0.6180339) % 1), 1.6) * RINGS;
      const s = ringScale(k);
      const x = VP.x + (((i * 0.4142) % 1) - 0.5) * 2 * HALF_WIDTH * 0.8 * s, y = VP.y + FLOOR * s;
      ctx.fillStyle = GREEN(0.12 + 0.2 * s);
      ctx.fillRect(x, y - 1, 1.2 * s + 0.4, 0.8 * s + 0.3);
    }
    for (let k = 0; k < 24; k++) {
      const s = 1.3 / (1 + k * 0.22);
      ctx.fillStyle = GREEN(0.12 + 0.3 * Math.min(1, s));
      ctx.fillRect(VP.x - 40 * s, VP.y + FLOOR * s - 1.6 * s, 80 * s, 2.4 * s);
    }
    for (const side of [-1, 1]) {
      ctx.strokeStyle = GREEN(0.85);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(VP.x + side * 28 * 0.1, VP.y + FLOOR * 0.1);
      ctx.lineTo(VP.x + side * 28 * 1.4, VP.y + FLOOR * 1.4);
      ctx.stroke();
    }
    // Hängelampen: Kabel von der Decke, Schirm, heller Kolben
    LAMPS.forEach((k) => {
      const s = ringScale(k);
      const p = archPoint(s, 0.5);
      const drop = 16 * s;
      ctx.strokeStyle = GREEN(0.8);
      ctx.lineWidth = Math.max(0.6, 1.2 * s);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, p.y + drop);
      ctx.stroke();
      ctx.fillStyle = GREEN(0.85);
      ctx.beginPath();
      ctx.moveTo(p.x - 9 * s, p.y + drop + 6 * s);
      ctx.lineTo(p.x + 9 * s, p.y + drop + 6 * s);
      ctx.lineTo(p.x + 3 * s, p.y + drop);
      ctx.lineTo(p.x - 3 * s, p.y + drop);
      ctx.closePath();
      ctx.fill();
      const bulb = ctx.createRadialGradient(p.x, p.y + drop + 5 * s, 0, p.x, p.y + drop + 5 * s, 9 * s);
      bulb.addColorStop(0, GREEN(1 * flicker));
      bulb.addColorStop(1, GREEN(0));
      ctx.fillStyle = bulb;
      ctx.fillRect(p.x - 10 * s, p.y + drop - 5 * s, 20 * s, 20 * s);
    });

    // Die Ziffer: groß in weißer Farbe auf die linke Wand gemalt, in einem Rahmen
    const near = { x: VP.x - HALF_WIDTH * 0.97, top: VP.y - 6, bottom: VP.y + 58 };
    const far = { x: VP.x - HALF_WIDTH * 0.58, top: VP.y - 3, bottom: VP.y + 35 };
    const bright = Math.min(1, 0.85 + 0.6 * train);
    ctx.fillStyle = 'rgba(2, 18, 9, 0.85)';
    ctx.beginPath();
    ctx.moveTo(near.x, near.top);
    ctx.lineTo(far.x, far.top);
    ctx.lineTo(far.x, far.bottom);
    ctx.lineTo(near.x, near.bottom);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = GREEN(0.85 * bright);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.transform(0.86, -0.13, 0, 1, (near.x + far.x) / 2 + 1, (near.top + near.bottom + far.top + far.bottom) / 4 + 6);
    ctx.font = 'bold 44px "Trebuchet MS", "Arial", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = GREEN(0.95 * bright);
    ctx.fillText(this.digit, 0, 0);
    ctx.restore();
  }

  // Der Zug rauscht durch: dunkler Wagenkasten, erleuchtete Fenster ziehen als Streifen vorbei
  drawTrain(ctx, t, train) {
    ctx.fillStyle = `rgba(1, 10, 5, ${0.85 * train})`;
    ctx.beginPath();
    ctx.moveTo(VP.x - 3, VP.y - 6);
    ctx.lineTo(VP.x + 5, VP.y - 6);
    ctx.lineTo(VP.x + 96, VP.y - 86);
    ctx.lineTo(VP.x + 96, FEED.height);
    ctx.lineTo(VP.x - 74, FEED.height);
    ctx.lineTo(VP.x - 74, VP.y - 86);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const p = (t * 2.6 + i / 9) % 1;
      const s = 0.1 + p * p * 1.5;
      ctx.fillStyle = GREEN((0.35 + 0.6 * p) * train);
      ctx.fillRect(VP.x - 58 * s, VP.y - 34 * s, 22 * s, 20 * s);
      ctx.fillRect(VP.x - 30 * s, VP.y - 34 * s, 22 * s, 20 * s);
    }
    ctx.fillStyle = GREEN(0.1 * train * (0.5 + 0.5 * Math.sin(t * 40)));
    ctx.fillRect(0, 0, FEED.width, FEED.height);
  }

  // Jemand steht rechts neben dem Gleis und sieht in die Kamera: Mütze, Mantel, Schal, Beine
  drawFigure(ctx, alpha, t) {
    const x = VP.x + 46, feet = VP.y + 50, h = 48;
    const y = (f) => feet - h * f;   // f = Anteil der Körperhöhe von unten
    ctx.save();
    ctx.globalAlpha = alpha;
    // heller Schein der Lampe hinter ihm
    const g = ctx.createRadialGradient(x, y(0.6), 2, x, y(0.6), 30);
    g.addColorStop(0, GREEN(0.25));
    g.addColorStop(1, GREEN(0));
    ctx.fillStyle = g;
    ctx.fillRect(x - 30, y(1.2), 60, 70);
    ctx.fillStyle = '#010502';
    ctx.strokeStyle = GREEN(0.7);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    // Beine
    ctx.moveTo(x - 5, y(0));
    ctx.lineTo(x - 4, y(0.4));
    ctx.lineTo(x + 4, y(0.4));
    ctx.lineTo(x + 5, y(0));
    ctx.lineTo(x + 2, y(0));
    ctx.lineTo(x, y(0.3));
    ctx.lineTo(x - 2, y(0));
    ctx.closePath();
    // Mantel mit Schultern und Armen
    ctx.moveTo(x - 7, y(0.34));
    ctx.lineTo(x - 9, y(0.72));
    ctx.quadraticCurveTo(x - 9, y(0.8), x - 5, y(0.8));
    ctx.lineTo(x + 5, y(0.8));
    ctx.quadraticCurveTo(x + 9, y(0.8), x + 9, y(0.72));
    ctx.lineTo(x + 7, y(0.34));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Kopf und Mütze mit Schirm
    ctx.beginPath();
    ctx.arc(x, y(0.87), 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 5, y(0.9));
    ctx.quadraticCurveTo(x, y(1.04), x + 5, y(0.9));
    ctx.lineTo(x + 8, y(0.89));
    ctx.lineTo(x - 5, y(0.89));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Schal: hell, ein Ende weht
    ctx.strokeStyle = GREEN(1);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 5, y(0.79));
    ctx.lineTo(x + 5, y(0.79));
    ctx.moveTo(x + 3, y(0.79));
    ctx.quadraticCurveTo(x + 8, y(0.68), x + 7 + Math.sin(t * 3) * 1.5, y(0.56));
    ctx.stroke();
    // Augen leuchten
    ctx.fillStyle = GREEN(0.95);
    ctx.fillRect(x - 2.2, y(0.88), 1.2, 1);
    ctx.fillRect(x + 1, y(0.88), 1.2, 1);
    ctx.restore();
  }
}

// Umriss des Tunnels im Maßstab s (1 = ganz vorne, kleiner = weiter hinten); open = ohne Bodenlinie
function arch(ctx, s, open = false) {
  const half = HALF_WIDTH * s, floor = VP.y + FLOOR * s, spring = VP.y - 8 * s;
  ctx.beginPath();
  ctx.moveTo(VP.x - half, floor);
  ctx.lineTo(VP.x - half, spring);
  ctx.ellipse(VP.x, spring, half, 72 * s, 0, Math.PI, 0);
  ctx.lineTo(VP.x + half, floor);
  if (!open) ctx.closePath();
}

// Ein Punkt auf dem Umriss: u = 0 links unten, 0,5 oben in der Mitte, 1 rechts unten
function archPoint(s, u) {
  const half = HALF_WIDTH * s, floor = VP.y + FLOOR * s, spring = VP.y - 8 * s, wall = floor - spring;
  const arc = Math.PI * (half + 72 * s) / 2;
  const total = wall * 2 + arc;
  const d = u * total;
  if (d <= wall) return { x: VP.x - half, y: floor - d };
  if (d >= wall + arc) return { x: VP.x + half, y: spring + (d - wall - arc) };
  const a = Math.PI + ((d - wall) / arc) * Math.PI;
  return { x: VP.x + Math.cos(a) * half, y: spring + Math.sin(a) * 72 * s };
}

function ringScale(k) {
  return 1.3 / (1 + k * 0.32);
}
