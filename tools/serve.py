#!/usr/bin/env python3
"""Local preview server. CheerpJ needs HTTP Range support, which http.server lacks."""
import http.server, os, re, sys, functools
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def send_head(self):
        m = re.match(r'bytes=(\d*)-(\d*)$', self.headers.get('Range', ''))
        path = self.translate_path(self.path)
        if not m or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        start = int(m[1]) if m[1] else max(size - int(m[2] or 0), 0)
        end = min(int(m[2]), size - 1) if m[1] and m[2] else size - 1
        if start > end:
            self.send_error(416); return None
        f = open(path, 'rb'); f.seek(start); self.left = end - start + 1
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(self.left))
        self.send_header('Accept-Ranges', 'bytes')
        self.end_headers()
        return f
    def copyfile(self, src, dst):
        n = getattr(self, 'left', None)
        if n is None: return super().copyfile(src, dst)
        self.left = None; dst.write(src.read(n))
root = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=root)).serve_forever()
