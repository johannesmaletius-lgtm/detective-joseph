// Ruckel-Melder (nur mit ?test in der Adresse): misst auf dem echten Gerät, wie flüssig jede Stelle läuft –
// das Abteil, jede Nahansicht, jede Karte. Ruckelt es (unter 40 Bilder pro Sekunde), erscheint oben links
// ein kleines rotes Schild mit der Stelle, und in der Browser-Konsole steht eine Warnung.
//
// In der Konsole: ruckelBericht() zeigt alle gemessenen Stellen, die langsamsten zuerst.
// Die Nachtprüfung liest diesen Bericht nach dem Durchspielen aus (siehe .claude/skills/nachtpruefung).
// Was gegen Ruckeln hilft: docs/ruckeln.md.

const SLOW_FPS = 40;      // darunter gilt eine Stelle als ruckelig
const WINDOW = 1.5;       // Sekunden, über die gemittelt wird
const MIN_SECONDS = 1;    // so lange muss eine Stelle offen sein, bevor sie bewertet wird

export class FrameMonitor {
  constructor(enabled) {
    this.enabled = enabled;
    this.places = new Map(); // Stelle → { seconds, frames, slow, worstDraw }
    this.recent = [];        // [Zeitpunkt, Abstand zum vorigen Bild] der letzten Bilder
    this.current = null;
    this.warned = new Set();
    this.badge = null;       // { place, fps }
    if (enabled) window.ruckelBericht = () => this.report();
  }

  // Welche Stelle ist gerade zu sehen?
  placeOf(game) {
    if (game.inCalendar) return 'Wagenübersicht';
    const wagon = `Wagen ${game.door ?? '?'}`;
    const card = game.overlay.card;
    if (card) return `${wagon} · Karte${card.kind ? ` (${card.kind})` : ''}`;
    const view = game.view;
    if (view) {
      const name = Object.entries(game.views).find(([, v]) => v === view)?.[0] ?? 'Ansicht';
      const detail = view.options?.help ?? view.id ?? '';
      return `${wagon} · ${name}${detail ? ` – ${String(detail).slice(0, 40)}` : ''}`;
    }
    return `${wagon} · Abteil`;
  }

  // nach jedem Bild: interval = Abstand zum vorigen Bild (ms), drawTime = Zeit fürs Zeichnen (ms)
  record(game, interval, drawTime) {
    if (!this.enabled || document.visibilityState !== 'visible' || interval > 500) return;
    const place = this.placeOf(game);
    if (place !== this.current) {
      this.current = place;
      this.recent = [];
    }
    const now = performance.now();
    this.recent.push([now, interval]);
    while (this.recent.length && now - this.recent[0][0] > WINDOW * 1000) this.recent.shift();

    const stats = this.places.get(place) ?? { seconds: 0, frames: 0, slow: 0, worstDraw: 0 };
    stats.seconds += interval / 1000;
    stats.frames += 1;
    if (interval > 1000 / SLOW_FPS * 1.5) stats.slow += 1;
    stats.worstDraw = Math.max(stats.worstDraw, drawTime);
    this.places.set(place, stats);

    const span = this.recent.reduce((sum, [, ms]) => sum + ms, 0);
    const fps = (this.recent.length / span) * 1000;
    const settled = span >= MIN_SECONDS * 1000;
    this.badge = settled && fps < SLOW_FPS ? { place, fps } : null;
    if (this.badge && !this.warned.has(place)) {
      this.warned.add(place);
      console.warn(`Ruckelt: ${place} – ${Math.round(fps)} Bilder pro Sekunde, Zeichnen bis ${Math.round(stats.worstDraw)} ms. Siehe docs/ruckeln.md.`);
    }
  }

  report() {
    const rows = [...this.places].map(([place, s]) => ({
      Stelle: place,
      'Bilder/s': Math.round(s.frames / Math.max(s.seconds, 0.001)),
      'ruckelige Bilder': s.slow,
      'Zeichnen max (ms)': Math.round(s.worstDraw),
      Sekunden: Math.round(s.seconds),
    })).sort((a, b) => a['Bilder/s'] - b['Bilder/s']);
    console.table(rows);
    return rows;
  }

  draw(ctx) {
    if (!this.enabled || !this.badge) return;
    const text = `Ruckelt: ${Math.round(this.badge.fps)} Bilder/s – ${this.badge.place}`;
    ctx.save();
    ctx.setTransform(ctx.getTransform().a, 0, 0, ctx.getTransform().d, 0, 0);
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    const width = ctx.measureText(text).width + 16;
    ctx.fillStyle = 'rgba(160, 20, 20, 0.85)';
    ctx.fillRect(8, 8, width, 22);
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 16, 19);
    ctx.restore();
  }
}
