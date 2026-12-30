"""Read-only, foreground workspace viewer for a trusted local user (POSIX)."""
import argparse
from http.server import BaseHTTPRequestHandler
import json
import os
import re
from pathlib import Path
from socketserver import TCPServer
import stat

HOST = "127.0.0.1"
ASSETS = Path(__file__).absolute().parent
FILES = {
    b"/": ("index.html", "text/html"),
    b"/style.css": ("style.css", "text/css"),
    b"/office.js": ("office.js", "text/javascript"),
    b"/app.js": ("app.js", "text/javascript"),
    b"/logic.js": ("logic.js", "text/javascript"),
}
CSP = ("default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; "
       "frame-ancestors 'none'; base-uri 'none'; form-action 'none'")


def read_asset(directory, filename):
    """Only open a bounded, single-link regular asset through its pinned directory."""
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    parent = os.open(directory, flags | os.O_DIRECTORY)
    try:
        fd = os.open(filename, flags, dir_fd=parent)
    finally:
        os.close(parent)
    with os.fdopen(fd, "rb") as stream:
        before = os.fstat(fd)
        if not stat.S_ISREG(before.st_mode) or before.st_nlink != 1 or before.st_size > 2**20:
            raise ValueError("Invalid asset")
        data = stream.read(before.st_size + 1)
        after = os.fstat(fd)
        if len(data) != before.st_size or after.st_ctime_ns != before.st_ctime_ns:
            raise ValueError("Asset changed")
        return data


class Workspace(TCPServer):
    """Using TCPServer avoids hostname lookups during bind."""
    allow_reuse_address = True
    allow_reuse_port = False

    def __init__(self, snapshot, port=8773, directory=ASSETS):
        self.snapshot = snapshot
        self.directory = directory
        super().__init__((HOST, port), Handler)
        self.server_port = self.server_address[1]

    def get_request(self):
        connection, address = super().get_request()
        connection.settimeout(3)
        return connection, address

    def handle_error(self, request, client_address):
        pass  # Never log request data, local paths or exception details.


class Handler(BaseHTTPRequestHandler):
    server_version = "Workspace"
    sys_version = ""

    def log_message(self, *args):
        pass

    def send_error(self, code, *args, **kwargs):
        self.reply(code)

    def reply(self, status, body=b"", mime="text/plain", *, etag=None, checked=None):
        self.send_response(status)
        if status == 405:
            self.send_header("Allow", "GET")
        self.send_header("Connection", "close")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", mime + "; charset=utf-8")
        if status != 304:
            self.send_header("Content-Length", str(len(body)))
        if etag is not None:
            self.send_header("ETag", etag)
        if checked is not None:
            self.send_header("X-Desk-Checked", checked)
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        if body:
            self.wfile.write(body)

    def parse_request(self):
        if not super().parse_request():
            return False
        if self.command != "GET":
            self.reply(405)
            return False
        return True

    def do_GET(self):
        host = f"{HOST}:{self.server.server_port}"
        origin = "http://" + host
        if (self.headers.get_all("Host") != [host] or
                self.headers.get_all("Origin", [origin]) != [origin] or
                self.headers.get_all("Referer", [origin + "/"]) != [origin + "/"] or
                self.headers.get_all("Sec-Fetch-Site", ["none"]) not in (["none"], ["same-origin"]) or
                "Transfer-Encoding" in self.headers or "Content-Length" in self.headers):
            return self.reply(403)
        # BaseHTTPRequestHandler normalizes leading double slashes in self.path.
        target = self.raw_requestline.split()[1]
        try:
            if target == b"/api/workspace":
                data = self.server.snapshot()
                revision = data.get("revision")
                checked = data.get("checked")
                if (isinstance(revision, str) and re.fullmatch(r"[0-9a-f]{64}", revision)
                    and isinstance(checked, str) and re.fullmatch(r"[0-9T:+.-]+Z?", checked)):
                    etag = '"' + revision + '"'
                    if self.headers.get_all("If-None-Match") == [etag]:
                        return self.reply(304, mime="application/json", etag=etag, checked=checked)
                    return self.reply(200, json.dumps(data, allow_nan=False).encode(),
                                      "application/json", etag=etag, checked=checked)
                body = json.dumps(data, allow_nan=False).encode()
                mime = "application/json"
            elif target in FILES:
                name, mime = FILES[target]
                body = read_asset(self.server.directory, name)
            else:
                return self.reply(404)
        except (OSError, ValueError, KeyError, TypeError, RecursionError, OverflowError):
            return self.reply(503, b'{"error":"Workspace unavailable"}', "application/json")
        self.reply(200, body, mime)


def serve(snapshot, default_port=8773):
    """Run with a zero-argument callback returning JSON-ready public metadata."""
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--port", type=int, default=default_port, help="loopback port, 0 for auto")
    port = parser.parse_args().port
    if not 0 <= port <= 65535:
        parser.error("port must be between 0 and 65535")
    with Workspace(snapshot, port) as server:
        print(f"Workspace at http://{HOST}:{server.server_port}/  •  Ctrl+C to stop", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
