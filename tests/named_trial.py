"""Check the allowlisted, initial-load trial on source and single-file builds."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os
import yaml

ROOT=Path(__file__).resolve().parents[1]
handler=partial(SimpleHTTPRequestHandler,directory=str(ROOT))
server=ThreadingHTTPServer(("127.0.0.1",0),handler)
Thread(target=server.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{server.server_port}"
headline="让好想法在这里相遇。"

def check_entry(browser, base, target, size, offline):
    context=browser.new_context(viewport=size,accept_downloads=True,offline=offline)
    errors=[]; requests=[]
    context.on("request",lambda req: requests.append(req.url))
    context.route("**/*",lambda route: route.continue_() if route.request.url.startswith(origin+"/") or route.request.url.startswith("file:") else route.abort())
    try:
        for fragment,scenario,width in [("#case=zh390","zh",390),("", "standard",640),("#case=unknown&title=untrusted-demo","standard",640)]:
            page=context.new_page()
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.goto(base+target+fragment)
            assert page.locator("#scenario").input_value()==scenario
            assert page.locator("#viewport").input_value()==str(width)
            assert page.locator("#preset-a").input_value()=="0"
            assert page.locator("#preset-b").input_value()=="1"
            for lane in "ab":
                iframe=page.frame_locator("#frame-"+lane)
                iframe.locator("h1").wait_for()
                assert iframe.locator("html").evaluate("e=>e.ownerDocument.defaultView.innerWidth")==width
                assert iframe.locator("html").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
                assert iframe.locator("h1").inner_text()==(headline if scenario=="zh" else "Good ideas meet here.")
                assert iframe.locator("html").get_attribute("lang")==("zh-CN" if scenario=="zh" else "en")
                assert page.locator("#lane-"+lane+" .result").inner_text()=="No horizontal overflow"
            assert page.locator("html").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            if scenario=="zh":
                requests.clear()
                a=page.frame_locator("#frame-a"); b=page.frame_locator("#frame-b")
                before=b.locator(".cta").evaluate("e=>getComputedStyle(e).backgroundColor")
                page.locator('[data-hex="accent"]').fill("#663399")
                assert a.locator(".cta").evaluate("e=>getComputedStyle(e).backgroundColor")=="rgb(102, 51, 153)"
                assert b.locator(".cta").evaluate("e=>getComputedStyle(e).backgroundColor")==before
                page.locator("#decision").fill("Keep the Chinese headline readable.")
                with page.expect_download() as info: page.locator("#export-md").click()
                doc=Path(info.value.path()).read_text(encoding="utf-8")
                token_tree=yaml.safe_load(doc.split("---",2)[1])
                assert token_tree["name"]=="Paper Trail"
                assert token_tree["colors"]["primary"]=="#663399"
                assert "Keep the Chinese headline readable" in doc
                assert page.url.endswith("#case=zh390")
                assert not [url for url in requests if url.startswith(("http:","https:"))],requests
            page.close()
        assert not errors,errors
    finally: context.close()
    print("PASS",target,size["width"],"offline" if offline else "loopback HTTP","named/default/unknown entries, two real widths, independent token edit, actual DESIGN.md download, no post-load HTTP requests")

try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
        for size in [{"width":1440,"height":1000},{"width":390,"height":844}]:
            for target in ["index.html","art-direction-trials.html"]:
                check_entry(browser,origin+"/",target,size,False)
                check_entry(browser,ROOT.as_uri()+"/",target,size,True)
        browser.close()
finally:
    server.shutdown()
    server.server_close()
