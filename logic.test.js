import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brief, lookup, handoff, bytes} from './logic.js';

const data=JSON.parse(readFileSync(new URL('example.json',import.meta.url)));
const role='TEST-01', id='TASK-ONBOARDING';
test('seen marker excludes previous events and keeps open work',()=>{
  const b=brief(data,'EV-05');
  assert.deepEqual(b.recent.map(e=>e.id),['EV-06']);
  assert.equal(b.open.length,2);
  assert.equal(b.accepted,1);
  assert.equal(brief(data,'missing').recent.length,6);
});
test('routing and activity are deterministic',()=>{
  assert.deepEqual(lookup(data,'/reviews').tasks,[id]);
  assert.deepEqual(lookup(data,'blocked').tasks,['TASK-EXPORT']);
  assert.match(lookup(data,'who is Rory?').text,/Founder/);
  assert.deepEqual(lookup(data,'activity',role).tasks,[id,'TASK-SEARCH']);
  assert.equal(lookup(data,'please submit this'),null);
  assert.match(lookup(data,'status '+id).text,/narrow/);
});
test('draft excludes other roles’ unrelated work and private fields',()=>{
  const copy=structuredClone(data);
  copy.events.at(-1).summary='private';
  const draft=handoff(copy,role,id,'Verify');
  assert.match(draft.text,/EV-05.*\nEV-06/);
  assert.doesNotMatch(draft.text,/EV-04|private|SEARCH/);
  assert.equal(draft.included,2);
});
test('byte limit respects unicode and drops complete older events first',()=>{
  const full=handoff(data,role,id,'🎯').text;
  assert.equal(bytes('🎯'),4);
  const draft=handoff(data,role,id,'🎯',bytes(full)-1);
  assert.equal(draft.included,1);
  assert.match(draft.text,/EV-06/);
  assert.doesNotMatch(draft.text,/EV-05/);
  assert.throws(()=>handoff(data,role,id,'🎯'.repeat(400)),/limit/);
});
test('invalid or conflicting record cannot be used',()=>{
  const copy=structuredClone(data);
  copy.tasks[0].queue='check queue';
  assert.throws(()=>handoff(copy,role,id,'Verify'),/conflicting/);
  assert.throws(()=>handoff(data,role,'UNKNOWN','Verify'));
  assert.throws(()=>handoff(data,'UNKNOWN',id,'Verify'));
});
