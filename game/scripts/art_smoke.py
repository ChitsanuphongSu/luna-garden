"""Run against the local production build with synthetic storage only."""
import sys
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

server = ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
def run(browser,w,h):
    ctx=browser.new_context(viewport=dict(width=w,height=h),has_touch=w<1100,reduced_motion='reduce' if w==390 else 'no-preference')
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def click(name):
        page.get_by_text(name,exact=True).first.click()
    def btn(name):
        page.get_by_role('button',name=name,exact=True).click()
    page.set_default_timeout(30000)
    page.on('console',lambda msg:errors.append(msg.text) if 'Model preview unavailable' in msg.text or 'THREE.WebGLProgram' in msg.text else None)
    url=f"http://127.0.0.1:{server.server_port}/"
    def shot(label):
        page.wait_for_timeout(1100)
        page.screenshot(path=f'../docs/Phase Reports/Art-{w}-{label}.jpg',quality=89)
        print(label,page.locator('canvas[data-ready=yes]').count(),errors[:2])
        assert not errors,errors
        assert page.locator('img,canvas[data-ready=error]').count()==0
    page.goto(url)
    # Compact landscape hides the crest to keep the primary action above the fold.
    page.locator('.luna-cover canvas:not([data-model])').first.wait_for()
    if h>540:
        page.locator('canvas[data-model=crest][data-ready]').wait_for()
    page.wait_for_timeout(1500)
    shot('title')
    click('เริ่มปลูกผักเลย')
    page.locator('#farmer-name').fill('มะลิ')
    page.locator('.bodies [data-ready]').first.wait_for()
    shot('closet')
    click('เข้าสวน')
    page.get_by_text('จดหมายใต้ประตู',exact=True).wait_for()
    shot('story')
    click('ข้ามฉาก')
    page.locator('.coach').wait_for()
    shot('garden')
    btn('แผนที่หมู่บ้าน')
    page.locator('.town-map[data-ready]').wait_for()
    shot('map')
    if w==1366:
        for gallery in ['models','1','decor']:
            page.goto(url+'?gallery='+gallery)
            page.locator('[data-model][data-ready]').first.wait_for()
            shot(gallery)
            if gallery=='models':
                pet=page.locator('[data-model=pet]').first
                before=pet.evaluate('c=>c.toDataURL()')
                pet.click()
                page.wait_for_function("s=>document.querySelector('[data-model=pet]').toDataURL()!==s",arg=before)
                print('PASS rotation')
            for n in range(0,page.locator('[data-model]').count(),12):
                page.locator('[data-model]').nth(n).scroll_into_view_if_needed()
                page.wait_for_timeout(95)
            page.wait_for_timeout(2000)
            print(gallery,page.locator('[data-model]').count(),page.locator('[data-ready=yes]').count())
            assert not errors, errors[:3]
            assert page.locator('[data-model]').count()==page.locator('[data-ready=yes]').count()
            assert page.evaluate('''()=>[...document.querySelectorAll("canvas")].every(c=>{
                const a=c.getContext("2d").getImageData(0,0,c.width,c.height).data
                return a.some((v,i)=>i%4===3&&v>32)
            })'''),gallery
    ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    for w,h in [(1366,768),(390,844),(1024,768),(844,390)]:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            run(browser,w,h)
    browser.close()
