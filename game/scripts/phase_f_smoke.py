"""Run from game/ after npm run build with Chrome and Python Playwright."""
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
    page = browser.new_page(viewport={"width": 1440, "height": 900})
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
        page.screenshot(path=out / (name + '.jpg'), quality=80)
    page.goto(f"http://127.0.0.1:{server.server_port}/", wait_until="domcontentloaded")
    click('เริ่มปลูกผักเลย')
    page.get_by_label("วิธีเล่นและตั้งค่า").click()
    with page.expect_download() as dl:
        click("ดาวน์โหลดเซฟสวนนี้ (.json)")
    data = json.loads(dl.value.path().read_text('utf-8'))
    assert data['saveVersion'] == 3
    page.keyboard.press("Escape")
    page.get_by_title("กลับหน้าปก").click()
    click("จัดการเซฟและสำเนาสำรอง")
    data.update(day=8, coins=878)
    page.locator('input[type=file]').set_input_files(dict(name="garden.json", mimeType="application/json", buffer=json.dumps(data).encode()))
    page.get_by_text("สวนที่จะใช้ · วันที่ 8 · 878 เหรียญ").wait_for()
    capture("F-import")
    click("ยืนยันใช้สวนนี้")
    page.reload()
    page.get_by_text("878", exact=True).wait_for()
    page.evaluate("""data => {
      localStorage.clear();
      localStorage.setItem('luna-garden-save-v2','{');
      localStorage.setItem('luna_garden_save_v1',JSON.stringify({...data,saveVersion:1}));
    }""", data)
    page.set_viewport_size({"width":390,"height":844})
    page.reload()
    page.get_by_text("สำเนา v1",exact=False).wait_for()
    capture("F-recovery")
    page.get_by_text("สำเนา v1",exact=False).click()
    click("ยืนยันใช้สวนนี้")
    page.reload()
    click("เข้าสวนต่อจากเดิม")
    page.evaluate("""() => {
      window.writeOriginal = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException('full','QuotaExceededError') };
    }""")
    page.keyboard.press("1")
    page.get_by_text("พื้นที่จัดเก็บเต็ม",exact=False).wait_for()
    page.evaluate("() => { Storage.prototype.setItem = window.writeOriginal; }")
    click("ลองอีกครั้ง")
    page.get_by_text("ลองอีกครั้ง").wait_for(state="hidden")
    print("Import, export, recovery, quota retry passed", errors)
    assert not errors
    browser.close()
