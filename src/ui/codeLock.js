import { View } from '../puzzles/view.js';
import { roundedRect } from './text.js';
import { drawSymbol } from './symbols.js';

// Nahansicht eines Zahlenschlosses mit drehbaren Rädchen.
//
//   const opened = await codeLock.open({
//     id: 'door',                                   // jedes Schloss merkt sich seine Rädchen
//     digits: 4,
//     symbols: ['tunnel', 'lanternLeft', 'lanternRight', 'tower'],  // (optional) Zeichen über den Rädchen
//     alphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',           // (optional) Buchstaben statt Ziffern auf den Rädchen
//     style: 'brass',                               // 'brass' (Messing) oder 'steel' (Stahl, z. B. am Koffer)
//     housing: 'padlock',                           // (optional) 'padlock' (Vorhängeschloss), 'door' (Türschild mit
//                                                   // Griff – Standard bei id 'door…'), 'hasp' (Vorhängeschloss an der
//                                                   // Überfalle eines Stahlschranks), 'canister' (Filmdose mit Gurt)
//     check: (code) => code === '5783',
//   });
//
// Pfeile drehen die Rädchen, ein Klick auf den Bügel (Türgriff, Riegel) probiert die Zahl aus.
// Rechtsklick, Esc oder ein Klick neben das Schloss schließt die Ansicht wieder.

const CENTER = { x: 640, y: 390 };
const WHEEL = { width: 66, height: 104, gap: 16 };
const ARROW_RADIUS = 20;

const STYLES = {
  brass: { top: '#e9bd62', bottom: '#8f5f22', engraving: '#5a3a12', plate: 'rgba(255, 236, 170, 0.28)' },
  steel: { top: '#b9c2c9', bottom: '#59626b', engraving: '#2c333a', plate: 'rgba(255, 255, 255, 0.22)' },
};

export class CodeLock extends View {
  constructor() {
    super();
    this.states = {};     // id → Rädchen (bleiben stehen, wenn man das Schloss später wieder ansieht)
    this.wheels = [];
    this.symbols = null;
    this.style = STYLES.brass;
    this.shake = 0;       // wackelt kurz, wenn die Zahl falsch ist
    this.unlocked = 0;    // 0 … 1: Bügel springt auf
    this.staysInDark = false;
    this.jams = {};       // id → { wrong, until }: kurze Schlösser (≤ 100 Möglichkeiten) klemmen nach 4 Fehlversuchen
    this.id = null;
    this.help = 'Pfeile oder Rädchen: Zahl drehen  ·  Bügel: öffnen  ·  Rechtsklick: zurück';
  }

  onOpen({ id = 'lock', digits = 2, check, symbols = null, style = 'brass', alphabet = '0123456789', housing }) {
    this.check = check;
    this.alphabet = alphabet;
    this.housing = housing ?? (id.startsWith('door') ? 'door' : 'padlock');
    const trigger = { door: 'Griff', canister: 'Riegel' }[this.housing] ?? 'Bügel';
    this.help = `Pfeile oder Rädchen: ${/^[0-9]+$/.test(alphabet) ? 'Zahl' : 'Buchstaben'} drehen  ·  ${trigger}: öffnen  ·  Rechtsklick: zurück`;
    this.unlocked = 0;
    this.shake = 0;
    this.symbols = symbols;
    this.style = STYLES[style] ?? STYLES.brass;
    this.id = id;
    this.states[id] ??= Array.from({ length: digits }, () => ({ value: 0, roll: 0 }));
    this.wheels = this.states[id];
  }

  get code() {
    return this.wheels.map((wheel) => this.alphabet[wheel.value]).join('');
  }

