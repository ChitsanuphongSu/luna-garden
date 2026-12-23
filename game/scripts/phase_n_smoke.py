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
    if not world and "--club" not in sys.argv:capture("N-cover")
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
    if '--club' in sys.argv:
        page.wait_for_timeout(400)
        s=save()
        s.update(coins=75000,unlockedZones=4,harvested={'radish':dict(normal=55,golden=0)})
        s['pets']['pangpond'].update(owned=True,affection=9)
        for p in s['plots']:p['tilled']=True
        s['seeds']['strawberry']=0
        if world:
            s['timePhase']='NIGHT'
            s['rewards']['club'].update(active='lanterns',owned=['lanterns'])
        resume(s)
        dog=page.locator('[data-actor="pangpond"]') if world else page.get_by_role('button',name='ลูบหัวน้องหมาปังปอนด์')
        def pet_dog():
            if not world:return dog.click()
            dog.wait_for()
            b=dog.bounding_box()
            page.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
        page.wait_for_timeout(2000)
        pet_dog()
        page.wait_for_timeout(500)
        assert save()['seeds']['strawberry']==2
        pet_dog()
        assert save()['seeds']['strawberry']==2
        if world:
            page.locator('.garden-lights.lanterns').wait_for()
            page.wait_for_timeout(2300)
            capture('N2-garden')
            # Load a commissioned packet on the 3D fixture and plant it with the actual controls.
            trial=save()
            trial['seeds']['rainbow_carrot']=1
            resume(trial)
            page.locator('[data-plot="0"]').wait_for()
            page.keyboard.press('2')
            click('แครอทสายรุ้ง')
            page.locator('[data-plot="0"]').click()
            page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).plots[0].cropId==='rainbow_carrot'")
            ripe=save()
            assert not ripe['almanac']['rainbow_carrot']['discovered']
            ripe['plots'][0]['growthDays']=5
            resume(ripe)
            page.locator('[data-plot="0"]').wait_for()
            page.keyboard.press('4')
            page.locator('[data-plot="0"]').click()
            page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).almanac.rainbow_carrot.discovered")
        else:
            def press(pattern):page.get_by_role('button',name=re.compile(pattern)).first.click()
            button('ร้านค้า')
            press('ยุ้งฉางขายผัก')
            press('ขาย 1 ')
            page.wait_for_timeout(250)
            assert save()['rewards']['club']['sold']==1
            press('ขายทั้งหมด .*สูงสุด')
            press('^ยืนยันขาย')
            page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).rewards.club.sold>1",timeout=5000)
            before=save()
            n=before['rewards']['club']['sold']
            assert n==55-before['harvested']['radish']['normal'] and n>=45
            page.set_viewport_size(dict(width=390,height=844))
            page.locator('.seed-club').scroll_into_view_if_needed()
            capture('N2-nursery')
            press('ฝากเพาะ ·')
            page.wait_for_timeout(300)
            a=save()
            assert a['rewards']['club']['sold']==n-45 and a['coins']==before['coins']-1500
            assert a['seeds']['rainbow_carrot']==1 and not a['almanac']['rainbow_carrot']['discovered']
            button('ของตกแต่งสวน')
            button('เทศกาลในสวน')
            button('โคมคืนจันทร์')
            page.locator('.festival').scroll_into_view_if_needed()
            capture('N2-preview')
            press('ซื้อและใช้')
            page.wait_for_timeout(400)
            assert save()['coins']==a['coins']-19000
            button('ปิดเอฟเฟกต์')
            button('ใช้ในสวน')
            button('ปิดร้านค้า')
            page.locator('.garden-lights.lanterns').wait_for()
            assert save()['coins']==a['coins']-19000
            resume(save())
            page.locator('.garden-lights.lanterns').wait_for()
            assert save()['rewards']['club']['last']==s['day']
            balance=save()['coins']
            trial=save()
            trial['rewards']['club'].update(sold=20,last=0)
            trial['harvested']['radish']['normal']=2
            resume(trial)
            page.set_viewport_size(dict(width=1024,height=840))
            button('ร้านค้า')
            press('ยุ้งฉางขายผัก')
            page.locator('.seed-club summary').click()
            button('ใช้ 20 ชิ้น + 4,000 เหรียญ')
            page.wait_for_timeout(350)
            assert save()['coins']==balance-4000 and save()['rewards']['club']['sold']==0
            assert save()['seeds']['rainbow_carrot']==1 and sum(save()['seeds'].values())==sum(trial['seeds'].values())+1
        assert not errors,errors
        print('PASS club',world)
        sys.exit()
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
