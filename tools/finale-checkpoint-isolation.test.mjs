import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = {search:'?test',hostname:'localhost'};
const {checkpointKey, saveCheckpoint, clearCheckpoint, offerCheckpoint} = await import('../src/advent/checkpoint.js');
const key = 'detective-joseph:zwischenstand';
const reset = () => {
  const data = new Map();
  globalThis.sessionStorage = {setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k)};
  return data;
};
const create = (door,name='Spieltest',flags={}) => ({
  door, flags, pieces:{}, game:{account:{name},inventory:{items:['paddle'],clear(items){this.items=items}},notebook:{entries:[],add(text,lap){this.entries.push({text,lap})}},overlay:{},views:{dialogue:{open:async()=>0}}}
});

test('both Advent doors retain independent checkpoints when replaying an earlier door',async()=>{
  const data=reset(),a=create(23,'Spieltest',{junction:3}),b=create(24,'Spieltest',{helped:['bruno']});
  saveCheckpoint(a);saveCheckpoint(b);
  assert.equal(data.size,2);
  assert.equal(JSON.parse(data.get(checkpointKey(a))).flags.junction,3);
  assert.deepEqual(JSON.parse(data.get(checkpointKey(b))).flags.helped,['bruno']);
  const c=create(23);assert.equal(await offerCheckpoint(c),true);assert.equal(c.flags.junction,3);
  clearCheckpoint(a);assert.ok(data.has(checkpointKey(b)));assert.ok(!data.has(checkpointKey(a)));
});

test('other accounts are isolated and clearing an earlier door does not delete another player',async()=>{
  const data=reset(),a=create(24,'Tester A',{capOn:true}),b=create(24,'Tester B',{capOn:false});
  saveCheckpoint(a);saveCheckpoint(b);
  clearCheckpoint(a);assert.ok(data.has(checkpointKey(b)));assert.equal(await offerCheckpoint(create(24,'Tester A')),false);
  const c=create(24,'Tester B');assert.equal(await offerCheckpoint(c),true);assert.equal(c.flags.capOn,false);
});

test('legacy checkpoint is migrated only to its matching door and player',async()=>{
  const data=reset();
  data.set(key,JSON.stringify({door:24,player:'Spieltest',played:0,flags:{puzzles24:{knit:{red:[3],crosses:[4]}}},items:[],notes:[]}));
  const a=create(23);saveCheckpoint(a);assert.ok(data.has(key));
  const b=create(24);assert.equal(await offerCheckpoint(b),true);assert.deepEqual(b.flags.puzzles24.knit.red,[3]);
  assert.ok(data.has(checkpointKey(a)));assert.ok(data.has(checkpointKey(b)));assert.ok(!data.has(key));
});

test('restart clears only the selected legacy checkpoint, never the other door',async()=>{
  const data=reset(),a=create(23),b=create(24);
  saveCheckpoint(a);
  data.set(key,JSON.stringify({door:24,player:'Spieltest',played:0,flags:{capOn:true},items:[],notes:[]}));
  b.game.views.dialogue.open=async()=>1;
  assert.equal(await offerCheckpoint(b),false);assert.ok(!data.has(key));assert.ok(data.has(checkpointKey(a)));
});
