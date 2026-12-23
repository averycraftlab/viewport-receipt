"""Verify a preferred direction stays bound to the actual reviewed comparison."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]

def export(app,ctx,path):
    app.locator("#export-review").click()
    app.locator("#review-download-link").wait_for(state="visible")
    with app.expect_download() as d: app.locator("#review-download-link").click()
    d.value.save_as(path)
    r=ctx.new_page();r.goto(path.as_uri());return r

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for source in ["index.html","art-direction-trials.html"]:
        with TemporaryDirectory() as tmp:
            folder=Path(tmp);ctx=browser.new_context(viewport={"width":1440,"height":1000},offline=True,accept_downloads=True)
            app=ctx.new_page();errors=[];requests=[];app.on("pageerror",lambda e: errors.append(str(e)));ctx.on("request",lambda req: requests.append(req.url))
            app.goto((ROOT/source).as_uri()+"#case=zh390")
            app.frame_locator("#frame-a").locator("h1").wait_for();app.frame_locator("#frame-b").locator("h1").wait_for()
            preferred=app.locator("#review-preferred")
            app.locator("#decision").fill("Original A working note.")
            app.locator("#choose-b").click();app.locator("#decision").fill("B worked at 390 中文.")
            preferred.select_option("b")
            first=export(app,ctx,folder/"first.html")
            assert first.locator(".selected h2").inner_text()=="Grid Current"
            assert first.frame_locator(".holder iframe").nth(0).locator("h1").inner_text()=="让好想法在这里相遇。"
            first.close()
            app.locator("#choose-a").click()
            assert preferred.input_value()=="b"
            assert app.locator("#review-download-link").is_visible()  # active lane change is not an export change
            color=app.locator('[data-hex="accent"]').input_value()
            app.locator('[data-hex="accent"]').fill(color)
            assert preferred.input_value()=="b"
            assert app.locator("#review-download-link").is_visible()  # unchanged token
            app.locator("#viewport").select_option("640")
            assert preferred.input_value()=="" and "Comparison changed" in app.locator("#preference-status").inner_text()
            assert app.locator("#review-download-link").is_hidden()
            app.locator("#scenario").select_option("long")
            second=export(app,ctx,folder/"changed.html")
            assert second.locator(".selected").count()==0 and "Decision open — comparison changed" in second.locator(".case").inner_text()
            assert second.frame_locator(".holder iframe").nth(0).locator("h1").inner_text().startswith("A weekend")
            assert second.locator("#rationale-a").text_content()=="Original A working note."
            assert second.locator("#rationale-b").text_content()=="B worked at 390 中文."
            second.close()
            old=ctx.new_page();old.goto((folder/"first.html").as_uri())
            assert old.locator(".selected h2").inner_text()=="Grid Current" and old.frame_locator(".holder iframe").nth(0).locator("h1").inner_text()=="让好想法在这里相遇。"
            old.close()
            app.locator("#scenario").select_option("custom");preferred.select_option("a")
            app.locator("#custom-title").fill("New applied title")
            assert preferred.input_value()=="a"  # draft text isn't an applied change
            app.locator("#apply-copy").click();assert preferred.input_value()==""
            preferred.select_option("b")
            app.locator('[data-hex="accent"]').fill("#663399");assert preferred.input_value()==""
            preferred.select_option("b");app.locator("#reset").click();assert preferred.input_value()==""
            preferred.select_option("b");app.frame_locator("#frame-a").locator("[data-filter=talk]").click();assert preferred.input_value()==""
            preferred.select_option("b");app.frame_locator("#frame-a").locator("[data-save]").first.click();assert preferred.input_value()==""
            preferred.select_option("b");app.locator("#preset-a").select_option("2");assert preferred.input_value()==""
            assert app.locator("#decision").input_value()=="Original A working note."
            preferred.select_option("b")
            final=export(app,ctx,folder/"confirmed.html")
            assert final.locator(".selected").count()==1 and final.locator(".selected h2").inner_text()=="Grid Current"
            assert final.frame_locator(".holder iframe").nth(0).locator("h1").inner_text()=="New applied title"
            assert final.locator("#rationale-b").text_content()=="B worked at 390 中文."
            app.locator("#decision").fill("Changed working note.")
            assert app.locator("#review-download-link").is_hidden() and preferred.input_value()=="b"
            app.locator("#export-review").click();assert app.locator("#review-download-link").is_visible()
            preferred.select_option("a");assert app.locator("#review-download-link").is_hidden()
            assert not errors
            assert not [u for u in requests if u.startswith(("http:","https:"))]
            ctx.close()
            print("PASS",source,"old export preserved; actual width, content, tokens, reset, filter, saved & preset changes reopen preference; editing lane/draft/no-op preserve; reconfirmation produces one badge")
    browser.close()
