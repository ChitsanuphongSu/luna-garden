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
    # Only the temporary browser profile is seeded. Use the actual definitions.
    import subprocess
    source="import {CROPS,DECORATIONS} from './src/game/data.ts'; console.log(JSON.stringify([CROPS,DECORATIONS]))"
    crops,decor=json.loads(subprocess.check_output(['node','--import','tsx','--input-type=module','-e',source]))
    assert len(crops)==22
    page.locator('[data-plot="6"]').wait_for()
    for stage,ratio in enumerate([0,.25,.65,1]):
        page.evaluate('''([crops,decor,ratio])=>{
          const k='luna-garden-save-v3',s=JSON.parse(localStorage.getItem(k))
          s.tutorialStep=null
          s.unlockedZones=4
          s.ownedDecors=s.placedDecors=decor.map(d=>d.id)
          s.decorSlots=Object.fromEntries(decor.map(d=>['slot_'+d.slotIndex,d.id]))
          s.season=['SPRING','SUMMER','AUTUMN','WINTER'][[0,.25,.65,1].indexOf(ratio)]
          crops.forEach((crop,i)=>Object.assign(s.plots[i],{tilled:true,cropId:crop.id,seasonPenalty:0,growthDays:crop.growDays*ratio,watered:i%2===1,fertilized:i%4===1}))
          Object.assign(s.plots[22],s.plots[0],{index:22,row:3,col:4,zone:3,quality:'golden'})
          localStorage.setItem(k,JSON.stringify(s))
        }''',[crops,decor,ratio])
        page.reload()
        click('เข้าสวนต่อจากเดิม')
        page.locator('[data-plot="23"]').wait_for()
        page.wait_for_timeout(1100)
        capture('J-crops-'+str(stage))
        assert page.locator('[data-plot]').count()==24
        assert page.evaluate("JSON.parse(localStorage.getItem('luna-garden-save-v3')).plots.filter(p=>p.cropId).length")==23
    assert not errors,errors
    print('88 crop examples OK')
    browser.close()
