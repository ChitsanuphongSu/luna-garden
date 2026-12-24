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
    page.set_default_timeout(45000)
    page.on('console',lambda msg:errors.append(msg.text) if 'Model preview unavailable' in msg.text or 'THREE.WebGLProgram' in msg.text else None)
    url=f"http://127.0.0.1:{server.server_port}/"
    def shot(label):
        page.wait_for_timeout(530)
        page.screenshot(path=f'../docs/Phase Reports/Bloom-{w}-{label}.jpg',quality=89)
        print(label,page.locator('canvas[data-ready=yes]').count(),errors[:2])
        assert not errors,errors
        assert page.locator('img,canvas[data-ready=error]').count()==0
    page.goto(url)
    key='luna-garden-save-v3'
    data=json.loads(subprocess.check_output(['node','--import','tsx','scripts/phase-o-fixture.ts'],encoding='utf8'))
    data.update(weather='SUNNY',timePhase='MORNING',placements=[],day=3,dayOfSeason=3,
        harvested={k:dict(normal=5,golden=0) for k in ['cucumber','watermelon','carrot','strawberry']})
    data['journal'].update(off=True,pending=[])
    page.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))',[key,data])
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    page.locator('[data-plot]').first.wait_for()
    def save():
        return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)
    def perf(label,move=False):
        if move:page.keyboard.down('d')
        print(label,page.evaluate('''async()=>{const a=[],start=performance.now()
          let last=start
          while(last-start<1600){
            await new Promise(r=>requestAnimationFrame(r))
            let now=performance.now();a.push(now-last);last=now
          }
          a.sort((a,b)=>a-b)
          return [Math.round(1000*a.length/(last-start)),Math.round(a[Math.floor(.95*a.length)]),Math.round(a.at(-1))]
        }'''))
        if move:page.keyboard.up('d')
    def check(t,weather):
        page.locator(f'[data-sky={t}][data-weather={weather}]').wait_for()
        assert save()['weather']=='SUNNY' and save()['timePhase']=='MORNING'
    page.wait_for_timeout(2600)
    perf('garden',True)
    btn('จำลองค่ำ')
    btn('จำลองฝน')
    check('NIGHT','RAINY')
    shot('garden')
    btn('แผนที่หมู่บ้าน')
    page.locator('button').filter(has_text='ลานน้ำพุ').first.click()
    page.locator('[data-town=plaza]').wait_for()
    check('NIGHT','RAINY')
    page.wait_for_timeout(1900)
    shot('town')
    perf('village',True)
    btn('จำลองบรรยากาศ')
    btn('จำลองเช้า')
    btn('จำลองเมฆมาก')
    check('MORNING','CLOUDY')
    btn('ปรับแสงและอากาศ')
    btn('แผนที่หมู่บ้าน')
    click('ไปทันที · ร้านลูน่า')
    page.locator('[data-town=shop]').wait_for()
    check('MORNING','CLOUDY')
    btn('แผนที่หมู่บ้าน')
    click('ไปทันที · สวนผัก')
    page.locator('[data-plot]').first.wait_for()
    check('MORNING','CLOUDY')
    btn('ปรับแสงและอากาศ')
    btn('เลิกจำลอง')
    btn('ปรับแสงและอากาศ')
    check('MORNING','SUNNY')
    if w<1024:
        btn('เปิดเมนูระบบสวน')
        click('ผสมพันธุ์ผัก')
    else:click('ผสมพันธุ์')
    def breed(a,b):
        for crop in (a,b):
            page.locator('[role=dialog] button').filter(has_text=crop).first.click()
        click('เริ่มผสมพันธุ์')
    breed('แตงกวา','แตงโม')
    scene=page.locator('[data-discovery=jade_melon]')
    scene.wait_for()
    scene.locator('canvas:not([data-model])').wait_for()
    shot('legend')
    assert save()['almanac']['jade_melon']['discovered']
    before=save()['seeds']['jade_melon']
    perf('reveal')
    if scene.count():btn('ข้ามฉากค้นพบ')
    assert save()['seeds']['jade_melon']==before
    breed('แตงกวา','แตงโม')
    page.wait_for_function("a=>JSON.parse(localStorage.getItem(a[0])).seeds.jade_melon>a[1]",arg=[key,before])
    assert not scene.count()
    breed('แครอท','สตรอว์เบอร์รี')
    page.locator('[data-discovery=rainbow_carrot]').wait_for()
    shot('rare')
    page.keyboard.press('Escape')
    page.locator('[data-discovery]').wait_for(state='detached')
    btn('ปิดเรือนกระจก')
    btn('ปรับแสงและอากาศ')
    btn('จำลองดาวตก')
    check('NIGHT','STARFALL')
    btn('ปรับแสงและอากาศ')
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    page.locator('[data-plot]').first.wait_for()
    check('MORNING','SUNNY')
    assert save()['almanac']['jade_melon']['discovered'] and not scene.count()
    assert not errors,errors
    print('PASS',w)
    ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    for w,h in [(1366,768),(390,844),(1024,768)]:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            run(browser,w,h)
    browser.close()
