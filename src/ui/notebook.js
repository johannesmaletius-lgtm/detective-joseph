import { loadImage } from '../core/assets.js';
import { COLORS, FONTS, drawPaper, roundedRect, wrapText } from './text.js';

// Josephs Notizbuch: Was er herausgefunden hat, schreibt er hier hinein – sortiert nach Runden.
// In der Geschichte ist es das Einzige, was über die Runden hinweg sicher bleibt.
// Zugleich ist es die Hilfe für Spieler, die nicht weiterwissen.
//
// Knopf oben rechts (oder Taste N) öffnet es, ein Klick schließt es wieder.
// Wird es voll, kann man blättern. Unten links gibt es einen Tipp von Joseph (auch Taste H).

const BUTTON = { x: 1196, y: 10, size: 72 };
const PAGE = { x: 150, y: 70, width: 980, height: 560 };
// Schreibfläche je Seite: auf beiden Seiten gleich hoch, darunter liegen die Knöpfe
const CONTENT = { top: 74, height: PAGE.height - 74 - 98 };
const LINE_HEIGHT = 27;
const HEADING_HEIGHT = 36;  // Überschrift samt Unterstrich
const SECTION_GAP = 12;     // Abstand vor einer neuen Überschrift
const ENTRY_GAP = 5;        // Abstand zwischen zwei Einträgen
const TEXT_WIDTH = PAGE.width / 2 - 100;
// Knöpfe auf den aufgeschlagenen Seiten
const TIP = { x: PAGE.x + 34, y: PAGE.y + PAGE.height - 52, width: 250, height: 34 };
const PREVIOUS = { x: PAGE.x + PAGE.width / 2 - 150, y: PAGE.y + PAGE.height - 52, width: 120, height: 34 };
const NEXT = { x: PAGE.x + PAGE.width / 2 + 30, y: PAGE.y + PAGE.height - 52, width: 120, height: 34 };

export class Notebook {
  constructor() {
    this.entries = [];   // { lap, text }
    this.unread = 0;
    this.isOpen = false;
    this.icon = null;
    this.pulse = 0;      // kurzes Aufleuchten des Knopfes bei einer neuen Notiz
    this.spread = 0;     // welche Doppelseite aufgeschlagen ist
    this.spreads = 1;    // wie viele es gibt (wird beim Zeichnen gezählt)
    this.mouse = null;   // für das Hervorheben der Knöpfe
  }

  async load() {
    this.icon = await loadImage('assets/ui/notebook.png');
  }

  // Neuer Wagen: Die Notizen aus früheren Wagen bleiben stehen (Überschrift „Wagen 1“, „Wagen 2“ …),
  // die Runden zählen von vorn. notes = [{ door, text }]
  clear(notes = []) {
    this.entries = notes.map(({ door, text }) => ({ text, section: `Wagen ${door}`, carried: true }));
    this.unread = 0;
    this.isOpen = false;
    this.pulse = 0;
    this.spread = 0;
  }

  add(text, lap) {
    if (this.entries.some((entry) => !entry.carried && entry.text === text)) return;
    this.entries.push({ lap, text });
    this.unread += 1;
    this.pulse = 1;
  }

  open() {
    this.isOpen = true;
    this.unread = 0;
    this.spread = Infinity; // die neuesten Einträge zuerst (wird beim Zeichnen auf die letzte Doppelseite gesetzt)
  }

  // Klick ins aufgeschlagene Buch. Ergebnis: 'hint' (Tipp gewünscht) oder nichts.
  handleClick(point) {
    if (inside(point, TIP)) {
      this.close();
      return 'hint';
    }
    if (inside(point, PREVIOUS) && this.spread > 0) this.spread -= 1;
    else if (inside(point, NEXT) && this.spread < this.spreads - 1) this.spread += 1;
    else this.close();
    return null;
  }

  close() {
    this.isOpen = false;
  }

  buttonContains(point) {
    return point.x >= BUTTON.x && point.x <= BUTTON.x + BUTTON.size && point.y >= BUTTON.y && point.y <= BUTTON.y + BUTTON.size;
  }

  update(dt, mouse) {
    this.pulse = Math.max(0, this.pulse - dt * 0.8);
    this.mouse = mouse;
  }

  drawButton(ctx, hovered) {
    if (!this.icon) return;
    const { x, y, size } = BUTTON;
    ctx.save();
    if (this.pulse > 0) {
      const glow = ctx.createRadialGradient(x + size / 2, y + size / 2, 0, x + size / 2, y + size / 2, size);
      glow.addColorStop(0, `rgba(255, 210, 120, ${0.6 * this.pulse})`);
      glow.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - size / 2, y - size / 2, size * 2, size * 2);
    }
    const grow = hovered ? 4 : 0;
    ctx.drawImage(this.icon, x - grow, y - grow, size + 2 * grow, size + 2 * grow);
    if (this.unread > 0) {
      ctx.beginPath();
      ctx.arc(x + size - 8, y + 12, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#c0392b';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#2a1408';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = FONTS.hintTitle;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(this.unread), x + size - 8, y + 12);
    }
    ctx.restore();
  }

