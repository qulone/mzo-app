"""Responsive regression test. The browser only sees a local synthetic fixture."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width": 1500, "height": 940}, reduced_motion="reduce")
    url = f"http://127.0.0.1:{server.server_port}/test/layout.html"
    for theme in ("light", "dark"):
        for widths in ("320,360,390", "430,768,1024", "1080,1280,1440", "390"):
            height = 600 if widths == "390" else 844
            page.goto(f"{url}?theme={theme}&sizes={widths}&height={height}")
            page.wait_for_function("""n => {
                const results = [...document.querySelectorAll('output')];
                return results.length === n && results.every(el => /экранов|Ошибка|Выход/.test(el.textContent));
            }""", arg=len(widths.split(",")), timeout=50000)
            output = page.locator("output").all_text_contents()
            print(theme, height, output, flush=True)
            assert all("экранов ✓" in line for line in output), output
    browser.close()
    server.shutdown()
