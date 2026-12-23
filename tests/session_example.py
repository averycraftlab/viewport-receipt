"""Generate a fictional portable trial through the actual download control."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1440,'height':1050},offline=True,accept_downloads=True)
    page=ctx.new_page();page.goto((ROOT/'art-direction-trials.html').as_uri()+'#case=zh390')
    page.frame_locator('#frame-a').locator('h1').wait_for()
    page.locator('#decision').fill('Editorial rhythm, but the Chinese headline wraps at this width.')
    page.locator('#choose-b').click()
    page.locator('#decision').fill('Keep the complete phrase together in this captured browser; verify again when opening on another device.')
    page.locator('#review-preferred').select_option('b')
    with page.expect_download() as dl: page.locator('#save-trial').click()
    sample=ROOT/'art-direction-trial-example.json';dl.value.save_as(sample)
    data=json.loads(sample.read_text());assert data['priorPreference']=='b' and data['scenario']=='zh' and data['viewport']==390
    page.close()
    app=ctx.new_page();app.goto((ROOT/'art-direction-trials.html').as_uri())
    with app.expect_file_chooser() as picker: app.locator('#open-trial').click()
    picker.value.set_files(str(sample))
    app.locator('#restore-trial').click()
    assert app.frame_locator('#frame-a').locator('h1').inner_text()=='让好想法在这里相遇。'
    assert app.frame_locator('#frame-b').locator('h1').inner_text()=='让好想法在这里相遇。'
    assert app.locator('#review-preferred').input_value()==''
    if os.environ.get('TRIAL_SCREENSHOT'): app.screenshot(path=os.environ['TRIAL_SCREENSHOT'])
    print('PASS actual example download and restore; preference open, former B shown only as history')
    ctx.close();b.close()
