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
    def score(n):
        return page.evaluate("n=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).bonds[n].score",n)
    button('สมุดชาวบ้าน')
    capture('J8-book')
    for npc,name in [('may','เมย์'),('shopkeeper','ลูน่า'),('may','เมย์')]:
        before=score(npc)
        button('ไปหา'+name)
        town('plaza')
        page.wait_for_function("n=>document.querySelector('.garden-use')?.innerText.includes(n)",arg=name,timeout=30000)
        assert score(npc)==before
        act('ทัก')
        page.get_by_text('เลือกของขวัญจากตะกร้า').wait_for()
        assert score(npc)==1
        if npc=='shopkeeper':capture('J8-talk')
        click('ไว้คุยกันนะ')
        button('สมุดชาวบ้าน')
    page.set_viewport_size(dict(width=390,height=844))
    capture('J8-mobile')
    button('ปิดหน้าต่างหมู่บ้าน')
    # Set game time in this disposable profile. A lighting preview does not move NPCs.
    page.set_viewport_size(dict(width=1280,height=800))
    page.evaluate('''()=>{
        const key='luna-garden-save-v3',state=JSON.parse(localStorage.getItem(key));
        state.timePhase='NIGHT';
        localStorage.setItem(key,JSON.stringify(state));
    }''')
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    town('plaza')
    button('สมุดชาวบ้าน')
    button('ไปหาเมย์')
    act('บ้านเมย์')
    town('may')
    button('สมุดชาวบ้าน')
    button('ไปหาเมย์')
    act('ทัก')
    page.get_by_text('ขอเย็บกระดุม',exact=False).wait_for()
    assert score('may')==1
    capture('J8-night')
    assert not errors,errors
    print('J.8 OK')
    browser.close()
