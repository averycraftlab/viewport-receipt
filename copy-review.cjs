'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash}=require('node:crypto');
const {run,validate}=require('./copy-proof.cjs');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canonicalRule=r=>({id:r.id,selector:r.selector,expected:r.expected,match:r.match||'contains',stale:[...new Set(r.stale||[])].sort()});
const canonical=c=>c.artifacts.map(a=>({label:a.label,width:a.width,height:a.height,rules:a.rules.map(canonicalRule).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)})).sort((a,b)=>a.label<b.label?-1:a.label>b.label?1:0);
function contractDiff(a,b) {
 validate(a); validate(b);
 const left=new Map(canonical(a).map(x=>[x.label,x])), right=new Map(canonical(b).map(x=>[x.label,x]));
 const differences=[];
 for(const [label,x] of left){
  const y=right.get(label);
  if(!y){differences.push({artifact:label,reason:'Artifact removed'});continue;}
  if(x.width!==y.width||x.height!==y.height)differences.push({artifact:label,reason:'Frame dimensions changed'});
  const rules=new Map(y.rules.map(r=>[r.id,r]));
  for(const r of x.rules){
   const next=rules.get(r.id);
   if(!next){differences.push({artifact:label,rule:r.id,reason:'Approved rule removed'});continue;}
   for(const key of ['selector','expected','match','stale']){
    if(JSON.stringify(r[key])!==JSON.stringify(next[key]))differences.push({artifact:label,rule:r.id,reason:`Rule ${key} changed`});
   }
  }
  const approved=new Set(x.rules.map(r=>r.id));
  for(const r of y.rules)if(!approved.has(r.id))differences.push({artifact:label,rule:r.id,reason:'Rule added'});
 }
 for(const label of right.keys())if(!left.has(label))differences.push({artifact:label,reason:'Artifact added'});
 return differences;
}
function transitions(before,after){
 const counts={resolved:0,regressed:0,open:0,retained:0};
 const artifacts=before.artifacts.map(a=>{
  const b=after.artifacts.find(x=>x.label===a.label);
  return {label:a.label,width:a.width,height:a.height,beforePng:a.png,afterPng:b.png,results:a.results.map(x=>{
   const y=b.results.find(r=>r.id===x.id);
   const outcome=x.status==='pass'?(y.status==='pass'?'retained':'regressed'):(y.status==='pass'?'resolved':'open');
   counts[outcome]++;
   return {id:x.id,expected:x.expected,match:x.match,outcome,before:x,after:y};
  })};
 });
 return {counts,artifacts,verdict:counts.open||counts.regressed?'FAIL':'PASS'};
}
function render(report){
 const {counts,artifacts,verdict,contractFingerprint}=report;
 const stringify=s=>esc(s.toUpperCase());
 const rank=a=>a.results.reduce((n,r)=>n+(r.outcome==='regressed'?1000:r.outcome==='open'?100:r.outcome==='resolved'?1:0),0);
 const ordered=[...artifacts].sort((a,b)=>rank(b)-rank(a));
 const card=(a,when)=>`<figure style="max-width:${a.width}px;width:100%"><div class="caption">${when==='before'?'BASELINE':'REVISION'}</div><div class="shot"><img alt="${esc(a.label)} ${when}" src="data:image/png;base64,${a[when+'Png']}">${a.results.map((r,i)=>{const q=r[when].rect;if(r[when].status==='pass'||!q||q.w<=0||q.h<=0)return '';return `<span aria-hidden="true" class="marker" style="left:${Math.max(0,q.x)/a.width*100}%;top:${Math.max(0,q.y)/a.height*100}%;width:${Math.max(0,Math.min(q.x+q.w,a.width)-Math.max(q.x,0))/a.width*100}%;height:${Math.max(0,Math.min(q.y+q.h,a.height)-Math.max(q.y,0))/a.height*100}%"><b>${i+1}</b></span>`;}).join('')}</div></figure>`;
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Copy Review · ${esc(report.title)}</title><style>
 :root{font:15px/1.55 system-ui,sans-serif;color:#202b27;background:#e8ebe6}*{box-sizing:border-box}body{margin:0}main{max-width:1320px;margin:auto;padding:38px 28px 60px}header{padding:0 0 22px;border-bottom:1px solid #a6b3aa;display:flex;justify-content:space-between;gap:20px;align-items:baseline;flex-wrap:wrap}.eyebrow,.caption{font:700 11px/1.6 ui-monospace,monospace;letter-spacing:.12em;color:#447060}.heading{display:grid;grid-template-columns:3fr 1fr;gap:20px;margin:23px 0}h1{font-size:clamp(34px,5vw,62px);line-height:1;letter-spacing:-.05em;margin:14px 0}p{color:#52605a;margin:8px 0}.verdict,.stat,.artifact{background:#fcfdfb;border:1px solid #bcc9bf;border-radius:12px;padding:20px}.verdict{display:flex;flex-direction:column;justify-content:center}.verdict strong{font-size:42px;color:#215c37}.verdict.fail strong{color:#a03f23}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:0 0 25px}.stat{padding:14px}.stat b{display:block;font-size:32px;line-height:1.1}.stat.resolved b{color:#215c37}.stat.regressed b,.stat.open b{color:#a03f23}.artifact{margin:18px 0}h2{font-size:22px;line-height:1.1;margin:0 0 5px}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;background:#e2e8e0;border-radius:8px;padding:16px;margin:15px 0}.pair figure{margin:0 auto;min-width:0}.caption{margin-bottom:7px}.shot{position:relative}.shot img{display:block;width:100%;height:auto;background:white;box-shadow:0 2px 6px #1e35272e}.marker{position:absolute;background:#ff773731;outline:2px solid #e65a2e;pointer-events:none}.marker b{position:absolute;top:-8px;left:-8px;font:700 10px/18px system-ui;color:white;background:#b83c19;width:18px;height:18px;border-radius:50%;text-align:center}.row{display:grid;grid-template-columns:minmax(135px,1fr) minmax(0,1fr) minmax(0,1fr);gap:15px;padding:14px 0;border-bottom:1px solid #dfe5df}.row:last-child{border:0}.badge{display:inline-block;font-size:10px;font-weight:800;padding:4px 7px;border-radius:4px;background:#e0eddf;color:#215c37}.badge.open,.badge.regressed{background:#fbe2d6;color:#923b20}.badge.retained{background:#e2e8e0;color:#38544a}small{display:block;overflow-wrap:anywhere;color:#52605a}.row strong{overflow-wrap:anywhere}.gate{font-weight:800;color:#215c37}.gate.bad{color:#923b20}.notes{font-size:12px;color:#52605a;border-top:1px solid #bcc9bf;margin-top:26px;padding-top:16px;overflow-wrap:anywhere}@media(max-width:670px){main{padding:23px 13px 40px}.heading{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,1fr);gap:8px}.artifact{padding:14px}.pair{padding:9px;gap:9px}.row{grid-template-columns:1fr 1fr;gap:8px}.row>div:first-child{grid-column:1/-1}}
 </style><main><header><div class="eyebrow">VIEWPORT RECEIPT / COPY REVIEW</div><div class="eyebrow">SAME APPROVED CONTRACT · TWO REVISIONS</div></header><div class="heading"><div><h1>Did the repair<br>keep its promise?</h1><p>${esc(report.title)} · Compare actual fixed-frame evidence against the same approved rules.</p></div><div class="verdict ${verdict==='FAIL'?'fail':''}"><span class="eyebrow">REVISION GATE</span><strong>${verdict}</strong><span>Contract unchanged · all ${Object.values(counts).reduce((a,b)=>a+b,0)} scoped checks compared</span></div></div><div class="stats">${Object.entries(counts).map(([key,value])=>`<div class="stat ${key}"><b>${value}</b><span>${key==='open'?'Still needs review':key[0].toUpperCase()+key.slice(1)}</span></div>`).join('')}</div>${ordered.map(a=>`<section class="artifact"><h2>${esc(a.label)}</h2><small>${a.width} × ${a.height} px · ${a.results.length} approved checks</small><div class="pair">${card(a,'before')}${card(a,'after')}</div>${a.results.map((r,i)=>`<div class="row"><div><span class="badge ${r.outcome}">${stringify(r.outcome)}</span><br><strong>${i+1}. ${esc(r.id)}</strong><small>Expected: ${esc(r.expected)}</small></div>${['before','after'].map(k=>`<div><small>${k==='before'?'BASELINE':'REVISION'}</small><span class="gate ${r[k].status==='pass'?'':'bad'}">${stringify(r[k].status)}</span><small>${esc(r[k].reason)}</small>${r[k].status!=='pass'&&r[k].observed?`<small>Observed: ${esc(r[k].observed)}</small>`:''}</div>`).join('')}</div>`).join('')}</section>`).join('')}<div class="notes">Fixed trusted static HTML, scripts/network disabled. Same labeled frames, dimensions, selectors, expected phrases, match modes and stale phrases; file paths may differ. Title and artifact/rule ordering do not alter the contract. SHA-256 of canonical approved contract: ${esc(contractFingerprint)}. This is not a signature, creative approval, OCR, print proof or accessibility certification. Human review remains necessary. Frames needing attention appear first for review. Source screenshots are embedded; inspect for confidential information before sharing.</div></main></html>`;
}
async function main(args){
 const [baseline,revision,flag,out]=args;
 if(!baseline||!revision||flag!=='--out'||!out||args.length!==4)throw Error('Usage: viewport-receipt copy-review baseline.json revision.json --out NEW_DIR');
 const a=JSON.parse(await fs.readFile(baseline,'utf8')),b=JSON.parse(await fs.readFile(revision,'utf8'));
 const drift=contractDiff(a,b);
 // Never overwrite prior evidence. Require a fresh directory for every attempt.
 await fs.mkdir(out,{recursive:false});
 if(drift.length){
  const report={version:1,verdict:'CONTRACT_CHANGED',differences:drift};
  await fs.writeFile(path.join(out,'copy-review.json'),JSON.stringify(report,null,2)+'\n');
  const rows=drift.map(d=>`<li><strong>${esc(d.artifact)}${d.rule?' / '+esc(d.rule):''}</strong>: ${esc(d.reason)}</li>`).join('');
  await fs.writeFile(path.join(out,'copy-review.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Copy Review · Contract changed</title><style>body{font:16px/1.6 system-ui;background:#e8ebe6;color:#202b27;max-width:760px;margin:45px auto;padding:20px}h1{font-size:42px;line-height:1;color:#a03f23}li{padding:9px;background:white;margin:8px 0;border-radius:6px}</style><main><p>VIEWPORT RECEIPT / COPY REVIEW</p><h1>Contract changed.</h1><p>Not compared. Restore the approved rules or intentionally establish a new baseline. No revision PASS is available for a different contract.</p><ul>${rows}</ul></main></html>`);
  console.error('CONTRACT_CHANGED: '+drift.length+' difference(s). No browser comparison performed.');process.exitCode=2;return;
 }
 const before=await run(baseline,path.join(out,'baseline'),a);
 const after=await run(revision,path.join(out,'revision'),b);
 const r={version:1,title:a.title,contractFingerprint:createHash('sha256').update(JSON.stringify(canonical(a))).digest('hex'),...transitions(before,after)};
 await fs.writeFile(path.join(out,'copy-review.html'),render(r));
 await fs.writeFile(path.join(out,'copy-review.json'),JSON.stringify({...r,artifacts:r.artifacts.map(({beforePng,afterPng,...x})=>x)},null,2)+'\n');
 console.log(`${r.verdict}: ${r.counts.resolved} resolved, ${r.counts.regressed} regressed, ${r.counts.open} still open. Report: ${path.join(out,'copy-review.html')}`);
 if(r.verdict==='FAIL')process.exitCode=1;
}
module.exports={main,contractDiff,transitions};
