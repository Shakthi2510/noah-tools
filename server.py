"""Loopback-only development server. Serves allowlisted assets, never arbitrary paths."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import argparse, mimetypes, webbrowser
ROOT=Path(__file__).resolve().parent
ASSETS=frozenset("index.html styles.css app.js config.js catalog.js tool-finder.js engines.js process.js spreadsheet.js security.js safe-xml.js worker.js worker-client.js sw.js manifest.webmanifest icon.png icon-192.png icon-512.png LICENSE SECURITY.md THIRD_PARTY.md".split())
CSP="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; font-src 'self'; connect-src 'none'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'"
class Handler(BaseHTTPRequestHandler):
    server_version="NOAH-Local"
    sys_version=""
    def send_security_headers(self,status,content_type,length):
        self.send_response(status)
        self.send_header("Content-Type",content_type)
        self.send_header("Content-Length",str(length))
        for k,v in {"Content-Security-Policy":CSP,"X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer","Permissions-Policy":"camera=(), microphone=(), geolocation=(), payment=(), usb=()","Cross-Origin-Resource-Policy":"same-origin","Cache-Control":"no-store"}.items():self.send_header(k,v)
        self.end_headers()
    def serve(self,head=False):
        # Restrict Host as well as the listening address to reduce DNS-rebinding risk.
        allowed={f"127.0.0.1:{self.server.server_port}",f"localhost:{self.server.server_port}"}
        if self.headers.get("Host","").lower() not in allowed:
            self.send_security_headers(403,"text/plain; charset=utf-8",0); return
        path=urlsplit(self.path).path
        filename="index.html" if path=="/" else path[1:]
        if not path.startswith("/") or filename not in ASSETS:
            self.send_security_headers(404,"text/plain; charset=utf-8",0);return
        file=ROOT/filename
        if not file.is_file() or file.is_symlink():
            self.send_security_headers(404,"text/plain; charset=utf-8",0);return
        data=file.read_bytes()
        typ="text/javascript; charset=utf-8" if filename.endswith(".js") else "text/plain; charset=utf-8" if filename.endswith(".md") or filename=="LICENSE" else "application/manifest+json" if filename.endswith(".webmanifest") else (mimetypes.guess_type(filename)[0] or "application/octet-stream")
        self.send_security_headers(200,typ,len(data))
        if not head:self.wfile.write(data)
    def do_GET(self):self.serve()
    def do_HEAD(self):self.serve(True)
    def log_message(self,fmt,*args):pass
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=8000)
    parser.add_argument("--open",action="store_true")
    args=parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1",args.port),Handler) as server:
        print(f"NOAH Tools is running: http://localhost:{server.server_port} (Ctrl+C to stop)",flush=True)
        if args.open:webbrowser.open(f"http://localhost:{server.server_port}")
        try:server.serve_forever()
        except KeyboardInterrupt:pass
