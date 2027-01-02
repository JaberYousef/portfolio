"""ORBIT redesign preview. Local only: nothing here is reachable from outside this computer."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import re
import tomllib
import sys


SITE = Path(__file__).resolve().parent / "out"
PORT = 4192
RULES = tomllib.loads((SITE.parent / "netlify.toml").read_text())["headers"]


class Preview(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html",
                      ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp4": "video/mp4", ".m4a": "audio/mp4", ".txt": "text/plain"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE), **kwargs)

    def log_message(self, *args):
        pass

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        path = self.path.split("?", 1)[0]
        headers = {"Cache-Control": "no-cache"}
        for rule in RULES:
            if rule["for"] in ("/*", path):
                headers.update(rule["values"])
        for key, value in headers.items():
            self.send_header(key, value)
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def do_GET(self):
        # Video needs byte ranges, which the standard handler does not provide.
        match = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        path = Path(self.translate_path(self.path))
        if not match or not path.is_file():
            return super().do_GET()
        size = path.stat().st_size
        first = int(match[1])
        last = min(int(match[2] or size - 1), size - 1)
        if first > last:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Content-Length", "0")
            return self.end_headers()
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Content-Range", f"bytes {first}-{last}/{size}")
        self.send_header("Content-Length", str(last - first + 1))
        self.end_headers()
        left = last - first + 1
        with path.open("rb") as file:
            file.seek(first)
            while left and (chunk := file.read(min(left, 1 << 18))):
                self.wfile.write(chunk)
                left -= len(chunk)

    def handle_one_request(self):
        try:
            super().handle_one_request()
        except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
            self.close_connection = True


if __name__ == "__main__":
    if not (SITE / "orbit" / "index.html").is_file():
        raise SystemExit("The site folder is missing.")
    with ThreadingHTTPServer(("127.0.0.1", PORT), Preview) as server:
        print(f"Portfolio  http://127.0.0.1:{PORT}/\nORBIT      http://127.0.0.1:{PORT}/orbit/\nWith intro http://127.0.0.1:{PORT}/orbit/?intro", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
