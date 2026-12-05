import { rpc } from './api.js';
import { formatTime } from './playTime.js';
import { isBadName } from './nameFilter.js';
import { COLORS, FONTS, roundedRect } from '../ui/text.js';

// Die Bestenliste in der Wagenübersicht (Knopf „Bestenliste“): alle Spieler, für jeden der 24 Wagen die gewertete Zeit
// (reine Spielzeit im ersten Durchgang, public.dj_overview). Gold = schnellste Zeit in diesem Wagen.
// Sortiert nach geschafften Wagen, dann nach der Summe der Zeiten. Klick daneben oder Esc schließt.

const PANEL = { x: 24, y: 88, width: 1232, height: 604 }; // unter dem Zahnrad
const CLOSE = { x: PANEL.x + PANEL.width - 50, y: PANEL.y + 12, width: 36, height: 36 };
const NAME_X = 44, NAME_WIDTH = 168;
const COLUMN_X = 220, COLUMN = 42;
const TABLE_Y = PANEL.y + 160, ROW = 26;
const MAX_ROWS = 15;

// Kürzeste glaubhafte Zeit für einen Wagen (Sekunden). Wer deutlich schneller war (Lösung schon gekannt,
// Testdurchlauf), kommt mit dieser Zeit nicht in Bestenliste und Rangliste. Erwartet: 10–15 Minuten,
// am Wochenende ~25; einzelne Wagen hier abweichend eintragen, z. B. { 12: 300 }.
const MIN_SECONDS = 180;
const MIN_SECONDS_FOR = {};
export const countsForList = (door, seconds) => seconds >= (MIN_SECONDS_FOR[door] ?? MIN_SECONDS);

export class Leaderboard {
  constructor() {
    this.isOpen = false;
    this.age = 0;
    this.players = null;
    this.error = '';
  }

  async open(account) {
    this.isOpen = true;
    this.age = 0;
    this.players = null;
    this.error = '';
    try {
      const players = await rpc('dj_overview', { p_token: account.token });
      if (!this.isOpen) return;
      this.players = players
        .map((player) => {
          // zu schnelle Zeiten anderer Spieler fallen weg; die eigenen bleiben sichtbar, zählen aber nicht für Gold
          if (!player.me) player.times = Object.fromEntries(Object.entries(player.times).filter(([door, seconds]) => countsForList(door, seconds)));
          const times = Object.values(player.times);
          return { ...player, count: times.length, sum: times.reduce((a, b) => a + b, 0) };
        })
        .filter((player) => player.me || (player.count > 0 && !isBadName(player.name)))
        .sort((a, b) => b.count - a.count || a.sum - b.sum || a.name.localeCompare(b.name));
      this.best = {};
      for (const player of this.players) {
        for (const [door, seconds] of Object.entries(player.times)) {
          if (!countsForList(door, seconds)) continue;
          this.best[door] = Math.min(this.best[door] ?? Infinity, seconds);
        }
      }
    } catch (error) {
      this.error = error.code === 'offline' ? 'Keine Verbindung – die Bestenliste braucht Internet.' : 'Die Bestenliste lässt sich gerade nicht laden.';
    }
  }

  close() {
    this.isOpen = false;
  }

  update(dt) {
    if (this.isOpen) this.age += dt;
  }

  handleClick(point) {
    if (this.age < 0.2) return;
    if (inside(point, CLOSE) || !inside(point, PANEL)) this.close();
  }

  draw(ctx) {
    if (!this.isOpen) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.age / 0.2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    roundedRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 16);
    ctx.fillStyle = 'rgba(20, 12, 7, 0.96)';
    ctx.fill();
    ctx.strokeStyle = COLORS.brass;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Schließen
    ctx.strokeStyle = '#e8d6ad';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(CLOSE.x + 10, CLOSE.y + 10);
    ctx.lineTo(CLOSE.x + 26, CLOSE.y + 26);
    ctx.moveTo(CLOSE.x + 26, CLOSE.y + 10);
    ctx.lineTo(CLOSE.x + 10, CLOSE.y + 26);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = FONTS.title;
    ctx.fillStyle = COLORS.brass;
    ctx.fillText('Bestenliste', 640, PANEL.y + 52);
    ctx.font = FONTS.small;
    ctx.fillStyle = '#c9b48f';
    ctx.fillText('Gezählt wird nur die reine Spielzeit bis zum ersten Schaffen. Gold = die schnellste Zeit im Wagen.', 640, PANEL.y + 98);

