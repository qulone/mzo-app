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
    # Reuse the same isolated fixture in a top-level page. Unlike opaque iframes,
    # this has normal focus, history and keyboard behaviour.
    def sample(base, motion="reduce"):
        page.goto(f"{base}?theme=dark&screen=home&width=390")
        source = page.locator("iframe").get_attribute("srcdoc")
        tab = browser.new_page(viewport={"width": 390, "height": 844},
                               reduced_motion=motion, service_workers="block")
        tab.set_default_timeout(6500)
        tab.route("**/*", lambda route: route.fulfill(content_type="text/html", body=source)
                  if route.request.url.endswith("/sample.html") else route.abort())
        tab.goto(f"http://127.0.0.1:{server.server_port}/sample.html")
        tab.bring_to_front()
        tab.wait_for_selector("#brief .destination")
        tab.wait_for_timeout(250)
        return tab

    def capture(tab, name):
        tab.screenshot(path=f"comparison/{name}.png")

    for label, base in (("before", url.replace("/test/", "/before/test/")), ("after", url)):
        if label == "before" and not (root/"before/test/layout.html").exists():
            continue
        tab = sample(base)
        capture(tab, label + "/01-day")
        tab.click(".tabbar [data-tab=tasks]")
        tab.wait_for_timeout(160)
        capture(tab, label + "/02-tasks")
        tab.click(".topbar [data-act=search-open]")
        tab.fill("#globalSearch", "алгебра")
        tab.wait_for_selector("[data-act=search-result]")
        capture(tab, label + "/03-search")
        if label == "after":
            tab.locator("[data-act=search-result]").first.click()
            tab.locator("#sheetBody [data-act=goto-subject]").first.click()
            tab.locator("#sheetBody [data-act=task-open]").first.click()
            for _ in range(3):
                tab.go_back()
                tab.wait_for_timeout(130)
            tab.wait_for_function("""() => document.activeElement === document.querySelector('#globalSearch')
                && document.activeElement.value === 'алгебра'""", timeout=2500)
            print("Browser Back restores query and keyboard focus", flush=True)
            tab.click('#searchFilters [data-filter="Задания"]')
            tab.focus('#globalSearch')
            tab.keyboard.press('ArrowDown')
            tab.wait_for_selector('#searchResults .result:focus')
            tab.keyboard.press('Enter')
            tab.wait_for_selector('#sheet.on .back')
            tab.click('#sheet.on .back')
            tab.wait_for_selector('#searchPane.on [data-filter="Задания"][aria-pressed=true]')
            assert tab.input_value('#globalSearch') == 'алгебра'
            tab.click('#clearSearch')
            tab.wait_for_selector('#searchResults .suggestion')
            assert tab.input_value('#globalSearch') == ''
        tab.click("[data-act=search-close]")
        tab.click("#profileBtn")
        tab.wait_for_timeout(160)
        capture(tab, label + "/04-profile")
        tab.click(".topbar [data-act=admin-open]")
        tab.wait_for_timeout(160)
        capture(tab, label + "/05-admin")
        tab.close()

    tab = sample(url)
    tab.click('#inboxBtn')
    tab.click('#news [data-act=bot-settings]')
    tab.check('#botOptions [name=reminder][value="60"]')
    tab.click('#botOptions [type=submit]')
    tab.wait_for_selector('#botOptions [name=test]')
    tab.wait_for_selector('#toasts > *', state='detached')
    capture(tab, "after/06-reminders")
    tab.click('#botOptions [name=test]')
    # A disabled submit control can still belong to the previous form. Wait
    # until the server response has rendered before simulating a return to the tab.
    tab.wait_for_selector('.bot-receipt:has-text("Сообщение в очереди")')
    assert tab.is_disabled('#botOptions [name=test]')
    assert tab.evaluate('document.visibilityState') == 'visible'
    tab.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    tab.wait_for_selector('.bot-receipt:has-text("Telegram принял сообщение")')
    assert tab.is_enabled('#botOptions [name=test]')
    assert tab.evaluate('window.testCount') == 1
    assert tab.is_checked('#botOptions [name=reminder][value="60"]')
    print("Opt-in reminder and single synthetic receipt", flush=True)
    tab.close()

    tab = sample(url)
    tab.evaluate("""() => {
        window.liveFetch=window.fetch;
        window.fetch=async()=>new Response('{"interrupted":');
        window.dispatchEvent(new Event('offline'));
    }""")
    tab.wait_for_selector('#banner [data-act=diagnose]')
    assert 'офлайн' in tab.inner_text('#barSub')
    assert tab.is_visible('#brief .destination')
    tab.click('#banner [data-act=diagnose]')
    assert 'BODY' in tab.inner_text('#sheetBody') and 'local-only' not in tab.inner_text('#sheetBody')
    tab.keyboard.press("Escape")
    tab.evaluate("""() => {
        window.fetch=window.liveFetch;
        const now=Date.now();
        Date.now=()=>now+5000;
    }""")
    tab.wait_for_selector("body:not(.offline)", timeout=7000)
    assert 'офлайн' not in tab.inner_text('#barSub')
    assert tab.is_visible('.topbar [data-act=admin-open]')
    print("Broken body preserves local data and reconnects without a manual retry", flush=True)
    tab.close()

    tab = sample(url)
    tab.click(".topbar [data-act=admin-open]")
    tab.click('[data-act=admin-tab][data-t=members]')
    tab.click('[data-act=chat-admin]')
    tab.wait_for_selector('[data-chat=approve]')
    capture(tab, "after/07-chat")
    tab.click('[data-chat=approve]')
    tab.click('#cfYes')
    tab.wait_for_selector('[data-chat=approve]', state='detached')
    tab.click('[data-chat=review]')
    tab.wait_for_selector('.chat-panel [name=text]')
    tab.wait_for_selector('#toasts > *', state='detached')
    capture(tab, "after/08-review")
    tab.fill('.chat-panel [name=text]', 'Решить упражнение 8')
    tab.click('[data-chat=publish]')
    assert 'Математический анализ' in tab.inner_text('#cfText')
    tab.click('#cfYes')
    tab.wait_for_function("() => window.published?.action === 'publish'")
    assert tab.evaluate('window.published.subject') == 'matan'
    assert tab.evaluate('window.published.deadline') == '2027-02-09'
    assert tab.evaluate('window.published.text') == 'Решить упражнение 8'
    tab.wait_for_selector('.chat-panel [data-chat=mode]', state='attached')
    assert tab.locator('[data-chat=review]').count() == 0
    tab.click('[data-act=sheet-close]')
    tab.click('#profileBtn')
    tab.click('[data-act=chat-personal]')
    tab.click('[data-chat=consent]')
    tab.click('#cfYes')
    tab.wait_for_selector('[data-chat=consent]:has-text("Отозвать")')
    tab.click('[data-chat=consent]')
    tab.click('#cfYes')
    tab.wait_for_selector('[data-chat=consent]:has-text("Разрешить")')
    print("Group approval, proposed homework, personal opt-in and withdrawal", flush=True)
    tab.close()

    tab = sample(url, "no-preference")
    tab.wait_for_timeout(450)
    count = tab.evaluate("""() => {
        document.querySelector('[data-act=week-next]').click();
        window.shots = document.getAnimations().filter(a => a.effect.getTiming().iterations === 1);
        for (const a of shots) a.pause();
        return shots.length;
    }""")
    print("Animations on week change", count, flush=True)
    for ms in (0, 100, 300):
        tab.evaluate("t => { for (const a of shots) a.currentTime = t; }", ms)
        capture(tab, f"motion/{ms:03}ms")
    tab.close()
    browser.close()
    server.shutdown()
