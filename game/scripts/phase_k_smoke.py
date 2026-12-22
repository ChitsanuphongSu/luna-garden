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
    click("เริ่มปลูกผักเลย")
    click("เข้าสวน")
    def button(name):page.get_by_role('button',name=name,exact=True).click()
    def save():return page.evaluate("JSON.parse(localStorage.getItem('luna-garden-save-v3'))")
    import re
    coach=page.locator('.coach')
    page.set_default_timeout(8000)
    coach.wait_for()
    if world:page.locator('[data-plot="6"]').wait_for()
    if '--recovery' in sys.argv:
        def resume(s):
            page.evaluate("s=>localStorage.setItem('luna-garden-save-v3',JSON.stringify(s))",s)
            page.reload()
            click('เข้าสวนต่อจากเดิม')
        s=save()
        s['locationId']='glass'
        s['lesson']['step']='breed'
        s['harvested']={k:dict(normal=2,golden=0) for k in ['radish','carrot','strawberry']}
        resume(s)
        button('โต๊ะผสมพันธุ์')
        for partner in ['หัวไชเท้าแก้มชมพู','สตรอว์เบอร์รีน้ำค้าง']:
            for name in ['แครอทน้ำผึ้ง',partner]:
                page.get_by_role('dialog').get_by_text(name,exact=True).first.click()
            click('เริ่มผสมพันธุ์')
            page.wait_for_function("n=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).harvested.carrot.normal===n",arg=int(partner.startswith('หัว')))
            result=save()
            assert result['fertilizerCount']==s['fertilizerCount']+1
            assert bool(result['lesson']['proof'].get('breed'))==partner.startswith('สตร')
            assert result['lesson']['status']=='active'
        page.keyboard.press('Escape')
        for _ in range(2):coach.locator('.coach-go').click()
        page.get_by_role('button',name=re.compile('ยุ้งฉางขายผัก')).first.click()
        page.get_by_text('ขาย 1 (+',exact=False).first.click()
        page.get_by_text('ขายสำเร็จ',exact=False).first.wait_for()
        assert save()['lesson']['status']=='completed'
        button('ปิดร้านค้า')
        button('จบ')
        button('วิธีเล่นและตั้งค่า')
        page.get_by_label('เลือกบทเรียน').select_option('sell')
        click('เปิดคำแนะนำ')
        assert save()['lesson']['status']=='active'
        button('ข้าม')
        assert save()['lesson']['status']=='skipped'
        assert not errors,errors
        empty=save()
        empty.update(locationId='garden',coins=0,seeds={},harvested={})
        for plot in empty['plots']:
            plot.update(cropId=None,growthDays=0)
        empty['lesson'].update(status='active',step='buy')
        resume(empty)
        before=save()
        for label in ['แปลงฝึก','พรวนดิน','ปลูกแครอท','รดน้ำทุกวัน','เก็บแครอท','ลองขายหัวไชเท้า','ฟักทอง','สตรอว์เบอร์รี','กลับสวนจริง']:
            coach.get_by_role('button',name=label).click()
        for k in ['coins','lesson','harvested','seeds','plots']:assert save()[k]==before[k]
        assert not errors,errors
        print('K recovery OK')
        browser.close()
        sys.exit()
    capture('K-start')
    page.set_viewport_size(dict(width=390,height=844))
    capture('K-mobile')
    assert coach.locator('.coach-face').evaluate('(el)=>el.getBoundingClientRect().top>document.querySelector(".town-nav").getBoundingClientRect().bottom')
    if '--mobile' in sys.argv:
        assert not errors,errors
        print('K mobile OK')
        browser.close()
        sys.exit()
    page.set_viewport_size(dict(width=1440,height=900))
    page.wait_for_timeout(600)
    for n in range(48):
        page.wait_for_timeout(250)
        s=save()
        step=s['lesson']['step']
        print(s['day'],step,s['locationId'])
        if s['lesson']['status']=='completed':break
        go=coach.locator('.coach-go')
        if go.count():
            dest=go.inner_text()
            go.click()
            if world and dest.startswith('ไป'):
                page.wait_for_function("n=>document.querySelector('.garden-use')?.innerText.includes(n)",arg=dest[2:],timeout=35000)
                page.keyboard.press('e')
                page.wait_for_function("where=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).locationId!==where",arg=s['locationId'])
                page.wait_for_timeout(1200)
                continue
            if step=='sell' and s['locationId']=='shop':
                page.get_by_role('button',name=re.compile('ยุ้งฉางขายผัก')).first.click()
                assert not save()['lesson']['proof'].get('sell')
                page.get_by_text('ขาย 1 (+',exact=False).first.click()
                page.get_by_text('ขายสำเร็จ',exact=False).first.wait_for()
                capture('K-sale')
                button('ปิดร้านค้า')
                page.reload()
                click('เข้าสวนต่อจากเดิม')
                assert save()['lesson']['proof']['sell']
            elif step=='sleep' and s['locationId']=='home':
                if page.get_by_text('เข้านอนเลย',exact=True).count():click('เข้านอนเลย')
                page.get_by_text('ตื่นรับเช้าวันใหม่',exact=False).click()
            elif step=='breed' and s['locationId']=='glass':
                button('เฉลยคู่ฝึก')
                for name in ['แครอทน้ำผึ้ง','สตรอว์เบอร์รีน้ำค้าง']:
                    page.get_by_role('dialog').get_by_text(name,exact=True).first.click()
                click('เริ่มผสมพันธุ์')
                page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).lesson.status==='completed'")
                capture('K-breed')
                page.keyboard.press('Escape')
        else:
            before=s['plots']
            page.locator('[data-coach=true]').first.click()
            page.wait_for_function("before=>JSON.stringify(JSON.parse(localStorage.getItem('luna-garden-save-v3')).plots)!==JSON.stringify(before)",arg=before,timeout=16000)
    end=save()
    assert end['lesson']['status']=='completed'
    assert end['day']==5 and end['seeds']['rainbow_carrot']>=2 and end['almanac']['rainbow_carrot']['discovered']
    assert end['lesson']['receipt']['after']>end['lesson']['receipt']['before']
    capture('K-finish')
    assert not errors,errors
    button('จบ')
    button('แผนที่หมู่บ้าน')
    page.get_by_role('dialog').get_by_role('button',name='ศาลาภารกิจ',exact=True).click()
    if world:
        page.wait_for_function("()=>document.querySelector('.garden-use')?.innerText.includes('ศาลาภารกิจ')",timeout=35000)
        page.keyboard.press('e')
        page.locator('[data-town=hall]').wait_for()
        page.locator('[data-stop=ORDERS]').click()
        page.wait_for_function("()=>document.querySelector('.garden-use')?.innerText.includes('กระดานงาน')")
        page.keyboard.press('e')
    else:button('กระดานงาน')
    page.get_by_role('button',name='รับงาน · วันนี้').click()
    capture('K-jobs')
    assert save()['board']['daily']['start']==5
    assert not errors,errors
    print('K OK')
    browser.close()
