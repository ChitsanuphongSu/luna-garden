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
    button('ข้าม')
    def resume(s):
        page.evaluate("s=>localStorage.setItem('luna-garden-save-v3',JSON.stringify(s))",s)
        page.reload()
        click('เข้าสวนต่อจากเดิม')
    def stall(key):
        return page.locator('[data-stall='+key+'] footer button')
    if world:
        button('แผนที่หมู่บ้าน')
        button('ตลาดชุมชน')
        page.wait_for_function("()=>document.querySelector('.garden-use')?.innerText.includes('ตลาดชุมชน')",timeout=40000)
        capture('L-plaza')
        page.keyboard.press('e')
        stall('flowers').wait_for()
        assert stall('night').is_disabled()
        button('ปิดร้านค้า')
        s=save()
        s['locationId']='garden'
        for plot,id in zip([p for p in s['plots'] if p['zone']==1],['lavender','pea','sunflower','jade_melon','cloud_cap','dusk_lantern','broccoli','comet_chili','watermelon']):
            plot.update(cropId=id,growthDays=7,tilled=True,watered=True)
        resume(s)
        page.locator('[data-plot="6"]').wait_for(timeout=25000)
        page.wait_for_timeout(2000)
        capture('L-crops')
    else:
        button('ร้านค้า')
        button('ตลาดชุมชน')
        assert stall('night').is_disabled() and stall('travel').is_disabled()
        capture('L-day')
        before=save()
        stall('flowers').click()
        assert save()['coins']<before['coins'] and save()['seeds']['lavender']>0
        button('ปิดร้านค้า')
        page.reload()
        click('เข้าสวนต่อจากเดิม')
        button('ร้านค้า')
        button('ตลาดชุมชน')
        assert save()['market']['sold']['flowers']==1
        page.set_viewport_size(dict(width=390,height=844))
        capture('L-mobile')
        assert page.get_by_role('dialog').evaluate('el=>el.scrollWidth<=el.clientWidth')
        page.set_viewport_size(dict(width=1440,height=900))
        button('ปิดร้านค้า')
        s=save()
        s.update(day=3,dayOfSeason=3,timePhase='NIGHT',energy=4,coins=1200)
        s['almanac']['pearl_pea']['discovered']=True
        resume(s)
        button('ร้านค้า')
        button('ตลาดชุมชน')
        stall('travel').click()
        button('ยามค่ำ')
        assert not stall('night').is_disabled()
        capture('L-night')
        stall('night').click()
        stall('moon').click()
        assert stall('night').is_disabled() and save()['seeds']['pearl_pea']==1
        button('เมล็ดและปุ๋ย')
        cash=save()['coins']
        radish=save()['seeds'].get('radish',0)
        click('×1 (10)')
        assert save()['coins']==cash-10 and save()['seeds']['radish']==radish+1
        button('หายาก')
        page.get_by_text('ถั่วไข่มุก',exact=False).first.wait_for()
        button('ปิดร้านค้า')
        s=save()
        for entry in s['almanac'].values():entry['discovered']=True
        s['claimedMilestones']=['m_4','m_8','m_12','m_16','m_22']
        resume(s)
        click('สมุดภาพ')
        for i in range(3):page.get_by_role('button',name='รับรางวัล',exact=True).last.click()
        assert set(['m_30','m_36','m_40']).issubset(save()['claimedMilestones'])
        assert save()['coins']==s['coins']
        assert page.locator('#almanac-modal-title span').count()==3
        capture('L-book')
        page.keyboard.press('Escape')
        # A returning collector with a complete original album can still breed all eight additions.
        pairs=[('pea','snow_turnip','pearl_pea'),('cucumber','watermelon','jade_melon'),
               ('lavender','winter_berry','star_lavender'),('sunflower','corn','solar_corn'),
               ('chili','tomato','comet_chili'),('eggplant','pumpkin','dusk_lantern'),
               ('shiitake','garlic','cloud_cap'),('broccoli','cabbage','tiny_forest')]
        s=save()
        s['locationId']='glass'
        s.pop('market',None)
        s['claimedMilestones']=s['claimedMilestones'][:5]
        s['almanac']=dict(list(s['almanac'].items())[:22])
        s['harvested']={k:dict(normal=1,golden=0) for a,b,_ in pairs for k in [a,b]}
        s['seeds']={}
        page.goto(url+'?gallery=1')
        page.locator('article').first.wait_for()
        names={row.locator('code').inner_text():row.locator('h3').inner_text() for row in page.locator('article').all()}
        page.goto(url)
        resume(s)
        assert sum(v['discovered'] for v in save()['almanac'].values())==22
        for a,b,result in pairs:
            button('โต๊ะผสมพันธุ์')
            for id in [b,a]:
                page.get_by_role('dialog').get_by_text(names[id],exact=True).first.click()
            click('เริ่มผสมพันธุ์')
            page.wait_for_function("id=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).almanac[id].discovered",arg=result)
            assert save()['seeds'][result]>=2
            if result=='pearl_pea':capture('L-breed')
            page.keyboard.press('Escape')
        assert save()['claimedMilestones']==s['claimedMilestones']
        # Set mature test beds, then harvest each new base crop with the actual basket.
        old=save()
        new_base=['pea','cucumber','lavender','watermelon','sunflower','chili','eggplant','shiitake','broccoli','garlic']
        old.update(locationId='garden',unlockedZones=4,activeTool='HARVEST',energy=40)
        for i,id in enumerate(new_base):
            old['plots'][i].update(cropId=id,growthDays=9,tilled=True,watered=True)
        resume(old)
        for i,id in enumerate(new_base):
            if not save()['almanac'][id]['discovered']:
                page.locator(f'[data-plot="{i}"]').click()
                page.wait_for_function("id=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).almanac[id].discovered",arg=id)
        assert sum(v['discovered'] for v in save()['almanac'].values())==40
        assert save()['claimedMilestones']==s['claimedMilestones']
        page.goto(url+'?gallery=1')
        page.locator('article').first.wait_for()
        assert page.locator('article').count()==40
        page.locator('article').nth(32).scroll_into_view_if_needed()
        capture('L-gallery')
    assert not errors,errors
    print('L OK')
    browser.close()
