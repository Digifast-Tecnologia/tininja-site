"""Teste local opcional com Playwright e Chrome. Execute python tests/labs_browser.py."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


def check(browser, base, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    page.goto(base + "lp/trilhas/?tn_teste=1")
    page.locator(".tn-nao").click()
    page.evaluate("window.events = []; window.tnEv = (_, name) => events.push(name)")
    page.locator("#fundamentos .tr-more").click()
    lab = page.frame_locator(".lab-demo iframe").locator
    expect(lab("#scene [data-node]")).to_have_count(5)
    assert lab("body").evaluate("el => el.scrollWidth <= innerWidth")
    lab("#action").click()
    lab(".choice").nth(1).click()
    lab("#speed").press("End")
    expect(lab("#proof")).to_be_visible(timeout=10000)
    expect(lab("#packets tbody tr")).to_have_count(10)
    expect(lab("#proof")).to_be_in_viewport()
    lab("#proof").click()
    rows = lab(".evidenceList button")
    rows.first.click()
    expect(lab(".studyMsg")).to_contain_text("ARP")
    assert "LabConcluido" not in page.evaluate("events")
    rows.nth(3).click()
    expect(lab(".studyBox")).to_contain_text("PRÁTICA VALIDADA")
    assert page.evaluate("events.filter(e => e === 'LabConcluido').length") == 1
    lab(".studyBox button").first.click()
    lab("#jumpHere").click()
    lab("#action").click()
    expect(lab("#proof")).to_be_visible(timeout=10000)
    expect(lab("#packets tbody tr")).to_have_count(8)
    expect(lab("#packets")).not_to_contain_text("ARP")
    lab("#branch").click()
    expect(lab("#tip")).to_contain_text("TTL 63", timeout=10000)
    expect(lab("#proof")).to_be_hidden()
    lab("#reset").click()
    expect(lab("#packets tbody tr")).to_have_count(0)
    lab("#action").click()
    page.keyboard.press("Escape")
    expect(lab("dialog")).to_be_hidden()
    lab("#courses").click()
    expect(page.locator(".lab-demo")).to_be_hidden()
    expect(page).to_have_url(base + "lp/trilhas/?tn_teste=1#trilhas")
    assert not errors, errors
    page.close()
    print(f"OK {width}x{height}")


if __name__ == "__main__":
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        chrome = pw.chromium.launch(channel="chrome")
        for size in [(1366, 768), (320, 650)]:
            check(chrome, f"http://127.0.0.1:{server.server_port}/", *size)
        chrome.close()
        server.shutdown()
