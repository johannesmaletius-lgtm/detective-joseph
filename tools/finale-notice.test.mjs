import test from 'node:test';
import assert from 'node:assert/strict';
import { wagonStartCard } from '../src/story/finaleNotice.js';

test('only doors 23 and 24 show the reading and time-planning notice',()=>{
  for(let door=1;door<=22;door++) {
    assert.deepEqual(wagonStartCard(door, 'Titel'), {
      kind:'title',title:`Wagen ${door}`,subtitle:'Titel',continueText:'Klicken zum Starten'
    });
  }
});
test('both longer wagons have the relevant estimate, explicit start and pause reminder',()=>{
  for(const [door,estimate] of [[23,'45–60'],[24,'60–90']]){
    const card=wagonStartCard(door,'Titel');
    assert.ok(card.notice.estimate.includes(estimate));
    assert.match(card.notice.heading,/Zeit/);
    assert.match(card.notice.message,/länger/);
    assert.match(card.notice.pause,/Spielstand/);
    assert.deepEqual(card.options,['Wagen starten']);
    assert.equal(card.subtitle,'Titel');
  }
});
