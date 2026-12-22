"""Run from game/ after npm run build with Chrome, Playwright and Pillow."""
from pathlib import Path
import json
from io import BytesIO
from PIL import Image, ImageChops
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
    click("เข้าสวน")
    page.locator("canvas").wait_for()
    print(page.evaluate("""() => {
      const gl=document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }"""))
    # Check independent regions. The carrot remains planted after harvesting
    # the radish, and neither character sample includes the moving ears.
    def check_motion(moving):
        clips = {
            'waterfall': (858,130,55,46), 'river': (802,222,48,25),
            'farmer': (385,475,87,51), 'mochi': (295,637,47,30),
            'cherry': (1170,150,94,90), 'flowers': (998,548,82,83),
            'carrot leaves': (744,510,53,32),
        }
        # Capture all regions in the same frame. Compare decoded pixels, not PNG encoding.
        before=Image.open(BytesIO(page.screenshot()))
        page.wait_for_timeout(540)
        after=Image.open(BytesIO(page.screenshot()))
        diff=ImageChops.difference(before,after)
        for name,(x,y,w,h) in clips.items():
            area=diff.crop((x,y,x+w,y+h))
            assert bool(area.getbbox()) == moving, (name,moving,area.getbbox(),area.getextrema())
        print('Motion',moving,'OK',list(clips))
    key="luna-garden-save-v3"
    def save():
        return page.evaluate("k=>localStorage.getItem(k)",key)
    # Wait for the first garden save after the wardrobe canvas unmounts.
    page.locator('[data-plot="6"]').wait_for()
    page.wait_for_function("k => !!localStorage.getItem(k)", arg=key)
    original=save()
    for name,w,h in [("desktop",1440,900),("mobile",390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        for light,label in [("day","เช้า"),("night","ค่ำ")]:
            page.get_by_label("จำลอง"+label,exact=True).click()
            page.wait_for_timeout(4500)
            capture("G-"+name+"-"+light)
            if name=="desktop" and light=="day":
                check_motion(True)
            print(name,light,page.locator("[data-stats]").get_attribute("data-stats"))
        page.get_by_label("จำลองฝน",exact=True).click()
        page.wait_for_timeout(250)
        assert save()==original
    # A manual key cancels an uncommitted harvest, then the stick takes over.
    page.locator('[data-plot="6"] span').click()
    page.keyboard.down("d")
    page.wait_for_timeout(340)
    page.keyboard.up("d")
    page.wait_for_timeout(500)
    assert save()==original
    stick=page.locator('[data-stick]')
    bounds=stick.bounding_box()
    x,y=bounds['x']+bounds['width']/2,bounds['y']+bounds['height']/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x-55,y-20)
    assert 'translate' in stick.locator('span').last.evaluate('el=>el.style.transform')
    page.wait_for_timeout(350)
    page.mouse.up()
    assert not stick.locator('span').last.evaluate('el=>el.style.transform')
    assert save()==original
    # The crop hit target must leave the centre of the previous row accessible.
    for button in page.locator('[data-plot]').all():
        assert button.evaluate("""el=>{
          const r=el.getBoundingClientRect()
          return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-plot]')===el
        }""")
    # Hit the visible plant extending above its soil tile, not the row behind it.
    page.locator('[data-plot="6"] span').click()
    assert json.loads(save())["todayStats"]["harvestedCount"]==0
    page.get_by_text("เก็บแล้ว 1",exact=False).wait_for()
    click("2D")
    page.locator("canvas").wait_for(state="detached")
    page.reload()
    click("เข้าสวนต่อจากเดิม")
    page.get_by_title("กลับหน้าปก").wait_for()
    game=json.loads(save())
    assert game["todayStats"]["harvestedCount"]==1
    assert sum(game["harvested"]["radish"].values())==1
    assert game["plots"][6]["cropId"] is None and game["plots"][7]["cropId"]=="carrot"
    page.emulate_media(reduced_motion="reduce")
    page.set_viewport_size(dict(width=1440,height=900))
    page.goto(url+"?world=3d")
    click("เข้าสวนต่อจากเดิม")
    page.get_by_label("จำลองเช้า",exact=True).click()
    page.wait_for_function("document.querySelector('[data-stats]')?.dataset.stats.includes('FPS')")
    page.wait_for_timeout(1800)
    check_motion(False)
    page.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        if(type.includes("webgl"))return null;
        return get.call(this,type,...args);
      }""")
    page.goto(url+"?world=3d")
    click("เข้าสวนต่อจากเดิม")
    page.wait_for_url(url,timeout=7000)
    page.get_by_title("กลับหน้าปก").wait_for()
    assert json.loads(save())["todayStats"]["harvestedCount"]==1
    print("OK",errors)
    assert not errors
    browser.close()
