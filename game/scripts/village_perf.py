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
    page.locator('[data-sky=NIGHT][data-weather=RAINY] [data-town=plaza]').wait_for()
    page.locator('canvas[data-engine]').first.wait_for()
    if 'stress' in sys.argv:
        ctx.new_cdp_session(page).send('Emulation.setCPUThrottlingRate',{'rate':4})
    page.wait_for_timeout(3600)
    def sample(phase):
        result=page.evaluate('''async phase=>{let a=[],t=performance.now(),start=t
          const label=document.querySelector('.walk-distance')
          while(t-start<3000 && (phase!=='tap'||!label.hidden)){
            await new Promise(r=>requestAnimationFrame(r))
            const now=performance.now(); a.push(now-t);t=now
          }
          a.sort((x,y)=>x-y)
          const c=document.querySelector('canvas[data-engine]')
          return [Math.round(1000*a.length/(t-start)), +a[Math.ceil(.95*a.length)-1].toFixed(2), Math.round(a.at(-1)), c.width,c.height,a.filter(ms=>ms>50).length]
        }''',phase)
        print(label,w,phase,result)
    sample('square')
    if 'tap' in sys.argv:
        for fraction in [.87,.13]:
            page.mouse.click(w*fraction,h*.55)
            page.locator('.walk-distance').wait_for(timeout=3000)
            sample('tap')
            page.locator('.walk-distance').wait_for(state='hidden')
        page.keyboard.press('ArrowDown')
        page.locator('.walk-distance').wait_for(state='hidden')
    page.screenshot(path=f'coverage/Village-{label}-{w}.jpg',quality=91)
    touch=w<1100 and 'stick' in sys.argv
    if touch:
        stick=page.locator('[data-stick]')
        box=stick.bounding_box()
        assert box, 'analog stick missing'
        x=box['x']+box['width']/2
        y=box['y']+box['height']/2
        session=ctx.new_cdp_session(page)
        session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
        session.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[dict(x=x+59,y=y)]))
        assert stick.locator('span').last.evaluate('el=>el.style.transform.includes("translate")')
    else:
        page.keyboard.down('d')
    sample('walk')
    if touch:
        session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    else:
        page.keyboard.up('d')
    sample('stop')
    page.get_by_text('มองทั้งหมู่บ้าน',exact=True).click()
    sample('wide')
    assert not errors,errors
    ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    builds={} if 'baseline' in sys.argv else {'after':serve('dist')}
    if 'compare' in sys.argv or 'baseline' in sys.argv:
        builds['before']=serve('coverage/perf-v2')
    for w,h in [(1366,768),(390,844),(1024,768)]:
        if not any(arg.isdigit() for arg in sys.argv) or str(w) in sys.argv:
            for i in range(3 if 'repeat' in sys.argv else 1):
                order=list(builds.items())
                for label,server in (order[::-1] if i%2==0 else order):
                    run(browser,w,h,label,server)
    browser.close()
    for server in builds.values():
        server.shutdown()
