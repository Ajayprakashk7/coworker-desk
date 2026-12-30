"""Run a local demo or read a normalized metadata file selected by the operator."""
import hashlib
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path

from server import serve


def field(row, name, limit=128):
    value = row[name]
    if not isinstance(value, str) or not value.strip() or len(value) > limit:
        raise ValueError(name)
    return value


def identifier(row, name):
    value = field(row, name, 64)
    if not re.fullmatch(r'[A-Z0-9]+(?:-[A-Z0-9]+)*', value):
        raise ValueError(name)
    return value


def normalize(source):
    if not isinstance(source, dict):
        raise ValueError('Expected an object')
    for key in ('employees', 'tasks', 'events'):
        if not isinstance(source.get(key), list) or not all(isinstance(row, dict) for row in source[key]):
            raise ValueError('Expected an array of objects')
    employees, tasks, events = {}, {}, []
    for row in source['employees']:
        key = identifier(row, 'id')
        if key in employees:
            raise ValueError('Repeated employee')
        employees[key] = dict(id=key, name=field(row, 'name'), position=field(row, 'position'),
                              manager=field(row, 'manager'),
                              room=field(row, 'room', 14) if 'room' in row else 'STUDIO')
    for row in source['tasks']:
        key = identifier(row, 'task')
        if key in tasks or type(row['open']) is not bool:
            raise ValueError('Invalid task')
        tasks[key] = dict(task=key, state=field(row, 'state'), open=row['open'],
                          next=field(row, 'next', 500), last=None, events=0)
    previous, seen = None, set()
    for row in source['events']:
        event = {key: identifier(row, key) for key in ('id', 'task_id', 'role_id')}
        event.update({key: field(row, key) for key in ('utc', 'kind', 'state')})
        stamp = datetime.fromisoformat(event['utc'].replace('Z', '+00:00'))
        if (stamp.tzinfo is None or (previous and stamp < previous) or event['id'] in seen
                or event['role_id'] not in employees):
            raise ValueError('Invalid event sequence')
        event['utc'] = stamp.astimezone(timezone.utc).isoformat().replace('+00:00', 'Z')
        previous = stamp
        seen.add(event['id'])
        task = tasks[event['task_id']]
        task['events'] += 1
        task['last'] = event
        events.append(event)
    if not employees or len(employees) > 500 or len(events) > 5000 or len(tasks) > 1000:
        raise ValueError('Dataset size')
    return dict(checked=datetime.now(timezone.utc).isoformat(), employees=list(employees.values()),
                tasks=list(tasks.values()), events=events, warnings=[])


def snapshot():
    path = os.environ.get('DESK_DATA')
    with (Path(path) if path else Path(__file__).with_name('example.json')).open('rb') as stream:
        raw = stream.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError('Data too large')
    return dict(normalize(json.loads(raw)), demo=not path, space=hashlib.sha256(os.fsencode(Path(path).resolve())).hexdigest() if path else 'demo')


if __name__ == '__main__':
    serve(snapshot, default_port=8773)
