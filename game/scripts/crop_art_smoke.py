"""Run against the local production build with synthetic storage only."""
import sys,json,subprocess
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
        page.screenshot(path=f'../docs/Phase Reports/Plants-{w}-{label}.jpg',quality=89)
        print(label,page.locator('canvas[data-ready=yes]').count(),errors[:2])
        assert not errors,errors
        assert page.locator('img,canvas[data-ready=error]').count()==0
    page.goto(url+'?gallery=models')
    crops=page.locator('[data-model=crop]')
    assert crops.count()==40
    for n in (0,10,20,30,39):
        crops.nth(n).scroll_into_view_if_needed()
    page.wait_for_function("document.querySelectorAll('[data-model=crop][data-ready=yes]').length===40")
    if w==1366:
        for n,label in [(1,'base'),(2,'rare')]:
            page.locator('section').nth(n).screenshot(path=f'../docs/Phase Reports/Plants-{w}-{label}.jpg',quality=95)
    else:
        crops.nth(22).scroll_into_view_if_needed()
        shot('cards')
    data=json.loads(subprocess.check_output(['node','--import','tsx','scripts/phase-o-fixture.ts'],encoding='utf8'))
    hybrids=json.loads(subprocess.check_output(['node','--import','tsx','-e',"console.log(JSON.stringify(require('./src/game/data.ts').CROPS.filter(c=>c.isHybrid)))"],encoding='utf8'))
    data.update(weather='SUNNY',placements=[],day=3,dayOfSeason=3)
    for c in hybrids:
        data['almanac'][c['id']]['discovered']=True
    data['journal'].update(off=True,pending=[])
    for i,p in enumerate(data['plots']):
        c=hybrids[i%len(hybrids)]
        p.update(cropId=c['id'],growthDays=c['growDays'],seasonPenalty=0,watered=False)
    page.evaluate("s=>localStorage.setItem('luna-garden-save-v3',JSON.stringify(s))",data)
    page.goto(url)
    click('เข้าสวนต่อจากเดิม')
    page.locator('[data-plot]').first.wait_for()
    page.wait_for_timeout(1700)
    shot('day')
    btn('จำลองค่ำ')
    shot('night')
    if w<768:btn('เปิดเมนูระบบสวน')
    page.get_by_text('สมุดภาพ',exact=False).last.click()
    btn('ชมโมเดล บุปผาผักลูน่า')
    page.locator('[role=dialog] canvas:not([data-model])').first.wait_for()
    shot('study')
    btn('หมุนขวา')
    btn('กลับสมุดภาพ')
    assert page.locator('[aria-label^="ชมโมเดล "]:is(button)').count()==20
    assert not errors,errors
    ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    for w,h in [(1366,768),(390,844)]:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            run(browser,w,h)
    browser.close()
