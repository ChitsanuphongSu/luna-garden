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
    page.goto(url+"?world=3d")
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
    page.locator('[data-plot="6"]').click()
    page.get_by_text('เก็บแล้ว 1',exact=False).wait_for()
    button('แผนที่หมู่บ้าน')
    click('ลานน้ำพุ')
    town('plaza')
    page.wait_for_timeout(2000)
    capture('J-plaza')
    click('มองทั้งหมู่บ้าน')
    page.wait_for_timeout(1200)
    capture('J-day')
    button('ดูแสงกลางคืน')
    page.wait_for_timeout(1200)
    capture('J-night')
    button('ดูแสงกลางวัน')
    # Choose the shop from the interactive overview.
    page.wait_for_timeout(1200)
    go('shop')
    act('ร้านลูน่า')
    town('shop')
    capture('J-shop')
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    town('shop')
    go('SHOP')
    act('เคาน์เตอร์')
    import re
    before=save()['coins']
    page.get_by_text('ยุ้งฉางขายผัก',exact=False).first.click()
    page.get_by_text('ขาย 1 (+',exact=False).first.click()
    page.wait_for_timeout(250)
    assert save()['coins']>before
    cash=save()['coins']
    click('เมล็ดและปุ๋ย')
    page.get_by_role('button',name=re.compile('^×1')).first.click()
    page.wait_for_timeout(250)
    assert save()['coins']<cash
    button('ปิดร้านค้า')
    go('exit')
    act('หน้าประตู')
    town('plaza')
    print('shop OK')
    # Deterministic crop stock and one order in this isolated, disposable profile.
    page.evaluate('''()=>{
      const k='luna-garden-save-v3',s=JSON.parse(localStorage.getItem(k));
      s.harvested.radish={normal:5,golden:0}
      s.orders[0].items=[{cropId:'radish',count:1}]
      localStorage.setItem(k,JSON.stringify(s))
    }''')
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    town('plaza')
    page.wait_for_timeout(1100)
    go('shopkeeper')
    page.wait_for_timeout(550)
    act('ทัก')
    page.wait_for_timeout(500)
    page.get_by_text('เลือกของขวัญจากตะกร้า').wait_for(timeout=4000)
    capture('J-talk')
    page.get_by_role('button',name=re.compile('หัวไชเท้าแก้มชมพู ×')).first.click()
    assert save()['harvested']['radish']['normal']==5
    click('ยืนยันให้ของ')
    page.wait_for_timeout(300)
    assert save()['bonds']['shopkeeper']['score']==5
    assert save()['harvested']['radish']['normal']==4
    click('ไว้คุยกันนะ')
    button('สมุดชาวบ้าน')
    capture('J-book')
    button('ปิดหน้าต่างหมู่บ้าน')
    print('gift OK')
    def visit(label,id):
        button('แผนที่หมู่บ้าน')
        page.get_by_role('dialog').get_by_role('button',name=label,exact=True).click()
        act(label)
        town(id)
    visit('ศาลาภารกิจ','hall')
    go('ORDERS')
    act('กระดานงาน')
    coins=save()['coins']
    page.get_by_text('ส่งออเดอร์รับรางวัล',exact=True).first.click()
    page.wait_for_timeout(300)
    assert save()['coins']>coins and sum(b['score'] for b in save()['bonds'].values())==10
    button('ปิดกระดานออเดอร์')
    print('order OK')
    visit('เรือนผสมพันธุ์','glass')
    go('HYBRID')
    act('โต๊ะผสมพันธุ์')
    page.get_by_role('dialog').wait_for()
    page.keyboard.press('Escape')
    visit('ห้องสมุด','library')
    go('ALMANAC')
    act('สมุดพืช')
    page.get_by_role('dialog').wait_for()
    page.keyboard.press('Escape')
    print('hybrid and library OK')
    visit('บ้านของฉัน','home')
    capture('J-home')
    go('sleep')
    act('เตียง')
    click('เข้านอนเลย')
    page.get_by_text('ตื่นรับเช้าวันใหม่',exact=False).click()
    page.wait_for_timeout(400)
    assert save()['day']==2
    print('sleep OK')
    page.set_viewport_size(dict(width=390,height=844))
    button('กลับลานน้ำพุ')
    town('plaza')
    page.wait_for_timeout(800)
    capture('J-mobile')

    page.evaluate('''()=>{
      const k='luna-garden-save-v3',s=JSON.parse(localStorage.getItem(k));
      s.unlockedZones=4;s.locationId='garden';s.spawnId='entrance';
      localStorage.setItem(k,JSON.stringify(s))
    }''')
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    page.locator('[data-plot="23"]').wait_for()
    assert page.locator('[data-plot]').count()==24
    capture('J-24')
    page.keyboard.press('1')
    page.locator('[data-plot="23"]').click()
    page.wait_for_function("JSON.parse(localStorage.getItem('luna-garden-save-v3')).plots[23].tilled")
    print('24 beds OK')
    print(errors)
    assert not errors
    browser.close()
