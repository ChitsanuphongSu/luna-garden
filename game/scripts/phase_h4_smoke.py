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
    page = browser.new_page(viewport={"width": 1440, "height": 900})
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
    page.set_default_timeout(15000)
    def button(name):page.get_by_role("button",name=name,exact=True).click()
    page.locator('canvas').wait_for()
    page.wait_for_timeout(900)
    name=page.get_by_label('ชื่อชาวสวน')
    name.fill('12345678901234567')
    button('แก้ชื่อ')
    assert name.get_attribute('aria-invalid')=='true'
    name.fill(' มะลิ  ')
    name.press('ArrowLeft')
    name.press('Enter')
    capture('H4-name')
    button("เครื่องประดับ")
    for slot,style in [('แว่นตา','กรอบกลม'),('กิ๊บติดผม','เดซี่'),('ผ้าพันคอ','ลายริ้ว'),('กระเป๋า','กระเป๋าจันทร์')]:
        button(slot)
        button(style)
    button('มิ้นต์')
    capture('H4-closet')
    page.set_viewport_size(dict(width=390,height=844))
    button('กิ๊บติดผม')
    capture('H4-mobile')
    button('ซูมใบหน้า')
    capture('H4-close')
    button('ดูเต็มตัว')
    button('เข้าสวน')
    page.get_by_title('กลับหน้าปก').wait_for()
    page.wait_for_timeout(1600)
    capture('H4-garden')

    def saved():return page.evaluate("JSON.parse(localStorage.getItem('luna-garden-save-v3'))")
    first=saved()['avatar']
    assert first['name']=='มะลิ' and len(first['accessories'])==4
    assert first['accessories']['bag']==dict(color=9,style=2)
    assert page.get_by_title('กลับหน้าปก').inner_text()=='มะลิ'
    page.reload()
    page.get_by_text('สวนของ มะลิ').wait_for()
    button('เข้าสวนต่อจากเดิม')
    button('วิธีเล่นและตั้งค่า')
    button('ตู้เสื้อผ้า · แต่งตัวฟรี')
    assert name.input_value()=='มะลิ'
    name.fill('ทดสอบ')
    button('เครื่องประดับ')
    button('ไม่ใส่')
    button('กลับ')
    assert saved()['avatar']==first
    button('ตู้เสื้อผ้า · แต่งตัวฟรี')
    name.fill('Nori')
    button('ชาย')
    button('เครื่องประดับ')
    for slot,style in [('แว่นตา','กรอบรี'),('กิ๊บติดผม','โบจิ๋ว'),('ผ้าพันคอ','ผูกข้าง'),('กระเป๋า','ย่ามหนัง')]:
        button(slot)
        button(style)
    button('อิฐ')
    capture('H4-boy')
    for w,h in [(320,640),(360,740),(768,1024),(844,390),(1280,800)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(170)
        assert page.locator('.styles').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        assert page.locator('footer').evaluate("e=>e.getBoundingClientRect().bottom<=innerHeight")
        print(w,h,'ok')
    button('กิ๊บติดผม')
    button('ไม่ใส่')
    button('บันทึก')
    page.locator('.dressing').wait_for(state='detached')
    second=saved()['avatar']
    assert second['name']=='Nori' and second['bodyId']=='boy'
    assert 'clip' not in second['accessories'] and len(second['accessories'])==3
    page.reload()
    button('เข้าสวนต่อจากเดิม')
    page.locator('[data-plot="6"]').click()
    page.get_by_text('เก็บแล้ว 1',exact=False).wait_for()
    assert saved()['avatar']==second
    page.emulate_media(reduced_motion='reduce')
    page.add_init_script("HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{apply(t,c,a){return a[0]=='webgl2'?null:Reflect.apply(t,c,a)}})")
    page.reload()
    button('เข้าสวนต่อจากเดิม')
    button('วิธีเล่นและตั้งค่า')
    button('ตู้เสื้อผ้า · แต่งตัวฟรี')
    page.get_by_label('ภาพตัวอย่างชาวสวน').wait_for()
    button('เครื่องประดับ')
    assert page.locator('.mirror .outfit-art').count()==3
    button('บันทึก')
    page.locator('.dressing').wait_for(state='detached')
    assert saved()['avatar']==second
    assert not errors,errors
    print('H.4 OK')
    browser.close()
