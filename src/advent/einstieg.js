import { COLORS, FONTS, roundedRect, wrapText } from '../ui/text.js';
import { loadImage } from '../core/assets.js';

// „Einstieg“ in der Mitte der Wagenübersicht: Joseph erklärt, worum es geht und was das Tutorial in Wagen 1
// nicht erklärt (Tagesrhythmus, Reihenfolge, Tunnel, Mitnehmen, Einstellungen …).
// Die Sätze sind vertont (tools/joseph-dialogue-lines.mjs sammelt EINSTIEG mit, Art „einstieg“).
// Klick = nächster Satz, Esc = beenden. Mit Stimme geht es nach jedem Satz von selbst weiter.

export const EINSTIEG = [
  'Hallo. Ich bin Joseph. Detektiv. Zumindest steht das auf meiner Akte.',
  'Ich bin in einem Nachtzug aufgewacht, der im Kreis fährt: die Ringbahn. Vierundzwanzig Wagen, und keiner weiß, wohin.',
  'Jeden Tag bis Heiligabend geht ein neuer Wagen auf. Immer der Reihe nach: Erst wenn ein Wagen geschafft ist, komme ich in den nächsten.',
  'In jedem Wagen warten ein paar Rätsel. Ganz am Ende steht eine verschlossene Tür. Ist sie offen, ist der Wagen geschafft und bekommt einen Stern.',
  'Immer wieder fährt der Zug durch einen Tunnel. Dann wird es stockdunkel, und danach ist manches anders als vorher. Achte darauf, manche Rätsel brauchen genau diesen Moment.',
  'Mit den Fahrgästen kann man reden. Hör genau hin: Sie verraten oft mehr, als sie wollen.',
  'Viele Hinweise muss man kombinieren. Eine Zahl hier, ein Satz da. Und manchmal liegt die Antwort in einem Wagen, in dem ich schon war.',
  'Meine Notizen und manche Gegenstände nehme ich in den nächsten Wagen mit. Ein falscher Code kostet übrigens nichts, außer ein bisschen Stolz.',
  'Wichtig: Wenn du einen Wagen mittendrin verlässt, fängt er beim nächsten Mal von vorne an. Nimm dir also lieber Zeit für einen ganzen Wagen.',
  'Oben rechts am Zahnrad stellst du Ton, Musik und Stimmen ein. Am Computer schaltet Taste M den Ton aus, und die Leertaste überspringt, was ich gerade sage.',
  'Geschaffte Wagen kannst du jederzeit noch einmal spielen. Wie man läuft, sucht und Dinge benutzt, zeige ich dir in Wagen eins.',
  'Also dann. Steig ein. Ich glaube, jemand in diesem Zug braucht unsere Hilfe.',
];

export const BUTTON = { x: 570, y: 532, width: 140, height: 38 };
const PAUSE = 0.7;          // Sekunden Pause nach einem gesprochenen Satz
const READ_SPEED = 15;      // ohne Stimme: Zeichen pro Sekunde zum Lesen
const BOX = { x: 330, y: 470, width: 860, height: 190 };

export class Einstieg {
  constructor(voices) {
    this.voices = voices;
    this.isOpen = false;
    this.age = 0;
    this.poses = {};
    for (const [name, file] of [['talk', 'pose-sprechen'], ['still', 'pose-neutral'], ['blink', 'pose-blinzeln']]) {
      loadImage(`assets/characters/joseph/${file}.png`).then((image) => (this.poses[name] = image)).catch(() => {});
    }
  }

  open() {
    this.isOpen = true;
    this.age = 0;
    this.show(0);
  }

  close() {
    this.isOpen = false;
    this.voices.stop();
  }

  show(index) {
    if (index >= EINSTIEG.length) return this.close();
    this.index = index;
    this.lineAge = 0;
    this.waitUntil = null; // Zeitpunkt (lineAge), an dem es weitergeht
    const text = EINSTIEG[index];
    const fallback = 1.2 + text.length / READ_SPEED;
    this.voices.play(text).then((length) => {
      if (this.index !== index || !this.isOpen) return;
      this.waitUntil = length ? Math.max(this.lineAge, 0) + length + PAUSE : fallback;
    });
  }

