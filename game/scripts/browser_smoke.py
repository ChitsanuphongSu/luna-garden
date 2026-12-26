"""Isolated Chrome smoke for npm test. Exit 77 only for missing browser prerequisites."""
import json
import sys

try:
    from playwright.sync_api import Error, sync_playwright
except ModuleNotFoundError:
    print('Python Playwright unavailable')
    sys.exit(77)


def check(browser, url, fixture):
    context = browser.new_context(reduced_motion='reduce')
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

    def passes(code):
        return page.evaluate('''code => {
            const send = type => document.body.dispatchEvent(
                new KeyboardEvent(type, {code, bubbles:true, cancelable:true}));
            const allowed = send('keydown');
            send('keyup');
            return allowed;
        }''', code)

    assert not passes('ArrowUp')
    page.get_by_role('button', name='ปรับแสงและอากาศ').click()
    page.locator('[data-keyboard-overlay]').wait_for()
    for code in ['ArrowUp', 'KeyW', 'KeyE']:
        assert passes(code), code
    page.get_by_text('จำลองเฉพาะภาพและเสียง · ปิดแถบ ×').click()
    assert not passes('KeyW')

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
