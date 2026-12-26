"""Run from game/ after npm run build. Add --screenshots to refresh UI4 after images."""
import functools
import http.server
import sys
import threading
from playwright.sync_api import sync_playwright

SIZES = [(390, 844), (844, 390), (1024, 768), (1366, 768)]


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def inspect(page, label):
    for width, height in SIZES:
        page.set_viewport_size(dict(width=width, height=height))
        page.wait_for_timeout(700)  # Let the 3D camera settle after resize.
        problems = page.evaluate("""() => {
            const issues = [];
            if (document.documentElement.scrollWidth > innerWidth) issues.push('page overflow');
            for (const el of document.querySelectorAll('body *')) {
                const style = getComputedStyle(el);
                const rect = el.getBoundingClientRect();
                if (!rect.width || !rect.height || style.visibility === 'hidden') continue;
                if (el.matches('button,[role=button],summary') && (rect.width < 44 || rect.height < 44))
                    issues.push('small target ' + el.outerHTML.slice(0,100));
                if (parseFloat(style.fontSize) < 12 && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
                    issues.push('tiny text ' + el.textContent.slice(0,40));
                if (/^[a-z]/i.test(el.getAttribute('aria-label') || ''))
                    issues.push('English label ' + el.getAttribute('aria-label'));
            }
            return issues;
        }""")
        assert not problems, (width, label, problems)
        if label == 'story':
            rect = page.get_by_text('ถัดไป', exact=True).bounding_box()
            assert (rect['width'], rect['height']) == (108, 48), rect
        if '--screenshots' in sys.argv and label != 'book':
            page.screenshot(path=f'../docs/Phase Reports/UI4-{width}-{label}-after.jpg', quality=88)
        if label == 'garden':
            page.locator('[data-plot][data-coach=true]').click(trial=True, timeout=3000)
            page.mouse.move(0, 0)
        print(width, label, 'OK', flush=True)


def check_return_and_motion(page):
    page.reload()
    page.get_by_text('เข้าสวนต่อจากเดิม', exact=True).click()
    page.locator('[data-plot][data-coach=true]').click()
    page.wait_for_function("JSON.parse(localStorage.getItem('luna-garden-save-v3')).todayStats.harvestedCount > 0")
    page.emulate_media(reduced_motion='no-preference')
    reduced = page.locator('html.reduce-motion')
    reduced.wait_for(state='detached')
    page.get_by_role('button', name='วิธีเล่นและตั้งค่า').click()
    switch = page.get_by_role('switch', name='ลดการเคลื่อนไหว')
    switch.check()
    reduced.wait_for()
    page.reload()
    page.get_by_text('เข้าสวนต่อจากเดิม', exact=True).click()
    reduced.wait_for()
    page.get_by_role('button', name='ของขวัญประจำวัน').click()
    page.get_by_text('ยินดีต้อนรับกลับ · ทำสวนต่อเนื่อง 1 วัน', exact=True).wait_for()
    page.get_by_text('สะสมวันมาเยือน · แสตมป์ 1 ดวง', exact=True).wait_for()
    page.get_by_role('button', name='ปิดของขวัญ').click()
    page.get_by_role('button', name='วิธีเล่นและตั้งค่า').click()
    assert switch.is_checked()
    switch.uncheck()
    reduced.wait_for(state='detached')
    page.emulate_media(reduced_motion='reduce')
    reduced.wait_for()
    print('Return reward, motion switch, reload and system preference OK')


def run(browser, url):
    page = browser.new_page(reduced_motion='reduce', viewport=dict(width=390, height=844), has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(error))
    page.goto(url, wait_until='domcontentloaded')
    page.get_by_text('เริ่มปลูกผักเลย').click()
    page.locator('#farmer-name').fill('มะลิ')
    page.locator('.vista canvas').first.wait_for()
    inspect(page, 'closet')
    page.get_by_text('เข้าสวน', exact=True).click()
    page.locator('.story-stage canvas[data-engine]').wait_for()
    page.get_by_text('ถัดไป', exact=True).click()
    inspect(page, 'story')
    page.get_by_text('ข้ามฉาก', exact=True).click()
    page.locator('.coach').wait_for()
    page.wait_for_timeout(1200)
    inspect(page, 'garden')
    page.get_by_role('button', name='สมุดชาวบ้าน', exact=True).click()
    page.get_by_text('สมุดความทรงจำ · 1 ตรา', exact=True).click()
    inspect(page, 'book')
    page.locator('.memory-list button').first.click()
    page.get_by_text('ถัดไป', exact=True).click()
    page.get_by_text('ข้ามและกลับสมุด', exact=True).click()
    page.locator('.memory-book').wait_for()
    print('Replay skip OK', flush=True)
    check_return_and_motion(page)
    assert not errors, errors


if __name__ == '__main__':
    handler = functools.partial(Quiet, directory='dist')
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            chrome = pw.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader'])
            run(chrome, f'http://127.0.0.1:{server.server_port}')
            chrome.close()
        finally:
            server.shutdown()
