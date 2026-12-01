import { COLORS, FONTS, roundedRect, wrapText } from '../ui/text.js';
import { loadImage } from '../core/assets.js';
import { levels } from '../audio/levels.js';

// „Einstieg“ in der Mitte der Wagenübersicht: Joseph erklärt, worum es geht und was das Tutorial in Wagen 1
// nicht erklärt (Tagesrhythmus, Reihenfolge, Tunnel, Mitnehmen, Einstellungen …).
// Gesprochen in EINEM Stück (flüssiger als Einzelsätze): node tools/einstieg-generate.mjs eleven_v3
// → assets/einstieg/einstieg.json (Zeiten je Satz + Lautstärke für den Mund) und die mp3.
// Klick = nächster Satz, Esc = beenden. Joseph bewegt nur den Mund, ab und zu die Hand
// (Bilder: python3 tools/make-einstieg-poses.py).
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

export const BUTTON = { x: 486, y: 532, width: 148, height: 38 }; // daneben: „Bestenliste“ (calendar.js)
const READ_SPEED = 15;      // ohne Ton: Zeichen pro Sekunde zum Lesen
const BOX = { x: 330, y: 470, width: 860, height: 190 };
const FADE = 0.3;           // Überblenden zur Handbewegung
const POSES = ['zu', 'halb', 'auf', 'blinzeln', 'hand-zu', 'hand-halb', 'hand-auf'];

export class Einstieg {
  constructor(voices) {
    this.voices = voices; // nur für den Ton-aus-Schalter und um laufende Sätze zu stoppen
    this.isOpen = false;
    this.age = 0;
    this.poses = {};
    for (const name of POSES) {
      loadImage(`assets/characters/joseph/einstieg/${name}.png`).then((image) => (this.poses[name] = image)).catch(() => {});
    }
    fetch('assets/einstieg/einstieg.json', { cache: 'no-cache' })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        // ganz laden, damit das Springen zum nächsten Satz überall geht
        const blob = await (await fetch(data.file)).blob();
        this.url = URL.createObjectURL(blob);
        this.data = data;
      })
      .catch(() => {});
  }

  get muted() {
    return this.voices.trainSound.muted;
  }

  // Spricht Joseph gerade? (für die Musik)
  get speaking() {
    return this.isOpen && this.audio && !this.audio.paused && !this.muted;
  }

  open() {
    this.isOpen = true;
    this.age = 0;
    this.index = 0;
    this.lineAge = 0;
    this.hand = 0;          // 0 = Hand unten, 1 = Hand oben (überblendet)
    this.handUntil = -1;
    this.nextBlink = 2.5;
    this.blinkUntil = 0;
    this.voices.stop();
    this.audio = null;
    if (this.data) {
      this.audio = new Audio(this.url);
      this.audio.volume = levels.voices;
      this.audio.muted = this.muted;
      this.audio.addEventListener('ended', () => (this.endedAt = this.age), { once: true });
      this.audio.play().catch(() => {});
    }
    this.endedAt = null;
  }

  close() {
    this.isOpen = false;
    this.audio?.pause();
    this.audio = null;
  }

  get lines() {
    return this.data?.lines ?? EINSTIEG.map((text) => ({ text }));
  }

  // Zeit in der Aufnahme
  get time() {
    return this.audio ? this.audio.currentTime : 0;
  }

  next() {
    const following = this.lines[this.index + 1];
    if (!following) return this.close();
    if (this.audio && following.start !== undefined) this.audio.currentTime = following.start;
    this.setIndex(this.index + 1);
  }

  setIndex(index) {
    if (index === this.index) return;
    this.index = index;
    this.lineAge = 0;
    // Ab und zu (jeder dritte Satz) hebt Joseph beim Erklären kurz die Hand
    if (index % 3 === 1) this.handUntil = this.age + 3.2;
  }

  update(dt) {
    if (!this.isOpen) return;
    this.age += dt;
    this.lineAge += dt;
    if (this.audio) {
      this.audio.muted = this.muted;
      this.audio.volume = levels.voices;
      const t = this.time;
      let index = 0;
      this.lines.forEach((line, i) => { if (line.start <= t) index = i; });
      if (!this.audio.ended) this.setIndex(Math.max(index, this.index));
      if (this.endedAt !== null && this.age - this.endedAt > 1.5) this.close();
    } else if (this.lineAge > 1.2 + this.lines[this.index].text.length / READ_SPEED) {
      this.next();
    }
    // Hand langsam hoch und wieder runter
    const target = this.age < this.handUntil ? 1 : 0;
    this.hand += Math.sign(target - this.hand) * Math.min(Math.abs(target - this.hand), dt / FADE);
    // Blinzeln
    if (this.age > this.nextBlink) {
      this.blinkUntil = this.age + 0.13;
      this.nextBlink = this.age + 3 + Math.random() * 3;
    }
  }

  // Wie weit der Mund offen ist: 0, 1 oder 2 (aus der Lautstärke der Aufnahme)
  get mouth() {
    const data = this.data;
    if (!this.audio || !data || this.muted || this.audio.paused) return 0;
    const at = Math.floor(this.time / data.step);
    const level = Math.max(+(data.mouth[at] ?? 0), +(data.mouth[at - 1] ?? 0) * 0.6);
    return level >= 6 ? 2 : level >= 3 ? 1 : 0;
  }

  handleClick() {
    this.next();
  }

  handleKey(key) {
    if (key === 'escape') this.close();
    else if (key === ' ' || key === 'enter' || key === 'arrowright') this.next();
  }

  drawJoseph(ctx) {
    const mouth = ['zu', 'halb', 'auf'][this.mouth];
    const blink = this.age < this.blinkUntil && mouth === 'zu' && this.hand === 0;
    const layers = [[blink ? 'blinzeln' : mouth, 1 - this.hand], [`hand-${mouth}`, this.hand]];
    const light = ctx.createRadialGradient(190, 470, 20, 190, 470, 300);
    light.addColorStop(0, 'rgba(255, 200, 120, 0.16)');
    light.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 160, 520, 560);
    const alpha = ctx.globalAlpha;
    for (const [name, weight] of layers) {
      const pose = this.poses[name];
      if (!pose || weight <= 0) continue;
      const height = 560;
      const width = (pose.width / pose.height) * height;
      ctx.globalAlpha = alpha * weight;
      ctx.drawImage(pose, 190 - width / 2, 720 - height + 20, width, height);
    }
    ctx.globalAlpha = alpha;
  }

  draw(ctx) {
    if (!this.isOpen) return;
    const fade = Math.min(1, this.age / 0.35);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(4, 3, 10, 0.93)';
    ctx.fillRect(0, 0, 1280, 720);
    this.drawJoseph(ctx);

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
    const lines = wrapText(ctx, this.lines[this.index].text, BOX.width - 64);
    lines.forEach((line, i) => ctx.fillText(line, BOX.x + 32, BOX.y + 28 + i * 34));

    // Fortschritt und Bedienung
    ctx.font = FONTS.small;
    ctx.fillStyle = 'rgba(232, 214, 173, 0.7)';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.index + 1} / ${this.lines.length}`, BOX.x + 32, BOX.y + BOX.height - 24);
    ctx.textAlign = 'right';
    ctx.fillText('Klicken = nächster Satz  ·  Esc = beenden', BOX.x + BOX.width - 32, BOX.y + BOX.height - 24);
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
