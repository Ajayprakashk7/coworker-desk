from contextlib import closing
from http.client import HTTPConnection
import json
from pathlib import Path
import threading
import unittest

from run import normalize
from server import Workspace


class DeskTest(unittest.TestCase):
    def setUp(self):
        self.raw = json.loads(Path(__file__).with_name('example.json').read_text())

    def test_filter_and_join(self):
        self.raw['events'][0]['summary'] = 'hidden'
        self.raw['employees'][0]['email'] = 'hidden'
        data = normalize(self.raw)
        self.assertNotIn('hidden', json.dumps(data))
        self.assertEqual(data['tasks'][0]['events'], 2)
        self.assertEqual(data['tasks'][0]['last']['id'], 'EV-06')

    def test_invalid_link(self):
        self.raw['events'][0]['role_id'] = 'UNKNOWN'
        with self.assertRaises(ValueError):
            normalize(self.raw)

    def test_reject_out_of_order(self):
        self.raw['events'].reverse()
        with self.assertRaises(ValueError):
            normalize(self.raw)

    def test_duplicates(self):
        self.raw['tasks'].append(self.raw['tasks'][0])
        with self.assertRaises(ValueError):
            normalize(self.raw)

    def test_collections(self):
        for key in ('employees', 'tasks', 'events'):
            for bad in ({}, '', None, [False], 1):
                with self.subTest(key=key, bad=bad), self.assertRaises(ValueError):
                    normalize({**self.raw, key: bad})

    def test_timestamp_round_trip(self):
        for stamp in ('2026-05-12T10:25:00+00:00:00', '2026-05-12T12:25:00+02:00'):
            self.raw['events'][-1]['utc'] = stamp
            self.assertEqual(normalize(self.raw)['events'][-1]['utc'], '2026-05-12T10:25:00Z')
        self.raw['events'][-1]['utc'] = 'not a time'
        with self.assertRaises(ValueError):
            normalize(self.raw)

    def test_http(self):
        with Workspace(lambda: normalize(self.raw), port=0) as server:
            worker = threading.Thread(target=server.serve_forever, args=(0.02,))
            worker.start()

            def get(path, method="GET", **headers):
                with closing(HTTPConnection(*server.server_address, timeout=5)) as conn:
                    conn.request(method, path, headers=headers)
                    response = conn.getresponse()
                    self.assertEqual(response.headers["Cache-Control"], "no-store")
                    return response.status, response.read()

            try:
                for route in ['/', '/app.js', '/logic.js', '/office.js', '/style.css', '/api/workspace']:
                    self.assertEqual(get(route)[0], 200)
                self.assertEqual(get("/run.py")[0], 404)
                self.assertEqual(get("/", "POST")[0], 405)
                self.assertEqual(get("/", Host="invalid")[0], 403)
                self.assertEqual(get("/", Origin="https://invalid.test")[0], 403)
                self.raw['events'].reverse()
                self.assertEqual(get("/api/workspace")[0], 503)
            finally:
                server.shutdown()
                worker.join()
