"""Isolated Chrome smoke for npm test. Exit 77 only for missing browser prerequisites."""
import json
import sys

try:
    from playwright.sync_api import Error, sync_playwright
except ModuleNotFoundError:
    print('Python Playwright unavailable')
    sys.exit(77)


def check(browser, url, fixture):
    context = browser.new_context(reduced_motion='reduce', has_touch=True)
    errors = []
    context.on('weberror', lambda error: errors.append(error.error))
    page = context.new_page()
    page.set_default_timeout(15000)
    key = 'luna-garden-save-v3'
    page.add_init_script(f'''if (!localStorage.getItem('{key}')) {{
        localStorage.setItem('{key}', {json.dumps(fixture)});
        localStorage.setItem('{key}-damaged', '{{broken');
    }}''')
    page.goto(url)
    page.locator('summary').first.click()
    with page.expect_download() as download:
        page.get_by_role('button', name='ดาวน์โหลดสำเนาเซฟที่เสียหาย').click()
    assert download.value.path().read_text(encoding='utf-8') == '{broken'
    page.get_by_text('เข้าสวนต่อจากเดิม', exact=True).click()
    page.locator('[data-stick]').wait_for(state='attached')
    page.locator('canvas[data-engine]').first.wait_for(state='attached')

    def check_ground():
        ground = page.locator('[data-ground]')
        label = page.locator('.walk-distance')
        ground.wait_for()
        x, y = ground.evaluate('''el => {
            for (let x=innerWidth*.84;x>innerWidth*.6;x-=12)
                for (let y=innerHeight*.55;y>innerHeight*.38;y-=12)
                    if(document.elementFromPoint(x,y)===el)return [x,y];
        }''')
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x-36, y)
        page.mouse.move(x, y)
        page.mouse.up()
        page.wait_for_timeout(150)
        assert label.is_hidden()
        page.touchscreen.tap(x, y)
        label.wait_for()
        initial = label.inner_text()
        assert initial.endswith(' ม.')
        page.wait_for_function("t=>document.querySelector('.walk-distance').textContent!==t", arg=initial)
        page.keyboard.press('w')
        label.wait_for(state='hidden')
        page.mouse.click(x, y)
        label.wait_for()
        page.locator('[data-stick]').tap()
        label.wait_for(state='hidden')

    check_ground()

    def passes(code):
        return page.evaluate('''code => {
            const send = type => document.body.dispatchEvent(
                new KeyboardEvent(type, {code, bubbles:true, cancelable:true}));
            const allowed = send('keydown');
            send('keyup');
            return allowed;
        }''', code)

    assert page.get_by_role('group', name='จำลองแสงและอากาศ').count() == 0
    assert not passes('ArrowUp')
    page.get_by_role('button', name='ปรับแสงและอากาศ').click()
    page.locator('[data-keyboard-overlay]').wait_for()
    for code in ['ArrowUp', 'KeyW', 'KeyE']:
        assert passes(code), code
    page.get_by_text('จำลองเฉพาะภาพและเสียง · ปิดแถบ ×').click()
    assert not passes('KeyW')

    # Keep the actual canvas (and context) across the garden/plaza boundary.
    canvas = page.locator('canvas[data-engine]').first.element_handle()
    page.get_by_role('button', name='สมุดชาวบ้าน').click()
    contrast = page.locator('.memory-entry').first.evaluate(r'''el => {
        const style = getComputedStyle(el);
        function luminance(rgb) {
            const [r,g,b] = rgb.match(/\d+/g).map(n => n / 255)
                .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
            return .2126*r + .7152*g + .0722*b;
        }
        const a = luminance(style.color), b = luminance(style.backgroundColor);
        return (Math.max(a,b) + .05) / (Math.min(a,b) + .05);
    }''')
    assert contrast >= 4.5, contrast
    page.get_by_role('button', name='ปิดหน้าต่างหมู่บ้าน').click()
    page.get_by_role('button', name='แผนที่หมู่บ้าน').click()
    page.get_by_role('button', name='ลานน้ำพุ').first.click()
    page.locator('[data-town=plaza]').wait_for()
    check_ground()
    assert canvas.evaluate("el => el.isConnected && !el.getContext('webgl2').isContextLost()")
    page.get_by_role('button', name='แผนที่หมู่บ้าน').click()
    page.get_by_role('button', name='ไปทันที · สวนผัก').click()
    page.locator('[data-actor=mochi]').wait_for()
    assert canvas.evaluate("el => el.isConnected && !el.getContext('webgl2').isContextLost()")

    other = context.new_page()
    other.goto(url)
    other.get_by_text('เปิดสวนหลายแท็บ', exact=False).wait_for()
    page.get_by_text('เปิดสวนหลายแท็บ', exact=False).wait_for()
    other.evaluate('''key => {
        const s = JSON.parse(localStorage.getItem(key));
        localStorage.setItem(key, JSON.stringify({...s, coins: 555}));
    }''', key)
    page.get_by_text('เซฟเปลี่ยนจากแท็บอื่น', exact=False).first.wait_for()
    page.get_by_role('button', name='ของขวัญประจำวัน').click()
    page.get_by_text('ยังไม่ได้บันทึก', exact=False).wait_for()
    assert other.evaluate('key => JSON.parse(localStorage.getItem(key)).coins', key) == 555
    assert not errors, errors
    context.close()
    print('Garden smoke passed')


with sync_playwright() as pw:
    try:
        chrome = pw.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader'])
    except Error as error:
        if 'not found' not in str(error) and 'doesn’t exist' not in str(error) and "doesn't exist" not in str(error):
            raise
        print('Chrome unavailable')
        sys.exit(77)
    try:
        check(chrome, sys.argv[1], sys.stdin.buffer.read().decode('utf-8'))
    finally:
        chrome.close()
