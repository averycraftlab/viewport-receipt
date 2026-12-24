'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {spawnSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {validate,inspect}=require('../pdf-proof.cjs');
const root=path.resolve(__dirname,'..');
const run=(contract,out)=>spawnSync(process.execPath,['audit.cjs','pdf-proof',contract,'--out',out],{cwd:root,encoding:'utf8'});
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
// Minimal standards-based PDF containing independent literal text lines per page.
function pdf(pages){
 const objects=['<< /Type /Catalog /Pages 2 0 R >>',`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>`${4+i*2} 0 R`).join(' ')}] >>`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 for(const [i,lines] of pages.entries()){
  const content=lines.map((row,j)=>{
   const [s,x,y]=Array.isArray(row)?row:[row,40,350-j*24];
   return `BT /F1 13 Tf ${x} ${y} Td (${s.replace(/[()\\]/g,m=>'\\'+m)}) Tj ET\n`;
  }).join('');
  objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5+i*2} 0 R >>`,`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`);
 }
 let p='%PDF-1.4\n',offsets=[0];for(const [i,o] of objects.entries()){offsets.push(Buffer.byteLength(p));p+=`${i+1} 0 obj\n${o}\nendobj\n`;}
 const start=Buffer.byteLength(p);p+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;return Buffer.from(p);
}
test('exact physical page line matching cannot pass longer values, duplicates, blank pages or stale values',()=>{
 const rule={id:'Booth',page:1,expected:'Booth C08',stale:['Booth C07']};
 assert.equal(inspect('Booth C080', [rule])[0].status,'missing');
 assert.equal(inspect('Booth C08 — not confirmed', [rule])[0].status,'missing');
 assert.equal(inspect('   Booth   C08  \n', [rule])[0].status,'pass');
 assert.equal(inspect('Booth C08\nBooth C08', [rule])[0].status,'count-mismatch');
 assert.equal(inspect('Booth C08\nBooth C07', [rule])[0].status,'stale');
 assert.equal(inspect(' \f', [rule])[0].status,'review');
});
test('actual exported synthetic PDFs: identical screen checks do not hide final missing extracted condition',async()=>{
 const t=await fs.mkdtemp(path.join(os.tmpdir(),'pdf-proof-existing-'));
 try{
  const out=path.join(t,'out'),manifest=path.join(root,'docs/export-boundary/pdf-contract.json');
  const p=run(manifest,out);assert.equal(p.status,1,p.stderr);
  const report=await read(path.join(out,'pdf-proof.json'));assert.deepEqual(report.counts,{passed:5,attention:1,pageCountMismatches:0});
  assert.equal(report.artifacts[1].pages[0].results[2].status,'missing');
  const bytes=await fs.readFile(path.join(root,'docs/export-boundary/control.pdf'));
  assert.equal(report.artifacts[0].sha256,createHash('sha256').update(bytes).digest('hex'));
  const html=await fs.readFile(path.join(out,'pdf-proof.html'),'utf8');assert.equal((html.match(/data:image\/png;base64,/g)||[]).length,2);
  assert.match(html,/Not OCR, visual text validation/);assert.match(html,/A match is not visual or print approval/);
  assert.equal(run(manifest,out).status,2);
  assert.deepEqual((await read(path.join(out,'pdf-proof.json'))).counts,report.counts);
 }finally{await fs.rm(t,{recursive:true,force:true})}
});
test('multi-page real PDF tests: positive, wrong-page, stale, duplicates, no text, absent page and page count',async()=>{
 const t=await fs.mkdtemp(path.join(os.tmpdir(),'pdf-proof-test-'));
 const manifest=path.join(t,'contract.json');
 try{
  const bytes=pdf([['Cover','Booth C08'],['Booth C080','May 21, 2027','May 20, 2027','Duplicate','Duplicate'],[]]);
  await fs.writeFile(path.join(t,'proof.pdf'),bytes);
  const base={version:1,title:'<script>not markup</script>',artifacts:[{label:'Actual PDF',file:'proof.pdf',pageCount:3,rules:[{id:'Cover',page:1,expected:'Booth C08'}]}]};
  await fs.writeFile(manifest,JSON.stringify(base));
  let out=path.join(t,'pass'),p=run(manifest,out);assert.equal(p.status,0,p.stderr);
  let r=await read(path.join(out,'pdf-proof.json'));assert.equal(r.verdict,'EXTRACTED TEXT MATCHES');
  let html=await fs.readFile(path.join(out,'pdf-proof.html'),'utf8');assert.doesNotMatch(html,/<script>/);assert.match(html,/&lt;script&gt;/);
  const broken=structuredClone(base);broken.artifacts[0].pageCount=4;broken.artifacts[0].rules.push(
   {id:'Wrong page',page:2,expected:'Booth C08'},
   {id:'Stale',page:2,expected:'May 21, 2027',stale:['May 20, 2027']},
   {id:'Duplicate',page:2,expected:'Duplicate'},
   {id:'Blank',page:3,expected:'Need text'},
   {id:'Absent',page:4,expected:'Need text'}
  );
  await fs.writeFile(manifest,JSON.stringify(broken));
  out=path.join(t,'fail');p=run(manifest,out);assert.equal(p.status,1,p.stderr);r=await read(path.join(out,'pdf-proof.json'));
  assert.deepEqual(r.counts,{passed:1,attention:5,pageCountMismatches:1});
  assert.deepEqual(r.artifacts[0].pages.flatMap(p=>p.results.map(r=>r.status)),['pass','missing','stale','count-mismatch','review','missing-page']);
  await fs.writeFile(path.join(t,'proof.pdf'),'not pdf');
  assert.equal(run(manifest,path.join(t,'invalid')).status,2);
  await assert.rejects(fs.access(path.join(t,'invalid')));
 }finally{await fs.rm(t,{recursive:true,force:true})}
});
test('invalid contract refuses ambiguous duplicate ids and traversal',()=>{
 const c={version:1,title:'Contract',artifacts:[{label:'A',file:'a.pdf',pageCount:1,rules:[{id:'X',page:1,expected:'Field'}]}]};
 validate(c);const d=structuredClone(c);d.artifacts[0].rules.push(d.artifacts[0].rules[0]);assert.throws(()=>validate(d),/Invalid rule/);
 c.artifacts[0].file='../a.pdf';assert.throws(()=>validate(c),/Invalid artifact/);
});

test('runaway pagination preserves actual count and skips bounded extraction/rendering without false passes',async()=>{
 const t=await fs.mkdtemp(path.join(os.tmpdir(),'pdf-proof-limit-'));
 try{
  const lines=[['Registration required'],...Array.from({length:100},()=>[])];
  const oversized=pdf(lines), control=pdf([['Registration required']]);
  await fs.writeFile(path.join(t,'oversized.pdf'),oversized);
  await fs.writeFile(path.join(t,'control.pdf'),control);
  const rule={id:'Require registration',page:1,expected:'Registration required'};
  const manifest=path.join(t,'contract.json');
  await fs.writeFile(manifest,JSON.stringify({version:1,title:'Runaway page count',artifacts:[
   {label:'Control',file:'control.pdf',pageCount:1,rules:[rule]},
   {label:'Oversized',file:'oversized.pdf',pageCount:1,rules:[rule]}
  ]}));
  const out=path.join(t,'out'),p=run(manifest,out);
  assert.equal(p.status,1,p.stderr);
  const report=await read(path.join(out,'pdf-proof.json'));
  assert.deepEqual(report.counts,{passed:1,attention:1,pageCountMismatches:1});
  const oversizedReport=report.artifacts[1];
  assert.equal(oversizedReport.actualPageCount,101);
  assert.equal(oversizedReport.pageInspectionStatus,'skipped-page-limit');
  assert.equal(oversizedReport.pageCountStatus,'mismatch');
  assert.equal(oversizedReport.sha256,createHash('sha256').update(oversized).digest('hex'));
  assert.equal(oversizedReport.pages[0].results[0].status,'not-checked');
  assert.equal(oversizedReport.pages[0].results[0].observedCount,null);
  assert.equal('extractedText' in oversizedReport.pages[0],false);
  const html=await fs.readFile(path.join(out,'pdf-proof.html'),'utf8');
  assert.match(html,/101 \/ 1 expected physical pages/);
  assert.match(html,/Page inspection skipped/);
  assert.match(html,/no text extraction or page previews were attempted/);
  assert.equal((html.match(/data:image\/png;base64,/g)||[]).length,1);
 }finally{await fs.rm(t,{recursive:true,force:true})}
});

test('explicit content-stream mode separates exact headings on a shared visual row without changing the default',async()=>{
 const t=await fs.mkdtemp(path.join(os.tmpdir(),'pdf-proof-columns-'));
 try{
  const positive=pdf([[['Left heading',20,350],['Left body',20,326],['Right heading',165,350],['Right body',165,326]]]);
  const negative=pdf([[['Left heading',20,350],['Left body',20,326],['Right heading extra',165,350],['Right body',165,326]]]);
  await fs.writeFile(path.join(t,'positive.pdf'),positive);
  await fs.writeFile(path.join(t,'negative.pdf'),negative);
  await fs.writeFile(path.join(t,'duplicates.pdf'),pdf([[['Right heading',20,350],['Left body',20,326],['Right heading',165,350],['Right body',165,326]]]));
  const rule={id:'Right',page:1,expected:'Right heading'};
  const base={label:'Layout',file:'positive.pdf',pageCount:1,rules:[rule]};
  const manifest=path.join(t,'contract.json');
  const c={version:1,title:'Column headings',artifacts:[
   base,{...base,label:'Explicit stream',extractionMode:'content-stream'},
   {...base,label:'Changed heading',file:'negative.pdf',extractionMode:'content-stream'},
   {...base,label:'Duplicate',file:'duplicates.pdf',extractionMode:'content-stream'},
   {...base,label:'Stale',extractionMode:'content-stream',rules:[{...rule,stale:['Left heading']}]}]};
  await fs.writeFile(manifest,JSON.stringify(c));
  const out=path.join(t,'out'),p=run(manifest,out);assert.equal(p.status,1,p.stderr);
  const report=await read(path.join(out,'pdf-proof.json'));
  assert.deepEqual(report.artifacts.map(a=>a.extractionMode),['layout','content-stream','content-stream','content-stream','content-stream']);
  assert.deepEqual(report.artifacts.map(a=>a.pages[0].results[0].status),['missing','pass','missing','count-mismatch','stale']);
  assert.match(report.artifacts[0].pages[0].extractedText,/Left heading +Right heading/);
  const html=await fs.readFile(path.join(out,'pdf-proof.html'),'utf8');
  assert.match(html,/content-stream order \(Poppler raw\)/);
  assert.match(html,/physical layout \(Poppler layout\)/);
  const invalid=structuredClone(c);invalid.artifacts[0].extractionMode='auto';
  assert.throws(()=>validate(invalid),/extractionMode/);
 }finally{await fs.rm(t,{recursive:true,force:true})}
});
