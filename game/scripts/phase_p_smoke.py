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
    ctx=browser.new_context(viewport=dict(width=w,height=h),has_touch=w<1200,reduced_motion='no-preference' if world else 'reduce')
    page=ctx.new_page()
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.add_init_script('if(!sessionStorage.seeded){localStorage.setItem('+json.dumps(key)+','+json.dumps(json.dumps(fixture))+');sessionStorage.seeded=1}')
    page.goto(f"http://127.0.0.1:{server.server_port}/"+('?world=3d' if world else ''))
    def click(text):
        page.get_by_text(text,exact=True).first.click()
    def btn(text):
        page.get_by_role('button',name=text,exact=True).click()
    def save():
        return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)
    def open_area():
        btn('แผนที่หมู่บ้าน')
        click('ข้ามสะพาน · สวนริมห้วย')
    def shot(label):
        page.wait_for_timeout(400)
        assert page.evaluate("()=>[...document.querySelectorAll('.creek section,.creek article')].every(el=>el.scrollWidth<=el.clientWidth+1)")
        page.screenshot(path=f'../docs/Phase Reports/P2-{w}-{label}.jpg',quality=85)
    def sleep():
        btn('ปิดสวนริมห้วย')
        click('เข้านอนข้ามวัน')
        click('เข้านอนเลย')
        page.get_by_text('ตื่นรับเช้าวันใหม่',exact=False).wait_for()
    def wake():
        page.get_by_text('ตื่นรับเช้าวันใหม่',exact=False).click()
    click('เข้าสวนต่อจากเดิม')
    if world:
        page.locator('[data-stats]').wait_for(state='attached')
    if w==1440:
        btn('ริมห้วย')
    elif w==390:
        btn('เปิดเมนูระบบสวน')
        btn('ริมห้วย')
    else:
        open_area()
    click('ขยายสวน')
    click('ยืนยันซื้อ 2400 เหรียญ')
    if world:
        town=page.locator('[data-town=creek]')
        town.wait_for()
        page.wait_for_timeout(2200)
        def walk(task,name):
            page.locator('[data-stop="'+task+'"]').click(timeout=15000)
            page.wait_for_function("name=>document.querySelector('.garden-use')?.innerText.includes(name)",arg=name,timeout=18000)
            page.keyboard.press('e')
        def work():
            node=page.locator('[data-tile="4"]')
            if w==390:node.tap()
            else:node.click()
        shot('river')
        assert save()['locationId']=='creek'
        if w==390:
            stick=page.locator('[data-stick]')
            rect=stick.bounding_box()
            x,y=rect['x']+rect['width']/2,rect['y']+rect['height']/2
            session=ctx.new_cdp_session(page)
            for phase,delta in [('touchStart',0),('touchMove',30)]:
                session.send('Input.dispatchTouchEvent',dict(type=phase,touchPoints=[dict(x=x+delta,y=y)]))
            page.wait_for_timeout(300)
            session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        page.keyboard.down('d')
        page.wait_for_timeout(400)
        page.keyboard.up('d')
        if w==1024:page.keyboard.press('1')
        else:click('พรวน')
        work()
        page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).business.plots[4].tilled")
        click('ปลูก')
        page.locator('.river-tools select').select_option('carrot')
        work()
        page.wait_for_function("()=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).business.plots[4].cropId==='carrot'")
        assert save()['plots']==fixture['plots']
        click('รดน้ำ')
        btn('ดูแสงกลางคืน')
        page.wait_for_timeout(600)
        shot('night')
        btn('ดูแสงกลางวัน')
        walk('enterKitchen','โรงครัว')
        room=page.locator('[data-town=kitchen]')
        room.wait_for()
        page.wait_for_timeout(1100)
        assert room.locator('[data-stop=cake]').text_content()=='เตาอบ'
        assert room.locator('[data-stop=jam]').text_content()=='โต๊ะแปรรูป'
        shot('inside')
        walk('soup','เตาต้ม')
        click('สั่งผลิต · 16 เหรียญ')
        page.get_by_text('กำลังทำซุปฟักทอง',exact=True).wait_for()
        page.wait_for_timeout(550)
        shot('cook')
        assert save()['harvested']['carrot']==dict(normal=5,golden=2)
        page.reload()
        click('เข้าสวนต่อจากเดิม')
        room.wait_for()
        page.wait_for_timeout(1500)
        assert len(save()['business']['lots'])==1
        if w==1024:
            for name,task,verb,fee in [('ขนมมันหวาน','cake','เตาอบ',14),('แยมสตรอว์เบอร์รี','jam','โต๊ะแปรรูป',18)]:
                walk(task,verb)
                click('สั่งผลิต · '+str(fee)+' เหรียญ')
                page.get_by_text('กำลังทำ'+name,exact=True).wait_for()
                page.wait_for_timeout(500)
                shot(task)
            assert len(save()['business']['lots'])==3
            # Exercise unlocked stations with synthetic inventory in this disposable context.
            def fixture_day(data):
                page.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))',[key,data])
                page.reload()
                click('เข้าสวนต่อจากเดิม')
                room.wait_for()
                page.wait_for_timeout(1200)
            data=save()
            data['business'].update(mill=True,bread=True,hive=True,rod=True,lots=[])
            fixture_day(data)
            def advanced(task,verb,dish,name,fee):
                walk(task,verb)
                page.locator('.kitchen aside button').filter(has_text=name).click()
                click('สั่งผลิต · '+str(fee)+' เหรียญ')
                page.get_by_text('กำลังทำ'+name,exact=True).wait_for()
                page.wait_for_timeout(500)
                shot(dish)
                assert save()['business']['lots'][-1]['recipeId']==dish
            advanced('jam','โต๊ะแปรรูป','flour','แป้งข้าวโพด',10)
            advanced('jam','โต๊ะแปรรูป','honey','น้ำผึ้งดอกไม้',12)
            advanced('soup','เตาต้ม','fish','ปลาอบสมุนไพร',15)
            data=save()
            data['day']+=1
            for lot in data['business']['lots']:
                lot['status']='stock'
            fixture_day(data)
            advanced('cake','เตาอบ','bread','ขนมปังน้ำผึ้ง',16)
            assert len(save()['business']['lots'][-1]['parents'])==2
        walk('exit','สวนริมห้วย')
        town.wait_for()
        page.wait_for_timeout(1000)
        walk('exit','กลับหมู่บ้าน')
        page.locator('[data-town=plaza]').wait_for()
        if w==1024:
            btn('แผนที่หมู่บ้าน')
            click('ข้ามสะพาน · สวนริมห้วย')
            town.wait_for()
        assert not errors,errors
        print('PASS creek',w)
        ctx.close()
        return
    page.locator('.creek-field').wait_for()
    assert save()['coins']==2600
    click('พรวน')
    page.locator('.creek-field button').nth(4).click()
    page.locator('.creek select').select_option('carrot')
    click('ปลูก')
    page.locator('.creek-field button').nth(4).click()
    assert save()['business']['plots'][4]['cropId']=='carrot'
    assert save()['plots']==fixture['plots']
    shot('field')
    if w==1440:
        click('ชุมชน')
        shot('community')
    click('ครัว')
    shot('kitchen')
    click('สั่งผลิต · 16 เหรียญ')
    assert save()['harvested']['carrot']==dict(normal=5,golden=2)
    if not world and w==1440:
        page.reload()
        click('เข้าสวนต่อจากเดิม')
        open_area()
        sleep()
        wake()
        open_area()
        click('รับซุปฟักทอง')
        btn('ปิดสวนริมห้วย')
        page.reload()
        click('เข้าสวนต่อจากเดิม')
        open_area()
        click('แผงขาย')
        shot('stall')
        page.get_by_text('วางขาย 1 ชิ้น',exact=False).click()
        lot=save()['business']['lots'][0]
        assert lot['status']=='listed'
        prev=save()['coins']
        affinity=save()['bonds']['rose']['score']
        btn('ปิดสวนริมห้วย')
        page.goto(page.url.split('?')[0]+'?world=3d')
        click('เข้าสวนต่อจากเดิม')
        btn('แผนที่หมู่บ้าน')
        click('ทางใต้ · แผงขาย')
        click('ไปดูลูกค้าที่แผงขาย')
        page.locator('[data-town=plaza]').wait_for()
        page.get_by_text('โรส จองซุปฟักทอง ♥',exact=True).wait_for(timeout=32000)
        shot('buyer')
        assert save()['coins']==prev and save()['business']['lots'][0]['status']=='listed'
        btn('แผนที่หมู่บ้าน')
        click('ไปทันที · สวนผัก')
        page.locator('[data-stats]').wait_for(state='attached')
        page.goto(page.url.split('?')[0])
        click('เข้าสวนต่อจากเดิม')
        open_area()
        sleep()
        page.get_by_text('บัญชีสวนริมห้วย',exact=True).wait_for()
        shot('summary')
        after=save()
        assert 'โรส ซื้อซุปฟักทอง' in after['business']['history'][0]
        assert after['coins']==prev+18+lot['fee']+65+sum(i['value'] for i in lot['inputs'])
        page.reload()
        wake()
        assert save()['bonds']['rose']['score']==affinity+1
        assert save()['coins']==after['coins'] and not save()['business']['lots']
    assert not errors,errors
    ctx.close()
    print('PASS',w,h,world)

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    for w,h,world in [(1440,900,False),(390,844,True),(768,1024,True),(844,390,True),(1024,768,True),(360,800,False)]:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            run(browser,w,h,world)
    browser.close()
