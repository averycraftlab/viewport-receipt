#!/usr/bin/env node
'use strict';
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// Explicit navigation/activation keys only. No browser shortcuts, typing, or auto-focus.
const NAVIGATION_KEYS = new Set(['Tab','Shift+Tab','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End','Enter','Space','Escape']);
const observeFocus=locator=>locator.evaluate(el=>{
  const current=el.ownerDocument.activeElement;
  return {focused:current===el,active:current?(current.id?'#'+current.id:current.tagName.toLowerCase()):'none'};
},undefined,{timeout:200});

async function audit(file, options = {}) {
  const isURL = /^https?:\/\//i.test(file);
  let target;
  if (isURL) {
    target = new URL(file);
    if (!['localhost','127.0.0.1','[::1]'].includes(target.hostname) && !options.allowRemote)
      throw new Error('Remote sites require --allow-remote. Only audit sites you are authorized to access.');
    if (target.username || target.password) throw new Error('URLs with credentials are not supported.');
    target = target.href;
  } else {
    const absolute = path.resolve(file);
    if (!/\.html?$/i.test(absolute)) throw new Error('Choose a local HTML file or authorized URL.');
    await fs.access(absolute);
    target = pathToFileURL(absolute).href;
  }
  if (isURL && options.actions) throw new Error('Explicit action scripts are only supported for offline local HTML fixtures.');
  if (options.actionReview && (!options.actions || !options.screens)) throw new Error('--action-review requires --actions and a screenshot directory.');
  const widths = options.widths || [360, 1280];
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {})
  });
  const report = {target: isURL ? new URL(target).origin + new URL(target).pathname : path.basename(file), browser: browser.version(), viewports: []};
  try {
    for (const width of widths) {
      // Each viewport starts in an independent browser context.
      const context = await browser.newContext({ serviceWorkers: 'block', offline: !isURL });
      await context.routeWebSocket('**/*', ws => ws.close());
      // Review trusted local files only; do not send network requests.
      await context.route('**/*', route => {
        const u = new URL(route.request().url());
        return (['file:', 'data:', 'blob:', 'about:'].includes(u.protocol) ||
        (isURL && u.origin === new URL(target).origin && ['GET','HEAD'].includes(route.request().method()))) ? route.continue() : route.abort();
      });
      const page = await context.newPage();
      await page.setViewportSize({ width, height: 800 });
      await page.goto(target, { waitUntil:'load', timeout:10000 });
      await page.evaluate(() => document.fonts.ready);
      const findings = await page.evaluate(() => {
        const findings = [];
        const visible = el => !!(el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
        const label = el => el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.getAttribute('name') ? '[name="'+el.getAttribute('name')+'"]' : '');
        const add = (code, severity, target, evidence, repair, element) => {
          const r = element?.getBoundingClientRect();
          findings.push({code,severity,target,evidence,repair,...(r?{rect:{x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height}}:{})});
        };
        const root = document.scrollingElement;
        if (root.scrollWidth > innerWidth+1) add('LAYOUT_OVERFLOW','major','document',`scroll width ${root.scrollWidth}px; viewport ${innerWidth}px`,'Review fixed widths and non-wrapping rows; retest without hiding content.',document.body);
        if (!document.documentElement.lang.trim()) add('LANG_MISSING','moderate','html','No document language attribute.','Set lang to the actual content language.');
        const ids = new Map();
        for (const el of document.querySelectorAll('[id]')) {
          if (ids.has(el.id)) add('DUPLICATE_ID','major',label(el),'ID repeats in document.','Use unique IDs, then verify references.',el);
          ids.set(el.id, el);
        }
        for (const el of document.querySelectorAll('img:not([alt])')) if (visible(el)) add('ALT_MISSING','moderate',label(el),'Visible image without an alt attribute.','Write meaningful alternative text, or alt="" for decorative art.',el);
        for (const el of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea')) {
          if (!visible(el)) continue;
          const box = el.getBoundingClientRect();
          if (box.width < 24 || box.height < 24) add('SMALL_TARGET','review',label(el),`${box.width.toFixed(1)} × ${box.height.toFixed(1)} CSS pixels`,'Inspect adjacent spacing and target exceptions; enlarge isolated controls when needed.',el);
          const referenced = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean).some(id => document.getElementById(id)?.textContent.trim());
          const named = !!(el.getAttribute('aria-label')?.trim() || referenced || el.getAttribute('title')?.trim() || el.innerText?.trim() || el.querySelector('img[alt]:not([alt=""])') || el.labels?.length || (el.matches('input[type=button], input[type=submit], input[type=reset]') && el.value));
          if (!named) add('NAME_REVIEW','review',label(el),'No name found by the simple markup/label heuristic.','Inspect the accessibility tree and provide a programmatic name if absent.',el);
        }
        const rgb = value => {
          const match=value.match(/^rgba?\(\s*(\d+(?:\.\d+)?)[, ]+\s*(\d+(?:\.\d+)?)[, ]+\s*(\d+(?:\.\d+)?)(?:[, /]+\s*(\d+(?:\.\d+)?))?\s*\)$/);
          return match ? {channels:match.slice(1,4).map(Number),alpha:match[4]===undefined?1:Number(match[4])}:null;
        };
        const luminance = x => x.map(c => c/255).map(c => c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4).reduce((v,c,i)=>v+c*[.2126,.7152,.0722][i],0);
        for(const el of document.querySelectorAll('body *')) {
          if (!visible(el) || el.children.length || !el.textContent.trim() || el.matches('script,style,svg,title')) continue;
          const style=getComputedStyle(el), box=el.getBoundingClientRect();
          if (style.overflowX==='hidden' || style.overflowY==='hidden' || style.overflowX==='clip' || style.overflowY==='clip') {
            if (el.scrollWidth>el.clientWidth+2 || el.scrollHeight>el.clientHeight+2) add('CLIPPED_TEXT_REVIEW','review',label(el),`Visible text element content ${el.scrollWidth}×${el.scrollHeight} exceeds box ${el.clientWidth}×${el.clientHeight} with clipping enabled.`,'Inspect actual text; remove unintended clipping or provide a way to reveal content.',el);
          }
          const fg=rgb(style.color);
          let bg=null, supported=true;
          for(let node=el; node;node=node.parentElement){
            const cs=getComputedStyle(node);
            if (cs.backgroundImage!=='none'||Number(cs.opacity)!==1||cs.mixBlendMode!=='normal'||cs.filter!=='none') {supported=false;break;}
            const color=rgb(cs.backgroundColor);
            if(!color || (color.alpha!==0&&color.alpha!==1)){supported=false;break;}
            if(!bg && color.alpha===1) bg=color;
          }
          if (!supported || !fg || fg.alpha!==1 || !bg || box.width===0 || box.height===0) continue;
          // Only a solid-background CSS estimate, not pixel-sampled contrast.
          const a=luminance(fg.channels), b=luminance(bg.channels);
          const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
          const threshold=parseFloat(style.fontSize)>=24 || (parseFloat(style.fontSize)>=18.667 && parseInt(style.fontWeight)>=700) ? 3:4.5;
          if (ratio<threshold) add('CONTRAST_REVIEW','review',label(el),`Solid CSS colors estimate ${ratio.toFixed(2)}:1 vs reference ${threshold}:1.`,'Inspect actual rendered background and readability; adjust text or background.',el);
        }
        return findings;
      });
      const entry = {width,height:800,findings};
      if (options.screens) {
        await fs.mkdir(options.screens, {recursive:true});
        const name = `${isURL?'page':path.basename(file, path.extname(file))}-${width}.png`;
        await page.screenshot({path:path.join(options.screens,name), fullPage:true, animations:'disabled'});
        entry.screenshot = name;
        await page.evaluate(findings => {
          const root=document.createElement('div');
          root.id='__viewport_receipt_annotations';
          root.style.cssText='position:absolute;top:0;left:0;pointer-events:none;z-index:2147483647;';
          findings.forEach((f,i)=>{
            if(!f.rect) return;
            const r=f.rect;
            const item=document.createElement('div');
            item.style.cssText=`position:absolute;left:${Math.max(0,r.x)}px;top:${Math.max(0,r.y)}px;width:${Math.max(1,r.w)}px;height:${Math.max(1,r.h)}px;box-sizing:border-box;border:2px solid #d43139;background:#d4313910;`;
            const badge=document.createElement('span');badge.textContent=String(i+1);
            badge.style.cssText='display:block;position:absolute;left:0;top:0;background:#d43139;color:white;font:bold 12px system-ui;padding:1px 4px;border-radius:2px;';
            item.append(badge);root.append(item);
          });
          document.body.append(root);
        },findings);
        const annotated=name.replace('.png','-annotated.png');
        await page.screenshot({path:path.join(options.screens,annotated),fullPage:true,animations:'disabled'});
        await page.evaluate(()=>document.getElementById('__viewport_receipt_annotations').remove());
        entry.annotated=annotated;
      }
      if (options.actions) {
        entry.functional = [];
        const assertion = new Set(['expectText','expectTextExact','expectEnabled','expectDisabled','expectFocused']);
        for (const [index, step] of options.actions.entries()) {
          const result = {action:step.action,selector:step.selector,outcome:'pass'};
          const isAssertion = assertion.has(step.action);
          if (step.action === 'pressKey') result.key = step.value;
          if (options.actionReview && isAssertion) {
            result.expected = step.action === 'expectEnabled' ? 'enabled' : step.action === 'expectDisabled' ? 'disabled' : step.action === 'expectFocused' ? 'focused' : step.value;
          }
          try {
            const locator = page.locator(step.selector);
            if (step.action === 'click') await locator.click({timeout:2000});
            else if (step.action === 'check') await locator.check({timeout:2000});
            else if (step.action === 'fill') await locator.fill(step.value,{timeout:2000});
            else if (step.action === 'pressKey') {
              if (!NAVIGATION_KEYS.has(step.value)) throw new Error('Unsupported navigation key.');
              await locator.waitFor({state:'visible',timeout:2000});
              const focus=await observeFocus(locator);
              if (!focus.focused) {
                if (options.actionReview) {
                  result.expected='focused before dispatch';
                  result.observed='not focused (active: '+focus.active+')';
                }
                throw new Error('Key was not sent: declared target is not focused (active: '+focus.active+').');
              }
              // Do not use locator.press() or focus(): they can focus the selector and hide a failure.
              await page.keyboard.press(step.value);
            } else if (isAssertion) {
              await locator.waitFor({state:'visible',timeout:2000});
              // Focus checks must not scroll or change focus just to obtain a screenshot.
              if (options.actionReview && step.action !== 'expectFocused') await locator.scrollIntoViewIfNeeded({timeout:2000});
              if (step.action === 'expectFocused') {
                // Portaled menus may defer restoration until after an animation or task.
                // Observe only; never focus the target. Wait at most one bounded window.
                const deadline=Date.now()+2000;
                let focus=await observeFocus(locator);
                while(!focus.focused && Date.now()<deadline){
                  await new Promise(resolve=>setTimeout(resolve,25));
                  focus=await observeFocus(locator);
                }
                if (options.actionReview) result.observed=focus.focused?'focused ('+focus.active+')':'not focused (active: '+focus.active+')';
                if (!focus.focused) throw new Error('Expected focus not observed (active: '+focus.active+').');
              } else if (step.action === 'expectText' || step.action === 'expectTextExact') {
                const observed = await locator.innerText({timeout:2000});
                if (options.actionReview) result.observed = observed;
                if (step.action === 'expectText') {
                  if (!observed.includes(step.value)) throw new Error('Expected substring not observed.');
                } else {
                  const normalize = value => value.replace(/\s+/g,' ').trim();
                  if (normalize(observed) !== normalize(step.value)) throw new Error('Expected whole text not observed.');
                }
              } else {
                const observed = (await locator.isDisabled({timeout:2000})) ? 'disabled' : 'enabled';
                const expected = step.action === 'expectDisabled' ? 'disabled' : 'enabled';
                if (options.actionReview) result.observed = observed;
                if (observed !== expected) throw new Error('Expected '+expected+' control, observed '+observed+'.');
              }
            } else throw new Error('Unknown action');
          } catch (error) {
            result.outcome = 'fail';
            result.message = error.message.split('\n')[0];
          }
          // Evidence is optional; capture all assertions, and the first failed action.
          // A failed assertion is not silently converted to a pass when taking its image.
          if (options.actionReview && (isAssertion || result.outcome === 'fail')) {
            const filename = path.basename(file,path.extname(file))+'-'+width+'-step-'+(index+1)+'.png';
            await page.screenshot({path:path.join(options.screens,filename),fullPage:false,animations:'allow'});
            result.screenshot = filename;
          }
          entry.functional.push(result);
          if (result.outcome === 'fail') break;
        }
      }
      report.viewports.push(entry);
      await context.close();
    }
  } finally { await browser.close(); }
  return report;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === 'pdf-proof') return require('./pdf-proof.cjs').main(args.slice(1));
  if (args[0] === 'copy-review') return require('./copy-review.cjs').main(args.slice(1));
  if (args[0] === 'copy-proof') return require('./copy-proof.cjs').main(args.slice(1));
  if (args.length === 1 && (args[0] === '--version' || args[0] === '-v')) {
    console.log(require('./package.json').version);
    return;
  }
  if (!args.length || args.includes('--help') || (args.length === 1 && args[0] === '-h')) {
    console.log('Usage: viewport-receipt <local.html|http://localhost:PORT> [--screens DIR] [--output report.json] [--brief repair.md] [--allow-remote] [--actions trusted-flow.json] [--action-review review.html] [--fail-on-major]\n       viewport-receipt copy-proof contract.json --out DIR\n       viewport-receipt copy-review baseline.json revision.json --out NEW_DIR\n       viewport-receipt pdf-proof contract.json --out NEW_DIR');
    return;
  }
  const [file,...flags] = args;
  const options = {screens:'audit-output'};
  let output='audit-output/report.json', brief='audit-output/repair.md', fail = false;
  while(flags.length) {
    const flag = flags.shift();
    if (flag === '--screens' && flags.length) options.screens = flags.shift();
    else if (flag === '--output' && flags.length) output = flags.shift();
    else if (flag === '--brief' && flags.length) brief = flags.shift();
    else if (flag === '--actions' && flags.length) {
      options.actions = JSON.parse(await fs.readFile(flags.shift(),'utf8'));
      if(!Array.isArray(options.actions)||!options.actions.length||options.actions.length>30||options.actions.some(s=>!s||typeof s.selector!=='string'||!s.selector||!['click','check','fill','expectText','expectTextExact','expectEnabled','expectDisabled','pressKey','expectFocused'].includes(s.action)||(['fill','expectText','expectTextExact'].includes(s.action)&&typeof s.value!=='string')||(s.action==='pressKey'&&!NAVIGATION_KEYS.has(s.value)))) throw new Error('Invalid action script; expected an array of 1–30 explicit steps.');
    }
    else if (flag === '--action-review' && flags.length) options.actionReview = flags.shift();
    else if (flag === '--allow-remote') options.allowRemote=true;
    else if (flag === '--fail-on-major') fail=true;
    else throw new Error('Invalid option: '+flag);
  }
  if (options.actionReview && (!options.actions || new Set([output,brief,options.actionReview].map(f=>path.resolve(f))).size!==3 || !/\.html?$/i.test(options.actionReview))) throw new Error('--action-review needs --actions, an HTML path, and distinct report/brief paths.');
  const report = await audit(file, options);
  const json = JSON.stringify(report,null,2)+'\n';
  if (output) { await fs.mkdir(path.dirname(output),{recursive:true}); await fs.writeFile(output,json); }
  else process.stdout.write(json);
  if (brief) await fs.mkdir(path.dirname(brief),{recursive:true});
  if (brief) await fs.writeFile(brief, [
    '# Viewport Receipt — repair brief',
    '',
    'Keep the accepted design and content intact. Verify each finding before editing. Retest the same viewports after repairs. Behavior is untested unless an explicit offline action script was supplied. This is not accessibility certification.',
    '',
    ...report.viewports.flatMap(v=>[
      `## ${v.width} × ${v.height}`,
      ...(v.annotated ? [`Annotated evidence: ${v.annotated}`] : []),
      ...v.findings.map((f,i)=>`- **${i+1}. ${f.code} (${f.severity})** — ${f.target}: ${f.evidence} Repair: ${f.repair}`),
      ...(v.findings.length ? [] : ['No findings from the implemented checks.']),
      ...(v.functional ? ['### Explicit fixture checks',...v.functional.map(s=>`- ${s.outcome.toUpperCase()}: ${s.action}${s.key ? ' '+s.key : ''} ${s.selector}`)] : ['Behavior not tested.']), ''
    ])
  ].join('\n')+'\n');
  if (options.actionReview) await require('./action-review.cjs').writeActionReview(report,options.actions.length,options.screens,options.actionReview);
  if (output) console.log('Report: '+output+'; repair brief: '+brief+'; screenshots: '+options.screens);
  if (report.viewports.some(v=>v.functional?.some(f=>f.outcome==='fail'))) process.exitCode=1;
  if (fail && report.viewports.some(v => v.findings.some(f=>f.severity==='major'))) process.exitCode=1;
}
module.exports={audit};
if(require.main===module) main().catch(e=>{console.error(e.message); process.exitCode=2;});
