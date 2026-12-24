"""Run against the local production build with synthetic storage only."""
import sys,json,subprocess
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

def serve(directory):
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=directory))
    Thread(target=server.serve_forever,daemon=True).start()
    return server
fixture=json.loads(subprocess.check_output(['node','--import','tsx','scripts/phase-o-fixture.ts'],encoding='utf8'))
fixture.update(day=3,dayOfSeason=3,locationId='plaza',timePhase='NIGHT',weather='RAINY')
fixture['journal'].update(off=True,pending=[])

def run(browser,w,h,label,server):
    ctx=browser.new_context(viewport=dict(width=w,height=h),has_touch=w<1100)
    page=ctx.new_page()
    page.set_default_timeout(60000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda msg:errors.append(msg.text) if 'THREE.WebGLProgram' in msg.text else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.evaluate("s=>localStorage.setItem('luna-garden-save-v3',JSON.stringify(s))",fixture)
    page.reload()
    page.get_by_text('เข้าสวนต่อจากเดิม',exact=True).click()
    page.locator('[data-sky=NIGHT][data-weather=RAINY] [data-town=plaza] canvas').wait_for()
    page.wait_for_timeout(3600)
    def sample(phase):
        result=page.evaluate('''async()=>{let a=[],t=performance.now(),start=t
          while(t-start<3000){
            await new Promise(r=>requestAnimationFrame(r))
            const now=performance.now(); a.push(now-t);t=now
          }
          a.sort((x,y)=>x-y)
          const c=document.querySelector('[data-town] canvas')
          return [Math.round(1000*a.length/(t-start)), Math.round(a[Math.floor(.95*a.length)]), Math.round(a.at(-1)), c.width,c.height]
        }''')
        print(label,w,phase,result)
    sample('square')
    page.screenshot(path=f'performance/Perf-{label}-{w}.jpg',quality=91)
    page.keyboard.down('d')
    sample('walk')
    page.keyboard.up('d')
    page.get_by_text('มองทั้งหมู่บ้าน',exact=True).click()
    page.wait_for_timeout(1000)
    sample('wide')
    assert not errors,errors
    ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    builds={'after':serve('dist')}
    if 'compare' in sys.argv:
        builds['before']=serve('coverage/baseline/dist')
    for w,h in [(1366,768),(390,844),(1024,768)]:
        if not any(arg.isdigit() for arg in sys.argv) or str(w) in sys.argv:
            for i in range(3 if 'repeat' in sys.argv else 1):
                order=list(builds.items())
                for label,server in (order[::-1] if i%2==0 else order):
                    run(browser,w,h,label,server)
    browser.close()
    for server in builds.values():
        server.shutdown()
