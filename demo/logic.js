// Pure local operations. Never interpret arbitrary input as a tool call.
export function lookup(data, input, role) {
  const q = input.trim().toLowerCase().replace(/^\//, '').replace(/\?$/, '');
  if (/^(brief|daily brief|what needs attention|show open tasks|open tasks|open|blocked|reviews?)$/.test(q)) {
    const tasks = data.tasks.filter(t => {
      if (q === 'blocked') return t.state === 'blocked';
      if (q.startsWith('review')) return t.open && (['review','submitted'].includes(t.state) || t.last?.kind === 'review');
      return t.open;
    });
    return {title: q === 'blocked' ? 'Blocked tasks' : q.startsWith('review') ? 'Review queue' : 'Needs attention',
      tasks: tasks.map(t => t.task), text: tasks.length ? tasks.map(t => t.task + ' · ' + t.next).join('\n') : 'Nothing in this queue.'};
  }
  if (/^(team|roster|who is on the team)$/.test(q))
    return {title: 'Team directory', text: data.employees.map(e => e.name + ' · ' + e.position).join('\n')};
  const name = q.replace(/^(who is |who manages |activity |@)/, '');
  const person = data.employees.find(e => [e.name,e.id].some(s => s.toLowerCase() === name)
    || (q === 'activity' && e.id === role));
  if (person) {
    const events = data.events.filter(e => e.role_id === person.id);
    const tasks = [...new Set(events.map(e => e.task_id).reverse())];
    return {title: person.name + ' · ' + person.position, tasks,
      text: 'Reports to ' + person.manager + '. ' + events.length + ' recorded events across ' + tasks.length + ' tasks.'};
  }
  const id = q.replace(/^(show |status |history )/, '').toUpperCase();
  const t = data.tasks.find(t => t.task === id);
  if (t) return {title: t.task + ' · ' + t.state, text: t.next, tasks:[t.task]};
  return null;
}

export const bytes = text => new TextEncoder().encode(text).length;

export function handoff(data, role, task, request, limit = 1500) {
  const person = data.employees.find(e => e.id === role);
  const t = data.tasks.find(t => t.task === task);
  if (!person || (task && !t) || !request.trim()) throw Error('Choose a valid person and enter the outcome.');
  if (task && t.queue === 'check queue') throw Error('Resolve the conflicting task records first.');
  const lines = [
    'Draft only. Verify scope and approval before any action.',
    'Proposed: ' + person.name + ' (' + role + '), ' + person.position,
    'Outcome: ' + request.trim()
  ];
  const history = [];
  if (t) {
    lines.push('Recorded: ' + task + ' · ' + t.state, 'Next: ' + t.next);
    const events = data.events.filter(e => e.task_id === task);
    for (const e of events.slice(-6).reverse()) {
      const row = [e.id, e.utc, e.role_id, e.kind, e.state].join(' ');
      if (bytes([...lines, row, ...history].join('\n')) > limit) break;
      history.unshift(row);
    }
    lines.push(...history);
  }
  const text = lines.join('\n');
  if (bytes(text) > limit) throw Error('Over your byte limit. Shorten the outcome or increase the budget.');
  return {text, included: history.length};
}

export function brief(data, seen) {
  const index = data.events.findIndex(e => e.id === seen);
  return {open: data.tasks.filter(t => t.open), accepted: data.tasks.filter(t => !t.open && t.state === 'accepted').length,
    recent: data.events.slice(index + 1).reverse()};
}