  next() {
    this.show(this.index + 1);
  }

  update(dt) {
    if (!this.isOpen) return;
    this.age += dt;
    this.lineAge += dt;
    if (this.waitUntil !== null && this.lineAge >= this.waitUntil) this.next();
  }

  handleClick() {
    this.next();
  }

  handleKey(key) {
    if (key === 'escape') this.close();
    else if (key === ' ' || key === 'enter' || key === 'arrowright') this.next();
  }

  draw(ctx) {
    if (!this.isOpen) return;
    const fade = Math.min(1, this.age / 0.35);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(4, 3, 10, 0.93)';
    ctx.fillRect(0, 0, 1280, 720);

    // Joseph links, Mund bewegt sich, solange er spricht
    const talking = this.voices.playing;
    const blink = (this.age % 4.2) > 4.05;
    const pose = blink ? this.poses.blink : talking && Math.sin(this.age * 14) > -0.2 ? this.poses.talk : this.poses.still;
    if (pose) {
      const height = 560;
      const width = (pose.width / pose.height) * height;
      const light = ctx.createRadialGradient(190, 470, 20, 190, 470, 300);
      light.addColorStop(0, 'rgba(255, 200, 120, 0.16)');
      light.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = light;
      ctx.fillRect(0, 160, 520, 560);
      ctx.drawImage(pose, 190 - width / 2, 720 - height + 20, width, height);
    }

    // Überschrift
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = FONTS.title;
    ctx.fillStyle = COLORS.brass;
    ctx.fillText('Einstieg', 760, 120);
    ctx.font = FONTS.subtitle;
    ctx.fillStyle = '#c9b48f';
    ctx.fillText('Joseph erklärt, wie die Ringbahn funktioniert', 760, 172);

    // Sprechblase
    roundedRect(ctx, BOX.x, BOX.y, BOX.width, BOX.height, 14);
    ctx.fillStyle = 'rgba(20, 12, 7, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath(); // Spitze zu Joseph
    ctx.moveTo(BOX.x, BOX.y + 60);
    ctx.lineTo(BOX.x - 26, BOX.y + 78);
    ctx.lineTo(BOX.x, BOX.y + 92);
    ctx.fillStyle = 'rgba(20, 12, 7, 0.92)';
    ctx.fill();
    ctx.stroke();

    ctx.font = FONTS.speech;
    ctx.fillStyle = COLORS.joseph;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const lines = wrapText(ctx, EINSTIEG[this.index], BOX.width - 64);
    lines.forEach((line, i) => ctx.fillText(line, BOX.x + 32, BOX.y + 28 + i * 34));

    // Fortschritt und Bedienung
    ctx.font = FONTS.small;
    ctx.fillStyle = 'rgba(232, 214, 173, 0.7)';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.index + 1} / ${EINSTIEG.length}`, BOX.x + 32, BOX.y + BOX.height - 24);
    ctx.textAlign = 'right';
    ctx.fillText('Klicken = weiter  ·  Esc = beenden', BOX.x + BOX.width - 32, BOX.y + BOX.height - 24);
    ctx.restore();
  }
}

// Der Knopf „Einstieg“ in der Mitte der Wagenübersicht
export function drawButton(ctx, hovered, age) {
  const { x, y, width, height } = BUTTON;
  ctx.save();
  const pulse = 0.5 + 0.5 * Math.sin(age * 2);
  ctx.shadowColor = `rgba(255, 200, 110, ${0.25 + 0.3 * pulse})`;
  ctx.shadowBlur = 18;
  roundedRect(ctx, x, y, width, height, 10);
  ctx.fillStyle = hovered ? 'rgba(107, 42, 34, 0.95)' : 'rgba(40, 20, 14, 0.88)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = hovered ? '#ffd88a' : COLORS.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = FONTS.label;
  ctx.fillStyle = '#f3e2bf';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▶  Einstieg', x + width / 2, y + height / 2 + 1);
  ctx.restore();
}
