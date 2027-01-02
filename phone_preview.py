"""Optional phone review. Start manually on trusted private Wi-Fi only."""
from http.cookies import SimpleCookie, CookieError
from ipaddress import ip_address, ip_network
from pathlib import Path
import secrets
import socket
import threading
import time
from urllib.parse import urlsplit
from preview import SITE, Preview, ThreadingHTTPServer

NETWORKS = tuple(map(ip_network, ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"]))
PORT = 4193
TTL = 1800

def addresses():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        try:
            # Route selection only. No datagram is sent.
            probe.connect(("192.0.2.1", 9))
            primary = [probe.getsockname()[0]]
        except OSError:
            primary = []
    hosts = primary + [item[4][0] for item in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)]
    return list(dict.fromkeys(h for h in hosts if any(ip_address(h) in n for n in NETWORKS)))

class Phone(Preview):
    timeout = 12

    def allowed(self):
        server = self.server
        if time.monotonic() >= server.expires or self.headers.get("Host") != server.authority:
            self.send_error(403)
            return False
        if self.path == server.invite and self.command == "GET":
            with server.lock:
                if server.paired is None:
                    server.paired = self.client_address[0]
                    self.send_response(303)
                    self.send_header("Location", "/")
                    self.send_header("Set-Cookie", "orbit_preview="+server.token+"; Path=/; HttpOnly; SameSite=Strict; Max-Age=1800")
                    self.send_header("Content-Length", "0")
                    self.send_header("Referrer-Policy", "no-referrer")
                    self.end_headers()
                    return False
        cookies = SimpleCookie()
        try:
            cookies.load(self.headers.get("Cookie",""))
        except CookieError:
            pass
        value = cookies["orbit_preview"].value if "orbit_preview" in cookies else ""
        if self.client_address[0]!=server.paired or not secrets.compare_digest(value.encode(), server.token.encode()):
            self.send_error(403, "Open the one-time link from the preview window")
            return False
        path=Path(self.translate_path(self.path)).resolve()
        if not path.is_relative_to(SITE.resolve()) or not urlsplit(self.path).path.startswith("/"):
            self.send_error(404)
            return False
        return True

    def do_GET(self):
        if self.allowed():
            super().do_GET()

    def do_HEAD(self):
        if self.allowed():
            super().do_HEAD()

def make_server(host, port):
    server=ThreadingHTTPServer((host,port),Phone)
    server.authority="%s:%s"%server.server_address
    server.invite="/pair/"+secrets.token_hex(6)
    server.token=secrets.token_urlsafe(32)
    server.paired=None
    server.lock=threading.Lock()
    server.expires=time.monotonic()+TTL
    return server

def main():
    if not (SITE/"orbit/index.html").is_file():
        raise SystemExit("Build the portfolio first.")
    choices=addresses()
    if not choices:
        raise SystemExit("No private IPv4 address found. Connect to your home network.")
    print("Use trusted home Wi-Fi only. HTTP is unencrypted. No router changes needed.")
    for i,host in enumerate(choices,1):
        print(i,host)
    number=input("Select the PC's home network address [1] ").strip() or '1'
    if not number.isdecimal() or not 1<=int(number)<=len(choices):
        raise SystemExit("Invalid selection")
    with make_server(choices[int(number)-1],PORT) as server:
        print("Open once in your phone browser on the same Wi-Fi")
        print("http://"+server.authority+server.invite,flush=True)
        print("Keep this window open. Close it to stop. Expires in 30 minutes.")
        server.timeout=0.5
        while time.monotonic()<server.expires:
            server.handle_request()

if __name__ == "__main__":
    main()
