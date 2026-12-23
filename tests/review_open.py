"""Prepared review opens independently of downloading, including when downloads are denied."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
NOTE_A='A <literal> & 中文\nKeep hierarchy.'
NOTE_B='B: retain compact title.'
with sync_playwright() as p:
    for classic in [False,True]:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']+(['--disable-features=OverlayScrollbar'] if classic else []),ignore_default_args=['--hide-scrollbars'] if classic else None)
        for source in ['index.html','art-direction-trials.html']:
            ctx=browser.new_context(viewport={'width':1440,'height':1000},offline=True,accept_downloads=False)
            app=ctx.new_page(); errors=[]; requests=[]; downloads=[]
            ctx.on('request',lambda req:requests.append(req.url))
            app.on('pageerror',lambda e:errors.append(str(e)));app.on('download',lambda d:downloads.append(d.suggested_filename))
            app.goto((ROOT/source).as_uri()+'#case=zh390')
            view=app.locator('#review-open-link');download=app.locator('#review-download-link')
            assert view.is_hidden() and download.is_hidden()
            app.locator('#decision').fill(NOTE_A)
            app.locator('#choose-b').click();app.locator('#decision').fill(NOTE_B)
            app.locator('#review-preferred').select_option('b')
            app.locator('#export-review').click();view.wait_for(state='visible')
            assert view.get_attribute('href')==download.get_attribute('href') and view.get_attribute('href').startswith('blob:')
            assert view.get_attribute('target')=='_blank' and 'noopener' in view.get_attribute('rel')
            with ctx.expect_page() as created:view.click()
            review=created.value;review.on('pageerror',lambda e:errors.append(str(e)))
            assert review.locator('.selected h2').inner_text()=='Grid Current'
            assert review.locator('#rationale-a').text_content()==NOTE_A
            assert review.locator('#rationale-b').text_content()==NOTE_B
            assert review.frame_locator('.holder iframe').nth(0).locator('h1').inner_text()=='让好想法在这里相遇。'
            assert review.evaluate('window.opener===null')
            assert not downloads
            # Merely switching active pane does not change the sheet.
            app.locator('#choose-a').click();assert view.is_visible() and download.is_visible()
            app.locator('#decision').fill('Updated A');assert view.is_hidden() and download.is_hidden()
            assert view.get_attribute('href') is None and download.get_attribute('href') is None
            assert review.locator('#rationale-a').text_content()==NOTE_A
            # The opened older sheet remains a frozen snapshot.
            app.locator('#export-review').click();view.wait_for(state='visible')
            with ctx.expect_page() as created:view.click()
            new=created.value;assert new.locator('#rationale-a').text_content()=='Updated A'
            assert new.locator('#rationale-b').text_content()==NOTE_B
            assert review.locator('#rationale-a').text_content()==NOTE_A
            app.locator('#viewport').select_option('640');assert view.is_hidden() and download.is_hidden()
            assert view.get_attribute('href') is None and download.get_attribute('href') is None
            assert not downloads and not errors and not [x for x in requests if x.startswith(('http:','https:'))],(downloads,errors,requests)
            if source=='art-direction-trials.html' and not classic:
                review.screenshot(path=str(ROOT/'docs/review-open-preview.png'))
                app.locator('#export-review').click();view.wait_for(state='visible');download.scroll_into_view_if_needed();app.screenshot(path=str(ROOT/'docs/review-open-controls.png'))
            app.set_viewport_size({'width':390,'height':900})
            assert app.locator('html').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            new.set_viewport_size({'width':390,'height':900})
            assert new.locator('html').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            ctx.close();print('PASS',source,'classic',classic,'downloads disabled: real separate report tab, same prepared Blob, no opener/network, stale links cleared, original snapshot retained',flush=True)
        browser.close()
