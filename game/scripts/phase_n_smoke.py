"""Run from game/ after npm run build with Chrome, Playwright."""
from pathlib import Path
import json, sys
world="--3d" in sys.argv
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
        page.screenshot(path=out / (name + ('-3d' if world else '') + '.jpg'), quality=94)
    page.set_default_timeout(20000)
    url=f"http://127.0.0.1:{server.server_port}/"
    page.on("pageerror",lambda e:print(e))
    page.on("console",lambda msg:print(msg.text) if msg.type=="error" else None)
    page.goto(url+("?world=3d" if world else ""))
    if not world:capture("N-cover")
    click("เริ่มปลูกผักเลย")
    click("เข้าสวน")
    def button(name):page.get_by_role('button',name=name,exact=True).click()
    def save():return page.evaluate("JSON.parse(localStorage.getItem('luna-garden-save-v3'))")
    import re
    coach=page.locator('.coach')
    page.set_default_timeout(8000)
    coach.wait_for()
    if world:page.locator('[data-plot="6"]').wait_for()
    def resume(s):
        page.evaluate("s=>localStorage.setItem('luna-garden-save-v3',JSON.stringify(s))",s)
        page.reload()
        click('เข้าสวนต่อจากเดิม')
    page.set_default_timeout(30000)
    if '--cover' in sys.argv:
        page.wait_for_timeout(3000)
        page.add_style_tag(content="body *{visibility:hidden!important}canvas{visibility:visible!important}")
        page.locator("canvas").first.screenshot(path="public/garden-cover.jpg",quality=92)
        sys.exit()
    button('ข้าม')
    import time
    widths=[360,390,768,1024,1440]
    if world:
        for w in widths:
            page.set_viewport_size(dict(width=w,height=840))
            page.wait_for_timeout(400)
            stick=page.locator('[data-stick]')
            b=stick.bounding_box()
            x,y=b['x']+b['width']/2,b['y']+b['height']/2
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x+32,y-16)
            assert 'translate' in stick.locator('span').last.evaluate('el=>el.style.transform')
            page.mouse.up()
            page.keyboard.down('a')
            page.wait_for_timeout(200)
            page.keyboard.up('a')
            assert page.evaluate("document.body.scrollWidth <= innerWidth")
        page.locator('[data-plot="6"]').click()
        page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).harvested.radish?.normal")
        def enter(name,key):
            print('enter',key)
            button('แผนที่หมู่บ้าน')
            button(name)
            page.wait_for_function("name=>document.querySelector('.garden-use')?.innerText.includes(name)",arg=name,timeout=55000)
            page.keyboard.press('e')
            page.locator('[data-town='+key+']').wait_for()
            assert save()['locationId']==key
        enter('บ้านของฉัน','home')
        start=time.monotonic()
        enter('ร้านลูน่า','shop')
    def open_shop():
        if not world:return button('ร้านค้า')
        page.locator('[data-stop="SHOP"]').click()
        page.wait_for_function("()=>document.querySelector('.garden-use')?.innerText.includes('เคาน์เตอร์')",timeout=40000)
        page.keyboard.press('e')
    open_shop()
    if world:
        page.get_by_text('ยุ้งฉางขายผัก',exact=False).first.click()
        sell=page.get_by_text('ขาย 1 (+',exact=False).first
        cash=save()['coins']
        amount=int(re.search(r'\+(\d+)',sell.inner_text()).group(1))
        sell.click()
        page.wait_for_timeout(400)
        assert save()['coins']==cash+amount
        print('home-to-sale',round(time.monotonic()-start,1),'s')
        button('ปิดร้านค้า')
        button('แผนที่หมู่บ้าน')
        button('ไปทันที · บ้านของฉัน')
        page.locator('[data-town=home]').wait_for()
        assert save()['coins']==cash+amount
        button('แผนที่หมู่บ้าน')
        button('ไปทันที · ร้านลูน่า')
        page.locator('[data-town=shop]').wait_for()
        open_shop()
    button('เมล็ดและปุ๋ย')
    box=page.get_by_label('ค้นหาเมล็ด')
    box.fill('แครอท')
    buy=page.get_by_role('button',name=re.compile('^×1')).first
    before=save()
    assert 'เหลือ '+str(before['coins']-14) in buy.inner_text()
    buy.click()
    page.wait_for_timeout(350)
    assert save()['coins']==before['coins']-14 and save()['seeds']['carrot']==before['seeds']['carrot']+1
    if not world:
        for w in widths:
            page.set_viewport_size(dict(width=w,height=840))
            box.scroll_into_view_if_needed()
            assert page.evaluate("document.body.scrollWidth <= innerWidth")
            if w==390:capture('N-search')
        button('ตลาดชุมชน')
        capture('N-market')
        button('ปิดร้านค้า')
        s=save()
        s['coins']=1000
        s['almanac']['rose_radish']['discovered']=True
        s['almanac']['moon_pumpkin']['discovered']=True
        s['harvested']={'radish':{'normal':6,'golden':0}}
        resume(s)
        button('ร้านค้า')
        button('เมล็ดและปุ๋ย')
        box.fill('ฟักทองแสงจันทร์')
        page.get_by_role('button',name=re.compile('ซื้อ ×1 .*232')).click()
        page.wait_for_timeout(300)
        assert save()['coins']==768
        button('ของตกแต่งสวน')
        page.locator('.keepsakes nav button').first.click()
        page.locator('[data-preview="rose_arch"]').click()
        assert page.get_by_role('button',name='ซื้อ 700 เหรียญ',exact=True).is_enabled()
        button('ขยายแปลงผัก')
        for price in [220,420]:
            page.get_by_role('button',name=re.compile('ซื้อขยายแปลง .*'+str(price))).click()
        page.wait_for_timeout(300)
        assert save()['coins']==128 and save()['unlockedZones']==3
        page.get_by_text('ยุ้งฉางขายผัก',exact=False).first.click()
        bulk=page.get_by_role('button',name=re.compile('ขายทั้งหมด .*สูงสุด'))
        bulk.click()
        assert page.get_by_role('dialog').count()==2
        page.keyboard.press('Escape')
        page.wait_for_timeout(300)
        assert page.get_by_role('dialog').count()==1 and bulk.evaluate('e=>e===document.activeElement')
        assert save()['coins']==128
    assert not errors,errors
    print('PASS',world)