  // Maße des Schlosskörpers – breiter bei mehr Rädchen, höher mit Zeichen
  get body() {
    const wheelsWidth = this.wheels.length * WHEEL.width + (this.wheels.length - 1) * WHEEL.gap;
    if (this.housing === 'door') {
      // hohes Türschild: oben Zeichen, dann die Rädchen, unten der Griff
      const width = Math.max(260, wheelsWidth + 90);
      const height = this.symbols ? 560 : 500;
      return { width, height, top: 360 - height / 2 - 4, wheelsWidth };
    }
    if (this.housing === 'canister') return { width: wheelsWidth + 90, height: 250, top: 270, wheelsWidth };
    const width = Math.max(300, wheelsWidth + 96);
    const height = this.symbols ? 300 : 236;
    return { width, height, top: CENTER.y - height / 2, wheelsWidth };
  }

  // Position eines Rädchens (Mitte)
  wheelCenter(index) {
    const { wheelsWidth, top, height } = this.body;
    const x = CENTER.x - wheelsWidth / 2 + WHEEL.width / 2 + index * (WHEEL.width + WHEEL.gap);
    if (this.housing === 'door') return { x, y: top + (this.symbols ? 250 : 170) };
    if (this.housing === 'canister') return { x, y: top + height / 2 };
    return { x, y: top + height - 30 - 30 - WHEEL.height / 2 - 6 };
  }

  contains(point) {
    const { width, height, top } = this.body;
    if (this.housing === 'door') return Math.abs(point.x - CENTER.x) <= width / 2 + 160 && point.y >= top - 20 && point.y <= top + height + 20;
    if (this.housing === 'canister') return Math.hypot(point.x - CENTER.x, point.y - CAN.cy) <= CAN.r + 40;
    return Math.abs(point.x - CENTER.x) <= width / 2 + 40 && point.y >= top - 150 && point.y <= top + height + 30;
  }

  pointerDown(point) {
    if (this.unlocked > 0) return;
    for (let i = 0; i < this.wheels.length; i++) {
      const { x, y } = this.wheelCenter(i);
      const up = Math.hypot(point.x - x, point.y - (y - WHEEL.height / 2 - 30)) <= ARROW_RADIUS + 6;
      const down = Math.hypot(point.x - x, point.y - (y + WHEEL.height / 2 + 30)) <= ARROW_RADIUS + 6;
      const onWheel = Math.abs(point.x - x) <= WHEEL.width / 2 && Math.abs(point.y - y) <= WHEEL.height / 2;
      if (up || down || onWheel) {
        const wheel = this.wheels[i];
        const step = down ? -1 : 1;
        const count = this.alphabet.length;
        wheel.value = (wheel.value + step + count) % count;
        wheel.roll = step;
        this.sound('wheel');
        return;
      }
    }
    if (this.onShackle(point)) {
      // Gegen stures Durchprobieren: Ein kurzes Schloss klemmt nach 4 Fehlversuchen eine Weile
      const small = this.alphabet.length ** this.wheels.length <= 100;
      const jam = (this.jams[this.id] ??= { wrong: 0, until: 0 });
      if (small && performance.now() < jam.until) {
        this.shake = 1;
        this.sound('locked');
        return;
      }
      if (this.check(this.code)) {
        this.unlocked = 0.001;
        this.sound('unlock');
      } else {
        this.shake = 1;
        this.sound('locked');
        if (small && ++jam.wrong >= 4) {
          jam.wrong = 0;
          jam.until = performance.now() + 40000;
        }
      }
    }
  }

  // Schon aufgesprungen und dann mit Esc/Rechtsklick geschlossen: zählt trotzdem als offen
  result() {
    return this.unlocked > 0;
  }

  get jammed() {
    return performance.now() < (this.jams[this.id]?.until ?? 0);
  }

  onShackle(point) {
    const { top, width, height } = this.body;
    if (this.housing === 'door') {
      const h = this.handle;
      return point.x >= h.x - 40 && point.x <= h.x + 150 && Math.abs(point.y - h.y) <= 40;
    }
    if (this.housing === 'canister') {
      const x = CENTER.x + width / 2 + 34;
      return Math.abs(point.x - x) <= 40 && Math.abs(point.y - (top + height / 2)) <= 60;
    }
    return Math.abs(point.x - CENTER.x) <= 110 && point.y >= top - 130 && point.y < top;
  }

