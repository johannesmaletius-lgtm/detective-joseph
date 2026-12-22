// Rechenproben für die Rätsel in tuer-23.md und tuer-24.md.
// Starten: node docs/zusammenarbeit/proben.mjs   (dauert wenige Sekunden)
// Jede Idee, die eine feste Lösung hat, bekommt hier zuerst eine Probe. Erst danach wird sie gebaut.
import assert from 'node:assert/strict';

const permutations = (list) => (list.length ? list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest])) : [[]]);
const report = (name, text) => console.log(`✓ ${name}: ${text}`);

// Breitensuche: kürzester Weg vom Start zum Ziel. next(state) → [[neuerZustand, Zug], …]
function shortest(start, next, isGoal, key = String) {
  let layer = [{ state: start, back: null, move: null }];
  const seen = new Set([key(start)]);
  for (let depth = 0; layer.length; depth++) {
    const hits = layer.filter(({ state }) => isGoal(state));
    if (hits.length) {
      const path = [];
      for (let n = hits[0]; n.back; n = n.back) path.unshift(n.move);
      return { depth, path };
    }
    const following = [];
    for (const node of layer) {
      for (const [state, move] of next(node.state)) {
        const k = key(state);
        if (seen.has(k)) continue;
        seen.add(k);
        following.push({ state, back: node, move });
      }
    }
    layer = following;
  }
  return null;
}

// ------------------------------------------------------------------ Tür 23

// Die Spuren: Steinplatten von oben, unten geht es los, oben ist das Ufer. Schritte nur auf Nachbarplatten.
{
  const walk = (rows, order) => {
    const grid = rows.map((row) => row.replaceAll(' ', '')), found = [];
    const step = (path) => {
      const [r, c] = path.at(-1);
      if (r === 0) { found.push(path); return; }
      for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
        if (grid[y]?.[x] === order[path.length % order.length] && !path.some(([a, b]) => a === y && b === x)) step([...path, [y, x]]);
      }
    };
    const last = grid.length - 1;
    for (let c = 0; c < grid[last].length; c++) if (grid[last][c] === order[0]) step([[last, c]]);
    return found;
  };
  const tick = ['R L B R R L R B', 'R L B L R R R L', 'B R R R L B L B', 'B B L B B B R R', 'R L L L R L L L', 'L L L R R L R B'];
  const other = ['D D F Z F H D D', 'D Z D D D D H F', 'D D D H Z D D D', 'H H Z D D D H D', 'F D D Z D H D F'];
  assert.equal(walk(tick, 'LRB').length, 1);
  assert.equal(walk(tick, 'LR').length, 0); // naheliegend, führt nie hinüber
  assert.equal(walk(other, 'D').length, 1);
  assert.equal(walk(other, 'H').length, 0);
  report('23 Spuren', `eindeutig: Herr Tick ${walk(tick, 'LRB')[0].length} Platten, die andere Spur ${walk(other, 'D')[0].length} Platten`);
}

// Lampentafel: 3 × 5 Lampen, ein Druck kippt die Lampe und ihre Nachbarn. Ziel: Schachbrett = genau 8 Lampen.
{
  const bit = (r, c) => (r >= 0 && r < 3 && c >= 0 && c < 5 ? 1 << (r * 5 + c) : 0);
  const press = Array.from({ length: 15 }, (_, i) => {
    const r = Math.floor(i / 5), c = i % 5;
    return bit(r, c) | bit(r - 1, c) | bit(r + 1, c) | bit(r, c - 1) | bit(r, c + 1);
  });
  const parse = (rows) => [...rows.join('')].reduce((sum, ch, i) => sum | (ch === '●' ? 1 << i : 0), 0);
  const start = parse(['○○○●●', '○○●○●', '○○○○○']);
  const goal = parse(['●○●○●', '○●○●○', '●○●○●']);
  const way = shortest(start, (s) => press.map((mask, i) => [s ^ mask, i + 1]), (s) => s === goal);
  assert.ok(way.depth >= 4);
  report('23 Lampentafel', `lösbar in ${way.depth} Drücken, z. B. Lampen ${way.path.join(', ')}`);
}

