import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {lookup, handoff, bytes} from './logic.js';

const data=JSON.parse(readFileSync(process.argv[2]==='-' ? 0 : new URL('example.json',import.meta.url)));
const role=data.employees[0].id;
const task=data.tasks.find(t=>t.task===process.argv[3]) || (!process.argv[3] && data.tasks[0]);
if (!task) throw Error('Unknown task');
const request='Check the current status and propose the next step.';
const makeDraft=()=>handoff(data,role,task.task,request);
const baseline=JSON.stringify({request,person:data.employees[0],task,events:data.events.filter(e=>e.task_id===task.task)});
const draft=makeDraft();
function measure(fn) {
  const samples=[];
  for (let r=0;r<11;r++) {
    const start=performance.now();
    for (let i=0;i<1000;i++) fn();
    if (r) samples.push(performance.now()-start);
  }
  samples.sort((a,b)=>a-b);
  return Number(((samples[4]+samples[5])/2).toFixed(3));
}
console.log(JSON.stringify({
  task:task.task, events: data.events.filter(e=>e.task_id===task.task).length,
  included:draft.included, fullTaskBytes:bytes(baseline), handoffBytes:bytes(draft.text),
  lookupMicroseconds:measure(()=>lookup(data,'brief',role)), draftMicroseconds:measure(makeDraft)
},null,2));