  // Mitte der Rosette des Türgriffs
  get handle() {
    const { top, height } = this.body;
    return { x: CENTER.x, y: top + height - 92 };
  }

  update(dt) {
    super.update(dt);
    if (!this.isOpen) return;
    this.shake = Math.max(0, this.shake - dt * 2.5);
    for (const wheel of this.wheels) wheel.roll -= wheel.roll * Math.min(1, dt * 14);
    if (this.unlocked > 0) {
      this.unlocked += dt * 1.6;
      if (this.unlocked >= 1.4) this.close(true); // kurz offen zeigen, dann zurück ins Abteil
    }
  }

  draw(ctx) {
    if (!this.isOpen) return;
    ctx.save();
    this.drawBackdrop(ctx, 0.78);
    ctx.globalAlpha = this.fadeIn;
    const wobble = Math.sin(this.shake * 40) * 9 * this.shake;
    ctx.translate(wobble, 0);

    const { width, height, top } = this.body;
    const lift = Math.min(1, this.unlocked) * 46;
    if (this.housing === 'door') drawDoorPlate(ctx, this.body, this.style);
    else if (this.housing === 'canister') drawCanister(ctx, this.body, Math.min(1, this.unlocked));
    else {
      if (this.housing === 'hasp') drawHasp(ctx, top);
      // Bügel
      ctx.lineCap = 'butt';
      const steel = ctx.createLinearGradient(CENTER.x - 100, 0, CENTER.x + 100, 0);
      steel.addColorStop(0, '#6f777f');
      steel.addColorStop(0.45, '#d8dee3');
      steel.addColorStop(1, '#5d646b');
      ctx.strokeStyle = '#120a05';
      ctx.lineWidth = 42;
      shackle(ctx, top, lift);
      ctx.strokeStyle = steel;
      ctx.lineWidth = 32;
      shackle(ctx, top, lift);
      if (this.housing === 'hasp') drawHaspLoop(ctx, top, lift);

      // Körper
      const metal = ctx.createLinearGradient(0, top, 0, top + height);
      metal.addColorStop(0, this.style.top);
      metal.addColorStop(1, this.style.bottom);
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 12;
      roundedRect(ctx, CENTER.x - width / 2, top, width, height, 34);
      ctx.fillStyle = metal;
      ctx.fill();
      ctx.restore();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#120a05';
      ctx.stroke();
      // Lichtkante oben und Nieten in den Ecken
      roundedRect(ctx, CENTER.x - width / 2 + 9, top + 9, width - 18, height - 18, 26);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.stroke();
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        rivet(ctx, CENTER.x + dx * (width / 2 - 24), top + height / 2 + dy * (height / 2 - 24));
      }
    }

