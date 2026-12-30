// Quiet command-line interface. Reads one normalized snapshot from standard input.
import {readFileSync} from 'node:fs';
import {lookup, handoff} from './logic.js';

const [query, employee, task, outcome, limit='1500'] = process.argv.slice(2);
try {
  const data = JSON.parse(readFileSync(0, 'utf8'));
  const role = employee || data.employees[0].id;
  if (!data.employees.some(e => e.id === role)) throw Error();
  if (data.warnings?.length) throw Error();
  if (query === 'draft') {
    if (!Number.isInteger(+limit) || +limit < 1 || +limit > 6000) throw Error();
    console.log(handoff(data, role, task, outcome, +limit).text);
  } else {
    const result = lookup(data, query || 'brief', role);
    if (!result) throw Error();
    console.log(result.title + '\n' + result.text);
  }
} catch {
  console.error('Check snapshot, warnings, lookup, IDs and byte limit. Use node desk.js brief or node desk.js draft ROLE TASK "Outcome" [bytes] with a snapshot on stdin.');
  process.exitCode=2;
}
