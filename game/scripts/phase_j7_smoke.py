"""Run from game/ after npm run build with Chrome, Playwright."""
from pathlib import Path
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
    click('มองทั้งหมู่บ้าน')
    page.wait_for_timeout(1500)
    capture('J7-day')
    button('ดูแสงกลางคืน')
    page.wait_for_timeout(1700)
    capture('J7-night')
    labels={'shop':'ร้านลูน่า','ton':'บ้านต้น','saithan':'บ้านสายธาร','win':'โรงสีของวิน',
            'library':'ห้องสมุด','rose':'บ้านโรส','ruang':'บ้านรวง','may':'บ้านเมย์',
            'home':'บ้านของฉัน','muang':'บ้านม่วง','glass':'เรือนผสมพันธุ์','hall':'ศาลาภารกิจ'}
    for i,(id,label) in enumerate(labels.items()):
        button('แผนที่หมู่บ้าน')
        page.get_by_role('dialog').get_by_role('button',name=label,exact=True).click()
        page.wait_for_function("label=>document.querySelector('.garden-use')?.innerText.includes(label)",arg=label,timeout=35000)
        if id=='saithan':
            page.wait_for_timeout(900)
            capture('J7-river')
        page.keyboard.press('e')
        town(id)
        page.wait_for_function("()=>getComputedStyle(document.querySelector('.town-fade')).opacity==='0'")
        capture('J7-'+id)
        if id=='rose':
            page.set_viewport_size(dict(width=390,height=844))
            capture('J7-mobile')
            page.set_viewport_size(dict(width=1440,height=900))
        act('หน้าประตู')
        town('plaza')
        page.wait_for_timeout(760)
        if id=='library':
            button('ดูแสงกลางวัน')
        print(id,'OK')
    assert not errors,errors
    browser.close()
