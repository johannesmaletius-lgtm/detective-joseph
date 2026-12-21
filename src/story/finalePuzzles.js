// Anschlüsse im Uhrzeigersinn ab Norden. Nur das vom Kessel gespeiste Rohr steht unter Druck.
export const pipes = ['NE', 'NW', 'WN', 'Pfeife', 'ES', 'SE', 'EW', 'NS', 'SW', 'Leck', 'SW', 'NS'];
export const compass = 'NESW';

export function turnPipe(piece, id) {
  // Der Verteiler vor der Pfeife hat links einen festen Zulauf und drei Ausgänge.
  if (id === 2) return { WN: 'WE', WE: 'WS', WS: 'WN' }[piece];
  return [...piece].map((d) => compass[(compass.indexOf(d) + 1) % 4]).join('');
}

export function traceSteam(grid) {
  let index = 0, entry = 'W';
  const path = [];
  while (!path.includes(index)) {
    const piece = grid[index];
    if (piece.length !== 2) return { path, end: piece };
    if (!piece.includes(entry)) break;
    path.push(index);
    const dir = compass.indexOf(piece.replace(entry, ''));
    if (index === 11 && dir === 1) return { path, end: 'Pumpe' };
    if ((dir === 1 && index % 4 === 3) || (dir === 3 && index % 4 === 0)) break;
    index += [-4, 1, 4, -1][dir];
    if (!grid[index]) break;
    entry = compass[(dir + 2) % 4];
  }
  return { path, end: 'offen' };
}

export function tenderResult(minute, place) {
  if (minute < 31) return 'early';
  if (minute > 31) return 'late';
  return place === 'desk' ? 'ok' : 'place';
}

// Je zwei Abzweigungen auf einem Kartenstück. Die Lochzahl entspricht Ticks Echo.
export const fragments = [
  { from: 'Brücke', to: 'Rad', beats: 1, marks: 'Laterne links  ·  Tunnel' },
  { from: 'Lok', to: 'Brücke', beats: 2, marks: 'Laterne links  ·  Lampen' },
  { from: 'Rad', to: 'Turm', beats: 3, marks: 'Lampen  ·  Laterne rechts' },
  { from: 'Lok', to: 'Rad', beats: 3, marks: 'Laterne rechts  ·  Tunnel' },
  { from: 'Rad', to: 'Brücke', beats: 2, marks: 'Lampen  ·  Tunnel' },
  { from: 'Brücke', to: 'Rad', beats: 3, marks: 'Laterne rechts  ·  Kreide im Dunkeln' },
];
export const echoes = [2, 3, 3];

export function fitsRoute(route, id) {
  const start = route.length ? fragments[route.at(-1)].to : 'Lok';
  return fragments[id].from === start && fragments[id].beats === echoes[route.length];
}

export function inSight(phase) {
  return phase > 0.15 && phase < 0.85;
}
