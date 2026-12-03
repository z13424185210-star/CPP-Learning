"""Loopback-only, read-only server for an already built HPRL presentation."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import argparse
import json
import webbrowser


class LocalHandler(SimpleHTTPRequestHandler):
    def allowed(self):
        host = self.headers.get('Host', '').split(':')[0].lower()
        if host not in ('127.0.0.1', 'localhost'):
            self.send_error(403, 'Loopback host required')
            return False
        requested = unquote(urlsplit(self.path).path)
        if '\\' in requested or '\x00' in requested or any(part == '..' for part in requested.split('/')):
            self.send_error(403, 'Path not permitted')
            return False
        target = (Path(self.directory) / requested.lstrip('/')).resolve()
        if not target.is_relative_to(Path(self.directory).resolve()):
            self.send_error(403, 'Path not permitted')
            return False
        return True

    def do_GET(self):
        if self.allowed():
            super().do_GET()

    def do_HEAD(self):
        if self.allowed():
            super().do_HEAD()

    def list_directory(self, path):
        self.send_error(403, 'Directory listing disabled')
        return None

    def end_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cache-Control', 'public, max-age=31536000, immutable' if '/assets/' in self.path else 'no-cache')
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=0)
    parser.add_argument('--open', action='store_true', help='Open the presentation in the default browser')
    args = parser.parse_args()
    directory = Path(__file__).resolve().parent.parent / 'dist'
    if not (directory / 'index.html').is_file():
        parser.error('dist/index.html is missing. Build the project before offline use.')
    server = ThreadingHTTPServer(('127.0.0.1', args.port), partial(LocalHandler, directory=str(directory)))
    server.daemon_threads = True
    url = f'http://127.0.0.1:{server.server_port}'
    print('HPRL_READY ' + json.dumps({'url': url}), flush=True)
    print('HPRL LAB - local offline presentation. Ctrl+C stops this server.', flush=True)
    if args.open:
        webbrowser.open(url + '/?chapter=1&step=0')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
