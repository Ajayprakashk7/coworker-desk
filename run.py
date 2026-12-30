"""Run a local demo or read a normalized metadata file selected by the operator."""
import hashlib
import json
import os
import re
import stat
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


_cached = None  # One bounded snapshot; raw input digest is never published.


def snapshot():
    global _cached
    path = os.environ.get('DESK_DATA')
    chosen = Path(path) if path else Path(__file__).with_name('example.json')
    # Every poll still rereads bounded, stable bytes. Cache normalization,
    # not freshness: changed, missing or malformed inputs are never masked.
    fd = os.open(chosen, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW)
    with os.fdopen(fd, 'rb') as stream:
        before = os.fstat(stream.fileno())
        if not stat.S_ISREG(before.st_mode) or before.st_size > 2_000_000:
            raise ValueError('Data must be a bounded regular file')
        raw = stream.read(2_000_001)
        after = os.fstat(stream.fileno())
        if (len(raw) != before.st_size or len(raw) > 2_000_000 or
            (before.st_size, before.st_mtime_ns, before.st_ctime_ns) !=
            (after.st_size, after.st_mtime_ns, after.st_ctime_ns)):
            raise ValueError('Data changed during read')
    space = hashlib.sha256(os.fsencode(chosen.resolve())).hexdigest() if path else 'demo'
    key = (space, hashlib.sha256(raw).digest())
    if _cached is None or _cached[0] != key:
        data = normalize(json.loads(raw))
        data.pop('checked')
        data.update(demo=not path, space=space)
        # Expose only a digest of the normalized, display-safe payload.
        data['revision'] = hashlib.sha256(json.dumps(data, sort_keys=True,
            separators=(',', ':'), allow_nan=False).encode()).hexdigest()
        _cached = key, data
    return dict(_cached[1], checked=datetime.now(timezone.utc).isoformat())


if __name__ == '__main__':
    serve(snapshot, default_port=8773)