// Drehscheibe: Gleise wie Uhrziffern, das letzte Zeichen steht vorne an der Scheibe.
// S = Stein, K = Kohle, F = Fass, H = Holz, D = Draisine. Ziel: 12 nur D, 2 = beide K, 6 = beide S.
{
  const tracks = ['2', '4', '6', '8', '10', '12'], room = [2, 1, 2, 2, 1, 2];
  const forbidden = { S: ['4', '10'], K: ['10'] };
  const start = ['SK', '', 'KS', '', 'D', 'FH'];
  const next = (s) => s.flatMap((from, a) => (from ? s.flatMap((to, b) => {
    const car = from.at(-1);
    if (a === b || to.length >= room[b] || forbidden[car]?.includes(tracks[b])) return [];
    const state = [...s];
    state[a] = from.slice(0, -1);
    state[b] = to + car;
    return [[state, `${car} ${tracks[a]}→${tracks[b]}`]];
  }) : []));
  const way = shortest(start, next, (s) => s[5] === 'D' && s[2] === 'SS' && s[0] === 'KK', (s) => s.join('|'));
  assert.equal(way.depth, 10);
  report('23 Drehscheibe', `${way.depth} Züge: ${way.path.join(', ')}`);
}

// Torgetriebe: Achsen fest auf der Platte, Räder passen nur, wo sich die Zähne berühren (Radius = Zähne / 2).
{
  const at = (p, r, deg) => ({ x: p.x + r * Math.cos((deg * Math.PI) / 180), y: p.y + r * Math.sin((deg * Math.PI) / 180) });
  const crank = { x: 0, y: 0 }, b = at(crank, 13, -35), c = at(b, 18, 25), bolt = at(c, 15, -20), f = at(crank, 11, 50), h = at(f, 18, 10);
  const holes = { B: b, C: c, F: f, H: h };
  const gears = { 'Rad 12': [12], 'Rad 14': [14], 'Ticks Rad 16': [16], 'Rad 24': [24], 'Doppelrad 20/10': [20, 10], 'Doppelrad 24/12': [24, 12], 'Doppelrad 18/9': [18, 9] };
  const names = Object.keys(holes), working = [];
  const speed = (placed) => {
    // Ebene 0 hinten, Ebene 1 vorne. Kurbel (10) hinten, Riegelrad (20) vorne.
    const nodes = [{ p: crank, z: [10] }, { p: bolt, z: [undefined, 20] }, ...Object.entries(placed).map(([hole, gear]) => ({ p: holes[hole], z: gears[gear] }))];
    const links = [];
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) for (const level of [0, 1]) {
      const zi = nodes[i].z[level], zj = nodes[j].z[level];
      if (!zi || !zj) continue;
      const gap = Math.hypot(nodes[i].p.x - nodes[j].p.x, nodes[i].p.y - nodes[j].p.y) - (zi + zj) / 2;
      if (gap < -0.6) return null; // Räder stoßen aneinander
      if (gap < 0.6) links.push([i, j, zi, zj], [j, i, zj, zi]);
    }
    const turn = [1], open = [0];
    while (open.length) {
      const i = open.pop();
      for (const [from, to, zf, zt] of links) if (from === i && turn[to] === undefined) { turn[to] = (-turn[i] * zf) / zt; open.push(to); }
    }
    return turn[1] ?? null;
  };
  (function place(i, placed, used) {
    if (i === names.length) { const s = speed(placed); if (s) working.push([s, placed]); return; }
    place(i + 1, placed, used);
    for (const gear of Object.keys(gears)) if (!used.includes(gear)) place(i + 1, { ...placed, [names[i]]: gear }, [...used, gear]);
  })(0, {}, []);
  assert.ok(working.length && working.every(([s, p]) => s === -0.25 && p.B === 'Ticks Rad 16' && p.C === 'Doppelrad 20/10'));
  report('23 Torgetriebe', 'nur mit Ticks Rad auf B und Doppelrad 20/10 auf C dreht sich der Riegel (4 × rechts → 1 × links)');
}