  // Verteilt die Einträge auf Seiten. Eine Überschrift steht nie allein unten auf einer Seite,
  // ein Eintrag wird nur geteilt, wenn er nicht auf eine ganze Seite passt. Geht ein Abschnitt
  // auf der nächsten Seite weiter, steht seine Überschrift dort noch einmal.
  layoutPages(ctx) {
    ctx.font = FONTS.handSmall;
    const pages = [[]];
    let used = 0;
    let section = null;
    const put = (row, height) => {
      pages[pages.length - 1].push({ ...row, top: used });
      used += height;
    };
    const newPage = () => {
      pages.push([]);
      used = 0;
    };
    const putHeading = (text, continued) => {
      if (used > 0) used += SECTION_GAP;
      put({ text, heading: true, continued }, HEADING_HEIGHT);
    };
    for (const entry of this.entries) {
      const title = entry.section ?? (entry.lap === 0 ? 'Was bisher geschah' : `Runde ${entry.lap}`);
      const lines = wrapText(ctx, entry.text, TEXT_WIDTH);
      const isNew = title !== section;
      section = title;
      const needed = (isNew ? HEADING_HEIGHT + SECTION_GAP : 0) + lines.length * LINE_HEIGHT;
      if (used > 0 && used + needed > CONTENT.height && needed <= CONTENT.height) newPage();
      if (isNew) putHeading(title, false);
      else if (used === 0) putHeading(title, true);
      lines.forEach((text, i) => {
        if (used + LINE_HEIGHT > CONTENT.height) {
          newPage();
          putHeading(title, true);
        }
        put({ text, bullet: i === 0 }, LINE_HEIGHT);
      });
      used += ENTRY_GAP;
    }
    return pages;
  }

  // Aufgeschlagenes Notizbuch: links und rechts je eine Seite, beide mit gleichem Aufbau
  drawPage(ctx) {
    if (!this.isOpen) return;
    const { x, y, width, height } = PAGE;
    const half = width / 2;
    ctx.save();
    // Nichts vom vorher Gezeichneten übernehmen (Ausrichtung, Schatten …)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.globalAlpha = 1;
    ctx.shadowColor = 'transparent';
    ctx.lineCap = 'butt';
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(8, 4, 2, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#5a341c';
    roundedRect(ctx, x - 16, y - 14, width + 32, height + 28, 14);
    ctx.fill();
    drawPaper(ctx, x, y, half, height);
    drawPaper(ctx, x + half, y, half, height);
    ctx.fillStyle = 'rgba(60, 35, 15, 0.35)';
    ctx.fillRect(x + half - 2, y, 4, height); // Falz in der Mitte

    const pages = this.layoutPages(ctx);
    this.spreads = Math.max(1, Math.ceil(pages.length / 2));
    this.spread = Math.max(0, Math.min(this.spread, this.spreads - 1));

    for (let side = 0; side < 2; side += 1) {
      const left = x + side * half + 40;
      const right = x + (side + 1) * half - 40;
      // Kopfzeile: links der Titel, rechts die Seitenzahl – auf jeder Doppelseite gleich
      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.ink;
      if (side === 0) {
        ctx.font = FONTS.hand;
        ctx.fillText('Notizbuch', left, y + 22);
      }
      ctx.font = FONTS.small;
      ctx.fillStyle = 'rgba(51, 38, 26, 0.55)';
      ctx.textAlign = 'right';
      if (pages.length > 1) ctx.fillText(`Seite ${this.spread * 2 + side + 1}`, right, y + 30);
      ctx.textAlign = 'left';

      const rows = pages[this.spread * 2 + side] ?? [];
      ctx.font = FONTS.handSmall;
      for (const row of rows) {
        const ry = y + CONTENT.top + row.top;
        if (row.heading) {
          ctx.fillStyle = '#7a2a22';
          ctx.fillText(row.continued ? `${row.text} (Fortsetzung)` : row.text, left, ry);
          ctx.strokeStyle = 'rgba(122, 42, 34, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(left, ry + 27);
          ctx.lineTo(right, ry + 27);
          ctx.stroke();
        } else {
          ctx.fillStyle = COLORS.ink;
          if (row.bullet) ctx.fillText('–', left, ry);
          ctx.fillText(row.text, left + 20, ry);
        }
      }
    }
    if (this.entries.length === 0) {
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('(noch leer)', x + 40, y + CONTENT.top);
    }

    // Knöpfe: Tipp und Blättern
    this.drawPageButton(ctx, TIP, 'Ich komme nicht weiter (Tipp)', true);
    if (this.spreads > 1) {
      this.drawPageButton(ctx, PREVIOUS, '◀ zurück', this.spread > 0);
      this.drawPageButton(ctx, NEXT, 'weiter ▶', this.spread < this.spreads - 1);
    }

    ctx.font = FONTS.small;
    ctx.fillStyle = 'rgba(51, 38, 26, 0.7)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('Klicken oder N: schließen', x + width - 40, TIP.y + TIP.height / 2 + 1);
    ctx.restore();
  }

  drawPageButton(ctx, button, label, enabled) {
    const hovered = enabled && this.mouse && inside(this.mouse, button);
    ctx.save();
    ctx.globalAlpha = enabled ? 1 : 0.35;
    roundedRect(ctx, button.x, button.y, button.width, button.height, 8);
    ctx.fillStyle = hovered ? 'rgba(122, 42, 34, 0.22)' : 'rgba(122, 42, 34, 0.1)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(122, 42, 34, 0.7)';
    ctx.stroke();
    ctx.font = FONTS.small;
    ctx.fillStyle = '#7a2a22';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, button.x + button.width / 2, button.y + button.height / 2 + 1);
    ctx.restore();
  }
}

function inside(point, { x, y, width, height }) {
  return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
}
