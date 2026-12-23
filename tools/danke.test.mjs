// Ausführen mit node --test tools/danke.test.mjs
// Prüft das Danke am Ende von Wagen 24 (src/ui/thanks.js): Anrede, Reihenfolge nach der Endkarte, Link zur Arcade.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ARCADE_URL, thanksHeading } from '../src/ui/thanks.js';

globalThis.location ??= { search: '', hostname: 'localhost' }; // src/config.js liest die Adresse
const { finishWagon } = await import('../src/story/wagonCommon.js');

const root = new URL('../', import.meta.url);

function fakeStory(log) {
  return {
    door: 24, flags: { startedAt: performance.now() }, lap: 1,
    fadeOut: async () => log.push('schwarz'),
    card: async (card) => log.push(`endkarte: ${card.continueText}`),
    finish: () => log.push('uebersicht'),
    game: { door: 24, finishRun: async () => null, persistDoorCompletion: () => log.push('gespeichert'), account: { name: 'x' }, save: {} },
  };
}

test('Anrede mit Spielernamen, ohne Konto nur „Danke.“', () => {
  assert.equal(thanksHeading('Kim'), 'Danke, Kim.');
  assert.equal(thanksHeading('  Kim  '), 'Danke, Kim.');
  for (const empty of [null, undefined, '', '   ']) assert.equal(thanksHeading(empty), 'Danke.');
});

test('Das Danke kommt nach Speichern und Endkarte, aber vor der Wagenübersicht', async () => {
  const log = [];
  await finishWagon(fakeStory(log), { number: 24, title: 'Frohe Weihnachten', after: async () => log.push('danke') });
  assert.deepEqual(log, ['gespeichert', 'schwarz', 'endkarte: Klicken – eins noch', 'danke', 'uebersicht']);
});

test('Ohne „after“ bleibt das Ende eines Wagens wie bisher', async () => {
  const log = [];
  await finishWagon(fakeStory(log), { number: 24, title: 'Frohe Weihnachten' });
  assert.deepEqual(log.slice(-2), ['endkarte: Klicken – zurück zu Detective Joseph', 'uebersicht']);
});

test('Die Arcade liegt dort, wohin der Knopf führt, und alle ihre Bilder sind da', () => {
  const page = new URL(`${ARCADE_URL}index.html`, root);
  assert.ok(existsSync(page), 'arcade/index.html fehlt');
  const html = readFileSync(page, 'utf8');
  const figures = [...html.matchAll(/\{f:'(\w+)'/g)].map((m) => m[1]);
  assert.ok(figures.length >= 16);
  for (const name of figures) for (const file of [`fig/${name}.webp`, `fig/${name}-sw.webp`]) assert.ok(existsSync(new URL(file, page)), `${file} fehlt`);
  for (const [, file] of html.matchAll(/url\(((?:font|fig)\/[^)]+)\)/g)) assert.ok(existsSync(new URL(file, page)), `${file} fehlt`);
  assert.ok(existsSync(new URL('sushi-tycoon/index.html', page)), 'sushi-tycoon fehlt');
});