// Lichtkammer (Idee von ChatGPT, zweite Kammer von Claude): Laternen leuchten waagerecht und senkrecht bis zur Wand,
// jedes freie Feld wird hell, keine zwei Laternen sehen sich, eine Zahl nennt die Laternen direkt daneben. # = Wand ohne Zahl.
{
  const around = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const room = (rows) => {
    const free = [], id = {};
    rows.forEach((row, r) => [...row].forEach((x, c) => { if (x === '.') { id[[r, c]] = free.length; free.push([r, c]); } }));
    const see = free.map(([r, c], i) => {
      const line = [i];
      for (const [a, b] of around) for (let y = r + a, x = c + b; rows[y]?.[x] === '.'; y += a, x += b) line.push(id[[y, x]]);
      return line;
    });
    const numbers = [];
    rows.forEach((row, r) => [...row].forEach((x, c) => { if (x >= '0' && x <= '4') numbers.push({ n: +x, near: around.map(([a, b]) => id[[r + a, c + b]]).filter((i) => i !== undefined) }); }));
    return { free, see, numbers };
  };
  // Schließt alles Zwingende; 1 = Laterne, 2 = keine. false = Widerspruch
  const deduce = ({ see, numbers }, s) => {
    for (let changed = true; changed;) {
      changed = false;
      const put = (i, v) => { if (s[i] && s[i] !== v) return false; if (!s[i]) { s[i] = v; changed = true; } return true; };
      for (const [i, line] of see.entries()) {
        if (s[i] === 1 && !line.every((j) => j === i || put(j, 2))) return false;
        if (line.some((j) => s[j] === 1)) continue;
        const open = line.filter((j) => !s[j]);
        if (!open.length || (open.length === 1 && !put(open[0], 1))) return false;
      }
      for (const { n, near } of numbers) {
        const on = near.filter((i) => s[i] === 1).length, open = near.filter((i) => !s[i]);
        if (on > n || on + open.length < n) return false;
        if (on === n) open.forEach((i) => put(i, 2));
        else if (on + open.length === n && !open.every((i) => put(i, 1))) return false;
      }
    }
    return true;
  };
  const all = (m, s) => {
    s = [...s];
    if (!deduce(m, s)) return [];
    const i = s.indexOf(0);
    return i < 0 ? [s] : [1, 2].flatMap((v) => all(m, s.with(i, v)));
  };
  const check = (rows) => {
    const m = room(rows), s = m.free.map(() => 0), solutions = all(m, s);
    assert.equal(solutions.length, 1);
    deduce(m, s);
    const direct = s.filter(Boolean).length;
    let tries = 0; // „Was wäre, wenn hier eine stünde?“ – ein Schritt, der sofort zum Widerspruch führt
    while (s.includes(0)) {
      const hit = s.flatMap((x, i) => (x ? [] : [[i, 1], [i, 2]])).find(([i, v]) => !deduce(m, s.with(i, v)));
      assert.ok(hit, 'nur mit Raten lösbar');
      s[hit[0]] = 3 - hit[1];
      deduce(m, s);
      tries++;
    }
    return { lamps: m.free.filter((_, i) => s[i] === 1).map(([r, c]) => 'ABCDEFGH'[c] + (r + 1)).join(' '), direct, of: s.length, tries };
  };
  const small = check(['.....', '01..2', '..1.1', '..1..', '1....']);
  const big = check(['.2...2..', '#.....#.', '..0....#', '#....1..', '.1.....1', '..1...2.']);
  assert.equal(small.lamps, 'E1 D2 B3 A4 E4 C5');
  assert.equal(small.tries, 0);
  report('23 Lichtkammer', `klein ${small.lamps} (ohne Ausprobieren), groß ${big.lamps} (${big.direct} von ${big.of} Feldern sofort, dann ${big.tries}-mal „was wäre, wenn“)`);
}

// Drei Ringe am Tor (Idee von ChatGPT): A dreht A und B, B dreht B und C, C dreht nur C
{
  const turns = [0, 1, 2, 3], hits = turns.flatMap((a) => turns.flatMap((b) => turns.filter((c) => a % 4 === 1 && (a + b) % 4 === 2 && (b + c) % 4 === 0).map((c) => [a, b, c])));
  assert.deepEqual(hits, [[1, 1, 3]]);
  report('23 Ringe', 'eindeutig 1–1–3, aber A hängt von nichts ab: von links nach rechts einstellen löst es ohne Nachdenken');
}