    // Rädchen mit Pfeilen, darüber die eingravierten Zeichen
    this.wheels.forEach((wheel, i) => {
      const { x, y } = this.wheelCenter(i);
      if (this.symbols?.[i]) {
        const sy = y - WHEEL.height / 2 - 30 - ARROW_RADIUS - 34;
        roundedRect(ctx, x - 29, sy - 27, 58, 54, 9);
        ctx.fillStyle = this.style.plate;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = this.style.engraving;
        ctx.stroke();
        drawSymbol(ctx, this.symbols[i], x, sy, 36, this.style.engraving);
      }
      ctx.fillStyle = '#1a120c';
      roundedRect(ctx, x - WHEEL.width / 2 - 5, y - WHEEL.height / 2 - 5, WHEEL.width + 10, WHEEL.height + 10, 10);
      ctx.fill();
      ctx.save();
      roundedRect(ctx, x - WHEEL.width / 2, y - WHEEL.height / 2, WHEEL.width, WHEEL.height, 8);
      ctx.clip();
      const face = ctx.createLinearGradient(0, y - WHEEL.height / 2, 0, y + WHEEL.height / 2);
      face.addColorStop(0, '#3b342c');
      face.addColorStop(0.5, '#cbb89a');
      face.addColorStop(1, '#3b342c');
      ctx.fillStyle = face;
      ctx.fillRect(x - WHEEL.width / 2, y - WHEEL.height / 2, WHEEL.width, WHEEL.height);
      ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const count = this.alphabet.length;
      if (count > 10) ctx.font = 'bold 48px "Trebuchet MS", sans-serif';
      for (const offset of [-1, 0, 1]) {
        const sign = this.alphabet[(wheel.value + offset + count) % count]; // oben das vorige, unten das nächste Zeichen
        ctx.fillStyle = offset === 0 ? '#1d140c' : 'rgba(29, 20, 12, 0.45)';
        ctx.fillText(sign, x, y + (offset + wheel.roll) * 62);
      }
      ctx.restore();
      arrow(ctx, x, y - WHEEL.height / 2 - 30, -1);
      arrow(ctx, x, y + WHEEL.height / 2 + 30, 1);
    });
    if (this.housing === 'door') drawDoorHandle(ctx, this.handle, Math.min(1, this.unlocked), this.style);
    ctx.restore();
    if (this.jammed) {
      ctx.save();
      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb27a';
      ctx.fillText('Das Schloss klemmt. Nicht einfach durchprobieren – kurz warten …', CENTER.x, top + height + 62);
      ctx.restore();
    }
    this.drawHelp(ctx);
  }
}

function shackle(ctx, top, lift) {
  ctx.beginPath();
  ctx.moveTo(CENTER.x - 90, top + 10 - lift);
  ctx.lineTo(CENTER.x - 90, top - 60 - lift);
  ctx.arc(CENTER.x, top - 60 - lift, 90, Math.PI, 0);
  ctx.lineTo(CENTER.x + 90, top + 10);
  ctx.stroke();
}

function rivet(ctx, x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(40, 24, 8, 0.55)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 1.5, y - 1.5, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fill();
}

