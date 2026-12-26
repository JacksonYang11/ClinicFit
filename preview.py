"""Loopback-only preview. Public assets stay anonymous; local artwork stays in local/."""
import argparse
import subprocess
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
ART = ROOT / 'local' / 'preview-art'
NAMES = {'fascia', 'care', 'code', 'apricot', 'senses', 'herbs', 'virtue', 'seasons'}


def prepare():
    if not (ROOT / 'local' / 'clinic-identity.json').is_file():
        return False
    subprocess.run([sys.executable, str(ROOT / 'model' / 'artwork.py'), '--local'], check=True)
    return True


class PreviewHandler(SimpleHTTPRequestHandler):
    local_identity = False

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / 'web'), **kwargs)

    def send_bytes(self, data, mime):
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(data)

    def do_GET(self):
        # Reject requests addressed to other hosts, including rebinding names.
        host = self.headers.get('Host', '').split(':', 1)[0].lower()
        if host not in {'127.0.0.1', 'localhost'}:
            self.send_error(403)
            return
        path = urlsplit(self.path).path
        if path == '/__local__/health':
            self.send_bytes(b'ClinicFit local preview', 'text/plain; charset=utf-8')
        elif path.startswith('/__local__/'):
            name = path.removeprefix('/__local__/')
            allowed = {'identity.json'} | {n + '.jpg' for n in NAMES}
            if not self.local_identity or name not in allowed:
                self.send_error(404)
                return
            self.send_bytes((ART / name).read_bytes(), 'application/json; charset=utf-8' if name.endswith('.json') else 'image/jpeg')
        elif path in {'/', '/index.html'}:
            page = (ROOT / 'web' / 'index.html').read_text()
            if self.local_identity:
                page = page.replace('<head>', '<head><script>globalThis.__CLINICFIT_LOCAL_PREVIEW__=true</script>', 1)
            self.send_bytes(page.encode(), 'text/html; charset=utf-8')
        else:
            super().do_GET()

    def do_HEAD(self):
        self.do_GET()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8076)
    parser.add_argument('--open', action='store_true')
    args = parser.parse_args()
    try:
        PreviewHandler.local_identity = prepare()
    except (subprocess.CalledProcessError, OSError, ValueError):
        raise SystemExit('本地身份贴图生成失败。请检查 local/clinic-identity.json，并在此 Python 环境安装 Pillow、NumPy。')
    try:
        server = ThreadingHTTPServer(('127.0.0.1', args.port), PreviewHandler)
    except OSError:
        server = ThreadingHTTPServer(('127.0.0.1', 0), PreviewHandler)
    with server:
        url = 'http://127.0.0.1:%d/' % server.server_port
        print('浏览地址', url, '（本地实际名称）' if PreviewHandler.local_identity else '（脱敏预览）', flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
