"""Run from game/ after npm run build with Chrome, Playwright."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

out = Path('../docs/Phase Reports')
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory='dist'))
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(viewport={"width": 1440, "height": 900},has_touch=False)
    page.emulate_media(reduced_motion="no-preference")
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    def click(text):
        page.get_by_text(text, exact=True).click()
    def capture(name):
        page.wait_for_timeout(500)
        assert not page.locator("vite-error-overlay").count()
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
        page.screenshot(path=out / (name + '.jpg'), quality=94)
    page.set_default_timeout(20000)
    url=f"http://127.0.0.1:{server.server_port}/"
    page.on("pageerror",lambda e:print(e))
    page.on("console",lambda msg:print(msg.text) if msg.type=="error" else None)
    page.goto(url+"?world=3d")
    click("เริ่มปลูกผักเลย")
    click("เข้าสวน")
    def button(name):page.get_by_role('button',name=name,exact=True).click()
    def town(name):page.locator('[data-town="'+name+'"]').wait_for()
    def go(id):
        page.locator('[data-stop="'+id+'"]').click()
    def act(label):
        page.wait_for_function("label=>document.querySelector('.garden-use')?.innerText.includes(label)",arg=label,timeout=15000)
        page.keyboard.press('e')
    page.locator('[data-plot="6"]').click()
    page.get_by_text('เก็บแล้ว 1',exact=False).wait_for()
    button('แผนที่หมู่บ้าน')
    click('ลานน้ำพุ')
    town('plaza')
    page.wait_for_timeout(2000)
    capture('J6-plaza')
    click('มองทั้งหมู่บ้าน')
    page.wait_for_timeout(1200)
    capture('J6-day')
    button('ดูแสงกลางคืน')
    page.wait_for_timeout(1200)
    capture('J6-night')
    button('ดูแสงกลางวัน')
    # Choose the shop from the interactive overview.
    page.wait_for_timeout(1200)
    go('shop')
    page.wait_for_function("()=>document.querySelector('.garden-use')?.innerText.includes('ร้านลูน่า')")
    page.wait_for_timeout(850)
    capture('J6-market')
    button('ดูแสงกลางคืน')
    page.wait_for_timeout(1000)
    capture('J6-market-night')
    page.keyboard.press('e')
    town('shop')
    go('exit')
    act('หน้าประตู')
    town('plaza')
    button('แผนที่หมู่บ้าน')
    page.get_by_role('dialog').get_by_role('button',name='ห้องสมุด',exact=True).click()
    page.wait_for_function("()=>document.querySelector('.garden-use')?.innerText.includes('ห้องสมุด')")
    page.wait_for_timeout(700)
    button('ดูแสงกลางวัน')
    page.wait_for_timeout(950)
    capture('J6-library')
    button('ดูแสงกลางคืน')
    page.wait_for_timeout(950)
    page.set_viewport_size(dict(width=390,height=844))
    page.wait_for_timeout(600)
    capture('J6-mobile')
    assert not errors,errors
    print('J.6 OK')
    browser.close()
