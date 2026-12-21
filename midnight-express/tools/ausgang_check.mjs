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
if (fails) { console.error(`${fails} Fehler`); process.exit(1); }
console.log(`OK: ${items.length} Erinnerungsstücke, Blicksuche stimmt`);