// ------------------------------------------------------------------ Tür 24

// Bruno: 3 Flammen, 12 Felder zu 5 Minuten (22:47–23:47), randvoll. Zehn Zettel, nur acht passen.
{
  const length = { Gans: 9, Soße: 3, Rotkohl: 6, Klöße: 4, Suppe: 5, Maronen: 3, Glühwein: 2, Pudding: 4, Forelle: 4, Omelett: 3 };
  const gone = ['Forelle', 'Omelett']; // bestellt von Herrn K. und Herrn Tick – die sind schon zu Hause
  const flames = [];
  (function fill(row, used) {
    if (used === 12) { flames.push(row); return; }
    for (const dish of Object.keys(length)) if (!row.includes(dish) && used + length[dish] <= 12) fill([...row, dish], used + length[dish]);
  })([], 0);
  const apart = (x, y) => !x.some((dish) => y.includes(dish));
  const solutions = [];
  for (let i = 0; i < flames.length; i++) for (let j = i + 1; j < flames.length; j++) if (apart(flames[i], flames[j])) for (let k = j + 1; k < flames.length; k++) {
    if (!apart(flames[i], flames[k]) || !apart(flames[j], flames[k])) continue;
    const plan = [flames[i], flames[j], flames[k]], end = {};
    for (const row of plan) row.reduce((t, dish) => (end[dish] = t + length[dish]), 0);
    if (Object.keys(length).some((dish) => !gone.includes(dish) && !end[dish])) continue;
    const together = plan.some((row) => row.includes('Gans') && row[row.indexOf('Gans') + 1] === 'Soße');
    const first = Object.entries(end).every(([dish, t]) => dish === 'Pudding' || t > end.Pudding);
    const chestnuts = end.Maronen <= end.Rotkohl && end.Maronen >= end.Rotkohl - 3;
    if (together && first && chestnuts && end.Klöße === 12 && end.Glühwein === 12) solutions.push(plan);
  }
  assert.equal(solutions.length, 1);
  report('24 Bruno', `eindeutig: ${solutions[0].map((row) => row.join(' → ')).join('  |  ')}`);
}

// Ilse: Strickmuster 10 × 10, nur mit Logik lösbar (nie raten)
{
  const picture = ['....##....', '...####.#.', '..#######.', '.########.', '##########', '.#..##..#.', '.#..##..#.', '.########.', '.###..###.', '.###..###.'];
  const clue = (line) => line.split('.').map((run) => run.length).filter(Boolean);
  const lines = (runs) => {
    const all = [];
    (function put(i, from, text) {
      if (i === runs.length) { all.push(text.padEnd(10, '.')); return; }
      for (let k = from; k + runs[i] <= 10; k++) put(i + 1, k + runs[i] + 1, text.padEnd(k, '.') + '#'.repeat(runs[i]));
    })(0, 0, '');
    return all;
  };
  const column = (c) => picture.map((row) => row[c]).join('');
  const options = [picture.map((row) => lines(clue(row))), Array.from({ length: 10 }, (_, c) => lines(clue(column(c))))];
  const grid = Array.from({ length: 10 }, () => Array(10).fill('?'));
  for (let changed = true; changed;) {
    changed = false;
    for (const across of [0, 1]) for (let i = 0; i < 10; i++) {
      const get = (j) => (across ? grid[j][i] : grid[i][j]);
      const fits = options[across][i].filter((line) => [...line].every((ch, j) => get(j) === '?' || get(j) === ch));
      for (let j = 0; j < 10; j++) if (get(j) === '?' && fits.every((line) => line[j] === fits[0][j])) {
        if (across) grid[j][i] = fits[0][j]; else grid[i][j] = fits[0][j];
        changed = true;
      }
    }
  }
  assert.deepEqual(grid.map((row) => row.join('')), picture);
  report('24 Ilse', `eindeutig ohne Raten. Reihen ${picture.map((row) => clue(row).join(' ')).join(' / ')}; Spalten ${Array.from({ length: 10 }, (_, c) => clue(column(c)).join(' ')).join(' / ')}`);
}

