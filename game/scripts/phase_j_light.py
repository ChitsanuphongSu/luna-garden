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
    page = browser.new_page(viewport={"width": 1440, "height": 900},has_touch=True)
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
    page.goto(url)
    click("เริ่มปลูกผักเลย")
    click("เข้าสวน")
    def button(name):page.get_by_role('button',name=name,exact=True).click()
    def save():return page.evaluate("JSON.parse(localStorage.getItem('luna-garden-save-v3'))")
    def town(name):page.locator('[data-town="'+name+'"]').wait_for()
    def go(id):
        page.locator('[data-stop="'+id+'"]').click()
    def act(label):
        action=page.locator('.garden-use')
        page.wait_for_function("label=>document.querySelector('.garden-use')?.innerText.includes(label)",arg=label,timeout=15000)
        page.keyboard.press('e')
    button('แผนที่หมู่บ้าน')
    click('ลานน้ำพุ')
    button('ทัก เมย์')
    click('ไว้คุยกันนะ')
    assert save()['bonds']['may']['score']==1
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    button('ทัก เมย์')
    click('ไว้คุยกันนะ')
    assert save()['bonds']['may']['score']==1
    button('บ้านเมย์')
    button('สมุดเจ้าบ้าน')
    button('ปิดหน้าต่างหมู่บ้าน')
    button('ออกจากห้อง')
    button('ร้านลูน่า')
    button('ร้านค้า')
    button('ปิดร้านค้า')
    button('ออกจากห้อง')
    button('สวนผัก')
    assert save()['locationId']=='garden'
    assert not errors,errors
    print('2D OK')
    browser.close()
