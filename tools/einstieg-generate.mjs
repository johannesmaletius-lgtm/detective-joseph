// Vertont den Einstieg (src/advent/einstieg.js, Liste EINSTIEG) in EINEM Stück, damit Joseph flüssig spricht.
//   node tools/einstieg-generate.mjs            (in der Cloud mit NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt)
// Ergebnis: assets/einstieg/einstieg.<hash>.mp3 und assets/einstieg/einstieg.json
//   { file, lines: [{ text, start, end }], mouth: "0123…" }   mouth = Lautstärke alle 40 ms (0–9) für die Mundbewegung
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const VOICE = 'aTTiK3YzK3dXETpuDE2h'; // Ben, wie Joseph im ganzen Spiel
const MODEL = process.argv[2] ?? 'eleven_multilingual_v2';
const STEP = 0.04;
const root = new URL('../', import.meta.url);
const dir = new URL('assets/einstieg/', root);

const ast = acorn.parse(readFileSync(new URL('src/advent/einstieg.js', root), 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
let lines;
walk.full(ast, (n) => { if (n.type === 'VariableDeclarator' && n.id.name === 'EINSTIEG') lines = n.init.elements.map((e) => e.value); });

// Ein Text, Absätze zwischen den Sätzen geben natürliche Pausen
const text = lines.join('\n\n');
const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
  method: 'POST',
  headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY ?? 'proxy-injected', 'Content-Type': 'application/json' },
  body: JSON.stringify({
    text, model_id: MODEL, language_code: 'de',
    voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true, speed: 0.96 },
  }),
});
if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
const { audio_base64, alignment } = await res.json();
// Kleiner machen wie die übrigen Stimmen im Netz (64 kbit/s, mono)
mkdirSync(dir, { recursive: true });
const raw = new URL('raw.mp3', dir);
writeFileSync(raw, Buffer.from(audio_base64, 'base64'));
const audio = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', raw.pathname, '-ac', '1', '-b:a', '64k', '-f', 'mp3', '-'], { maxBuffer: 1e8 });
unlinkSync(raw);

// Start und Ende jedes Satzes aus den Zeitmarken der Buchstaben
const times = [];
let pos = 0;
for (const line of lines) {
  const from = text.indexOf(line, pos);
  const to = from + line.length - 1;
  pos = to + 1;
  times.push({ text: line, start: +alignment.character_start_times_seconds[from].toFixed(2), end: +alignment.character_end_times_seconds[to].toFixed(2) });
}

// Lautstärke für den Mund
const tmp = new URL('tmp.mp3', dir);
writeFileSync(tmp, audio);
const pcm = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', tmp.pathname, '-f', 's16le', '-ac', '1', '-ar', '8000', '-'], { maxBuffer: 1e8 });
unlinkSync(tmp);
const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
const per = Math.round(8000 * STEP);
const rms = [];
for (let i = 0; i < samples.length; i += per) {
  let sum = 0;
  for (let j = i; j < Math.min(i + per, samples.length); j++) sum += samples[j] ** 2;
  rms.push(Math.sqrt(sum / per));
}
const loud = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * 0.95)];
const mouth = rms.map((v) => Math.min(9, Math.round((v / loud) * 9))).join('');

for (const old of readdirSync(dir)) if (/^einstieg\..*\.mp3$/.test(old)) unlinkSync(new URL(old, dir));
const file = `assets/einstieg/einstieg.${createHash('sha1').update(audio).digest('hex').slice(0, 8)}.mp3`;
writeFileSync(new URL(file, root), audio);
writeFileSync(new URL('einstieg.json', dir), JSON.stringify({ file, step: STEP, lines: times, mouth }, null, 1));
console.log(file, (rms.length * STEP).toFixed(1), 's,', text.length, 'Zeichen');
for (const t of times) console.log(t.start, t.end, t.text.slice(0, 50));
