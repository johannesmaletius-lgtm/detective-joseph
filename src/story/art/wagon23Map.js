import { echoes, fragments } from '../finalePuzzles.js';
import { label, panel } from './finalePanel.js';
import { drawPrint } from './wagon23Views.js';

export const mapSpots = fragments.map(({ from, to }, id) => ({
  id, x: 150 + (id % 2) * 504, y: 300 + Math.floor(id / 2) * 112, w: 476, h: 96, label: from + ' → ' + to,
}));

// Oben: wie weit wir sind und Ticks Abdrücke unter der Kreide (so viele Löcher hat das passende Stück)
export function drawMap(ctx, route) {
  panel(ctx, 'Wartungsplan  ·  Abschnitt ' + (route.length + 1) + ' von 3');
  const trail = ['Lok', ...route.map((id) => fragments[id].to)];
  label(ctx, trail.join('  →  ') + '  →  ?', 640, 156, 26);
  const steps = echoes[route.length];
  for (let i = 0; i < steps; i++) {
    drawPrint(ctx, 640 + (i - (steps - 1) / 2) * 74, 212 + (i % 2 ? 9 : -9), { side: i % 2 ? 1 : -1, angle: Math.PI / 2, scale: 0.95, color: '#ffcf6b' });
  }
  label(ctx, 'So viele Abdrücke sind unter der Kreide. Anschluss und Lochzahl müssen passen.', 640, 272, 19);
  for (const spot of mapSpots) {
    const { beats, marks } = fragments[spot.id];
    ctx.fillStyle = route.includes(spot.id) ? '#918571' : '#f1dfb6';
    ctx.fillRect(spot.x, spot.y, spot.w, spot.h);
    label(ctx, spot.label + '     ' + '● '.repeat(beats), spot.x + 238, spot.y + 37, 24, '#4b281d');
    label(ctx, marks, spot.x + 238, spot.y + 73, 20, '#3f4b52');
  }
}
