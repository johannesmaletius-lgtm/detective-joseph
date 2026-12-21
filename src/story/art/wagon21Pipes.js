import { compass, pipes } from '../finalePuzzles.js';
import { glow, line } from './common.js';
import { button, label, panel } from './finalePanel.js';

const tiles = pipes.map((piece, id) => ({
  id, x: 400 + id % 4 * 120, y: 180 + Math.floor(id / 4) * 120, w: 120, h: 120, label: id === 2 ? 'Verteiler umstellen' : 'Rohr drehen',
}));
const test = { id: 'test', x: 480, y: 565, w: 320, h: 72, label: 'Dampf aufdrehen' };
export const pipeSpots = [...tiles.filter(({ id }) => pipes[id].length === 2), test];

export function drawPipes(ctx, { grid, path, step, progress }) {
  panel(ctx, 'Speisepumpe  ·  Rohrplan');
  label(ctx, 'Vom Kessel erst hinunter, durch den oberen Bogen und durch den Steigschacht C.', 640, 150, 21);
  label(ctx, 'Kessel →', 309, 248);
  label(ctx, '→ Pumpe', 974, 488);
  for (const { id, x, y } of tiles) {
    ctx.fillStyle = '#202127';
    ctx.fillRect(x + 2, y + 2, 116, 116);
    const piece = grid[id];
    if (piece.length !== 2) {
      label(ctx, piece, x + 60, y + 68, 23, '#ffa18c');
      continue;
    }
    const hot = path.slice(0, step).includes(id);
    ctx.lineCap = 'round';
    for (const [width, color] of [[37, '#0f1014'], [30, '#926244'], [16, hot ? '#ffeda0' : '#d09c69']]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      for (const dir of piece) {
        const d = compass.indexOf(dir);
        line(ctx, x + 60, y + 60, x + 60 + [0, 60, 0, -60][d], y + 60 + [-60, 0, 60, 0][d]);
      }
    }
    if (id === 2) {
      ctx.fillStyle = '#f6c458';
      ctx.beginPath();
      ctx.arc(x + 60, y + 60, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    if (id === 6) label(ctx, 'C', x + 23, y + 31, 20);
  }
  if (step) {
    const from = tiles[path[step - 2]] ?? { x: 280, y: 180 };
    const to = tiles[path[step - 1]];
    const x = from.x + 60 + (to.x - from.x) * progress;
    const y = from.y + 60 + (to.y - from.y) * progress;
    glow(ctx, x, y, 108, '255, 202, 97', 0.65);
    glow(ctx, x, y, 26, '255, 255, 238', 1);
  }
  button(ctx, test, step > 0);
}
