import { echoes, fragments } from '../finalePuzzles.js';
import { button, label, panel } from './finalePanel.js';

export const mapSpots = fragments.map(({ from, to }, id) => ({
  id, x: 150 + (id % 2) * 504, y: 244 + Math.floor(id / 2) * 107, w: 476, h: 94, label: from + ' → ' + to,
}));
const echo = { id: 'echo', x: 480, y: 573, w: 320, h: 65, label: 'Echo wiederholen' };
mapSpots.push(echo);

export function drawMap(ctx, route, pulses) {
  panel(ctx, 'Wartungsplan  ·  Abschnitt ' + (route.length + 1) + ' von 3');
  const trail = ['Lok', ...route.map((id) => fragments[id].to)];
  label(ctx, trail.join('  →  ') + '  →  ?', 640, 154, 26);
  label(ctx, 'Anschluss und Lochzahl müssen passen.   Ticks Echo   ' +
    '● '.repeat(pulses) + '○ '.repeat(echoes[route.length] - pulses), 640, 207);
  for (const spot of mapSpots) {
    if (spot === echo) { button(ctx, spot); continue; }
    const { beats, marks } = fragments[spot.id];
    ctx.fillStyle = route.includes(spot.id) ? '#918571' : '#f1dfb6';
    ctx.fillRect(spot.x, spot.y, spot.w, spot.h);
    label(ctx, spot.label + '     ' + '● '.repeat(beats), spot.x + 238, spot.y + 36, 24, '#4b281d');
    label(ctx, marks, spot.x + 238, spot.y + 72, 20, '#3f4b52');
  }
}
