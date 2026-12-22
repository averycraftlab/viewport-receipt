"""Regression: designer rationale must survive as literal text, not Markdown structure.

Run against the project and optionally the shipped standalone HTML:
  CHROMIUM_PATH=/path/to/chromium \
  MARKDOWN_RENDERER_PATH=/path/to/micromark/index.js \
  DESIGN_MD_LINTER=/path/to/design.md \
  python tests/rationale_export.py --standalone ./art-direction-trials.html

Requires Python Playwright, PyYAML, Node, installed micromark and the official
@google/design.md CLI. These are test-only dependencies; app stays offline.
"""
from pathlib import Path
from html.parser import HTMLParser
from tempfile import TemporaryDirectory
import argparse,json,os,subprocess
from playwright.sync_api import sync_playwright
import yaml

ROOT=Path(__file__).resolve().parents[1]

class LiteralParagraph(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tags=[]
        self.text=[]
    def handle_starttag(self,tag,attrs):
        self.tags.append(('start',tag,attrs))
    def handle_endtag(self,tag):
        self.tags.append(('end',tag))
    def handle_data(self,data):
        self.text.append(data)

def safe_render(md):
    # Parse in a deliberately permissive renderer: a regression must not turn
    # user-supplied HTML into tags even when raw HTML is allowed by a consumer.
    code='''import {pathToFileURL} from "node:url";
    const {micromark}=await import(pathToFileURL(process.argv[1]).href);
    let s=""; for await(const c of process.stdin)s+=c;
    process.stdout.write(micromark(s,{allowDangerousHtml:true}));'''
    renderer=Path(os.environ['MARKDOWN_RENDERER_PATH']).resolve()
    return subprocess.check_output(['node','--input-type=module','-e',code,str(renderer)],input=md,text=True)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--source',type=Path,default=ROOT/'index.html')
    ap.add_argument('--standalone',type=Path,required=True)
    args=ap.parse_args()
    note=('  保留 <360px 布局 > 720 & fidelity。 English & 中文。\n'
          '## 冒充章节\n---\n[unsafe](javascript:alert(1))\n'
          '<img src=x onerror="window.__rationaleExecuted=true">\n<script>window.__rationaleExecuted=true</script>\n'
          '**bold** _emphasis_ `code` ``` \\ plain https://example.invalid/a?b=c\n'
          'Literal entity &lt; and &amp;. emoji 🙂; tab\tend.\n'
          + '长设计说明。continued. '*100 + '最后一句。  ')
    assert len(note)>500
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
        for idx,path in enumerate([args.source,args.standalone]):
            context=browser.new_context(offline=True,accept_downloads=True)
            page=context.new_page()
            errors=[];page.on('pageerror',lambda err: errors.append(str(err)))
            page.goto(path.resolve().as_uri())
            page.frame_locator('#frame-a').locator('h1').wait_for()
            page.frame_locator('#frame-b').locator('h1').wait_for()
            page.locator('#decision').fill(note)
            assert page.locator('#decision').input_value()==note
            with page.expect_download() as d: page.locator('#export-md').click()
            out=Path(d.value.path()).read_text(encoding='utf-8')
            assert d.value.suggested_filename=='DESIGN.md'
            assert out.startswith('---\n') and yaml.safe_load(out.split('---',2)[1])['colors']['primary']=='#A3442E'
            rationale=[line for line in out.splitlines() if line.startswith('Designer decision: ')]
            assert len(rationale)==1
            assert '&lt;360px' in rationale[0] and '&gt;' in rationale[0] and '&amp;' in rationale[0]
            assert '最后一句。' in rationale[0]
            assert '<img' not in rationale[0] and '<script>' not in rationale[0]
            # Full literal rendering checked in a separate Markdown engine.
            rendered=safe_render(rationale[0])
            parser=LiteralParagraph(); parser.feed(rendered)
            assert parser.tags==[('start','p',[]),('end','p')],parser.tags
            assert ''.join(parser.text).removesuffix('\n')=='Designer decision: '+note
            # Confirm actual browser textContent (including original newlines and
            # Unicode) and that the hostile sample did not create executable DOM.
            verify_page=context.new_page()
            verify_page.set_content(rendered)
            assert verify_page.locator('p').text_content()=='Designer decision: '+note
            assert verify_page.locator('script,img,a,h1,h2,hr,strong,em,code').count()==0
            assert verify_page.evaluate('window.__rationaleExecuted === undefined')
            verify_page.close()
            output=Path(temp)/f'DESIGN-{idx}.md';output.write_text(out)
            result=subprocess.check_output([os.environ['DESIGN_MD_LINTER'],'lint',str(output),'--format','json'],text=True)
            summary=json.loads(result)['summary'];assert summary['errors']==0 and summary['warnings']==0,summary
            # Lane rationale belongs to its original lane; selecting another
            # lane must not migrate or overwrite the note.
            b_note="B only: 保留 > 交互 & <390px."
            page.locator('#choose-b').click()
            assert page.locator('#decision').input_value()==''
            page.locator('#decision').fill(b_note)
            with page.expect_download() as b_dl: page.locator('#export-md').click()
            b_out=Path(b_dl.value.path()).read_text(encoding='utf-8')
            b_line=[l for l in b_out.splitlines() if l.startswith('Designer decision: ')]
            assert len(b_line)==1 and '最后一句。' not in b_out
            parser_b=LiteralParagraph();parser_b.feed(safe_render(b_line[0]))
            assert ''.join(parser_b.text).removesuffix('\n')=='Designer decision: '+b_note
            page.locator('#choose-a').click()
            assert page.locator('#decision').input_value()==note
            with page.expect_download() as a_dl: page.locator('#export-md').click()
            assert Path(a_dl.value.path()).read_text(encoding='utf-8')==out
            assert not errors,errors
            print(f'PASS {path.name}: {len(note)} characters, fully preserved literal Markdown/DOM semantics, no injected nodes, independent A/B notes, official lint {summary}')
            context.close()
        browser.close()
if __name__=='__main__':main()
