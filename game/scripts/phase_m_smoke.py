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
    def resume(s):
        page.evaluate("s=>localStorage.setItem('luna-garden-save-v3',JSON.stringify(s))",s)
        page.reload()
        click('เข้าสวนต่อจากเดิม')
    def pet(id):
        if world:return page.locator(f'[data-actor="{id}"]')
        return page.get_by_role('button',name='ลูบหัวน้อง'+{'mochi':'กระต่ายโมจิ','pangpond':'หมาปังปอนด์','marmalade':'แมวมาร์มาเลด'}[id])
    def cell(index):page.locator(f'[data-cell="{index}"]').click()
    page.set_default_timeout(18000)
    page.wait_for_timeout(1000)
    assert 'แตะตัวโมจิ' in coach.inner_text()
    capture('M-intro')
    old=save()
    pet('mochi').click()
    page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).pets.mochi.pettedToday")
    assert save()['plots'][7]['watered']
    pet('mochi').click()
    assert save()['pets']['mochi']['affection']==old['pets']['mochi']['affection']+1
    if world:assert pet('mochi').evaluate("e=>getComputedStyle(e).boxShadow==='none'")
    button('ข้าม')
    button('ของขวัญประจำวัน')
    page.locator('[data-gift=visit]').click()
    page.locator('[data-gift=care]').click()
    capture('M-rewards')
    assert save()['rewards']['stamps']==1
    button('แลกแสตมป์หรือดูของจากชาวบ้าน')
    page.locator('[data-preview=cake]').click()
    capture('M-shop')
    button('ซื้อ 90 เหรียญ')
    assert not save()['placements']
    button('จัดสวน')
    cell(3)
    assert page.get_by_role('button',name='วางตรงนี้').is_disabled()
    cell(66)
    button('หมุน')
    button('วางตรงนี้')
    capture('M-layout')
    button('บันทึกผัง')
    assert save()['placements'][0]['rotation']==90
    page.keyboard.press('6')
    button('เก็บ')
    button('ย้อน')
    button('เก็บ')
    button('ยกเลิก')
    assert len(save()['placements'])==1
    s=save()
    s['ownedDecors']+=['wisteria','bunny_seat','campfire','tea','windmill']
    s['coins']=3000
    for p in s['pets'].values():p['owned']=True
    s['timePhase']='NIGHT'
    resume(s)
    page.wait_for_timeout(1500)
    assert save()['rewards']['visits']==1
    assert save()['placements']==s['placements']
    for id in ['pangpond','marmalade']:
        target=pet(id)
        for _ in range(5):
            box=target.bounding_box()
            page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
            page.wait_for_timeout(120)
            if save()['pets'][id]['pettedToday']:break
        if not save()['pets'][id]['pettedToday']:
            capture('M-hit')
            print(id,box,target.evaluate('e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,220)}'))
        assert save()['pets'][id]['pettedToday']
    assert save()['plots'][7]['fertilized']
    assert save()['plots'][0]['tilled']
    page.keyboard.press('6')
    for label,i in [('ซุ้มวิสทีเรีย',72),('กองไฟหิน',38),('โต๊ะชาน้ำผึ้ง',39),('เก้าอี้หูกระต่าย',49),('กังหันลมไม้',65)]:
        page.get_by_role('button',name=label).click()
        cell(i)
        assert not page.get_by_role('button',name='วางตรงนี้').is_disabled(),(label,page.locator('.keepsakes [role=status]').inner_text())
        button('วางตรงนี้')
    button('บันทึกผัง')
    assert len(save()['placements'])==6
    page.wait_for_timeout(1200)
    capture('M-night')
    if world:
        page.set_viewport_size(dict(width=390,height=844))
        page.wait_for_timeout(1400)
        capture('M-mobile')
    if not world:
        page.set_viewport_size(dict(width=390,height=844))
        capture('M-mobile')
        button('ของขวัญประจำวัน')
        assert page.locator('[data-gift=visit]').is_disabled()
        capture('M-mobile-gifts')
        button('ปิดของขวัญ')
        page.keyboard.press('6')
        capture('M-mobile-layout')
        assert page.locator('.keepsakes').evaluate('el=>el.scrollWidth<=el.clientWidth')
        page.set_viewport_size(dict(width=1200,height=1220))
        page.goto(url+'?gallery=decor')
        page.locator('[data-art]').first.wait_for()
        assert page.locator('[data-art]').count()==40
        capture('M-gallery')
    assert not errors,errors
    print('M OK')
    browser.close()
