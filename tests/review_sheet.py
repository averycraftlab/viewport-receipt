"""Actual local download and offline reopening of a frozen two-lane review."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import json, os
ROOT=Path(__file__).resolve().parents[1]
title='A & B <img src=x onerror="alert(1)"> 中文'
note_a='Keep A < B & all line breaks.\n'+('Review choice · 中文 / ' * 56)
note_b='Choose B > A; clearer hierarchy.'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for source in ["index.html","art-direction-trials.html"]:
        with TemporaryDirectory() as tmp:
            ctx=browser.new_context(viewport={"width":1440,"height":1050},offline=True,accept_downloads=True)
            requests=[];errors=[]
            ctx.on("request",lambda r: requests.append(r.url))
            app=ctx.new_page();app.on("pageerror",lambda e: errors.append(str(e)))
            app.goto((ROOT/source).as_uri());app.locator("#scenario").select_option("custom")
            app.locator("#custom-title").fill(title);app.locator("#custom-description").fill("One brief: shared by both designs.")
            app.locator("#apply-copy").click();app.locator("#viewport").select_option("390")
            a=app.frame_locator("#frame-a");b=app.frame_locator("#frame-b")
            assert a.locator("h1").inner_text()==title and b.locator("h1").inner_text()==title
            app.locator('[data-hex="accent"]').fill("#663399"); app.locator("#decision").fill(note_a)
            a.locator("[data-filter=talk]").click();a.locator("[data-save]").first.click()
            app.locator("#choose-b").click();app.locator("#decision").fill(note_b)
            assert app.locator("#review-preferred").input_value()==""
            with app.expect_download() as md_b: app.locator("#export-md").click()
            expected_b=Path(md_b.value.path()).read_text(encoding="utf-8")
            app.locator("#review-preferred").select_option("b")
            app.locator("#choose-a").click()  # Editing lane is not the approval decision.
            with app.expect_download() as md_a: app.locator("#export-md").click()
            expected_a=Path(md_a.value.path()).read_text(encoding="utf-8")
            app.locator("#export-review").wait_for(state="visible")
            app.locator("#export-review").click()
            app.locator("#review-download-link").wait_for(state="visible")
            with app.expect_download() as d: app.locator("#review-download-link").click()
            target=Path(tmp)/d.value.suggested_filename;d.value.save_as(target)
            assert target.name=="art-direction-review.html"
            assert app.url==(ROOT/source).as_uri()
            review=ctx.new_page();review.on("pageerror",lambda e: errors.append(str(e)))
            requests.clear();review.goto(target.as_uri())
            assert review.locator(".selected h2").inner_text()=="Grid Current"
            assert review.locator("#rationale-a").text_content()==note_a
            assert review.locator("#rationale-b").text_content()==note_b
            assert json.loads(review.locator("#tokens-a").text_content())["colors"]["primary"]=="#663399"
            assert json.loads(review.locator("#tokens-b").text_content())["colors"]["primary"]!="#663399"
            assert review.get_by_text("Interaction states differ between lanes",exact=False).is_visible()
            assert review.locator("#design-a").text_content()==expected_a
            assert review.locator("#design-b").text_content()==expected_b
            for i in range(2):
                f=review.frame_locator(".holder iframe").nth(i)
                assert f.locator("html").evaluate("e=>e.ownerDocument.defaultView.innerWidth")==390
                assert f.locator("h1").inner_text()==title
                assert f.locator("img").count()==0
                assert f.locator(".intro-copy").inner_text()=="One brief: shared by both designs."
                assert review.locator(".holder iframe").nth(i).get_attribute("sandbox")==""
            assert review.frame_locator(".holder iframe").nth(0).locator(".summary b").inner_text()=="1"
            assert review.frame_locator(".holder iframe").nth(1).locator(".summary b").inner_text()=="0"
            assert review.frame_locator(".holder iframe").nth(0).locator(".item").count()==2
            assert review.frame_locator(".holder iframe").nth(1).locator(".item").count()==4
            assert review.frame_locator(".holder iframe").nth(0).locator(".cta").evaluate("e=>getComputedStyle(e).backgroundColor")=="rgb(102, 51, 153)"
            assert review.locator("html").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            for width in [390,1440]:
                review.set_viewport_size({"width":width,"height":900})
                assert review.locator("html").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
                assert review.frame_locator(".holder iframe").nth(0).locator("html").evaluate("e=>e.ownerDocument.defaultView.innerWidth")==390
            assert not [x for x in requests if x.startswith(("http:","https:"))],requests
            assert not errors,errors
            print("PASS",source,"actual offline review export/reopen, separate notes, token state, fixed widths, filtered/saved state, hostile copy literal, mobile/desktop, no remote requests")
            ctx.close()
    # Generate the actual sample review that ships beside the single-file studio.
    ctx=browser.new_context(viewport={"width":1440,"height":1250},offline=True,accept_downloads=True)
    app=ctx.new_page();app.goto((ROOT/"art-direction-trials.html").as_uri()+"#case=zh390")
    app.frame_locator("#frame-a").locator("h1").wait_for()
    app.locator("#decision").fill("Editorial rhythm and generous spacing. At 390 px, the heading wraps; inspect the next section's vertical entry.")
    app.locator("#choose-b").click();app.locator("#decision").fill("Prefer this compact title for the Chinese phone layout. Keep the complete message together and maintain clear action contrast.")
    app.locator("#review-preferred").select_option("b")
    app.locator("#export-review").click()
    app.locator("#review-download-link").wait_for(state="visible")
    with app.expect_download() as d: app.locator("#review-download-link").click()
    example=ROOT/"art-direction-review-example.html"
    d.value.save_as(example)
    rev=ctx.new_page();rev.goto(example.as_uri())
    assert rev.locator(".selected h2").inner_text()=="Grid Current"
    assert rev.get_by_text("Preferred lane B",exact=False).is_visible()
    for k in range(2): assert rev.frame_locator(".holder iframe").nth(k).locator("h1").inner_text()=="让好想法在这里相遇。"
    if os.environ.get("REVIEW_SCREENSHOT"):
        rev.screenshot(path=os.environ["REVIEW_SCREENSHOT"],full_page=True)
    ctx.close();browser.close()

