'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL,fileURLToPath}=require('node:url');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validText=x=>typeof x==='string'&&x.trim().length>0&&x.length<=300;
function validate(c){
 if(!c||c.version!==1||!validText(c.title)||!Array.isArray(c.artifacts)||!c.artifacts.length||c.artifacts.length>12)throw Error('Expected version 1, title and 1–12 artifacts.');
 const used=new Set();
 for(const a of c.artifacts){
  if(!a||!validText(a.label)||used.has(a.label)||!validText(a.file)||!/^.+\.html?$/i.test(a.file)||path.isAbsolute(a.file)||a.file.split(/[\\/]/).includes('..')||![a.width,a.height].every(n=>Number.isInteger(n)&&n>=240&&n<=2400)||!Array.isArray(a.rules)||!a.rules.length||a.rules.length>30)throw Error('Invalid artifact: unique label, relative .html file, fixed 240–2400 px dimensions and 1–30 rules required.');
  used.add(a.label);
  const ids=new Set();
  for(const r of a.rules){
   if(!r||!validText(r.id)||ids.has(r.id)||!validText(r.selector)||!validText(r.expected)||(r.match!==undefined&&!['contains','exact'].includes(r.match))||r.stale!==undefined&&(!Array.isArray(r.stale)||r.stale.some(s=>!validText(s))))throw Error('Invalid copy rule: id, unique selector target, expected phrase, optional match (contains or exact) and stale phrases.');
   ids.add(r.id);
  }
 }
}
function inspect(rules){
 const norm=s=>s.replace(/\s+/g,' ').trim();
 const verdict=(r,status,reason,observed='',rect=null)=>({id:r.id,selector:r.selector,expected:r.expected,match:r.match||'contains',stale:r.stale||[],status,reason,observed,rect});
 const simpleRect=r=>({x:r.x,y:r.y,w:r.width,h:r.height});
 return rules.map(r=>{
  let matches;
  try{matches=[...document.querySelectorAll(r.selector)]}catch{return verdict(r,'review','Invalid selector.')}
  if(matches.length!==1)return verdict(r,matches.length?'review':'missing',matches.length?'Selector is ambiguous.':'Target not found.');
  const el=matches[0],box=el.getBoundingClientRect(),rect=simpleRect(box);
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  let chars=[],n;while(n=walker.nextNode()){if(n.parentElement?.closest('script,style,template,noscript'))continue;for(let i=0;i<n.length;i++)chars.push({n,i,c:n.data[i]});}
  // Build normalized text with exact source-index mapping across inline spans.
  const compact=[];for(const ch of chars){const c=/\s/.test(ch.c)?' ':ch.c;if(c===' '&&(!compact.length||compact.at(-1).c===' '))continue;compact.push({...ch,c})}
  while(compact.at(-1)?.c===' ')compact.pop();
  const observed=compact.map(x=>x.c).join(''),want=norm(r.expected);
  const stale=(r.stale||[]).find(x=>observed.includes(norm(x)));
  if(stale)return verdict(r,'stale','Superseded phrase is still present: '+stale,observed,rect);
  if(r.match==='exact'&&observed!==want)return verdict(r,'mismatch','Whole target must equal the expected text after whitespace normalization.',observed,rect);
  const start=observed.indexOf(want);
  if(start<0)return verdict(r,'missing','Expected phrase not found in this target.',observed,rect);
  if(observed.indexOf(want,start+want.length)>=0)return verdict(r,'review','Expected phrase occurs multiple times in this target.',observed,rect);
  const selected=compact.slice(start,start+want.length);
  const runs=[];
  for(const ch of selected){
   const last=runs.at(-1);
   if(last&&last.n===ch.n&&last.end===ch.i)last.end++;
   else runs.push({n:ch.n,start:ch.i,end:ch.i+1});
  }
  let uncertain=false;
  for(const run of runs){
   if(!run.n.data.slice(run.start,run.end).trim())continue;
   const range=document.createRange();range.setStart(run.n,run.start);range.setEnd(run.n,run.end);
   let clips={left:0,top:0,right:innerWidth,bottom:innerHeight};
   for(let p=run.n.parentElement;p;p=p.parentElement){
    const s=getComputedStyle(p),b=p.getBoundingClientRect();
    if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||Number(s.opacity)===0||s.contentVisibility==='hidden'||s.color==='rgba(0, 0, 0, 0)'||s.webkitTextFillColor==='rgba(0, 0, 0, 0)')return verdict(r,'hidden','Expected phrase exists, but a text/ancestor style hides it.',observed,rect);
    if(s.clipPath!=='none'||s.maskImage!=='none'||s.filter!=='none'||s.transform!=='none'||s.textOverflow==='ellipsis'||Number(s.opacity)<1)uncertain=true;
    if(['hidden','clip','scroll','auto'].includes(s.overflowX)){clips.left=Math.max(clips.left,b.left+p.clientLeft);clips.right=Math.min(clips.right,b.left+p.clientLeft+p.clientWidth)}
    if(['hidden','clip','scroll','auto'].includes(s.overflowY)){clips.top=Math.max(clips.top,b.top+p.clientTop);clips.bottom=Math.min(clips.bottom,b.top+p.clientTop+p.clientHeight)}
   }
   const boxes=[...range.getClientRects()].filter(b=>b.width>0&&b.height>0);
   if(!boxes.length)return verdict(r,'hidden','Expected phrase has no rendered text range.',observed,rect);
   if(boxes.some(b=>b.left<clips.left-1||b.top<clips.top-1||b.right>clips.right+1||b.bottom>clips.bottom+1))return verdict(r,'clipped','Expected text range crosses the fixed frame or an overflow clipping boundary.',observed,rect);
  }
  return verdict(r,uncertain?'review':'pass',uncertain?'Phrase found, but complex CSS requires visual review.':'Expected phrase found within measured initial-frame text geometry.',observed,rect);
 });
}
function render(report){
 const status=s=>esc(s==='pass'?'PASS':s.toUpperCase());
 const totals=report.artifacts.flatMap(a=>a.results);
 const counts={pass:totals.filter(x=>x.status==='pass').length,attention:totals.filter(x=>x.status!=='pass').length};
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Copy Proof · ${esc(report.title)}</title><style>
 :root{font:15px/1.55 system-ui,sans-serif;color:#1d2624;background:#e8ebe6}*{box-sizing:border-box}body{margin:0}main{max-width:1320px;margin:auto;padding:40px 28px 64px}header{border-bottom:1px solid #a6b3aa;padding:0 0 26px;display:flex;align-items:flex-end;justify-content:space-between;gap:24px;flex-wrap:wrap}.eyebrow{font-size:11px;font-weight:800;letter-spacing:.17em;color:#447060}h1{font-size:clamp(36px,5vw,65px);line-height:1;letter-spacing:-.06em;margin:12px 0}h2{font-size:21px;line-height:1.2;letter-spacing:-.03em;margin:0}p{margin:8px 0 0;color:#52605a}.counts{display:flex;gap:12px}.count{min-width:116px;background:#fcfdfb;border:1px solid #bec9bf;border-radius:10px;padding:14px}.count strong{display:block;font-size:30px;line-height:1}.count small{color:#52605a;font-weight:700}.bad strong{color:#a03f23}.artifacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,370px),1fr));gap:20px;margin-top:25px}.artifact{background:#fcfdfb;border:1px solid #bcc9bf;border-radius:12px;overflow:hidden}.title{padding:20px 20px 16px;display:flex;justify-content:space-between;gap:8px;align-items:baseline}.dimension{font:12px ui-monospace,monospace;color:#52605a;white-space:nowrap}.frame{margin:0 14px;background:#dfe6e0;padding:13px;border:1px solid #d5ded7;border-radius:6px;position:relative}.shot{position:relative}.frame img{width:100%;height:auto;display:block;box-shadow:0 2px 6px #1e35272e}.marker{position:absolute;background:#ff773731;outline:2px solid #e65a2e;border-radius:2px;pointer-events:none}.marker b{position:absolute;top:-8px;left:-8px;font:700 10px/18px system-ui;color:white;background:#b83c19;width:18px;height:18px;border-radius:50%;text-align:center}.observed{color:#a03f23!important;font-weight:600}.rules{padding:12px 20px 20px}.rule{border-bottom:1px solid #dfe5df;padding:12px 0;display:grid;grid-template-columns:94px 1fr;gap:10px;align-items:start}.rule:last-child{border:0}.badge{display:inline-block;background:#e0eddf;color:#215c37;font-size:10px;font-weight:800;letter-spacing:.07em;padding:3px 6px;border-radius:4px;width:fit-content}.badge:not(.pass){background:#fbe2d6;color:#923b20}.rule strong{font-size:13px}.rule small{display:block;color:#52605a;font-size:12px;overflow-wrap:anywhere}.expected{font:12px ui-monospace,monospace;color:#243c30;overflow-wrap:anywhere}.notes{margin-top:24px;font-size:12px;border-top:1px solid #bcc9bf;padding-top:16px}@media(max-width:500px){main{padding:24px 13px 40px}.title{padding:15px}.rules{padding:7px 14px 17px}.frame{margin:0 8px}}</style>
 <main><header><div><div class="eyebrow">VIEWPORT RECEIPT / COPY PROOF</div><h1>${esc(report.title)}</h1><p>Approved copy across fixed, rendered design frames.</p></div><div class="counts"><div class="count"><strong>${counts.pass}</strong><small>Measured pass</small></div><div class="count bad"><strong>${counts.attention}</strong><small>Needs attention</small></div></div></header><div class="artifacts">${report.artifacts.map(a=>`<section class="artifact"><div class="title"><h2>${esc(a.label)}</h2><span class="dimension">${a.width} × ${a.height}</span></div><div class="frame"><div class="shot"><img alt="Screenshot of ${esc(a.label)}" src="data:image/png;base64,${a.png}">${a.results.map((r,i)=>{if(r.status==='pass'||!r.rect||r.rect.w<=0||r.rect.h<=0)return '';const q=r.rect;return `<span class="marker" aria-hidden="true" style="left:${Math.max(0,q.x)/a.width*100}%;top:${Math.max(0,q.y)/a.height*100}%;width:${Math.max(0,Math.min(q.x+q.w,a.width)-Math.max(q.x,0))/a.width*100}%;height:${Math.max(0,Math.min(q.y+q.h,a.height)-Math.max(q.y,0))/a.height*100}%"><b>${i+1}</b></span>`}).join('')}</div></div><div class="rules">${a.results.map((r,i)=>`<div class="rule"><span class="badge ${esc(r.status)}">${status(r.status)}</span><div><strong>${i+1}. ${esc(r.id)}</strong><br><span class="expected">${esc(r.expected)}</span><small>Match: ${esc(r.match==='exact'?'whole target':'contains phrase')}</small><small>${esc(r.reason)}</small>${['stale','mismatch'].includes(r.status) ? `<small class="observed">Observed: ${esc(r.observed)}</small>` : ''}</div></div>`).join('')}</div></section>`).join('')}</div><div class="notes">Scoped checks: trusted static local HTML, explicit unique selectors, normalized phrase or whole-target matching, stale text in the target and initial-frame text geometry. No claims about OCR, artwork text, contrast, occlusion, semantic truth or complex rendering. Scripts and network disabled during capture. A pass requires human visual review before release.</div></main></html>`;
}
async function run(contractPath,out,contract){
 const c=contract??JSON.parse(await fs.readFile(contractPath,'utf8'));validate(c);
 const root=path.dirname(path.resolve(contractPath));
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const report={version:1,title:c.title,artifacts:[]};
 try{
 for(const a of c.artifacts){
  const file=await fs.realpath(path.join(root,a.file));
  if(!file.startsWith((await fs.realpath(root))+path.sep))throw Error('Artifact escapes contract directory.');
  const ctx=await browser.newContext({viewport:{width:a.width,height:a.height},deviceScaleFactor:1,javaScriptEnabled:false,offline:true,serviceWorkers:'block'});
  await ctx.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.protocol==='data:'||u.protocol==='about:')return route.continue();
   if(u.protocol==='file:'){
    try{const f=fileURLToPath(u);if(path.resolve(f).startsWith(root+path.sep))return route.continue()}catch{}
   }
   return route.abort();
  });
  try{const page=await ctx.newPage();await page.goto(pathToFileURL(file).href,{waitUntil:'load',timeout:10000});await page.evaluate(()=>document.fonts.ready);
  const results=await page.evaluate(inspect,a.rules);
  const png=await page.screenshot({animations:'disabled'});
  report.artifacts.push({label:a.label,width:a.width,height:a.height,results,png:png.toString('base64')});
  }finally{await ctx.close()}
 }
 }finally{await browser.close()}
 await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,'copy-proof.html'),render(report));
 await fs.writeFile(path.join(out,'copy-proof.json'),JSON.stringify({...report,artifacts:report.artifacts.map(({png,...a})=>a)},null,2)+'\n');
 return report;
}
async function main(args){const [contract,flag,out]=args;if(!contract||flag!=='--out'||!out||args.length!==3)throw Error('Usage: viewport-receipt copy-proof contract.json --out DIR');const r=await run(contract,out);console.log('Copy proof: '+path.join(out,'copy-proof.html'));if(r.artifacts.some(a=>a.results.some(x=>x.status!=='pass')))process.exitCode=1;}
module.exports={run,main,validate};
