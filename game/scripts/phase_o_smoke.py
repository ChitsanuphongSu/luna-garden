# Run from game/ after build. Only synthetic storage in disposable contexts.
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
import json,sys,platform,subprocess,re,statistics,time,math
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
out=Path('../docs/Phase Reports')
fixture=json.loads(subprocess.check_output(['node','--import','tsx','scripts/phase-o-fixture.ts'],encoding='utf8'))
key='luna-garden-save-v3'
mode,engine=sys.argv[1:3]
if mode not in ('matrix','journey','trade','rooms','fault','touch','perf','month','probe'):
    raise SystemExit('unknown test mode')
sizes=[(360,800),(390,844),(844,390),(768,1024),(1024,768),(1440,900)]
with sync_playwright() as pw:
    browser=(pw.chromium.launch(channel=engine) if engine in ('chrome','msedge') else getattr(pw,engine).launch())
    print(platform.platform(),engine,browser.version,mode,'decor',len(fixture['placements']))
    def start(w,h,seed=fixture,world=True,block='',motion=False):
        global page,ctx,errors
        touch=w<1400
        ctx=browser.new_context(viewport=dict(width=w,height=h),has_touch=touch,device_scale_factor=2 if touch else 1,
            is_mobile=touch and engine!='firefox',reduced_motion='reduce' if motion else 'no-preference')
        page=ctx.new_page()
        errors=[]
        page.set_default_timeout(25000)
        page.on('pageerror',lambda e:errors.append('ERROR '+str(e)))
        page.on('console',lambda m:errors.append(m.type.upper()+' '+m.text[:180]) if m.type in ('error','warning') else None)
        page.add_init_script('''if(window.AudioContext||window.webkitAudioContext){const audio=window.AudioContext||window.webkitAudioContext;
          window.AudioContext=class extends audio{constructor(...args){super(...args);window.lastAudio=this}}}''')
        if block:page.route('**/'+block+'-*.js',lambda r:r.abort())
        if seed:
            page.add_init_script('if(!localStorage.getItem('+json.dumps(key)+'))localStorage.setItem('+json.dumps(key)+','+json.dumps(json.dumps(seed))+')')
        page.goto(url+('?world=3d' if world else ''),wait_until='domcontentloaded')
        assert page.url.startswith(url) and 'Luna Garden' in page.title()
        if seed:click('เข้าสวนต่อจากเดิม')
    def click(t):page.get_by_text(t,exact=True).first.click()
    def btn(t):return page.get_by_role('button',name=t,exact=True)
    def read():return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)
    def shot(label):
        page.wait_for_timeout(350)
        page.screenshot(scale='css',path=out/('O-'+label+'.jpg'),quality=85)
    def check():
        assert not page.locator('vite-error-overlay').count()
        assert page.evaluate('document.body.scrollWidth<=innerWidth && document.body.innerText.length>20')
        real=[x for x in errors if not any(known in x for known in ('THREE.Clock','maxp: Bad maxZones','WebGL context was lost.'))]
        if real:print('logs',real[:3])
        assert not any(x.startswith('ERROR ') for x in errors),errors[:3]
    def ready():
        page.locator('[data-stats]').wait_for(state='attached')
        page.locator('[data-plot="6"]').wait_for()
        page.wait_for_timeout(1500)
    def place(id):page.locator('[data-town="'+id+'"]').wait_for()
    def fast(label):
        btn('แผนที่หมู่บ้าน').click()
        btn('ไปทันที · '+label).click()
    def perf(w,h):
        start(w,h)
        ready()
        assert len(read()['placements'])==len(fixture['placements'])
        page.wait_for_timeout(8500)
        print('GPU',page.evaluate('''()=>{const gl=document.querySelector("canvas").getContext("webgl2");
            const ext=gl.getExtension("WEBGL_debug_renderer_info");return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'hidden'}'''))
        shot('rain-'+str(w))
        page.evaluate('''()=>{window.times=[];const sample=t=>{times.push(t);if(t-times[0]<60000)requestAnimationFrame(sample)};requestAnimationFrame(sample)}''')
        keys='dsaw'
        for i in range(30):
            k=keys[i%4]
            page.keyboard.down(k)
            page.wait_for_timeout(2000)
            page.keyboard.up(k)
        ts=page.evaluate('times')
        dt=[b-a for a,b in zip(ts,ts[1:]) if b>a]
        print('RESULT',w,len(dt),round(ts[-1]-ts[0]),round(1000/statistics.median(dt),1),round(sorted(dt)[math.ceil(.95*len(dt))-1],1),page.locator('[data-stats]').get_attribute('data-stats'))
        check()
        ctx.close()
    if mode=='perf':
        for w,h in sizes[-1],sizes[1],sizes[3]:perf(w,h)
    def settings():
        b=btn('วิธีเล่นและตั้งค่า')
        b.focus()
        b.press('Enter')
        btn('ปิดหน้าต่างตั้งค่า').wait_for()
        return b
    def stable():
        s=read()
        return [s[k] for k in ('coins','day','harvested','avatar','plots','locationId','placements','pets','seeds','rewards')]
    def light():
        page.wait_for_selector('[aria-label^="แปลงที่ 1"]')
    if mode=='probe':
        start(390,844)
        page.locator('[data-plot]').first.wait_for()
        page.wait_for_timeout(2000)
        if page.locator('[data-stats]').count():
            ready()
            print('PASS WebGL')
        else:
            light()
            assert 'world=3d' not in page.url and read()['coins']==fixture['coins']
            print('PASS automatic fallback',errors[:2])
        ctx.close()
    if mode=='matrix':
        for w,h in sizes:
            start(w,h,world='--light' not in sys.argv,motion=True)
            page.wait_for_timeout(1600)
            page.locator('[data-plot]').first.wait_for()
            is3d=page.locator('[data-stats]').count()>0
            if not is3d:light()
            if '--light' not in sys.argv:assert is3d,(engine,w,errors)
            before=stable()
            base=engine+('-' if is3d else '-light-')+str(w)
            if engine=='chrome' or w in (390,768):shot(base)
            if is3d:
                assert page.evaluate('''()=>Array.from(document.querySelectorAll('.garden-weather button,.town-nav button')).every(e=>{
                  const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
                  return x>=0&&y>=0&&x<=innerWidth&&y<=innerHeight&&e.contains(document.elementFromPoint(x,y))
                })'''),base
            opener=settings()
            if is3d:
                btn('สลับเป็น 2D โหมดเบา').click()
                light()
            else:
                page.keyboard.press('Escape')
                assert opener.evaluate('el=>el===document.activeElement')
            assert stable()==before
            p=page.locator('[aria-label^="แปลงที่ 7"]').first
            page.keyboard.press('4')
            if w<1400:p.tap()
            else:p.click()
            page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).todayStats.harvestedCount>0")
            after=stable()
            print('audio',page.evaluate('window.lastAudio?.state??typeof AudioContext'))
            page.reload()
            click('เข้าสวนต่อจากเดิม')
            light()
            assert stable()==after
            check()
            print('PASS',base,'3D' if is3d else '2D',read()['todayStats']['harvestedCount'])
            ctx.close()
    if mode=='rooms':
        start(1440,900)
        ready()
        cdp=ctx.new_cdp_session(page)
        def sample(i):
            cdp.send('HeapProfiler.collectGarbage')
            print('heap',i,round(cdp.send('Runtime.getHeapUsage')['usedSize']/1048576,2),cdp.send('Memory.getDOMCounters'))
        labels=['บ้านเมย์','บ้านรวง','บ้านโรส','บ้านม่วง','บ้านต้น','บ้านสายธาร','โรงสีของวิน','ร้านลูน่า','ห้องสมุด','บ้านของฉัน']
        ids=['may','ruang','rose','muang','ton','saithan','win','shop','library','home']
        btn('แผนที่หมู่บ้าน').click()
        click('ลานน้ำพุ')
        place('plaza')
        page.wait_for_timeout(1800)
        expected=stable()
        for i in range(30):
            fast(labels[i%10])
            place(ids[i%10])
            page.wait_for_function("()=>document.querySelector('.garden-use')?.innerText.includes('หน้าประตู')",timeout=12000)
            page.keyboard.press('e')
            place('plaza')
            page.wait_for_timeout(440)
            assert stable()==expected
            if i in (0,9,19,29):sample(i+1)
        check()
        print('PASS rooms')
    def lose():
        page.evaluate('''()=>document.querySelector("canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()''')
        page.wait_for_function("()=>!location.search.includes('world=3d')")
    if mode=='fault':
        start(1440,900)
        ready()
        before=stable()
        lose()
        light()
        assert stable()==before
        settings()
        btn('ลองเล่น 3D รุ่นทดลอง').click()
        ready()
        fast('ร้านลูน่า')
        place('shop')
        page.wait_for_timeout(1600)
        before=stable()
        lose()
        page.locator('.light-town').wait_for()
        assert stable()==before and read()['locationId']=='shop'
        print('PASS context garden and room')
        check()
        ctx.close()
        start(1440,900,block='Garden3D')
        light()
        assert read()['coins']==fixture['coins']
        print('PASS failed chunk',errors[:3])
        ctx.close()
        start(1440,900,world=False)
        light()
        before=stable()
        ctx.set_offline(True)
        page.evaluate('''()=>{window.write=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException("test","QuotaExceededError")}}''')
        page.keyboard.press('4')
        page.locator('[aria-label^="แปลงที่ 7"]').first.click()
        btn('ลองอีกครั้ง').wait_for()
        assert stable()==before
        shot('quota')
        page.evaluate('()=>Storage.prototype.setItem=window.write')
        btn('ลองอีกครั้ง').click()
        page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).todayStats.harvestedCount>0")
        after=stable()
        ctx.set_offline(False)
        page.reload()
        click('เข้าสวนต่อจากเดิม')
        light()
        assert stable()==after
        print('PASS storage offline retry')
        check()
    if mode=='touch':
        for w,h in sizes[:-1]:
            start(w,h)
            ready()
            cdp=ctx.new_cdp_session(page)
            stick=page.locator('[data-stick]')
            b=stick.bounding_box()
            assert b and b['x']>=0 and b['y']+b['height']<=h,(w,b)
            x,y=b['x']+b['width']/2,b['y']+b['height']/2
            def send(kind,*points):cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=a,y=b,id=i) for i,(a,b) in enumerate(points)]))
            def knob():return stick.locator('span').last.evaluate('el=>el.style.transform')
            send('Start',(x,y))
            send('Move',(x+35,y))
            assert knob()
            send('Start',(x+35,y),(x,y-20))
            send('Move',(x+35,y),(x,y+25))
            assert knob()
            send('Cancel')
            page.wait_for_timeout(200)
            assert not knob()
            send('Start',(x,y))
            send('Move',(x-25,y))
            page.set_viewport_size(dict(width=h,height=w))
            page.wait_for_timeout(500)
            assert not knob()
            send('End')
            page.keyboard.down('d')
            other=ctx.new_page()
            other.bring_to_front()
            page.wait_for_timeout(250)
            page.bring_to_front()
            page.keyboard.up('d')
            assert not knob()
            check()
            print('PASS touch',w)
            ctx.close()
    if mode=='journey':
        world='--3d' in sys.argv
        start(1440,900,seed=None,world=world,motion=True)
        click('เริ่มปลูกผักเลย')
        name=page.get_by_label('ชื่อชาวสวน')
        name.fill('มะลิ')
        name.press('Enter')
        click('เสื้อ')
        page.locator('.pick.outfits button').nth(2).click()
        page.locator('.paints button').nth(1).click()
        shot('wardrobe-3d' if world else 'wardrobe')
        click('เข้าสวน')
        coach=page.locator('.coach')
        coach.wait_for()
        save=read
        def button(t):btn(t).click()
        for n in range(48):
            page.wait_for_timeout(250)
            s=save()
            step=s['lesson']['step']
            print(s['day'],step,s['locationId'])
            if s['lesson']['status']=='completed':break
            go=coach.locator('.coach-go')
            if go.count():
                dest=go.inner_text()
                go.click()
                if world and dest.startswith('ไป'):
                    page.wait_for_function("n=>document.querySelector('.garden-use')?.innerText.includes(n)",arg=dest[2:],timeout=35000)
                    page.keyboard.press('e')
                    page.wait_for_function("where=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).locationId!==where",arg=s['locationId'])
                    page.wait_for_timeout(1200)
                    continue
                if step=='sell' and s['locationId']=='shop':
                    page.get_by_role('button',name=re.compile('ยุ้งฉางขายผัก')).first.click()
                    assert not save()['lesson']['proof'].get('sell')
                    page.get_by_text('ขาย 1 (+',exact=False).first.click()
                    page.get_by_text('ขายสำเร็จ',exact=False).first.wait_for()
                    shot('sale-3d' if world else 'sale')
                    button('ปิดร้านค้า')
                    page.reload()
                    click('เข้าสวนต่อจากเดิม')
                    assert save()['lesson']['proof']['sell']
                elif step=='sleep' and s['locationId']=='home':
                    if page.get_by_text('เข้านอนเลย',exact=True).count():click('เข้านอนเลย')
                    page.get_by_text('ตื่นรับเช้าวันใหม่',exact=False).click()
                elif step=='breed' and s['locationId']=='glass':
                    button('เฉลยคู่ฝึก')
                    for name in ['แครอทน้ำผึ้ง','สตรอว์เบอร์รีน้ำค้าง']:
                        page.get_by_role('dialog').get_by_text(name,exact=True).first.click()
                    click('เริ่มผสมพันธุ์')
                    page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).lesson.status==='completed'")
                    shot('breed-3d' if world else 'breed')
                    page.keyboard.press('Escape')
            else:
                before=s['plots']
                page.locator('[data-coach=true]').first.click()
                page.wait_for_function("before=>JSON.stringify(JSON.parse(localStorage.getItem('luna-garden-save-v3')).plots)!==JSON.stringify(before)",arg=before,timeout=16000)
        end=save()
        assert end['lesson']['status']=='completed'
        assert end['seeds']['rainbow_carrot']>=2 and end['almanac']['rainbow_carrot']['discovered']
        assert end['lesson']['receipt']['after']>end['lesson']['receipt']['before']
        assert end['avatar']['name']=='มะลิ'
        page.reload()
        click('เข้าสวนต่อจากเดิม')
        assert read()['almanac']['rainbow_carrot']['discovered']
        avatar=read()['avatar']
        assert avatar==end['avatar'] and avatar['partIds']['top']==2 and avatar['paletteIds']['top']==1
        check()
        print('PASS journey',world)
    if mode=='month':
        start(1440,900,world=False,motion=True)
        light()
        seasons=set()
        weather=set()
        for i in range(28):
            if i%7==0:print('week',i//7+1)
            before=read()
            assert before['day']==i+1
            seasons.add(before['season'])
            weather.add(before['weather'])
            click('เข้านอนข้ามวัน')
            click('เข้านอนเลย')
            wake=page.get_by_text('ตื่นรับเช้าวันใหม่',exact=False)
            wake.wait_for()
            if i%7==6:
                assert read()['screen']=='DAY_SUMMARY'
                saved=stable()
                if i==27:shot('summary')
                page.reload()
                wake.wait_for()
                assert stable()==saved
            wake.click()
            light()
            assert read()['coins']==before['coins']+18
        assert len(seasons)==4 and read()['day']==29 and read()['season']=='SPRING'
        assert {'RAINY','STARFALL'}<=weather
        check()
        print('PASS month',seasons,weather)
    if mode=='trade':
        seed=json.loads(json.dumps(fixture))
        seed['harvested']={id:dict(normal=12,golden=1) for id in seed['almanac']}
        start(1440,900,seed,False,motion=True)
        light()
        click('ออเดอร์')
        old=read()
        click('เปลี่ยนออเดอร์ (20)')
        page.wait_for_timeout(300)
        assert read()['coins']==old['coins']-20
        click('ส่งออเดอร์รับรางวัล')
        page.wait_for_timeout(300)
        assert read()['ordersCompletedTotal']==1 and read()['coins']>old['coins']-20
        page.keyboard.press('Escape')
        click('ผสมพันธุ์')
        for n,other in enumerate(['หัวไชเท้าแก้มชมพู','กะหล่ำปลีกลมดิก','ฟักทองอบอุ่น','สตรอว์เบอร์รีน้ำค้าง']):
            for t in ['แครอทน้ำผึ้ง',other]:
                page.get_by_role('dialog').get_by_text(t,exact=True).first.click()
            click('เริ่มผสมพันธุ์')
            page.wait_for_function("n=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).breedFailCount===n",arg=(n+1)%4)
            if n==2:
                page.get_by_text('เบาะแสระดับ 2/3',exact=False).wait_for()
                shot('clue')
        assert read()['almanac']['rainbow_carrot']['discovered']
        check()
        print('PASS trade')
    browser.close()
