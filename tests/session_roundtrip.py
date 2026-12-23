"""Real local JSON download/open: cross-file and cross-browser-context roundtrip."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, TimeoutError
import copy,json,os,hashlib,time
ROOT=Path(__file__).resolve().parents[1]
title='Test <img src=x onerror="alert(1)"> 中文'
note_a='First direction < & 中文\n'+('Keep the hierarchy. ' * 108)
note_b='Second direction: preserve the compact title.'

def save(app,path):
    with app.expect_download() as dl:
        app.locator('#save-trial').click()
    dl.value.save_as(path)
    return json.loads(path.read_text(encoding='utf8'))

def open_file(app,path):
    with app.expect_file_chooser() as picker:
        app.locator('#open-trial').click()
    picker.value.set_files(str(path))

def assert_frames(app,expected_title):
    for k in ['a','b']:
        assert app.frame_locator('#frame-'+k).locator('h1').inner_text()==expected_title

with sync_playwright() as p, TemporaryDirectory() as tmp:
    folder=Path(tmp);downloads=folder/"downloads";downloads.mkdir();classic=os.environ.get('ART_CLASSIC_SCROLLBARS')=='1'
    browser=p.chromium.launch(downloads_path=downloads,executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']+(['--disable-features=OverlayScrollbar'] if classic else []),ignore_default_args=['--hide-scrollbars'] if classic else None)
    for source,target in [('index.html','art-direction-trials.html'),('art-direction-trials.html','index.html')]:
        source_ctx=browser.new_context(viewport={'width':1440,'height':1000},offline=True,accept_downloads=True)
        app=source_ctx.new_page();app.goto((ROOT/source).as_uri())
        app.locator('#scenario').select_option('custom')
        app.locator('#custom-title').fill(title);app.locator('#custom-description').fill('Applied shared description.')
        app.locator('#apply-copy').click();app.locator('#viewport').select_option('390')
        assert_frames(app,title)
        app.locator('[data-hex="accent"]').fill('#663399')
        app.locator('#decision').fill(note_a)
        a=app.frame_locator('#frame-a');b=app.frame_locator('#frame-b')
        a.locator('[data-filter=talk]').click();a.locator('[data-save]').first.click()
        app.locator('#choose-b').click();app.locator('[data-hex="accent"]').fill('#117755')
        app.locator('#decision').fill(note_b)
        b.locator('[data-filter=workshop]').click();b.locator('[data-save]').last.click()
        app.locator('#review-preferred').select_option('b')
        app.locator('#custom-title').fill('Unapplied draft must not appear')
        session=folder/'saved.json';original=save(app,session)
        assert original['format']=='art-direction-trials' and original['version']==1
        assert original['custom']['title']==title and original['priorPreference']=='b'
        assert original['lanes']['a']['note']==note_a and original['lanes']['b']['note']==note_b
        assert original['lanes']['a']['saved']==[0] and original['lanes']['b']['saved']==[3]
        source_ctx.close() # closed entirely; recipient has a clean new browser context

        ctx=browser.new_context(viewport={'width':1440,'height':1000},offline=True,accept_downloads=True)
        app=ctx.new_page();errors=[];requests=[]
        app.on('pageerror',lambda e:errors.append(str(e)));ctx.on('request',lambda r:requests.append(r.url))
        app.goto((ROOT/target).as_uri())
        app.locator('#decision').fill('Current unsaved work')
        before=save(app,folder/'before.json')
        open_file(app,session);app.locator('#restore-trial').wait_for()
        assert app.locator('#decision').input_value()=='Current unsaved work'
        app.locator('#cancel-trial').click()
        assert save(app,folder/'cancel.json')==before
        # Validate every lane before mutation. Bad values, version, oversized input.
        invalid=[]
        for k,val in [('version',99),('viewport',999),('priorPreference','c')]:
            v=copy.deepcopy(original);v[k]=val;invalid.append(v)
        v=copy.deepcopy(original);v['lanes']['b']['tokens']['accent']='url(https://example.test)';invalid.append(v)
        v=copy.deepcopy(original);v['lanes']['b']['saved']=[3,3];invalid.append(v)
        v=copy.deepcopy(original);v['lanes']['b']['preset']='unknown';invalid.append(v)
        for index,bad in enumerate(invalid):
            badfile=folder/f'bad{index}.json';badfile.write_text(json.dumps(bad))
            open_file(app,badfile);app.get_by_text('Current trial kept.',exact=False).wait_for()
            assert app.locator('#restore-trial').is_hidden()
            assert save(app,folder/'after-bad.json')==before
        oversize=folder/'oversize.json';oversize.write_text(' '*(1024*1024+1))
        open_file(app,oversize);app.get_by_text('Current trial kept.',exact=False).wait_for()
        assert save(app,folder/'after-large.json')==before
        open_file(app,session);app.locator('#restore-trial').wait_for()
        app.locator('#restore-trial').click();assert_frames(app,title)
        assert app.locator('#viewport').input_value()=='390'
        assert app.locator('#scenario').input_value()=='custom'
        assert app.locator('#review-preferred').input_value()==''
        assert "prior preference: lane B" in app.locator('#preference-status').inner_text()
        assert app.locator('#decision').input_value()==note_b
        assert app.locator('#custom-title').input_value()==title
        for k in ['a','b']:
            f=app.frame_locator('#frame-'+k)
            assert f.locator('img').count()==0
            assert f.locator('.summary b').inner_text()=='1'
            assert f.locator('.item').count()==2
            assert f.locator('html').evaluate('e=>e.ownerDocument.defaultView.innerWidth')==390
        assert app.frame_locator('#frame-a').locator('.cta').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(102, 51, 153)'
        assert app.frame_locator('#frame-b').locator('.cta').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(17, 119, 85)'
        restored=save(app,folder/'restored.json')
        expected=copy.deepcopy(original);expected['priorPreference']=''
        assert restored==expected
        # Restored trial is editable, not a static report. Explicit reconfirmation.
        app.locator('#review-preferred').select_option('b')
        def diagnostics():
            return app.evaluate("""()=>({status:document.querySelector('#review-status').textContent,disabled:document.querySelector('#export-review').disabled,frame:[...document.querySelectorAll('iframe')].map(f=>{const d=f.contentDocument;return {width:f.style.width,inner:d.defaultView.innerWidth,client:d.documentElement.clientWidth,scroll:d.documentElement.scrollWidth,clientHeight:d.documentElement.clientHeight,scrollHeight:d.documentElement.scrollHeight,title:d.querySelector('h1').textContent,style:d.body.dataset.style,vars:d.documentElement.getAttribute('style')}})})""")
        state=diagnostics()
        print(source,target,'before export',json.dumps(state,ensure_ascii=False),flush=True)
        if classic:
            assert any(f['client']<f['inner'] for f in state['frame']),state
        assert all(f['inner']==390 for f in state['frame']),state
        app.locator('#export-review').click()
        app.locator('#review-download-link').wait_for(state='visible')
        link=app.locator('#review-download-link')
        def prepared():
            try:
                actual=link.evaluate("async e=>({filename:e.download,content:await (await fetch(e.href)).text()})")
                return {'filename':actual['filename'],'chars':len(actual['content']),'sha256':hashlib.sha256(actual['content'].encode()).hexdigest(),'browser':browser.version,'valid': 'Grid Current' in actual['content'] and 'source content width' in actual['content']}
            except Exception as e:
                return {'error':str(e),'browser':browser.version}
        a_events=[];b_events=[];pw_events=[]
        page_session=ctx.new_cdp_session(app);global_session=browser.new_browser_cdp_session()
        for event in ['Page.downloadWillBegin','Page.downloadProgress']:
            page_session.on(event,lambda payload,event=event:a_events.append([event,payload]))
        for event in ['Browser.downloadWillBegin','Browser.downloadProgress']:
            global_session.on(event,lambda payload,event=event:b_events.append([event,payload]))
        app.on('download',lambda d:pw_events.append(d.suggested_filename))
        page_session.send('Page.enable')
        def files():
            return {str(f.relative_to(downloads)):(f.stat().st_size, hashlib.sha256(f.read_bytes()).hexdigest()) for f in downloads.rglob('*') if f.is_file()}
        prior=files()
        try:
            with app.expect_download(timeout=10000) as dl: app.locator('#review-download-link').click()
        except TimeoutError:
            after=files();delta={k:v for k,v in after.items() if prior.get(k)!=v}
            print('DOWNLOAD FAILED',json.dumps({'state':diagnostics(),'errors':errors,'pageEvents':a_events,'browserEvents':b_events,'playwrightEvents':pw_events,'diskDelta':delta,'prepared':prepared()},ensure_ascii=False),flush=True)
            raise
        review=folder/'review.html';dl.value.save_as(review)
        after=files();delta={k:v for k,v in after.items() if prior.get(k)!=v}
        file_sha=hashlib.sha256(review.read_bytes()).hexdigest()
        artifact=prepared()
        assert artifact.get('valid') and file_sha==artifact['sha256'],(file_sha,artifact)
        print('ACTUAL_DOWNLOAD',json.dumps({'source':source,'target':target,'classic':classic,'pageEvents':a_events,'browserEvents':b_events,'playwrightEvents':pw_events,'diskDelta':delta,'savedSha':file_sha,'prepared':artifact},ensure_ascii=False),flush=True)
        page_session.detach();global_session.detach()
        reader=ctx.new_page();reader.goto(review.as_uri())
        assert reader.locator('.selected h2').inner_text()=='Grid Current'
        for f in state['frame']:
            assert 'source content width '+str(f['client'])+' CSS px' in reader.locator('.comparison').inner_text()
        assert reader.locator('#rationale-a').text_content()==note_a
        assert reader.locator('#rationale-b').text_content()==note_b
        reader.close()
        app.locator('#choose-a').click();app.locator('[data-hex="accent"]').fill('#225566')
        assert app.locator('#review-download-link').is_hidden()
        assert app.locator('#review-preferred').input_value()==''
        for width in [390,1440]:
            app.set_viewport_size({'width':width,'height':1000})
            assert app.locator('html').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert not errors,errors
        assert not [x for x in requests if x.startswith(('http:','https:'))],requests
        ctx.close()
        print('PASS',source,'→',target,'fresh context: restored applied content, both independent editable tokens/notes/states; invalid/cancel intact, prior preference reopened, reconfirmation verified')
    browser.close()
