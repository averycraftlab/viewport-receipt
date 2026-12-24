'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {createHash}=require('node:crypto');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const exec=promisify(execFile);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>s.replace(/[^\S\n\r\f]+/gu,' ').trim();
const line=x=>typeof x==='string'&&x.length<=300&&!/[\r\n\f]/.test(x)&&norm(x).length>0;
const sha=b=>createHash('sha256').update(b).digest('hex');
const scope='Exact extracted text lines from specified physical PDF pages; whitespace normalized. Each PDF uses its declared extraction mode (layout or content-stream), never an automatic fallback. Page preview is for human inspection. Not OCR, visual text validation, font/bleed/prepress certification, or proof of semantic correctness.';
const count=(xs,s)=>xs.filter(x=>x===norm(s)).length;
async function command(bin,args){
 try{return (await exec(bin,args,{timeout:30000,maxBuffer:8*1024*1024,encoding:'utf8',env:{...process.env,LC_ALL:'C'}})).stdout}
 catch(e){if(e.code==='ENOENT')throw Error('Missing Poppler command '+bin+'. Install Poppler (pdfinfo, pdftotext, pdftoppm).');throw Error(bin+' failed for the PDF; check that it opens without a password and is supported.');}
}
function validate(c){
 if(!c||c.version!==1||!line(c.title)||!Array.isArray(c.artifacts)||!c.artifacts.length||c.artifacts.length>6)throw Error('Expected version 1, title, and 1–6 PDF artifacts.');
 let labels=new Set(),total=0;
 for(const a of c.artifacts){
  if(!a||!line(a.label)||labels.has(a.label)||!line(a.file)||!/\.pdf$/i.test(a.file)||path.isAbsolute(a.file)||a.file.split(/[\\/]/).includes('..')||!Number.isInteger(a.pageCount)||a.pageCount<1||a.pageCount>100||a.extractionMode!==undefined&&!['layout','content-stream'].includes(a.extractionMode)||!Array.isArray(a.rules)||!a.rules.length||a.rules.length>40)throw Error('Invalid artifact: unique label, relative PDF path, expected pageCount (1–100), optional extractionMode (layout or content-stream), 1–40 rules.');
  labels.add(a.label);let ids=new Set(),pages=new Set();
  for(const r of a.rules){
   if(!r||!line(r.id)||ids.has(r.id)||!Number.isInteger(r.page)||r.page<1||r.page>a.pageCount||!line(r.expected)||r.count!==undefined&&(!Number.isInteger(r.count)||r.count<1||r.count>20)||r.stale!==undefined&&(!Array.isArray(r.stale)||r.stale.length>10||r.stale.some(s=>!line(s)||norm(s)===norm(r.expected))))throw Error('Invalid rule: unique id, physical page number, expected single line, optional count (1–20) and exact stale lines.');
   ids.add(r.id);pages.add(r.page);
  }
  total+=pages.size;
 }
 if(total>12)throw Error('Limit: 12 distinct checked pages across artifacts.');
}
function inspect(text,rules){
 const lines=text.split(/\r\n|[\n\r\f]/).map(norm).filter(Boolean);
 return rules.map(r=>{
  const found=count(lines,r.expected),wanted=r.count??1,stale=(r.stale||[]).filter(s=>count(lines,s)>0);
  let status='pass',reason='Expected exact extracted line count matches.';
  if(!lines.length){status='review';reason='No extractable text on this page; manual review or OCR required.'}
  else if(stale.length){status='stale';reason='Superseded exact line still extracted.'}
  else if(found===0){status='missing';reason='No exact extracted line found; check page, text mapping, and line breaks.'}
  else if(found!==wanted){status='count-mismatch';reason='Exact extracted line count differs.'}
  return {id:r.id,page:r.page,expected:r.expected,expectedCount:wanted,observedCount:found,staleFound:stale,status,reason};
 });
}
async function run(contract,out){
 const absolute=path.resolve(contract),root=await fs.realpath(path.dirname(absolute));
 const c=JSON.parse(await fs.readFile(absolute,'utf8'));validate(c);
 const report={version:1,title:c.title,scope,artifacts:[]};
 const scratch=await fs.mkdtemp(path.join(os.tmpdir(),'pdf-proof-'));
 try{
 for(const [i,a] of c.artifacts.entries()){
  const file=await fs.realpath(path.resolve(root,a.file));
  if(!file.startsWith(root+path.sep))throw Error('PDF path leaves the manifest directory.');
  const st=await fs.stat(file);if(!st.isFile()||st.size>50*1024*1024)throw Error('Expected a regular PDF up to 50 MiB.');
  const bytes=await fs.readFile(file);if(bytes.length>50*1024*1024||!bytes.subarray(0,5).equals(Buffer.from('%PDF-')))throw Error('Expected a PDF file up to 50 MiB.');
  const snap=path.join(scratch,i+'.pdf');await fs.writeFile(snap,bytes);
  const meta=await command('pdfinfo',[snap]);const pages=Number(meta.match(/^Pages:\s+(\d+)\s*$/m)?.[1]);
  if(!Number.isSafeInteger(pages)||pages<1)throw Error('Unsupported or unknown physical page count.');
  const extractionMode=a.extractionMode??'layout';
  const artifact={label:a.label,file:a.file,extractionMode,sha256:sha(bytes),expectedPageCount:a.pageCount,actualPageCount:pages,pageCountStatus:pages===a.pageCount?'pass':'mismatch',pages:[]};
  for(const n of [...new Set(a.rules.map(r=>r.page))].sort((x,y)=>x-y)){
   const rules=a.rules.filter(r=>r.page===n);const entry={page:n,results:[]};
   if(pages>100){
    artifact.pageInspectionStatus='skipped-page-limit';
    entry.results=rules.map(r=>({id:r.id,page:n,expected:r.expected,expectedCount:r.count??1,observedCount:null,staleFound:[],status:'not-checked',reason:'Only physical page count was checked: actual PDF exceeds the 100-page inspection limit.'}));
   }else if(n>pages){entry.results=rules.map(r=>({id:r.id,page:n,expected:r.expected,expectedCount:r.count??1,observedCount:null,staleFound:[],status:'missing-page',reason:'Physical page does not exist.'}));}
   else{
    const p=String(n);
    const txt=await command('pdftotext',['-f',p,'-l',p,extractionMode==='content-stream'?'-raw':'-layout','-enc','UTF-8',snap,'-']);
    entry.results=inspect(txt,rules);
    entry.extractedText=txt.replace(/\f/g,'').trim();
    const prefix=path.join(scratch,`preview-${i}-${n}`);
    await command('pdftoppm',['-f',p,'-l',p,'-scale-to','1100','-singlefile','-png',snap,prefix]);
    entry.png=(await fs.readFile(prefix+'.png')).toString('base64');
   }
   artifact.pages.push(entry);
  }
  report.artifacts.push(artifact);
 }
 const rules=report.artifacts.flatMap(a=>a.pages.flatMap(p=>p.results));
 report.counts={passed:rules.filter(r=>r.status==='pass').length,attention:rules.filter(r=>r.status!=='pass').length,pageCountMismatches:report.artifacts.filter(a=>a.pageCountStatus!=='pass').length};
 report.verdict=report.counts.attention||report.counts.pageCountMismatches?'ATTENTION':'EXTRACTED TEXT MATCHES';
 await fs.mkdir(out); // Never overwrite an earlier receipt.
 await fs.writeFile(path.join(out,'pdf-proof.html'),render(report));
 const json={...report,artifacts:report.artifacts.map(a=>({...a,pages:a.pages.map(({png,...p})=>p)}))};
 await fs.writeFile(path.join(out,'pdf-proof.json'),JSON.stringify(json,null,2)+'\n');
 return report;
 }finally{await fs.rm(scratch,{recursive:true,force:true})}
}
function render(r){
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PDF Proof · ${esc(r.title)}</title><style>
 :root{font:15px/1.5 system-ui,sans-serif;background:#eef0ea;color:#1b2621}*{box-sizing:border-box}body{margin:0}main{max-width:1120px;margin:auto;padding:42px 24px 64px}header{border-bottom:1px solid #a4b2a4;padding:0 0 22px}.eyebrow{font:700 11px ui-monospace,monospace;letter-spacing:.15em;color:#39684f}.verdict{display:inline-block;padding:5px 9px;font-size:11px;letter-spacing:.09em;font-weight:800;background:#fff;border:1px solid #9db39e;border-radius:4px}h1{font-size:clamp(34px,6vw,66px);line-height:1;letter-spacing:-.06em;margin:16px 0}h2{font-size:24px;letter-spacing:-.035em;margin:0}h3{font-size:12px;text-transform:uppercase;letter-spacing:.1em;margin:0 0 12px;color:#52675a}p{color:#52645a;margin:7px 0}.metrics{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0}.metric{background:#fff;border:1px solid #c4d0c4;border-radius:8px;padding:12px 18px;min-width:130px}.metric strong{font-size:30px;display:block;line-height:1}.metric small{font-size:12px;color:#536156}.attention{color:#a34726}.file{margin-top:26px;background:#fff;border:1px solid #b9c8bc;border-radius:10px;overflow:hidden}.filehead{padding:20px;border-bottom:1px solid #d7dfd7}.hash{font:11px ui-monospace,monospace;overflow-wrap:anywhere;color:#52645a}.page{border-bottom:1px solid #d7dfd7;display:grid;grid-template-columns:minmax(200px,35%) minmax(0,1fr);gap:24px;padding:20px}.page:last-child{border:0}.preview{background:#e7ebe6;border:1px solid #cbd6cc;padding:12px;align-self:start}.preview img{width:100%;height:auto;display:block;box-shadow:0 2px 7px #294c3330}.rule{border-bottom:1px solid #dce4dc;padding:12px 0;overflow-wrap:anywhere}.rule:first-of-type{padding-top:0}.rule:last-of-type{border:0}.pill{font:800 10px ui-monospace,monospace;letter-spacing:.07em;color:#24663c;background:#e2efe0;padding:3px 6px;border-radius:3px}.pill.bad{color:#923e20;background:#fbe6dc}.rule strong{font-size:14px;margin-left:8px}.expected{font:14px ui-monospace,monospace;margin:8px 0;color:#233d2b;white-space:pre-wrap}.rule small{color:#53645a;display:block}details{margin-top:16px;color:#52645a;font-size:12px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f1f3ef;padding:10px;border-radius:5px}footer{border-top:1px solid #a4b2a4;margin-top:25px;padding-top:16px;font-size:12px;color:#53645a}@media(max-width:600px){main{padding:24px 12px}.page{grid-template-columns:1fr;padding:14px}.preview{max-width:340px}.metric{min-width:0;padding:10px}}
 </style></head><body><main><header><div class="eyebrow">VIEWPORT RECEIPT / PDF PROOF</div><h1>${esc(r.title)}</h1><div class="verdict">${esc(r.verdict)}</div><p>Check the delivered file, not just a screen preview.</p><div class="metrics"><div class="metric"><strong>${r.counts.passed}</strong><small>Extracted-line matches</small></div><div class="metric attention"><strong>${r.counts.attention}</strong><small>Rules need attention</small></div><div class="metric attention"><strong>${r.counts.pageCountMismatches}</strong><small>Page count mismatches</small></div></div><p>${esc(r.scope)}</p></header>
 ${r.artifacts.map(a=>`<section class="file"><div class="filehead"><h2>${esc(a.label)}</h2><p>${esc(a.file)} · ${a.actualPageCount} / ${a.expectedPageCount} expected physical pages · page count ${a.pageCountStatus==='pass'?'matches':'differs'}</p><p>Text extraction: ${a.extractionMode==='content-stream'?'content-stream order (Poppler raw) · may differ from visual order':'physical layout (Poppler layout)'}</p><div class="hash">SHA-256 · ${a.sha256}</div>${a.pageInspectionStatus==='skipped-page-limit'?'<p class="attention"><strong>Page inspection skipped:</strong> actual PDF exceeds 100 pages. Only page count was checked; no text extraction or page previews were attempted.</p>':''}</div>${a.pages.map(p=>`<section class="page"><div class="preview"><h3>Physical page ${p.page} · rendered preview</h3>${p.png?`<img src="data:image/png;base64,${p.png}" alt="Actual rendered PDF page ${p.page}">`:a.pageInspectionStatus==='skipped-page-limit'?'<p>Not inspected (page limit).</p>':'<p>Page unavailable.</p>'}</div><div><h3>Text evidence</h3>${p.results.map(x=>`<div class="rule"><span class="pill ${x.status==='pass'?'':'bad'}">${esc(x.status==='pass'?'MATCH':x.status.toUpperCase())}</span><strong>${esc(x.id)}</strong><div class="expected">${esc(x.expected)}</div><small>Extracted count: ${x.observedCount??'—'} / ${x.expectedCount} expected · ${esc(x.reason)}</small>${x.staleFound.length?`<small>Stale: ${esc(x.staleFound.join(' | '))}</small>`:''}</div>`).join('')}${p.extractedText!==undefined?`<details><summary>Inspect extracted text (may not reflect visual reading order)</summary><pre>${esc(p.extractedText)}</pre></details>`:''}</div></section>`).join('')}</section>`).join('')}
 <footer>Local artifact receipt. May contain private text and rendered pages; review before sharing. A match is not visual or print approval.</footer></main></body></html>`;
}
async function main(args){const [contract,flag,out]=args;if(!contract||flag!=='--out'||!out||args.length!==3)throw Error('Usage: viewport-receipt pdf-proof contract.json --out NEW_DIR');const r=await run(contract,out);console.log('PDF proof: '+r.verdict+' · '+path.join(out,'pdf-proof.html'));if(r.verdict==='ATTENTION')process.exitCode=1;}
module.exports={validate,inspect,run,main};
