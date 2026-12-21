// Ausführen mit node --test tools/ausgang3d.test.mjs
// Prüft die Einbindung des 3D-Ausgangs (src/story/ausgang3d.js) mit einem Fake-Dokument: kein Browser nötig.
import assert from 'node:assert/strict';
import test from 'node:test';
import { playAusgang, preloadAusgang } from '../src/story/ausgang3d.js';

function fakeEnv({ wasm = true } = {}) {
  const listeners = {};
  const posted = [];
  const win = {
    ...(wasm ? { WebAssembly: {} } : {}),
    addEventListener: (type, fn) => (listeners[type] ??= []).push(fn),
    removeEventListener: (type, fn) => { listeners[type] = (listeners[type] ?? []).filter((f) => f !== fn); },
  };
  const el = (tag) => ({
    tag, style: {}, attrs: {}, children: [], parent: null, removed: false,
    setAttribute(k, v) { this.attrs[k] = v; },
    appendChild(c) { this.children.push(c); c.parent = this; return c; },
    remove() { this.removed = true; if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); },
    addEventListener() {}, focus() { this.focused = true; },
  });
  const created = [];
  const doc = { defaultView: win, body: el('body'), createElement(tag) { const e = el(tag); if (tag === 'iframe') e.contentWindow = { postMessage: (m) => posted.push(m), focus() {} }; created.push(e); return e; } };
  const frameOf = () => created.find((e) => e.tag === 'iframe');
  const emit = (data, source = frameOf()?.contentWindow) => (listeners.message ?? []).slice().forEach((fn) => fn({ source, data }));
  const alive = () => doc.body.children.length > 0;                  // die Abdeckung (mit dem iframe darin) hängt noch im Dokument
  return { doc, posted, emit, frameOf, alive, listeners };
}
const opts = { showDelayMs: 0 };

test('bereit, dann fertig: Ergebnis "fertig", Start wurde gesendet, die weiße Abdeckung bleibt für den Übergang stehen', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  env.emit({ ausgang: 'bereit' });
  const run = playAusgang(handle, { timeoutMs: 1000, ...opts });
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(env.posted, [{ ausgang: 'start' }]);
  env.emit({ ausgang: 'fertig' });
  assert.equal(await run, 'fertig');
  assert.ok(env.alive(), 'bei "fertig" bleibt die Abdeckung, bis das Spiel sie ausblendet');
  handle.dispose();
  assert.ok(!env.alive());
  assert.equal(env.listeners.message.length, 0, 'der Nachrichten-Zuhörer wird entfernt');
});

test('bereit kommt erst nach dem Aufruf von playAusgang: es wird trotzdem gestartet', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  const run = playAusgang(handle, { timeoutMs: 1000, ...opts });
  setTimeout(() => env.emit({ ausgang: 'bereit' }), 10);
  setTimeout(() => env.emit({ ausgang: 'fertig' }), 40);
  assert.equal(await run, 'fertig');
  assert.deepEqual(env.posted, [{ ausgang: 'start' }]);
  handle.dispose();
});

test('nie bereit: nach timeoutMs "zeit", der iframe ist entfernt', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  assert.equal(await playAusgang(handle, { timeoutMs: 30, ...opts }), 'zeit');
  assert.ok(!env.alive());
  assert.deepEqual(env.posted, []);
});

test('fehler vor dem Start: "fehler", iframe entfernt', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  env.emit({ ausgang: 'fehler', grund: 'bake mismatch' });
  assert.equal(await playAusgang(handle, { timeoutMs: 1000, ...opts }), 'fehler');
  assert.ok(!env.alive());
});

test('fehler mitten im Gang: "fehler", iframe entfernt', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  env.emit({ ausgang: 'bereit' });
  const run = playAusgang(handle, { timeoutMs: 1000, ...opts });
  setTimeout(() => env.emit({ ausgang: 'fehler', grund: 'worker' }), 20);
  assert.equal(await run, 'fehler');
  assert.ok(!env.alive());
});

test('Abbruch per Signal: nur ein Ergebnis, "abbruch" geht an die Seite, später eintreffendes "fertig" ändert nichts', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  env.emit({ ausgang: 'bereit' });
  const ctl = new AbortController();
  const run = playAusgang(handle, { timeoutMs: 1000, skipSignal: ctl.signal, ...opts });
  await new Promise((r) => setTimeout(r, 20));
  ctl.abort();
  ctl.abort();
  assert.equal(await run, 'uebersprungen');
  env.emit({ ausgang: 'fertig' });
  assert.deepEqual(env.posted, [{ ausgang: 'start' }, { ausgang: 'abbruch' }]);
  assert.ok(!env.alive());
});

test('schon abgebrochenes Signal: sofort "uebersprungen", ohne zu starten', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  env.emit({ ausgang: 'bereit' });
  assert.equal(await playAusgang(handle, { timeoutMs: 1000, skipSignal: AbortSignal.abort(), ...opts }), 'uebersprungen');
  assert.deepEqual(env.posted, []);
  assert.ok(!env.alive());
});

test('Seite meldet selbst "fertig" nach Überspringen im Gang: ein Ergebnis "fertig" (Seite hat schon weiß geblendet)', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  env.emit({ ausgang: 'bereit' });
  const run = playAusgang(handle, { timeoutMs: 1000, ...opts });
  setTimeout(() => { env.emit({ ausgang: 'fertig', uebersprungen: true }); env.emit({ ausgang: 'fertig' }); }, 20);
  assert.equal(await run, 'fertig');
  handle.dispose();
});

test('Nachrichten fremder Fenster oder ohne Kennung werden ignoriert', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  env.emit({ ausgang: 'bereit' }, {});
  env.emit({ irgendwas: 1 });
  env.emit(null);
  assert.equal(await playAusgang(handle, { timeoutMs: 30, ...opts }), 'zeit');
});

test('Gang bleibt hängen (keine Antwort nach dem Start): Wächter beendet mit "zeit", Abbruch geht an die Seite', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  env.emit({ ausgang: 'bereit' });
  assert.equal(await playAusgang(handle, { timeoutMs: 1000, maxPlayMs: 40, ...opts }), 'zeit');
  assert.deepEqual(env.posted, [{ ausgang: 'start' }, { ausgang: 'abbruch' }]);
  assert.ok(!env.alive());
});

test('ohne WebAssembly: "fehler", gar kein iframe', async () => {
  const env = fakeEnv({ wasm: false });
  const handle = preloadAusgang(env.doc);
  assert.equal(env.frameOf(), undefined);
  assert.equal(await playAusgang(handle, { timeoutMs: 1000, ...opts }), 'fehler');
});

test('preload ohne Dokument (Test-/Node-Umgebung): "fehler" statt Absturz', async () => {
  const handle = preloadAusgang(undefined);
  assert.equal(await playAusgang(handle, { timeoutMs: 50, ...opts }), 'fehler');
});

test('dispose ist idempotent und lässt sich vor playAusgang aufrufen', async () => {
  const env = fakeEnv();
  const handle = preloadAusgang(env.doc);
  handle.dispose();
  handle.dispose();
  assert.ok(!env.alive());
  assert.equal(await playAusgang(handle, { timeoutMs: 50, ...opts }), 'fehler');
});
