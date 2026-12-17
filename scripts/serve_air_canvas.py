"""Serve the Air Canvas web edition on the loopback interface."""

import argparse
import errno
import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
import sys
from threading import Thread
from urllib.request import ProxyHandler, build_opener
import webbrowser


WEB_ROOT = Path(__file__).resolve().parents[1] / "web"
HOST = "127.0.0.1"
DEFAULT_PORT = 9011


class AirCanvasHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".wasm": "application/wasm",
        ".webmanifest": "application/manifest+json",
        ".binarypb": "application/octet-stream",
        ".data": "application/octet-stream",
        ".tflite": "application/octet-stream",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB_ROOT, **kwargs)

    def send_head(self):
        if not Path(self.translate_path(self.path)).resolve().is_relative_to(WEB_ROOT):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def log_request(self, code="-", size="-"):
        if str(code).startswith(("4", "5")):
            super().log_request(code, size)

    def end_headers(self):
        for name, value in self.server.response_headers.items():
            self.send_header(name, value)
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class AirCanvasServer(ThreadingHTTPServer):
    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.allow_reuse_address = False
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def open_when_ready(url):
    try:
        # Loopback is contacted directly, including on computers with a system proxy.
        opener = build_opener(ProxyHandler({}))
        with opener.open(url + "index.html", timeout=5) as response:
            ready = response.status == 200
        if ready and webbrowser.open(url):
            print("[OK] Browser launch requested.", flush=True)
            return
    except (OSError, webbrowser.Error):
        pass
    print(f"[WARNING] Could not open the browser automatically. Open {url} manually.", flush=True)


def main():
    print("AIR CANVAS - OFFLINE MODE", flush=True)
    parser = argparse.ArgumentParser(description="Run Air Canvas on this computer.")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="local HTTP port (default: 9011)")
    parser.add_argument("--no-browser", action="store_true", help="serve the app without launching a browser")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("the port must be between 1 and 65535")

    print(f"[OK] Python {sys.version.split()[0]} detected.", flush=True)
    print("[INFO] Checking application files...", flush=True)
    try:
        header_lines = (WEB_ROOT / "_headers").read_text(encoding="utf-8").splitlines()
        response_headers = dict(line.strip().split(": ", 1) for line in header_lines if line.startswith("  "))
        manifest = json.loads((WEB_ROOT.parent / "THIRD_PARTY_MANIFEST.json").read_text(encoding="utf-8"))
        required = ["web/index.html", "web/style.css", "web/app.js", "web/i18n.js",
                    "web/assets/logo.svg", "web/assets/gestures.svg"]
        required.extend(item["path"] for item in manifest["files"])
        missing = [name for name in required if not (WEB_ROOT.parent / name).is_file()]
    except (OSError, ValueError, KeyError, TypeError):
        print("[ERROR] Could not read the security headers or dependency manifest.")
        return 1
    if missing:
        print("[ERROR] Required files are missing. Copy or extract the complete project folder.")
        for name in missing:
            print(f"  - {name}")
        return 1
    print("[OK] Required application files found.", flush=True)
    print(f"[INFO] Starting the local HTTP server on port {args.port}...", flush=True)

    try:
        server = AirCanvasServer((HOST, args.port), AirCanvasHandler)
    except OSError as error:
        if error.errno == errno.EADDRINUSE or getattr(error, "winerror", None) in (10013, 10048):
            alternate = 9012 if args.port != 9012 else DEFAULT_PORT
            print(f"[ERROR] Port {args.port} is already in use or reserved.")
            print(f"[INFO] To try port {alternate}, run: .\\Start-Air-Canvas.bat --port {alternate}")
            print(f"[INFO] Alternate URL: http://{HOST}:{alternate}/")
        else:
            print(f"[ERROR] Could not start the local server on port {args.port} (error {error.errno}).")
        return 1

    url = f"http://{HOST}:{args.port}/"
    print(f"[OK] Local server listening at {url}", flush=True)
    print("[INFO] An internet connection is not required.", flush=True)
    print("[INFO] Keep this window open. Press Ctrl+C to stop the server.", flush=True)
    server.response_headers = response_headers
    with server:
        if not args.no_browser:
            print("[INFO] The browser will open automatically after the server responds.", flush=True)
            Thread(target=open_when_ready, args=(url,), daemon=True).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\n[INFO] Air Canvas server stopped.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
