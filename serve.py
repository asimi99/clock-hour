"""Serves Clock Hour on this computer only (http://localhost:8787), and tells the
browser not to cache, so a reload always shows the latest files."""
import http.server
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8787


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", PORT), NoCache) as httpd:
    print(f"Clock Hour is running at http://localhost:{PORT}/  (Ctrl+C to stop)")
    httpd.serve_forever()
