import http.server, os
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p):
        f = super().translate_path(p)
        return f + ".html" if not os.path.exists(f) and os.path.exists(f + ".html") else f
http.server.test(HandlerClass=H, port=8765, bind="127.0.0.1")