    if (!this.players) {
      ctx.font = FONTS.subtitle;
      ctx.fillStyle = this.error ? '#ff9f8a' : '#e8d6ad';
      ctx.fillText(this.error || 'Lade …', 640, 380);
      ctx.restore();
      return;
    }
    this.drawTable(ctx);
    ctx.restore();
  }

  drawTable(ctx) {
    // Kopf: Wagennummern
    ctx.font = `bold 15px "Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = COLORS.brass;
    ctx.textAlign = 'left';
    ctx.fillText('Wagen', NAME_X, TABLE_Y - 24);
    ctx.textAlign = 'center';
    for (let door = 1; door <= 24; door++) ctx.fillText(String(door), COLUMN_X + (door - 0.5) * COLUMN, TABLE_Y - 24);
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(NAME_X - 8, TABLE_Y - 8);
    ctx.lineTo(COLUMN_X + 24 * COLUMN + 4, TABLE_Y - 8);
    ctx.stroke();

    const shown = this.players.slice(0, MAX_ROWS);
    const mine = this.players.find((player) => player.me);
    if (mine && !shown.includes(mine)) shown[shown.length - 1] = mine;
    shown.forEach((player, i) => {
      const y = TABLE_Y + 6 + i * ROW;
      if (player.me) {
        roundedRect(ctx, NAME_X - 10, y - ROW / 2 + 1, COLUMN_X + 24 * COLUMN - NAME_X + 16, ROW - 2, 6);
        ctx.fillStyle = 'rgba(217, 164, 65, 0.22)';
        ctx.fill();
      } else if (i % 2) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(NAME_X - 10, y - ROW / 2 + 1, COLUMN_X + 24 * COLUMN - NAME_X + 16, ROW - 2);
      }
      ctx.textAlign = 'left';
      ctx.font = `${player.me ? 'bold ' : ''}15px "Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = player.me ? '#fff3cf' : '#e8d6ad';
      ctx.fillText(fit(ctx, player.name, NAME_WIDTH - 36), NAME_X, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(232, 214, 173, 0.65)';
      ctx.fillText(`${player.count}★`, NAME_X + NAME_WIDTH - 4, y);
      ctx.textAlign = 'center';
      for (let door = 1; door <= 24; door++) {
        const seconds = player.times[door];
        const x = COLUMN_X + (door - 0.5) * COLUMN;
        if (seconds === undefined) {
          ctx.fillStyle = 'rgba(232, 214, 173, 0.22)';
          ctx.font = '13px "Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif';
          ctx.fillText('·', x, y);
          continue;
        }
        const best = seconds === this.best[door];
        ctx.fillStyle = best ? '#ffd35c' : '#e8d6ad';
        ctx.font = `${best ? 'bold ' : ''}${seconds >= 3600 ? 10 : 13}px "Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif`;
        ctx.fillText(formatTime(seconds), x, y);
      }
    });
    if (!this.players.length) {
      ctx.textAlign = 'center';
      ctx.font = FONTS.subtitle;
      ctx.fillStyle = '#e8d6ad';
      ctx.fillText('Noch hat niemand einen Wagen geschafft.', 640, 380);
    }
    if (this.players.length > MAX_ROWS) {
      ctx.textAlign = 'center';
      ctx.font = FONTS.small;
      ctx.fillStyle = 'rgba(201, 180, 143, 0.7)';
      ctx.fillText(`… und ${this.players.length - MAX_ROWS} weitere`, 640, TABLE_Y + MAX_ROWS * ROW + 8);
    }
  }
}

function fit(ctx, text, width) {
  if (ctx.measureText(text).width <= width) return text;
  let short = text;
  while (short.length > 1 && ctx.measureText(`${short}…`).width > width) short = short.slice(0, -1);
  return `${short}…`;
}

function inside(point, { x, y, width, height }) {
  return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
}
