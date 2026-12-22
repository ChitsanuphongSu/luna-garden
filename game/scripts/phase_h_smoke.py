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
    page = browser.new_page(viewport={"width": 1440, "height": 900})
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
    page.set_default_timeout(15000)
    def btn(name):page.get_by_role('button',name=name,exact=True).click()
    page.locator('canvas').wait_for()
    page.wait_for_timeout(1100)
    capture('H-creator')
    page.set_viewport_size(dict(width=390,height=844))
    capture('H-girl')
    click("ใบหน้า")
    capture('H-face')
    click("ตาใส")
    click("ยิ้มละไม")
    click("ชมพู")
    btn("ตาทะเล")
    capture("H-blue")
    click("ร่างกาย")
    click("คืนค่า")
    click("ชาย")
    capture('H-boy')
    click("ใบหน้า")
    click("ตาเรียว")
    click("มุ่งมั่น")
    click("กระเล็ก")
    click("ปากจิ๋ว")
    btn("ตาหยก")
    capture("H-freckles")
    click('ร่างกาย')
    for gender,items in [
        ("ชาย",["แสกข้าง","แก๊ปใบไม้","เสื้อลายริ้ว","คาร์โก้","ผ้าใบหุ้มข้อ"]),
        ("หญิง",["เปียคู่","หมวกฟาง","เสื้อเอี๊ยม","ขายาว","บูต"])]:
        click(gender)
        for category,expected in zip(["ทรงผม","หมวก","เสื้อ","ท่อนล่าง","รองเท้า"],items):
            click(category)
            assert page.locator('.outfits .outfit-art').count()==(3 if category in ['ท่อนล่าง','รองเท้า'] else 4)
            # Check the Thai label itself. The selected check mark straddles the border.
            assert page.locator('.outfits button').evaluate_all('''items=>items.every(el=>{
              const text=Array.from(el.childNodes).find(n=>n.nodeType===Node.TEXT_NODE)
              const range=document.createRange()
              range.selectNodeContents(text)
              return range.getBoundingClientRect().width<=el.clientWidth
            })''')
            assert page.locator(".pick button[aria-pressed=true]").first.inner_text()==expected
            page.locator(".pick").first.locator("button").last.click()
        click("ร่างกาย")
    click("ชาย")
    click("ทรงผม")
    click("แสกข้าง")
    btn("หมึก")
    click("หมวก")
    click("นักสำรวจ")
    btn("มิ้นต์")
    page.set_viewport_size(dict(width=390,height=844))
    capture('H-mobile')
    print(errors)


    page.mouse.move(155,180)
    page.mouse.down()
    page.mouse.move(320,180,steps=6)
    page.mouse.up()
    page.wait_for_timeout(320)
    capture('H-back')
    for i in range(4):btn('หมุนขวา')
    btn('ซูมใบหน้า')
    capture('H-zoom')
    btn('ดูเต็มตัว')
    click('เสื้อ')
    click('แจ็กเก็ต')
    btn('ทานตะวัน')
    click('ท่อนล่าง')
    click('เบอร์มิวดา')
    click('รองเท้า')
    click('ผ้าใบหุ้มข้อ')
    click('ใบหน้า')
    click('ตาใส')
    click('โค้งนุ่ม')
    click('ยิ้มละไม')
    btn('ตาทะเล')
    page.set_viewport_size(dict(width=1440,height=900))
    capture('H-face-desktop')
    page.set_viewport_size(dict(width=390,height=844))
    click('เข้าสวน')
    page.get_by_label("วิธีเล่นและตั้งค่า").wait_for()
    page.wait_for_timeout(1600)
    capture('H-garden')
    def saved():return page.evaluate("JSON.parse(localStorage.getItem('luna-garden-save-v3'))")
    a=saved()['avatar']
    assert a['faceIds']==dict(eyes=1,brows=0,mouth=1,cheeks=2,iris=3)
    assert a['partIds']==dict(hair=1,hat=1,top=3,bottom=1,shoes=1) and a['bodyId']=='boy'
    page.reload()
    click('เข้าสวนต่อจากเดิม')
    btn('วิธีเล่นและตั้งค่า')
    click('ตู้เสื้อผ้า · แต่งตัวฟรี')
    click('ใบหน้า')
    for name in ['ตาใส','โค้งนุ่ม','ยิ้มละไม','กระเล็ก','ตาทะเล']:
        assert page.get_by_role('button',name=name,exact=True).get_attribute('aria-pressed')=='true'
    for _ in range(20):click('สุ่ม')
    click('กลับ')
    assert saved()['avatar']==a
    click('ตู้เสื้อผ้า · แต่งตัวฟรี')
    click('หญิง')
    click('เสื้อ')
    click('เสื้อยืด')
    click('เสื้อปกโบ')
    click('บันทึก')
    page.locator('.dressing').wait_for(state='detached')
    assert saved()['avatar']['partIds']['top']==2
    assert saved()['avatar']['bodyId']=='girl'
    page.reload()
    click('เริ่มสวนใหม่')
    click('ยืนยันเริ่มใหม่')
    click('สุ่ม')
    click('กลับ')
    assert saved()['avatar']['bodyId']=='girl'
    assert not errors
    page.evaluate("""()=>{let k='luna-garden-save-v3',s=JSON.parse(localStorage.getItem(k));delete s.avatar;s.pets.pangpond.owned=s.pets.marmalade.owned=true;s.day=5;s.coins=456;localStorage.setItem(k,JSON.stringify(s))}""")
    page.reload()
    click("เข้าสวนต่อจากเดิม")
    click("ชุดเริ่มต้น")
    page.get_by_title('กลับหน้าปก').wait_for()
    page.wait_for_timeout(1900)
    capture('H-pets')
    assert saved()['day']==5 and saved()['coins']==456 and saved()['pets']['pangpond']['owned']
    # Exercise each expression in a fresh isolated garden. Plot 6 stays tilled after harvest.
    page.reload()
    click('เริ่มสวนใหม่')
    click('ยืนยันเริ่มใหม่')
    click('หมวก')
    click('ถอดหมวก')
    page.wait_for_timeout(880)
    capture('H-hair')
    click('เข้าสวน')
    page.get_by_title('กลับหน้าปก').wait_for()
    page.wait_for_timeout(1600)
    for step,(key,plot,action,delay) in enumerate([
            ('4',6,'harvest',640),('1',12,'hoe',430),('2',12,'plant',605),('3',12,'water',680)],1):
        page.keyboard.press(key)
        page.locator(f'[data-plot="{plot}"]').click()
        page.mouse.move(6,340)
        page.wait_for_function("step=>JSON.parse(localStorage.getItem('luna-garden-save-v3')).tutorialStep===step",arg=step)
        page.wait_for_timeout(delay)
        page.screenshot(path=out/f'H-{action}.jpg',quality=96)
        page.wait_for_timeout(1070)
    assert saved()['plots'][12]['watered'] and saved()['avatar']['bodyId']=='girl'
    page.add_init_script("HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{apply(t,c,a){return a[0]=='webgl2'?null:Reflect.apply(t,c,a)}})")
    page.reload()
    click("เริ่มสวนใหม่")
    click("ยืนยันเริ่มใหม่")
    page.get_by_label('ภาพตัวอย่างชาวสวน').wait_for()
    click('ใบหน้า')
    click('ตาใส')
    click('ยิ้มละไม')
    click('กระเล็ก')
    btn('ตาทะเล')
    assert page.locator('.mirror svg ellipse[fill="#3875a4"]').count()==2
    click('เสื้อ')
    assert page.locator('.outfits .outfit-art').count()==4
    click('กลับ')
    print('legacy pets fallback OK',errors)
    assert not errors,errors
    browser.close()
