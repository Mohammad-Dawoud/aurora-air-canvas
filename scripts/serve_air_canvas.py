"""Serve the Air Canvas web edition on the loopback interface."""

import argparse
import errno
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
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
            return
    except (OSError, webbrowser.Error):
        pass
    print(f"افتح التطبيق يدويًا في متصفحك عبر {url}", flush=True)


def main():
    parser = argparse.ArgumentParser(description="تشغيل الرسم في الهواء على هذا الجهاز")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="منفذ الخادم المحلي")
    parser.add_argument("--no-browser", action="store_true", help="تشغيل الخادم دون فتح المتصفح")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("رقم المنفذ يجب أن يكون بين 1 و65535.")

    try:
        header_lines = (WEB_ROOT / "_headers").read_text(encoding="utf-8").splitlines()
        response_headers = dict(line.strip().split(": ", 1) for line in header_lines if line.startswith("  "))
        if not (WEB_ROOT / "index.html").is_file():
            raise FileNotFoundError("index.html")
    except (OSError, ValueError) as error:
        print("ملفات التطبيق ناقصة أو تعذرت قراءتها. تأكد من نسخ مجلد المشروع كاملًا.")
        print(error)
        return 1

    try:
        server = AirCanvasServer((HOST, args.port), AirCanvasHandler)
    except OSError as error:
        if error.errno == errno.EADDRINUSE or getattr(error, "winerror", None) in (10013, 10048):
            print(f"المنفذ {args.port} مشغول أو محجوز. استخدم منفذًا متاحًا مثل --port 9012.")
        else:
            print(f"تعذّر بدء الخادم المحلي على المنفذ {args.port}.")
            print(error)
        return 1

    url = f"http://{HOST}:{args.port}/"
    print(f"الرسم في الهواء يعمل على {url}", flush=True)
    print("اترك هذه النافذة مفتوحة. اضغط Ctrl+C لإيقاف الخادم.", flush=True)
    server.response_headers = response_headers
    with server:
        if not args.no_browser:
            Thread(target=open_when_ready, args=(url,), daemon=True).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nأُوقف خادم الرسم في الهواء.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
