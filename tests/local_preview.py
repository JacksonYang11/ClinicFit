"""Check the local-only identity boundary without using real identity data."""
import json
import sys
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import preview


class QuietHandler(preview.PreviewHandler):
    local_identity = True

    def log_message(self, *args):
        pass


class LocalPreviewTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        (self.root / 'web').mkdir()
        (self.root / 'web' / 'index.html').write_text('<html><head></head><body>public</body></html>')
        self.art = self.root / 'local' / 'preview-art'
        self.art.mkdir(parents=True)
        self.identity = {'region': '测试地区', 'practitioner': '测试医师'}
        (self.art / 'identity.json').write_text(json.dumps(self.identity))
        (self.art / 'fascia.jpg').write_bytes(b'local-texture')
        (self.root / 'local' / 'clinic-identity.json').write_text('private-file')
        self.patches = [patch.object(preview, 'ROOT', self.root), patch.object(preview, 'ART', self.art)]
        for p in self.patches:
            p.start()
        self.server = preview.ThreadingHTTPServer(('127.0.0.1', 0), QuietHandler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        for p in reversed(self.patches):
            p.stop()
        self.temp.cleanup()

    def request(self, path, method='GET', headers=None):
        connection = HTTPConnection('127.0.0.1', self.server.server_port)
        connection.request(method, path, headers=headers or {})
        response = connection.getresponse()
        status, headers, data = response.status, dict(response.getheaders()), response.read()
        connection.close()
        return status, headers, data

    def test_local_page_signals_mode_without_embedding_identity(self):
        status, headers, data = self.request('/')
        self.assertEqual(status, 200)
        self.assertIn(b'__CLINICFIT_LOCAL_PREVIEW__', data)
        self.assertNotIn(self.identity['practitioner'].encode(), data)
        self.assertEqual(headers['Cache-Control'], 'no-store')

    def test_only_whitelisted_preview_assets_are_served(self):
        self.assertEqual(json.loads(self.request('/__local__/identity.json')[2]), self.identity)
        self.assertEqual(self.request('/__local__/fascia.jpg')[2], b'local-texture')
        for path in ['/local/clinic-identity.json', '/__local__/clinic-identity.json',
                     '/__local__/../clinic-identity.json', '/__local__/%2e%2e/clinic-identity.json']:
            self.assertEqual(self.request(path)[0], 404)

    def test_other_host_cannot_read_private_endpoint(self):
        self.assertEqual(self.request('/__local__/identity.json', headers={'Host': 'example.invalid'})[0], 403)

    def test_head_does_not_send_private_response_body(self):
        status, headers, data = self.request('/__local__/identity.json', 'HEAD')
        self.assertEqual(status, 200)
        self.assertGreater(int(headers['Content-Length']), 0)
        self.assertEqual(data, b'')

    def test_no_identity_means_no_private_routes_or_generation(self):
        with patch.object(QuietHandler, 'local_identity', False):
            self.assertNotIn(b'__CLINICFIT_LOCAL_PREVIEW__', self.request('/')[2])
            self.assertEqual(self.request('/__local__/identity.json')[0], 404)
        (self.root / 'local' / 'clinic-identity.json').unlink()
        with patch.object(preview.subprocess, 'run') as run:
            self.assertFalse(preview.prepare())
            run.assert_not_called()


if __name__ == '__main__':
    unittest.main()
