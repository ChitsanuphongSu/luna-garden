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
    action=page.locator(".garden-use")
    action.wait_for()
    page.wait_for_timeout(2500)
    def button(name):page.get_by_role('button',name=name,exact=True).click()
    button('วิธีเล่นและตั้งค่า')
    option=page.get_by_label('จอยเดินในสวน 3D')
    option.select_option('off')
    button('ปิดหน้าต่างตั้งค่า')
    page.locator('[data-stick]').wait_for(state='hidden')
    capture('I-desktop')
    button('วิธีเล่นและตั้งค่า')
    option.select_option('on')
    page.get_by_label('สลับจอยไปมือขวา').check()
    button('ปิดหน้าต่างตั้งค่า')
    assert page.locator('[data-stick]').bounding_box()['x']>900
    button('วิธีเล่นและตั้งค่า')
    page.get_by_label('สลับจอยไปมือขวา').uncheck()
    button('ปิดหน้าต่างตั้งค่า')
    def actor(id):return page.locator('[data-actor="'+id+'"]')
    def focus(id):page.locator('[data-action="'+str(id)+'"]').wait_for(timeout=4000)
    def hold(key,ms):
        page.keyboard.down(key)
        page.wait_for_timeout(ms)
        page.keyboard.up(key)
    def save():return page.evaluate("JSON.parse(localStorage.getItem('luna-garden-save-v3'))")
    original=save()
    actor('may').click()
    page.get_by_text('เดินเข้าใกล้เมย์อีกนิด').wait_for()
    assert save()==original
    initial_y=actor('may').bounding_box()['y']
    # Thai keyboard produces ไ in the physical W position.
    page.evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'ไ'}))")
    page.wait_for_timeout(460)
    page.get_by_role('button',name='ร้านค้า',exact=True).click()
    page.get_by_label('ปิดร้านค้า').click()
    action.wait_for()
    page.wait_for_timeout(1200)
    def camera():return actor('may').evaluate('el=>el.parentElement.style.transform')
    stopped=camera()
    stationary=actor('may').bounding_box()['y']
    page.wait_for_timeout(400)
    assert stationary>initial_y+4
    assert camera()==stopped or abs(actor('may').bounding_box()['y']-stationary)<1
    assert save()['energy']==original['energy']
    hold("ArrowUp",1600)
    hold("ArrowRight",1700)
    capture('I-shop')
    print('near',action.inner_text())
    for npc in ['may','ruang']:
        actor(npc).click()
        focus(npc)
        page.keyboard.down('e')
        page.get_by_role('dialog').wait_for()
        if npc=='may':capture('I-chat')
        click('ไว้คุยกันนะ')
        page.keyboard.down('e')
        page.keyboard.up('e')
        page.wait_for_timeout(300)
        assert not page.locator('dialog[open]').count()
        assert not page.get_by_label('ปิดร้านค้า').count()
    actor('shop').click()
    focus('shop')
    page.keyboard.press('e')
    page.get_by_label('ปิดร้านค้า').click()
    action.wait_for()
    print('dialog OK')
    for w,h in [(844,390),(768,1024),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        capture('I-'+str(w))
        if w==768:
            hold('ArrowLeft',260)
            hold('ArrowRight',180)
        for b in page.locator('[data-plot]').all():
            assert b.evaluate('''el=>{
              const r=el.getBoundingClientRect()
              return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-plot]')===el
            }'''),(w,b.get_attribute('data-plot'))
    page.reload()
    click("เข้าสวนต่อจากเดิม")
    action.wait_for()
    page.wait_for_timeout(1600)
    stick=page.locator('[data-stick]')
    assert stick.is_visible()
    # Chrome multitouch with two different active touch contacts.
    cdp=page.context.new_cdp_session(page)
    def point(el,id):
        r=el.bounding_box()
        return dict(x=r['x']+r['width']/2,y=r['y']+r['height']/2,id=id)
    def touch(kind,*points):
        cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=list(points)))
    finger=point(stick,1)
    touch('Start',finger)
    finger['y']-=53
    touch('Move',finger)
    page.wait_for_timeout(440)
    finger['y']+=53
    finger['x']+=45
    touch('Move',finger)
    focus(6)
    page.wait_for_timeout(300)
    assert save()['todayStats']['harvestedCount']==0
    capture('I-harvest')
    other=point(action,2)
    touch('Start',finger,other)
    touch('End',finger)
    page.wait_for_timeout(350)
    touch('End')
    page.get_by_text('เก็บแล้ว 1',exact=False).wait_for(timeout=3000)
    assert save()['todayStats']['harvestedCount']==1
    assert save()['plots'][7]['cropId']=='carrot'
    print('multitouch OK')
    finger=point(stick,1)
    touch('Start',finger)
    finger['x']-=46
    touch('Move',finger)
    touch('Cancel')
    assert not stick.locator('span').last.evaluate('el=>el.style.transform')
    page.keyboard.press('2')
    page.wait_for_timeout(400)
    for control in [action,stick]:
        assert control.evaluate('el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
    page.keyboard.press('3')
    page.locator('[data-plot="7"]').click()
    page.wait_for_timeout(1500)
    assert not page.locator('[data-stick] span').last.evaluate('el=>el.style.transform')
    print(errors)
    assert not errors
    browser.close()
