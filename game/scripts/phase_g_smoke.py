"""Run from game/ after npm run build with Chrome and Python Playwright."""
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
    page.locator("canvas").wait_for()
    print(page.evaluate("""() => {
      const gl=document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }"""))
    # Sample only water, away from ears, falling petals, HUD and feedback.
    def check_water(moving):
        clips = [dict(x=858, y=130, width=55, height=46),
                 dict(x=802, y=222, width=48, height=25)]
        before = [page.screenshot(clip=rect) for rect in clips]
        page.wait_for_timeout(360)
        for rect, frame in zip(clips, before):
            assert (page.screenshot(clip=rect) != frame) == moving, (rect, moving)
        print("Cascade and stream motion", moving, "OK")
    key="luna-garden-save-v3"
    def save():
        return page.evaluate("k=>localStorage.getItem(k)",key)
    original=save()
    for name,w,h in [("desktop",1440,900),("mobile",390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        for light,label in [("day","เช้า"),("night","ค่ำ")]:
            page.get_by_label("จำลอง"+label,exact=True).click()
            page.wait_for_timeout(4500)
            capture("G-"+name+"-"+light)
            if name=="desktop" and light=="day":
                check_water(True)
            print(name,light,page.locator("[data-stats]").get_attribute("data-stats"))
        page.get_by_label("จำลองฝน",exact=True).click()
        page.wait_for_timeout(250)
        assert save()==original
    # Hit the visible plant extending above its soil tile, not the row behind it.
    page.locator('[data-plot="6"] span').click()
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
    page.wait_for_timeout(2500)
    check_water(False)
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
