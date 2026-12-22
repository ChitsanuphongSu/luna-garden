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
    import re
    # Isolated fixture one favourite gift below the first friendship milestone.
    page.evaluate('''()=>{
      const k='luna-garden-save-v3',s=JSON.parse(localStorage.getItem(k));
      s.harvested.radish={normal:2,golden:0};
      s.bonds.shopkeeper.score=5;
      s.locationId='plaza';s.spawnId='shop';
      localStorage.setItem(k,JSON.stringify(s))
    }''')
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    town('plaza')
    page.wait_for_timeout(1800)
    go('shopkeeper')
    act('ทัก')
    page.get_by_role('button',name=re.compile('หัวไชเท้าแก้มชมพู ×')).first.click()
    click('ยืนยันให้ของ')
    page.locator('.bond-up').wait_for()
    capture('J9-level')
    assert save()['bonds']['shopkeeper']['score']==10
    assert save()['harvested']['radish']['normal']==1
    click('ไว้คุยกันนะ')
    capture('J9-joy')
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    town('plaza')
    page.wait_for_timeout(1200)
    go('shopkeeper')
    act('ทัก')
    page.get_by_text('วันนี้ให้ของแล้ว',exact=False).wait_for()
    assert not page.locator('.bond-up').count()
    assert save()['bonds']['shopkeeper']['score']==10
    click('ไว้คุยกันนะ')
    button('กลับลานน้ำพุ')
    page.wait_for_timeout(1300)
    button('แผนที่หมู่บ้าน')
    page.get_by_role('dialog').get_by_role('button',name='บ้านสายธาร',exact=True).click()
    page.wait_for_function("()=>document.querySelector('.garden-use')?.innerText.includes('บ้านสายธาร')",timeout=35000)
    page.keyboard.down('s')
    page.wait_for_timeout(470)
    page.keyboard.up('s')
    page.wait_for_timeout(800)
    capture('J9-work')
    page.set_viewport_size(dict(width=390,height=844))
    capture('J9-mobile')
    # Sample actual browser animation frames. Headless results are host-specific.
    button('กลับลานน้ำพุ')
    town('plaza')
    for width,height in [(390,844),(1280,800)]:
        page.set_viewport_size(dict(width=width,height=height))
        for lighting in ('day','night'):
            if lighting=='night':button('ดูแสงกลางคืน')
            page.wait_for_timeout(1300)
            stats=page.evaluate('''async()=>{
                const canvas=document.querySelector('.town-scene canvas');
                const gl=canvas.getContext('webgl2');
                const times=[];
                for(let i=0;i<=45;i++)times.push(await new Promise(requestAnimationFrame));
                const intervals=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
                return {fps:Math.round(45000/(times[45]-times[0])),p95_ms:Math.round(intervals[42]),
                        lost:gl.isContextLost()};
            }''')
            print(width,lighting,stats)
            assert not stats['lost']
            if lighting=='night':button('ดูแสงกลางวัน')
    assert not errors,errors
    print('J.9 OK')
    browser.close()
