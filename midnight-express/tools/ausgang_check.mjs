// Prüft die Erinnerungsstücke im Ausgang direkt im wasm: acht Stücke (Ids 1..8), me_look_at() findet jedes, wenn man sich ihm zuwendet, und nichts, wenn man wegschaut.
// usage: node midnight-express/tools/ausgang_check.mjs
import { readFileSync } from 'node:fs';
const url = new URL('../ausgang/ausgang.wasm', import.meta.url);
const { instance } = await WebAssembly.instantiate(readFileSync(url), {});
const ex = instance.exports;
ex.me_init(640, 360, 640, 360);
ex.me_step();                                   // Schritt 0 baut die Szene
const n = ex.me_ninter(); const items = [];
for (let i = 0; i < n; i++) items.push({ x: ex.me_inter(i, 0), y: ex.me_inter(i, 1), z: ex.me_inter(i, 2), r: ex.me_inter(i, 3), id: ex.me_inter(i, 4) });
let fails = 0; const fail = (m) => { fails++; console.error('FEHLER:', m); };
const ids = items.map((t) => t.id).sort((a, b) => a - b).join(',');
if (ids !== '1,2,3,4,5,6,7,8') fail(`Erinnerungsstücke: erwartet 1..8, gefunden [${ids}]`);
for (const t of items) {
  const cx = t.x > 0 ? 0.0 : 0.0, cz = t.z + 1.8;                    // von der Gehbahnmitte, etwas hinter dem Stück, Blick darauf
  const yaw = Math.atan2(t.x - cx, t.z - cz);
  ex.me_tp(cx, cz, yaw, 0);
  const got = ex.me_look_at();
  if (got !== t.id) fail(`Stück ${t.id}: me_look_at() = ${got} beim Hinsehen`);
  ex.me_tp(cx, cz, yaw + 1.0, 0);
  const away = ex.me_look_at();
  if (away === t.id) fail(`Stück ${t.id}: wird auch beim Wegschauen erkannt`);
}
ex.me_tp(0, 3.3, Math.PI, 0);                    // am Start, Blick geradeaus zur Tür: kein Stück in der Blickmitte
if (ex.me_look_at() !== 0) fail('Am Start wird schon ein Stück erkannt');
// Gehen: rückwärts, seitlich und kreuz und quer – der Spieler bleibt im Schlauch (|x| ≤ 0,75 m, nie hinter dem Pult, nie durch die Tür hinaus)
while (ex.me_step()) { /* Rest der Einrichtung, damit sich der Spieler bewegen darf */ }
ex.me_mode(1);
const pos = () => ({ x: ex.me_get(10) / 100, d: ex.me_get(8) / 100 });             // x in m, Abstand zur Tür in m
const hold = (key, sec) => { ex.me_key(key, 1); for (let t = 0; t < sec; t += 0.05) { ex.me_prep(0.05); const p = pos(); if (Math.abs(p.x) > 0.76 || p.d < 0.34 || p.d > 8.3) fail(`aus dem Schlauch: x=${p.x} Abstand=${p.d}`); } ex.me_key(key, 0); };
hold(1, 8);                                                                      // S: rückwärts bis zum Anschlag
if (pos().d > 8.3 || pos().d < 8.1) fail(`rückwärts endet bei Abstand ${pos().d} m (erwartet ~8,2: kurz hinter dem Start, vor dem Pult)`);
hold(2, 6); if (pos().x < 0.7) fail(`A (links) endet bei x=${pos().x} (erwartet ~+0,75)`);
hold(3, 12); if (pos().x > -0.7) fail(`D (rechts) endet bei x=${pos().x} (erwartet ~-0,75)`);
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (let i = 0; i < 400; i++) { const k = Math.floor(rnd() * 4); ex.me_look((rnd() - 0.5) * 0.8, 0); hold(k, 0.2 + rnd() * 1.5); }
ex.me_tp(0, 3.3, Math.PI, 0); hold(0, 14);                                         // W: bis zur Tür – bleibt davor stehen
if (pos().d < 0.34 || pos().d > 0.5) fail(`vorwärts endet bei Abstand ${pos().d} m (erwartet 0,35–0,5)`);
if (fails) { console.error(`${fails} Fehler`); process.exit(1); }
console.log(`OK: ${items.length} Erinnerungsstücke, Blicksuche stimmt, Gehbahn begrenzt`);
