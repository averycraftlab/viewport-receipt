"""Run from anywhere: python tests/browser_check.py. Requires Chromium and Python Playwright & PyYAML."""
import json, os
from html import unescape
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
import yaml
ROOT=Path(__file__).resolve().parents[1]
def frame(page, lane): return page.frame_locator('#frame-'+lane)
def loaded(page, lane): frame(page,lane).locator('h1').wait_for()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':1440,'height':1120},accept_downloads=True,offline=True)
    page=context.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto((ROOT/'index.html').as_uri())
    loaded(page,'a');loaded(page,'b')
    assert frame(page,'a').locator('h1').inner_text()==frame(page,'b').locator('h1').inner_text()
    assert frame(page,'a').locator('h1').evaluate("e=>getComputedStyle(e).fontFamily")!=frame(page,'b').locator('h1').evaluate("e=>getComputedStyle(e).fontFamily")
    page.screenshot(path=str(ROOT/'docs/studio-full.png'),full_page=True)
    page.screenshot(path=str(ROOT/'docs/studio.png'),full_page=False)
    page.select_option('#scenario','long')
    for lane in 'ab': frame(page,lane).locator('h1').get_by_text('A weekend',exact=False).count()
    page.wait_for_timeout(100)
    assert frame(page,'a').locator('h1').inner_text()==frame(page,'b').locator('h1').inner_text()
    assert 'unexpectedly' in frame(page,'a').locator('h1').inner_text()
    page.select_option('#viewport','390')
    page.wait_for_timeout(120)
    for lane in 'ab':
        assert frame(page,lane).locator('html').evaluate("e=>e.ownerDocument.defaultView.innerWidth")==390
        assert frame(page,lane).locator('html').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    page.screenshot(path=str(ROOT/'docs/stress.png'),full_page=False)
    page.select_option('#scenario','zh');page.wait_for_timeout(150)
    assert '好想法' in frame(page,'a').locator('h1').inner_text()
    assert frame(page,'a').locator('h1').inner_text()==frame(page,'b').locator('h1').inner_text()
    assert frame(page,'a').locator('html').get_attribute('lang')=='zh-CN'
    page.screenshot(path=str(ROOT/'docs/chinese.png'),full_page=False)
    page.select_option('#scenario','custom');page.locator('#custom-title').fill('One very precise headline for both directions');page.locator('#apply-copy').click();page.wait_for_timeout(120)
    assert frame(page,'a').locator('h1').inner_text()==frame(page,'b').locator('h1').inner_text()=='One very precise headline for both directions'
    page.select_option('#scenario','empty');page.wait_for_timeout(100)
    assert frame(page,'a').get_by_text('No sessions match.').is_visible()
    assert frame(page,'b').locator('.item').count()==0
    page.select_option('#scenario','standard');page.wait_for_timeout(100)
    a=frame(page,'a');b=frame(page,'b')
    a.get_by_role('button',name='Talks').click()
    assert a.locator('.item').count()==2 and b.locator('.item').count()==4
    a.locator('[data-save="0"]').click()
    assert a.locator('[data-save="0"]').get_attribute('aria-pressed')=='true' and a.locator('.summary b').inner_text()=='1'
    a.get_by_role('button',name='All',exact=True).click()
    assert a.locator('[data-save="0"]').get_attribute('aria-pressed')=='true'
    a.locator('[data-save="0"]').click()
    assert a.locator('.summary b').inner_text()=='0'
    initial=b.locator('body').evaluate('e=>getComputedStyle(e).backgroundColor')
    page.locator('[data-hex="bg"]').fill('#FAEEDD')
    assert a.locator('body').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(250, 238, 221)'
    assert initial==b.locator('body').evaluate('e=>getComputedStyle(e).backgroundColor')
    page.locator('#tab-source').click();t=json.loads(page.locator('#source-json').input_value());assert t['bg']=='#FAEEDD'
    t['accent']='#663399';t['radius']=18
    page.locator('#source-json').fill(json.dumps(t));page.locator('#apply-json').click()
    assert a.locator('.cta').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(102, 51, 153)'
    assert a.locator('.cta').evaluate('e=>getComputedStyle(e).borderRadius')=='18px'
    page.locator('#source-json').fill('{"extra":true}');page.locator('#apply-json').click()
    assert 'exactly' in page.locator('#source-error').inner_text()
    assert a.locator('.cta').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(102, 51, 153)'
    page.locator('#tab-controls').click()
    assert page.locator('[data-hex="accent"]').input_value()=='#663399'
    assert page.locator('[data-field="radius"]').input_value()=='18'
    page.locator('#decision').fill('Keep the expressive primary color.')
    with page.expect_download() as info: page.locator('#export-md').click()
    doc=Path(info.value.path()).read_text()
    assert doc.startswith('---\n') and 'Keep the expressive primary color.' in unescape(doc)
    tokens=yaml.safe_load(doc.split('---',2)[1])
    assert tokens['colors']['primary']=='#663399' and tokens['rounded']['md']=='18px'
    with page.expect_download() as info: page.locator('#export-json').click()
    exported=Path(info.value.path()).read_text();assert json.loads(exported)==tokens
    page.locator('#tab-source').click();page.locator('#source-json').fill(exported);page.locator('#apply-json').click();page.wait_for_timeout(120)
    assert a.locator('.cta').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(102, 51, 153)'
    with page.expect_download() as info: page.locator('#export-css').click()
    assert '--accent: #663399;' in Path(info.value.path()).read_text()
    page.locator('#reset').click()
    assert a.locator('body').evaluate('e=>getComputedStyle(e).backgroundColor')!='rgb(250, 238, 221)'
    # Capture real exports for every preset and test dimensions with every content scenario.
    for i in range(6):
        page.select_option('#preset-a',str(i));page.wait_for_timeout(80)
        for width in ['390','640','1024']:
            page.select_option('#viewport',width)
            for scenario in ['standard','long','zh','empty']:
                page.select_option('#scenario',scenario);page.wait_for_timeout(70)
                # Browser viewport is real CSS px, not a screenshot or container width.
                assert a.locator('html').evaluate('e=>e.ownerDocument.defaultView.innerWidth')==int(width),(i,width,scenario)
                assert a.locator('html').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(i,width,scenario)
        with page.expect_download() as info: page.locator('#export-md').click()
        doc=Path(info.value.path()).read_text();slug=['paper-trail','grid-current','pebble','form-yard','field-notes','stackline'][i]
        folder=ROOT/'examples'/slug;folder.mkdir(parents=True,exist_ok=True)
        (folder/'DESIGN.md').write_text(doc)
        (folder/'tokens.json').write_text(json.dumps(yaml.safe_load(doc.split('---',2)[1]),indent=2,ensure_ascii=False)+'\n')
    page.set_viewport_size({'width':390,'height':844});page.select_option('#viewport','390');page.select_option('#scenario','standard');page.wait_for_timeout(200)
    assert page.locator('html').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    page.screenshot(path=str(ROOT/'docs/mobile.png'),full_page=True)
    assert not errors,errors
    print('PASS: offline file:// app, 72 preset×viewport×content cases, independent lanes, filter & save, two-way token controls, invalid JSON rejection, exact YAML/JSON parity, CSS export, custom shared copy and export/import round trip, mobile shell, no page errors.')
    browser.close()