function arrow(ctx, x, y, direction) {
  ctx.beginPath();
  ctx.arc(x, y, ARROW_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = '#2a1c12';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#d9a441';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 4 * direction);
  ctx.lineTo(x + 9, y - 4 * direction);
  ctx.lineTo(x, y + 7 * direction);
  ctx.closePath();
  ctx.fillStyle = '#d9a441';
  ctx.fill();
}

// ---------------------------------------------------------------- Gehäuse außer dem Vorhängeschloss

// Türschild: dahinter das Türblatt mit Kassette, davor ein hohes Messingschild mit Stufen oben und unten
function drawDoorPlate(ctx, { width, height, top }, style) {
  const x = CENTER.x - width / 2;
  // Türblatt
  ctx.save();
  const leaf = ctx.createLinearGradient(CENTER.x - 420, 0, CENTER.x + 420, 0);
  leaf.addColorStop(0, '#2a1a10');
  leaf.addColorStop(0.5, '#4a2e1a');
  leaf.addColorStop(1, '#22150c');
  ctx.fillStyle = leaf;
  ctx.fillRect(CENTER.x - 420, 0, 840, 720);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(CENTER.x - 360, 40, 720, 640);
  ctx.strokeStyle = 'rgba(255, 210, 150, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(CENTER.x - 352, 48, 704, 624);
  // Maserung
  for (let i = 0; i < 40; i++) {
    const gx = CENTER.x - 410 + ((i * 97) % 820);
    ctx.strokeStyle = `rgba(0, 0, 0, ${0.06 + (i % 3) * 0.03})`;
    ctx.lineWidth = 1 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.bezierCurveTo(gx + 10, 240, gx - 12, 480, gx + 6, 720);
    ctx.stroke();
  }
  const fade = ctx.createLinearGradient(CENTER.x - 420, 0, CENTER.x - 300, 0);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0.8)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = fade;
  ctx.fillRect(CENTER.x - 420, 0, 120, 720);
  const fade2 = ctx.createLinearGradient(CENTER.x + 300, 0, CENTER.x + 420, 0);
  fade2.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fade2.addColorStop(1, 'rgba(0, 0, 0, 0.8)');
  ctx.fillStyle = fade2;
  ctx.fillRect(CENTER.x + 300, 0, 120, 720);
  ctx.restore();
  // Schild mit gestuften Enden
  const plate = () => {
    const step = 18;
    ctx.beginPath();
    ctx.moveTo(x + step * 2, top);
    ctx.lineTo(x + width - step * 2, top);
    ctx.lineTo(x + width - step * 2, top + step);
    ctx.lineTo(x + width - step, top + step);
    ctx.lineTo(x + width - step, top + step * 2);
    ctx.lineTo(x + width, top + step * 2);
    ctx.lineTo(x + width, top + height - step * 2);
    ctx.lineTo(x + width - step, top + height - step * 2);
    ctx.lineTo(x + width - step, top + height - step);
    ctx.lineTo(x + width - step * 2, top + height - step);
    ctx.lineTo(x + width - step * 2, top + height);
    ctx.lineTo(x + step * 2, top + height);
    ctx.lineTo(x + step * 2, top + height - step);
    ctx.lineTo(x + step, top + height - step);
    ctx.lineTo(x + step, top + height - step * 2);
    ctx.lineTo(x, top + height - step * 2);
    ctx.lineTo(x, top + step * 2);
    ctx.lineTo(x + step, top + step * 2);
    ctx.lineTo(x + step, top + step);
    ctx.lineTo(x + step * 2, top + step);
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  const metal = ctx.createLinearGradient(x, top, x + width, top + height);
  metal.addColorStop(0, style.top);
  metal.addColorStop(1, style.bottom);
  ctx.fillStyle = metal;
  plate();
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#120a05';
  plate();
  ctx.stroke();
  // eingravierte Doppellinie und Fächer-Ornament oben (Art déco)
  ctx.save();
  ctx.translate(CENTER.x, top);
  ctx.strokeStyle = style.engraving;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-width / 2 + 30, 44, width - 60, height - 88);
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.lineTo(k * 18, 50);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 74, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Glanz
  const shine = ctx.createLinearGradient(x, top, x + width * 0.7, top + height * 0.5);
  shine.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = shine;
  plate();
  ctx.fill();
  // Schrauben
  for (const [dx, dy] of [[0, 26], [0, height - 26]]) screwHead(ctx, CENTER.x + dx, top + dy);
  // Schlüsselloch unter dem Griff (Zierde)
  ctx.fillStyle = '#120a05';
  const ky = top + height - 44;
  ctx.beginPath();
  ctx.arc(CENTER.x, ky - 6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(CENTER.x - 3, ky - 4);
  ctx.lineTo(CENTER.x + 3, ky - 4);
  ctx.lineTo(CENTER.x + 5, ky + 10);
  ctx.lineTo(CENTER.x - 5, ky + 10);
  ctx.closePath();
  ctx.fill();
}

// Türgriff: Rosette und Drücker nach rechts; offen = Drücker nach unten gedrückt
function drawDoorHandle(ctx, { x, y }, open, style) {
  const angle = open * 0.55;
  ctx.save();
  ctx.translate(x, y);
  // Schatten des Drückers
  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(4, -4, 150, 24, 12);
  ctx.fill();
  ctx.restore();
  // Rosette
  const rose = ctx.createRadialGradient(-8, -8, 2, 0, 0, 32);
  rose.addColorStop(0, '#fff1c2');
  rose.addColorStop(1, style.bottom);
  ctx.fillStyle = rose;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#120a05';
  ctx.stroke();
  // Drücker
  ctx.rotate(angle);
  const lever = ctx.createLinearGradient(0, -12, 0, 12);
  lever.addColorStop(0, '#fff1c2');
  lever.addColorStop(0.45, style.top);
  lever.addColorStop(1, style.bottom);
  ctx.fillStyle = lever;
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.lineTo(120, -10);
  ctx.quadraticCurveTo(144, -10, 144, 4);
  ctx.quadraticCurveTo(144, 16, 120, 14);
  ctx.lineTo(-4, 12);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#120a05';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, -6);
  ctx.lineTo(126, -5);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fillStyle = style.bottom;
  ctx.fill();
  ctx.strokeStyle = '#120a05';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function screwHead(ctx, x, y) {
  const g = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, 8);
  g.addColorStop(0, '#fff1c2');
  g.addColorStop(1, '#5a3a10');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a1806';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 3);
  ctx.lineTo(x + 5, y - 3);
  ctx.stroke();
}

// Vorhängeschloss an einem Stahlschrank: grünes Türblech mit Nieten, Überfalle und Öse
function drawHasp(ctx, top) {
  ctx.save();
  const door = ctx.createLinearGradient(0, 0, 0, 720);
  door.addColorStop(0, '#3e4a3a');
  door.addColorStop(1, '#232b22');
  ctx.fillStyle = door;
  ctx.fillRect(CENTER.x - 380, 0, 760, 720);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 6;
  line(ctx, CENTER.x + 40, 0, CENTER.x + 40, 720); // Spalt zwischen Schrank und Tür
  ctx.strokeStyle = 'rgba(255, 255, 230, 0.12)';
  ctx.lineWidth = 2;
  line(ctx, CENTER.x + 44, 0, CENTER.x + 44, 720);
  for (let y = 40; y < 720; y += 70) {
    for (const x of [CENTER.x - 350, CENTER.x + 350]) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.arc(x + 1, y + 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6a7666';
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Abgeriebene Farbe und Rost an der Kante
  ctx.fillStyle = 'rgba(140, 70, 24, 0.35)';
  for (let i = 0; i < 12; i++) ctx.fillRect(CENTER.x + 30 + (i % 3) * 4, 80 + i * 50, 4, 18);
  const fade = ctx.createRadialGradient(CENTER.x, 360, 200, CENTER.x, 360, 560);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0.75)');
  ctx.fillStyle = fade;
  ctx.fillRect(CENTER.x - 380, 0, 760, 720);
  // Überfalle: Lasche von rechts (an der Tür) über die Öse links (am Schrank)
  const y = top - 150;
  const strap = ctx.createLinearGradient(0, y - 30, 0, y + 30);
  strap.addColorStop(0, '#a8b0b4');
  strap.addColorStop(1, '#4a5054');
  ctx.fillStyle = strap;
  ctx.beginPath();
  ctx.roundRect(CENTER.x - 40, y - 28, 300, 56, 10);
  ctx.fill();
  ctx.strokeStyle = '#120a05';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Scharnier der Lasche und Schrauben
  for (const sx of [CENTER.x + 160, CENTER.x + 220]) {
    ctx.fillStyle = '#2a2e30';
    ctx.beginPath();
    ctx.arc(sx, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5a6064';
  ctx.fillRect(CENTER.x + 120, y - 30, 14, 60);
  // Ösenblech am Schrank
  ctx.fillStyle = '#5a6064';
  ctx.beginPath();
  ctx.roundRect(CENTER.x - 130, y - 40, 80, 80, 8);
  ctx.fill();
  ctx.strokeStyle = '#120a05';
  ctx.stroke();
  for (const [sx, sy] of [[-115, -25], [-65, -25], [-115, 25], [-65, 25]]) {
    ctx.fillStyle = '#2a2e30';
    ctx.beginPath();
    ctx.arc(CENTER.x + sx, y + sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Schlitz in der Lasche, durch den die Öse kommt
  ctx.fillStyle = '#0a0c0c';
  ctx.beginPath();
  ctx.roundRect(CENTER.x - 22, y - 14, 44, 28, 8);
  ctx.fill();
  ctx.restore();
}

// Die Öse (über dem Bügel gezeichnet, damit der Bügel hindurchgeht)
function drawHaspLoop(ctx, top, lift) {
  const y = top - 150;
  ctx.save();
  ctx.strokeStyle = '#120a05';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(CENTER.x, y, 22, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.strokeStyle = '#9aa2a6';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.restore();
  void lift;
}

// Filmdose: große runde Blechdose mit Rillen und Etikett, ein Gurt mit Zahlenriegel quer darüber
const CAN = { cy: 395, r: 300 };
function drawCanister(ctx, { width, height, top }, open) {
  const cx = CENTER.x, cy = CAN.cy, r = CAN.r;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  const tin = ctx.createRadialGradient(cx - 90, cy - 110, 30, cx, cy, r);
  tin.addColorStop(0, '#d6dade');
  tin.addColorStop(0.6, '#8e959b');
  tin.addColorStop(1, '#4a5056');
  ctx.fillStyle = tin;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#120a05';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // gepresste Rillen
  for (const rr of [r - 18, r - 26, r - 120, r - 128, 60]) {
    ctx.strokeStyle = 'rgba(30, 34, 38, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx + 1, cy + 1.5, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Kratzer und Rostpunkte
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39, d = 70 + ((i * 53) % 200);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    ctx.lineTo(cx + Math.cos(a) * d + 14, cy + Math.sin(a) * d + 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(130, 70, 30, 0.35)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a + 1) * d, cy + Math.sin(a + 1) * d, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  // Etikett oben
  ctx.save();
  ctx.translate(cx, cy - 190);
  ctx.rotate(-0.03);
  ctx.fillStyle = '#efe4c2';
  ctx.fillRect(-150, -34, 300, 68);
  ctx.strokeStyle = '#8a1e16';
  ctx.lineWidth = 2;
  ctx.strokeRect(-142, -26, 284, 52);
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a1e16';
  ctx.fillText('BORDKINO', 0, -2);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#3a2a1a';
  ctx.fillText('Filmrolle · Vorsicht, leicht entflammbar!', 0, 18);
  ctx.restore();
  // Gurt quer über die Dose
  const strapY = top + height / 2;
  const strap = ctx.createLinearGradient(0, strapY - 40, 0, strapY + 40);
  strap.addColorStop(0, '#6a4426');
  strap.addColorStop(0.5, '#8a5a32');
  strap.addColorStop(1, '#4a2c16');
  ctx.fillStyle = strap;
  ctx.fillRect(cx - r - 10, strapY - 38, r * 2 + 20, 76);
  ctx.strokeStyle = '#120a05';
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - r - 10, strapY - 38, r * 2 + 20, 76);
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = 'rgba(240, 210, 160, 0.55)';
  ctx.lineWidth = 1.5;
  line(ctx, cx - r - 6, strapY - 30, cx + r + 6, strapY - 30);
  line(ctx, cx - r - 6, strapY + 30, cx + r + 6, strapY + 30);
  ctx.setLineDash([]);
  // Riegelkasten aus Stahl um die Rädchen
  const bx = cx - width / 2;
  const box = ctx.createLinearGradient(0, top, 0, top + height);
  box.addColorStop(0, '#c4cad0');
  box.addColorStop(1, '#5a6168');
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = box;
  ctx.beginPath();
  ctx.roundRect(bx, top, width, height, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#120a05';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(bx, top, width, height, 16);
  ctx.stroke();
  for (const [dx, dy] of [[14, 14], [width - 14, 14], [14, height - 14], [width - 14, height - 14]]) screwHead(ctx, bx + dx, top + dy);
  // Riegel rechts: Klappe, die beim Öffnen hochschnappt
  const lx = bx + width + 4, ly = strapY;
  ctx.save();
  ctx.translate(lx, ly - 30);
  ctx.rotate(-open * 1.1);
  const latch = ctx.createLinearGradient(0, 0, 60, 0);
  latch.addColorStop(0, '#d8dee3');
  latch.addColorStop(1, '#6f777f');
  ctx.fillStyle = latch;
  ctx.beginPath();
  ctx.roundRect(0, 0, 60, 60, 10);
  ctx.fill();
  ctx.strokeStyle = '#120a05';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#2a2e30';
  ctx.beginPath();
  ctx.arc(44, 30, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