// Barkeeper: 7 Gläser, 5 Farben zu je 4 Schichten (letztes Zeichen = oben). Der Lösungsweg wird nachgespielt.
{
  const glasses = ['BKWG', 'RKBG', 'GWGK', 'RWBK', 'RBWR', '', ''];
  const way = '1→6 1→7 2→6 3→1 3→6 3→7 3→6 1→3 2→1 2→3 4→3 4→1 4→7 2→4 5→4 5→7 5→1 4→5'.split(' ');
  for (const move of way) {
    const [a, b] = move.split('→').map((n) => n - 1), colour = glasses[a].at(-1);
    assert.ok(glasses[b].length < 4 && (!glasses[b] || glasses[b].at(-1) === colour), move);
    while (glasses[a].at(-1) === colour && glasses[b].length < 4) { glasses[b] += colour; glasses[a] = glasses[a].slice(0, -1); }
  }
  assert.ok(glasses.every((g) => !g || /^(.)\1{3}$/.test(g)));
  report('24 Barkeeper', `lösbar in ${way.length} Umfüllungen: ${way.join(' ')}`);
}

// Moll: vier gelochte Blätter übereinander, drei davon drehen und wenden. Nur eine Lage zeigt die Kerze.
{
  const n = 7;
  const candle = '...#... ...#... ....... ..##... ..##.## ..##..# .######'.split(' ');
  const sheets = [
    '...###. ..###.# #.##..# ####.#. ####.## ..##### #######',
    '..####. #.##... .#..### #####.# ####### .###..# .######',
    '####.## ..##... #####.. #.##.## ..##### .####.# .######',
    '##.##.# ##.#.## ..#.#.. .#####. ..##### ####.## .######',
  ].map((sheet) => [...sheet.replaceAll(' ', '')].map((ch) => ch === '#'));
  const turn = (sheet) => sheet.map((_, i) => sheet[(n - 1 - (i % n)) * n + Math.floor(i / n)]);
  const flip = (sheet) => sheet.map((_, i) => sheet[Math.floor(i / n) * n + n - 1 - (i % n)]);
  const ways = sheets.map((sheet) => {
    const all = [];
    for (let k = 0, s = sheet; k < 4; k++, s = turn(s)) all.push(s, flip(s));
    return all;
  });
  let right = 0, tried = 0, almost = 49;
  for (const b of ways[1]) for (const c of ways[2]) for (const d of ways[3]) {
    tried++;
    const wrong = candle.join('').split('').filter((ch, i) => (ch === '#') !== (sheets[0][i] && b[i] && c[i] && d[i])).length;
    if (wrong === 0) right++; else almost = Math.min(almost, wrong);
  }
  assert.equal(right, 1);
  report('24 Moll', `eindeutig: 1 von ${tried} Lagen zeigt die Kerze, jede andere hat mindestens ${almost} falsche Punkte`);
}

// Heizer: drei Räder (Kohle, Wasser, Dampf 0–8). Gesucht ist die eine Stellung, in der alle drei Zeiger stehen bleiben.
{
  const calm = [];
  for (let coal = 0; coal <= 8; coal++) for (let water = 0; water <= 8; water++) for (let steam = 0; steam <= 8; steam++) {
    const pressure = 3 * coal - 2 * water - steam, level = 2 * water - steam, embers = coal - water - 1;
    if (!pressure && !level && !embers) calm.push([coal, water, steam]);
  }
  assert.deepEqual(calm, [[4, 3, 6]]);
  report('24 Heizer', 'eindeutig: Kohle 4, Wasser 3, Dampf 6');
}

// Mira: Wer steht wo auf dem Puppenhaus-Bahnsteig? Papa bleibt übrig und gehört in den Zug.
{
  const right = permutations(['Mama', 'Oma', 'Mira', 'Herr Moll', 'Bruno', 'Herr K.']).filter((row) => {
    const at = (who) => row.indexOf(who), next = (x, y) => Math.abs(at(x) - at(y)) === 1;
    return at('Mama') === 0 && next('Herr K.', 'Mama') && next('Oma', 'Mira') && next('Oma', 'Bruno') && !next('Herr K.', 'Herr Moll') && at('Mira') < at('Bruno');
  });
  assert.equal(right.length, 1);
  report('24 Mira', `eindeutig: ${right[0].join(', ')} – Papa in den Zug`);
}

