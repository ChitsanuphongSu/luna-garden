"""Run against the local production build with synthetic storage only."""
import json
import subprocess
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
fixture=json.loads(subprocess.check_output(['node','--import','tsx','scripts/phase-o-fixture.ts'],encoding='utf8'))
fixture.pop('business',None)
fixture['harvested']={key:dict(normal=6,golden=2) for key in ('pumpkin','carrot','strawberry','sweet_potato','garlic','corn')}
fixture['seeds']['carrot']=4
key='luna-garden-save-v3'

def run(browser,w,h,world):
    ctx=browser.new_context(viewport=dict(width=w,height=h),has_touch=w<1100,reduced_motion='reduce' if w==390 else 'no-preference')
    page=ctx.new_page()
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def click(name):
        page.get_by_text(name,exact=True).first.click()
    def btn(name):
        page.get_by_role('button',name=name,exact=True).click()
    def shot(label):
        if world and page.locator('.story-stage').count():
            page.locator('.story-stage canvas').wait_for()
            page.wait_for_timeout(900)
        page.wait_for_timeout(550)
        assert page.evaluate("()=>[...document.querySelectorAll('.memory-page')].every(el=>el.scrollWidth<=el.clientWidth+1)")
        if h<490 and page.locator('.story-stage').count():
            assert page.evaluate("()=>document.querySelector('.story-stage').getBoundingClientRect().right<=document.querySelector('.story-frame header').getBoundingClientRect().left")
        page.screenshot(path=f'../docs/Phase Reports/Q2-{w}-{label}.jpg',quality=87)
    def save():
        return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)
    def seed(data):
        page.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))',[key,data])
        page.reload()
        click('เข้าสวนต่อจากเดิม')
    page.goto(f"http://127.0.0.1:{server.server_port}/"+('?world=3d' if world else ''))
    click('เริ่มปลูกผักเลย')
    page.locator('#farmer-name').fill('มะลิ')
    click('เข้าสวน')
    page.get_by_text('จดหมายใต้ประตู',exact=True).wait_for()
    page.wait_for_timeout(1600 if world else 200)
    shot('letter')
    page.keyboard.press('Enter')
    shot('choice')
    click('ขอเทียบรอยเท้าหน่อย')
    assert save()['journal']['answers']['letter']==1
    shot('surprise')
    click('ถัดไป')
    page.get_by_text('3 / 5',exact=True).wait_for()
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    page.get_by_text('3 / 5',exact=True).wait_for()
    shot('luna')
    assert save()['journal']['answers']['letter']==1
    click('ข้ามฉาก')
    page.locator('.coach').wait_for()
    assert save()['lesson']['status']=='active'
    btn('สมุดชาวบ้าน')
    click('สมุดความทรงจำ · 1 ตรา')
    page.locator('.memory-list button').first.click()
    click('ถัดไป')
    click('ช่วยแกะซองเบา ๆ')
    assert save()['journal']['answers']['letter']==0
    for i in range(3):click('ถัดไป')
    click('จบตอน')
    click('ปิดเรื่องทั้งหมด')
    btn('ปิดสมุดความทรงจำ')
    btn('ปิดหน้าต่างหมู่บ้าน')
    assert save()['journal']['off'] and save()['journal']['seen']==['letter']
    print('PASS arrival and replay',w)
    data=json.loads(json.dumps(fixture))
    data.pop('journal',None)
    data.update(day=7,dayOfSeason=7,locationId='plaza',weather='SUNNY')
    data['bonds']['rose']['score']=10
    seed(data)
    if world:
        page.locator('[data-stop=festival]').click()
        page.wait_for_function("()=>document.querySelector('.garden-use')?.innerText.includes('งานที่น้ำพุ')")
        shot('plaza')
        page.keyboard.press('e')
    else:
        btn('สมุดชาวบ้าน')
        click('สมุดความทรงจำ · 3 ตรา')
    page.locator('.memory-post button').click()
    shot('festival')
    assert page.evaluate('''()=> {
        const rect=document.querySelector('.celebration').getBoundingClientRect();
        const box=document.querySelector('.memory-book').getBoundingClientRect();
        return rect.top>=box.top&&rect.bottom<=box.bottom;
    }''')
    page.locator('.memory-post button').click()
    assert save()['journal']['cards']==['festival-SPRING']
    page.locator('.memory-list button').first.click()
    shot('rose')
    page.keyboard.press('Escape')
    btn('ปิดสมุดความทรงจำ')
    print('PASS festival',w)
    if w==1366:
        data.update(day=1,dayOfSeason=1,locationId='garden',harvested={'carrot':dict(normal=5,golden=0),'strawberry':dict(normal=4,golden=0)})
        seed(data)
        click('ร้านค้า')
        page.get_by_text('ยุ้งฉางขายผัก',exact=False).first.click()
        page.get_by_text('ขาย 1 (+',exact=False).first.click()
        assert not page.locator('.memory-line').count()
        btn('ปิดร้านค้า')
        page.get_by_text('ตะกร้าใบแรก',exact=True).wait_for()
        shot('basket')
        click('ข้ามฉาก')
        click('ผสมพันธุ์')
        for crop in ['แครอท','สตรอว์เบอร์รี']:
            page.locator('[role=dialog] button').filter(has_text=crop).first.click()
        click('เริ่มผสมพันธุ์')
        page.wait_for_function("k=>JSON.parse(localStorage.getItem(k)).journal.pending.includes('moon')",arg=key)
        assert not page.locator('.memory-line').count()
        btn('ปิดเรือนกระจก')
        page.get_by_text('ดอกไม้ใต้แสงจันทร์',exact=True).wait_for()
        shot('moon')
        click('ปิดเรื่องทั้งหมด')
        assert save()['journal']['off']
        print('PASS sale and hybrid')
    if w in (1366,1024):
        data.update(day=3,dayOfSeason=3,locationId='garden',timePhase='NIGHT',energy=2,weather='STARFALL')
        data['plots'][0]['cropId']='rainbow_carrot'
        seed(data)
        page.locator('.star-crop').first.wait_for()
        page.wait_for_timeout(1200)
        shot('stars')
        btn('สมุดชาวบ้าน')
        page.get_by_text('งานที่น้ำพุ · วันเกิดของเมย์',exact=True).click()
        page.locator('.memory-list button').first.click()
        click('ถัดไป')
        shot('may')
        click('กลับสมุด')
        page.locator('.memory-post button').click()
        assert save()['journal']['cards']==['birthday-may']
        assert 'stamp-stars' in save()['journal']['claimed']
        print('PASS birthday and stars',w)
    if w==1366:
        # Start from a separate pre-Q save with one product listed overnight.
        data.update(day=2,dayOfSeason=2,timePhase='MORNING',energy=40,weather='SUNNY')
        plots=json.loads(subprocess.check_output(['node','--import','tsx','-e',
            "console.log(JSON.stringify(require('./src/game/data.ts').createInitialPlots('creek')))"]))
        lot=dict(jobId='1-0',recipeId='soup',startedDay=1,readyDay=2,status='listed',rate=100,parents=[],fee=16,
                 inputs=[dict(crop=crop,quality='normal',value=70) for crop in ('pumpkin','carrot')])
        data['business']=dict(plots=plots,lots=[lot],history=[])
        seed(data)
        click('เข้านอนข้ามวัน')
        click('เข้านอนเลย')
        wake=page.get_by_text('ตื่นรับเช้าวันใหม่',exact=False)
        wake.wait_for()
        assert not page.locator('.memory-line').count()
        assert save()['journal']['pending']==['table']
        wake.click()
        page.get_by_text('ที่นั่งริมหน้าต่าง',exact=True).wait_for()
        shot('table')
        click('ข้ามฉาก')
        assert not save()['business']['lots'] and len(save()['business']['history'])==1
        print('PASS post-summary story')
    data.pop('business',None)
    data.update(day=4,dayOfSeason=4,weather='SUNNY',timePhase='MORNING',locationId='garden')
    data['pets']['mochi']['affection']=4
    seed(data)
    btn('สมุดชาวบ้าน')
    page.locator('.memory-entry').first.click()
    shot('book')
    for name,steps in [('คืนที่ประตูแง้มอยู่',2),('ด้ายสีแอปริคอต',2),('คนที่ได้ยินเสียงกลับบ้าน',3)]:
        page.locator('.memory-list button').filter(has_text=name).click()
        for _ in range(steps):click('ถัดไป')
        page.locator('.story-options button').last.click()
        shot('mochi'+str(steps) if steps==3 else ('rain' if name.startswith('คืน') else 'scarf'))
        click('กลับสมุด')
    assert len(save()['journal']['answers'])==3
    if w in (1024,390):
        data.update(day=29,dayOfSeason=1,season='SPRING',locationId='garden')
        for bond in data['bonds'].values():
            bond['score']=100
        data['journal']=dict(claimed=['stamp-letter','stamp-basket','stamp-moon'],off=True)
        seed(data)
        btn('สมุดชาวบ้าน')
        page.locator('.memory-entry').first.click()
        assert save()['journal']['skipped']==[]
        assert 'stamp-envelope' in save()['journal']['claimed']
        def read(chapter):
            page.locator('[data-story="'+chapter+'"]').click()
        def forward(count):
            for _ in range(count):click('ถัดไป')
        btn('ชาวบ้าน')
        page.get_by_label('เลือกชาวบ้าน').select_option('win')
        read('help-win')
        forward(2)
        click('ดึงเชือกพร้อมกันนะ')
        shot('win')
        if world:
            fps=page.evaluate('''async()=>new Promise(resolve=>{
                let start=performance.now(),frames=0;
                function measure(t){
                    if(t-start>2200)return resolve(Math.round(frames*1000/(t-start)));
                    frames++;
                    requestAnimationFrame(measure);
                }
                requestAnimationFrame(measure);
            })''')
            print('Chrome rAF sample',w,fps)
        click('กลับสมุด')
        read('promise-win')
        page.get_by_text('ผมผูกปมตรงที่เราจับเชือกไว้',exact=False).wait_for()
        shot('callback')
        click('กลับสมุด')
        btn('โปรด · วันที่ลมหยุด')
        btn('รายการโปรด')
        assert page.locator('[data-story]').count()==1
        btn('เรื่องหลัก')
        read('envelope')
        forward(2)
        page.locator('.seed-note textarea').last.fill('ยินดีต้อนรับ เราจะรอที่สวน')
        click('เก็บข้อความในซอง')
        forward(1)
        click('ให้โมจิลงชื่อก่อนนะ')
        forward(2)
        shot('finale')
        click('จบตอน')
        btn('โปสการ์ด')
        shot('postcards')
        page.reload()
        click('เข้าสวนต่อจากเดิม')
        btn('สมุดชาวบ้าน')
        page.locator('.memory-entry').first.click()
        assert save()['journal']['letter']=='ยินดีต้อนรับ เราจะรอที่สวน'
        assert save()['journal']['favorites']==['help-win']
        for _ in range(5):
            read('letter')
            if world:page.locator('.story-stage canvas').wait_for()
            click('กลับสมุด')
        page.wait_for_timeout(900)
        assert page.locator('.story-stage canvas').count()==0
        assert page.locator('canvas').count()==int(world)
        print('PASS finale, memory, favorites, repeat x5',w)
        data.pop('journal',None)
    if w==1024:
        for n,season in enumerate(['SUMMER','AUTUMN','WINTER']):
            data.update(day=14+n*7,dayOfSeason=7,season=season,locationId='plaza',timePhase='NIGHT',energy=3)
            seed(data)
            page.locator('[data-stop=festival]').wait_for()
            page.wait_for_timeout(1400)
            assert 'stamp-festival-'+season in save()['journal']['claimed']
            shot(season)
        print('PASS night festivals')
    if w==390:
        data['journal']=dict(claimed=['stamp-letter','stamp-basket','stamp-moon','stamp-envelope'],pending=['basket','moon'])
        seed(data)
        page.get_by_text('ตะกร้าใบแรก',exact=True).wait_for()
        page.keyboard.press('Escape')
        page.get_by_text('ดอกไม้ใต้แสงจันทร์',exact=True).wait_for()
        page.keyboard.press('Escape')
        page.wait_for_timeout(420)
        assert save()['journal']['pending']==['moon']
        click('ข้ามฉาก')
        assert save()['journal']['pending']==[]
        print('PASS double skip')
    assert not errors,errors
    print('PASS all',w)
    ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    for w,h,world in [(1366,768,False),(390,844,False),(1024,768,True),(844,390,True)]:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            run(browser,w,h,world)
    browser.close()
