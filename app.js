import {showOffice,unmount} from './office.js';
import {brief, lookup, handoff, bytes} from './logic.js';

const $ = id => document.getElementById(id);
const pages = {
  office: ['Office','M3 9 12 4 21 9 12 14Z M3 13l9 5 9-5 M3 17l9 5 9-5'],
  events: ['Events','M4 11a8 8 0 1 1 2 7 M4 5v6h6 M12 8v5l3 2'],
  brief: ['Brief','M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z'],
  tasks: ['Tasks','M4 6l2 2 4-5M13 6h8M4 16l2 2 4-5M13 16h8'],
  team: ['Team','M15 20v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4q6 3 0 6M17 13q5 1 4 7'],
  routines: ['Routines','M3 11A9 9 0 0 1 19 6l2 2m0-5v5h-5M21 13A9 9 0 0 1 5 18l-2-2m0 5v-5h5'],
  threads: ['Threads','M20 15a3 3 0 0 1-3 3H9l-5 3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3zM8 9h8M8 13h4']
};
const esc = value => String(value).replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const button = (label, key, value, css='') =>
  '<button class="'+css+'" data-'+key+'="'+esc(value)+'">'+esc(label)+'</button>';
const time = utc => new Date(utc).toLocaleString(undefined, {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const empty = text => '<p class="empty">'+esc(text)+'</p>';
const avatar = p => '<span class="avatar '+['','b','c'][p.name.charCodeAt(0)%3]+'">'+esc(p.name[0])+'</span>';
const tag = state => '<span class="tag '+(['review','blocked','submitted'].includes(state)?'hot':'')+'">'+esc(state)+'</span>';
let lastRead=0, pendingFocus, pendingReplay, etag;
let data, role, page='office', task='', filter='', query='', key, memory, volatile=false, fresh=false;
const person = id => data.employees.find(e => e.id === id);
const current = () => data.tasks.find(t => t.task === task);
const blank = () => ({threads:[], routines:[], seen:''});

function readMemory() {
  try {
    const item = JSON.parse(localStorage.getItem(key)) || blank();
    if (!Array.isArray(item.threads) || !Array.isArray(item.routines) ||
        !item.threads.every(t => t && Array.isArray(t.messages) && t.messages.every(m => m && Array.isArray(m.tasks))) ||
        !item.routines.every(r => r && typeof r.query === 'string')) throw Error();
    return item;
  } catch {
    volatile = true;
    return blank();
  }
}
function status() {
  const warnings = [];
  if (page==='office' && lastRead && Date.now()-lastRead>9000) warnings.push('Stale view. Last successful read was over 9 seconds ago.');
  if (!fresh) warnings.push('Records unavailable. Any visible snapshot is stale. Refresh before preparing work.');
  if (volatile) warnings.push('Storage unavailable or unreadable. Changes are in memory only.');
  $('notice').textContent = [...warnings,...(data?.warnings || [])].join(' ');
  $('source').textContent = !data ? 'Local records' :
    (data.demo ? 'Example data' : 'Recorded activity')+' · '+time(data.checked)+(fresh?'':' · stale');
}
function save() {
  try { if (!volatile) localStorage.setItem(key, JSON.stringify(memory)); }
  catch { volatile = true; }
  status();
}
async function refresh(auto=false) {
  if ($('refresh').disabled || (auto===true && page!=='office')) return;
  $('refresh').disabled = true;
  let unchanged=false;
  try {
    const headers = etag ? {'If-None-Match':etag} : {};
    const res = await fetch('/api/workspace',{headers,cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(res.status===304) {
      const checked=res.headers.get('X-Desk-Checked');
      if (!data || !etag || res.headers.get('ETag')!==etag || !checked || !Number.isFinite(Date.parse(checked))) throw Error();
      data={...data,checked};
      fresh=true; lastRead=Date.now(); unchanged=true;
      return;
    }
    if (!res.ok) throw Error();
    const snapshot = await res.json();
    etag=res.headers.get('ETag') || undefined;
    const space = 'coworker-desk:v1:'+(snapshot.space || 'local');
    if (key !== space) {
      key = space;
      memory = readMemory();
      role = snapshot.employees[0].id;
      page = 'office';
      $('input').value = '';
    }
    data = snapshot;
    if (!person(role)) role = data.employees[0].id;
    if (page==='task' && !current()) page='tasks';
    $('role').innerHTML = data.employees.map(e => '<option value="'+esc(e.id)+'">'+esc(e.name)+' · '+esc(e.position)+'</option>').join('');
    fresh = true;
    lastRead=Date.now();
  } catch {
    fresh = false;
    if (!data) $('view').textContent = 'No records loaded.';
  } finally {
    $('refresh').disabled = false;
    if(auto!==true) $('dialog').close();
    else if($('dialog').open) $('panel').oninput?.();
    status();
    if (data && (!unchanged || auto!==true) && (auto!==true || page==='office')) draw();
  }
}
function go(where, id='') {
  if(page==='office' && where!=='office') unmount();
  page=where;
  query='';
  filter='';
  if (where==='task') task=id;
  if (where==='thread' && person(id)) role=id;
  draw();
  window.scrollTo(0,0);
}
function taskRow(t) {
  return '<button class="row" data-task="'+esc(t.task)+'"><span class="grow"><strong>'+esc(t.task)+'</strong><small>'+
    esc(t.next)+'</small></span>'+tag(t.state)+'<span aria-hidden="true">→</span></button>';
}
function eventRow(e) {
  const p = person(e.role_id);
  return '<button class="row" data-task="'+esc(e.task_id)+'">'+avatar(p)+'<span><strong>'+esc(p.name)+' · '+esc(e.kind)+
    '</strong><small>'+esc(page==='task'? e.id+' · '+e.role_id : e.task_id)+'</small></span>'+tag(e.state)+
    '<time title="'+esc(e.utc)+'">'+esc(time(e.utc))+'</time></button>';
}
function home() {
  const b=brief(data,memory.seen);
  const stat=(count,label,dest) => '<button data-stat="'+dest+'"><strong>'+count+'</strong>'+label+'</button>';
  return '<h1>Daily brief</h1><div class="stats">'+stat(b.open.length,'Open tasks','open')+
    stat(b.accepted,'Accepted','accepted')+stat(data.employees.length,'Employees','team')+'</div>'+
    '<div class="split"><h2>Next up</h2>'+button('All tasks →','page','tasks')+'</div>'+
    (b.open.slice(0,3).map(taskRow).join('') || empty('No open tasks. The queue is clear.'))+
    '<div class="split"><h2>Recent activity</h2>'+(b.recent.length?button('Mark all seen ('+b.recent.length+')','seen','yes'):'')+'</div>'+
    (b.recent.slice(0,3).map(eventRow).join('') || empty('All caught up. Task histories are still available.'))+
    (b.recent.length>3?button('See all unseen events →','page','updates'):'');
}
function thread(id) { return memory.threads.find(t => t.role===id); }
function directory() {
  const matches = s => s.toLowerCase().includes(query.toLowerCase());
  if (page==='tasks') return data.tasks.filter(t => (!filter || (filter==='open'?t.open:!t.open && t.state==='accepted')) &&
    matches(t.task+' '+t.state+' '+t.next)).map(taskRow).join('');
  return data.employees.filter(p => {
    const messages = thread(p.id)?.messages || [];
    if (page==='threads' && !messages.length) return false;
    return matches([p.name,p.id,p.manager,p.position,...messages.map(m=>m.input+' '+m.text)].join(' '));
  }).map(p => {
    const count=thread(p.id)?.messages.length || 0;
    return '<button class="row" data-thread="'+esc(p.id)+'">'+avatar(p)+'<span><strong>'+esc(p.name)+'</strong><small>'+
      esc(p.position)+' · '+esc(p.id)+'</small></span><span class="meta">'+(count ? count+' saved' : 'Open')+' →</span></button>';
  }).join('');
}
function results() {
  $('list').innerHTML=directory() || empty(page==='threads'?'No matching threads. Select a teammate to start.':'No matches.');
}
function history() {
  const p=person(role);
  const items=thread(role)?.messages || [];
  return '<h1>'+esc(p.name)+'</h1><p>'+esc(p.position)+' · '+esc(role)+' · Reports to '+esc(p.manager)+'</p>'+
    '<div class="split"><h2>Local thread</h2>'+button('Locate desk','locate',role)+button('Show activity','query','activity')+
    (items.length ? button('Clear thread','clear','thread') : '')+'</div>'+
    '<p>Lookups use recorded data. Drafts stay in this browser until you copy them. No employee is contacted.</p>'+
    items.map(m => '<div class="question">'+esc(m.input)+'</div><div class="reply"><small>'+esc(time(m.checked || m.utc))+' · '+esc(m.title)+'</small><br>'+
      esc(m.text)+'<div class="examples">'+m.tasks.filter(id=>data.tasks.some(t=>t.task===id)).map(id=>button(id,'task',id)).join('')+
      (m.draft ? button('Review again','again',items.indexOf(m)) : '')+'</div></div>').join('');
}
function routines() {
  const presets=['brief','blocked','reviews','activity','team'];
  return '<h1>Routines</h1><p>Run a local lookup on demand. Select a role in the composer for activity. No scheduler or model is used.</p>'+
    '<h2>Quick lookups</h2>'+presets.map(q=>'<button class="row" data-query="'+q+'">/'+q+'  →</button>').join('')+
    '<h2>Saved lookups</h2>'+memory.routines.map((r,i)=>'<div class="line">'+button(r.name,'run',i,'grow')+button('Remove','remove',i)+'</div>').join('')+
    '<form id="routine" autocomplete="off"><label for="name">Routine name</label><input required id="name" autocomplete="off" maxlength="64" placeholder="Morning review">'+
    '<label for="command">Local query</label><input required id="command" maxlength="128" placeholder="reviews, a task ID or an employee name">'+
    '<p id="hint" role="status"></p><div class="split"><button class="outline">Save lookup for '+esc(person(role).name)+'</button></div></form>';
}
function draw() {
  $('role').value=role;
  if (!$('nav').children.length || page!=='office' || !document.body.classList.contains('on-floor')) $('nav').innerHTML=Object.entries(pages).map(([k,[name,d]])=>
    '<button data-page="'+k+'" class="'+(page===k || (page==='task' && k==='tasks') || (page==='thread' && k==='threads') || (page==='updates' && k==='brief')?'active':'')+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'+name+'</button>').join('');
  document.body.classList.toggle('on-floor',page==='office');
  $('brand').textContent=data.floor?.brand || 'Coworker Desk';
  $('composer').hidden=page==='office';
  if(page==='office'){
    showOffice(data,pendingFocus,pendingReplay);
    pendingFocus=pendingReplay=undefined;
    return;
  }
  if(page==='policy' && data.policy) {
    $('view').innerHTML='<h1>Model routes</h1><p>Validated policy snapshot. Account availability and remaining allowance are unknown.</p>'+
      '<div class="split">Extra cash ₹'+esc(data.policy.cash)+' · Generation credits '+esc(data.policy.credits)+' · API gateways off</div>'+
      data.policy.routes.map(name=>'<div class="row"><strong class="grow">'+esc(name)+'</strong>'+tag(name==='local-offline'?'synthetic only':'held')+'</div>').join('')+
      '<div class="split">'+button('Back to office','page','office','outline')+'</div>';
  }
  if(page==='events') $('view').innerHTML='<h1>Event log</h1><p>Newest first · recorded observations</p>'+
    data.events.slice().reverse().map(e=>'<div class="line logrow">'+eventRow(e)+button('Replay','play',e.id,'outline')+'</div>').join('');
  if (page==='brief') $('view').innerHTML=home();
  if (page==='updates') $('view').innerHTML='<h1>Unseen activity</h1>'+button('Mark all seen','seen','yes','outline')+brief(data,memory.seen).recent.map(eventRow).join('');
  if (['tasks','team','threads'].includes(page)) {
    $('view').innerHTML='<h1>'+pages[page][0]+'</h1><input type="search" id="search" aria-label="Search" placeholder="Search '+pages[page][0].toLowerCase()+'…" value="'+esc(query)+'">'+
      (page==='tasks'?'<div class="split">'+['','open','accepted'].map(f=>button((f || 'all')+(filter===f?' ✓':''),'filter',f)).join('')+'</div>':'')+
      (page==='threads'?'<div class="split">'+button('Choose teammate','page','team')+button('Clear local data','clear','all')+'</div><p>Saved in this browser on this port. Keep sensitive information out.</p>':'')+
      '<div id="list"></div>';
    results();
    $('search').oninput=e=>{query=e.target.value;results();};
  }
  if (page==='task') {
    const t=current();
    $('view').innerHTML='<h1>'+esc(task)+'</h1>'+tag(t.state)+'<div class="split"><p>'+esc(t.next)+'</p>'+
      button('Prepare handoff','draft',task,'outline')+'</div><h2>History · '+t.events+'</h2><p>Chronological observations. Roles may have stopped.</p>'+
      data.events.filter(e=>e.task_id===task).map(eventRow).join('');
  }
  if (page==='thread') $('view').innerHTML=history();
  if (page==='routines') {
    $('view').innerHTML=routines();
    $('routine').onsubmit=e=>{
      e.preventDefault();
      const q=$('command').value.trim(), name=$('name').value.trim();
      if (!name || !lookup(data,q,role)) { $('hint').textContent='Enter a name and a supported lookup.';return; }
      memory.routines.push({query:q,role,name});
      save();draw();
    };
  }
}
function remember(input, result) {
  const t=thread(role) || {role,messages:[]};
  t.messages.push({input, utc:new Date().toISOString(), checked:data.checked, tasks:[],...result});
  memory.threads=[t,...memory.threads.filter(item=>item.role!==role)];
  save();
  $('input').value='';
  go('thread',role);
  $('composer').scrollIntoView({block:'end'});
}
function preview(input, linked='') {
  if (!fresh) { $('notice').scrollIntoView();return; }
  const recipient=role, workspaceKey=key, snapshot=data;
  let invalidated=false;
  $('panel').innerHTML='<p>Proposed for '+esc(person(recipient).name)+'. Nothing is sent. Copy to your coordinator only after checking the scope. Keep secrets out.</p>'+
    '<label for="outcome">Outcome</label><textarea id="outcome" rows="3" maxlength="4000"></textarea>'+
    '<label>Task context<select id="context"><option value="">No linked task</option>'+
    data.tasks.map(t=>'<option>'+esc(t.task)+'</option>').join('')+'</select></label>'+
    '<label>Context budget<select id="budget"><option>750</option><option selected>1500</option><option>3000</option><option>6000</option></select></label>'+
    '<pre id="preview"></pre><small id="count"></small><div class="split"><button class="outline" id="save">Save draft</button>'+
    '<button class="primary" id="copy">Copy handoff</button></div><p role="status" id="feedback"></p>';
  $('outcome').value=input;
  $('context').value=linked;
  function update(ev) {
    if (ev || !fresh) $('feedback').textContent='';
    const id=$('context').value;
    const context=d=>[d.employees.find(p=>p.id===recipient), d.tasks.find(t=>t.task===id), d.events.filter(e=>e.task_id===id)];
    if (role!==recipient || key!==workspaceKey || !person(recipient) ||
        JSON.stringify(context(snapshot))!==JSON.stringify(context(data))) invalidated=true;
    let text='';
    try {
      if (invalidated) throw Error('Recipient or records changed. Keep your outcome and reopen the handoff to review it.');
      if (!fresh) throw Error('Records unavailable. Wait for a successful refresh.');
      const draft=handoff(snapshot,recipient,$('context').value,$('outcome').value,Number($('budget').value));
      text=draft.text;
      $('count').textContent=bytes(text)+' / '+$('budget').value+' UTF-8 bytes · no chat history';
      const linkedTask=$('context').value;
      if (linkedTask) {
        const rows=data.events.filter(e=>e.task_id===linkedTask);
        $('count').textContent+=' · '+draft.included+' of '+rows.length+' events included';
      }
    } catch(error) { $('count').textContent=error.message; }
    $('preview').textContent=text;
    $('save').disabled=$('copy').disabled=!text;
  }
  $('panel').oninput=update;
  $('save').onclick=()=>{
    update();
    if ($('save').disabled) return;
    const id=$('context').value;
    remember($('outcome').value,{draft:true,title:'Saved draft',tasks:id?[id]:[],text:$('preview').textContent});
    $('dialog').close();
  };
  $('copy').onclick=async()=>{
    update();
    if ($('copy').disabled) return;
    try {
      await navigator.clipboard.writeText($('preview').textContent);
      $('feedback').textContent='Copied. No work was launched.';
    } catch { $('feedback').textContent='Clipboard unavailable. Select and copy the preview manually.'; }
  };
  update();
  $('dialog').showModal();
}
function ask(input) {
  if (!fresh) { $('notice').scrollIntoView();return; }
  const result=lookup(data,input,role);
  if (result) remember(input,result);
  else preview(input,page==='task'?task:'');
}
$('composer').onsubmit=e=>{e.preventDefault(); if ($('input').value.trim()) ask($('input').value.trim());};
$('input').onkeydown=e=>{
  if (e.key==='Enter' && !e.shiftKey && !e.isComposing) {e.preventDefault();$('composer').requestSubmit();}
};
$('role').onchange=e=>{
  role=e.target.value;
  if (page==='thread') draw();
  if (page==='routines') $('routine').querySelector('button').textContent='Save lookup for '+person(role).name;
};
$('refresh').onclick=refresh;
document.addEventListener('click',e=>{
  const target=e.target.closest('button');
  if (!target || !data) return;
  const d=target.dataset;
  if (d.page) go(d.page);
  if (d.play) {pendingReplay=d.play;go('office');}
  if (d.prepare && fresh) {
    role=d.prepare;
    $('role').value=role;
    const last=data.events.slice().reverse().find(row=>row.role_id===role);
    preview('',last?.task_id || '');
  }
  if (d.locate) {pendingFocus=d.locate;go('office');}
  if (d.task) go('task',d.task);
  if (d.thread) go('thread',d.thread);
  if (d.stat) {
    if (d.stat==='team') go('team');
    else {go('tasks');filter=d.stat;draw();}
  }
  if ('filter' in d) {filter=d.filter;draw();}
  if (d.query) ask(d.query);
  if (d.draft) preview($('input').value,d.draft);
  if ('again' in d) {
    const m=thread(role).messages[d.again];
    preview(m.input,m.tasks[0]);
  }
  if (d.seen && fresh) {memory.seen=data.events.at(-1)?.id || '';save();go('brief');}
  if ('run' in d && fresh) {
    const routine=memory.routines[d.run];
    if (!person(routine.role)) { $('notice').textContent='Employee unavailable. Remove and recreate this lookup.';return; }
    role=routine.role;
    ask(routine.query);
  }
  if ('remove' in d) {memory.routines.splice(Number(d.remove),1);save();draw();}
  if (d.clear && confirm(d.clear==='all'?'Erase all local threads, seen markers and routines for this workspace?':'Erase this local thread?')) {
    if (d.clear==='all') {
      memory=blank();
      try {localStorage.removeItem(key);volatile=false;} catch {volatile=true;}
      $('input').value='';
      status();
    } else {memory.threads=memory.threads.filter(t=>t.role!==role);save();}
    go('threads');
  }
});
refresh();
setInterval(()=>{if(!document.hidden && page==='office') refresh(true);},3000);
setInterval(()=>{if(page==='office' && lastRead && Date.now()-lastRead>9000)status();},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden && page==='office')refresh(true);});