// Eine Laterne für sechs: höchstens zwei gehen zusammen, die Laterne muss immer mit, der Langsamere zählt.
{
  const ticks = [1, 2, 3, 4, 5, 8]; // Mira, Barkeeper, Moll, Bruno, Heizer, Ilse
  const best = new Map([['63,0', 0]]), open = [[0, 63, 0]];
  while (open.length) {
    open.sort((x, y) => x[0] - y[0]);
    const [time, left, side] = open.shift();
    if (time > best.get(`${left},${side}`)) continue;
    const here = ticks.map((_, i) => i).filter((i) => Boolean(left >> i & 1) === (side === 0));
    for (const i of here) for (const j of here) if (i <= j) {
      const to = left ^ (1 << i) ^ (i === j ? 0 : 1 << j), t = time + Math.max(ticks[i], ticks[j]), k = `${to},${1 - side}`;
      if (t < (best.get(k) ?? 99)) { best.set(k, t); open.push([t, to, 1 - side]); }
    }
  }
  const obvious = 2 + 3 + 4 + 5 + 8 + 4 * 1; // Mira begleitet jeden einzeln
  assert.equal(best.get('0,1'), 24);
  assert.equal(obvious, 26);
  report('24 Laterne', `kürzester Weg ${best.get('0,1')} Ticks, der naheliegende ${obvious} – bei 25 wird es nicht mehr hell`);
}

// Zu zweit an der Weiche: T = Tunnel, L = Laterne, G = Glocke, U = Turm.
// Der andere nennt seine Gläser von SEINER linken Seite aus – sein erstes ist bei uns das vierte.
{
  const lever = (mine, his) => {
    const wire = [...his].reverse();
    const same = [...mine].map((_, i) => i).filter((i) => mine[i] === wire[i]);
    if (same.length) { assert.equal(same.length, 1); return ['Regel 1', same[0] + 1]; }
    const twice = [...'TLGU'].filter((sign) => his.split(sign).length === 3);
    if (twice.length) { assert.equal(twice.length, 1); assert.equal(mine.split(twice[0]).length, 2); return ['Regel 2', mine.indexOf(twice[0]) + 1]; }
    return ['Regel 3', wire.indexOf('U') + 1];
  };
  const naive = (mine, his) => lever(mine, [...his].reverse().join(''));
  const rounds = [['LGTU', 'TTLU'], ['TULG', 'TGGL'], ['GTLU', 'TGUL']];
  const answers = rounds.map(([mine, his]) => {
    const right = lever(mine, his), trap = naive(mine, his)[1];
    assert.notEqual(right[1], trap);
    return [...right, trap];
  });
  assert.deepEqual(answers.map(([rule, n]) => `${rule.at(-1)}:${n}`), ['1:3', '2:4', '3:2']);
  report('24 Weiche zu zweit', answers.map(([rule, n, trap], i) => `Runde ${i + 1} ${rule} → Hebel ${n} (ohne Spiegeln: ${trap})`).join(', '));
}

// Siegel (Idee von ChatGPT): sechs Zeichen im Kreis, die Uhr steht fest oben
{
  const apart = (p, a, b) => (p.indexOf(a) - p.indexOf(b) + 6) % 6, beside = (p, a, b) => [1, 5].includes(apart(p, a, b));
  const rules = [(p) => apart(p, 'Turm', 'Laterne') === 3, (p) => apart(p, 'Tunnel', 'Kelle') === 3, (p) => beside(p, 'Rad', 'Tunnel'), (p) => !beside(p, 'Laterne', 'Rad'), (p) => apart(p, 'Tunnel', 'Laterne') === 1];
  let left = permutations(['Laterne', 'Tunnel', 'Rad', 'Turm', 'Kelle']).map((p) => ['Uhr', ...p]);
  const counts = rules.map((rule) => (left = left.filter(rule)).length);
  assert.deepEqual(counts, [24, 8, 4, 2, 1]);
  report('24 Siegel', `eindeutig: ${left[0].join(', ')}`);
}
