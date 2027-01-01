const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const cli=path.join(root,'audit.cjs');
const fixtureDir=path.join(root,'examples','agent-approval');

function run(file,flow,dir){
 const report=path.join(dir,'report.json');
 const review=path.join(dir,'review.html');
 const r=spawnSync(process.execPath,[cli,file,'--actions',flow,'--action-review',review,
   '--screens',dir,'--output',report,'--brief',path.join(dir,'repair.md')],{encoding:'utf8',timeout:90000});
 assert.ifError(r.error);
 assert.notEqual(r.status,2,r.stdout+'\n'+r.stderr);
 return {status:r.status,data:JSON.parse(fs.readFileSync(report,'utf8')),html:fs.readFileSync(review,'utf8'),dir};
}
test('scope change invalidates approval; actual checkpoints distinguish the same initial layout',{timeout:180000},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'viewport-agent-proof-'));
 try{
  const flow=path.join(fixtureDir,'flow.json');
  const good=run(path.join(fixtureDir,'ready.html'),flow,path.join(dir,'accepted'));
  const bad=run(path.join(fixtureDir,'regression.html'),flow,path.join(dir,'rejected'));
  assert.equal(good.status,0);
  assert.equal(bad.status,1);
  assert.deepEqual(good.data.viewports.map(v=>v.width),[360,1280]);
  assert.deepEqual(bad.data.viewports.map(v=>v.width),[360,1280]);
  for(let i=0;i<2;i++){
   const g=good.data.viewports[i],b=bad.data.viewports[i];
   assert.deepEqual(g.findings,b.findings,'same initial layout findings');
   assert.deepEqual(fs.readFileSync(path.join(good.dir,g.screenshot)),fs.readFileSync(path.join(bad.dir,b.screenshot)),'byte-identical initial screenshot');
   assert.equal(g.functional.length,12);
   assert(g.functional.every(step=>step.outcome==='pass'));
   assert.deepEqual(g.functional[5],{action:'expectDisabled',selector:'#run',outcome:'pass',expected:'disabled',observed:'disabled',screenshot:'ready-'+g.width+'-step-6.png'});
   assert.equal(g.functional[11].observed,'Queued locally: Brochure.');
   assert.equal(b.functional.length,6);
   assert(b.functional.slice(0,5).every(step=>step.outcome==='pass'));
   assert.equal(b.functional[5].outcome,'fail');
   assert.equal(b.functional[5].expected,'disabled');
   assert.equal(b.functional[5].observed,'enabled');
   assert.match(b.functional[5].message,/observed enabled/);
   assert.notDeepEqual(fs.readFileSync(path.join(good.dir,g.functional[5].screenshot)),fs.readFileSync(path.join(bad.dir,b.functional[5].screenshot)),'captured state changed');
   for(const result of [...g.functional,...b.functional]) if(result.screenshot){
    assert.match(result.screenshot,/-(360|1280)-step-\d+\.png$/);
   }
  }
  assert.match(good.html,/2 \/ 2 viewport flows passed/);
  assert.match(bad.html,/0 \/ 2 viewport flows passed/);
  assert.equal((bad.html.match(/6 not attempted after failure/g)||[]).length,2);
  assert.match(bad.html,/Expected disabled control, observed enabled/);
  assert.match(bad.html,/data:image\/png;base64,/);
  assert.doesNotMatch(bad.html,/<script\b|src="https?:/i);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('whole-text checkpoints normalize whitespace but reject a suffix; report escapes markup',{timeout:120000},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'viewport-exact-action-'));
 try{
  const html=path.join(dir,'fixture.html'),flow=path.join(dir,'flow.json');
  fs.writeFileSync(html,'<!DOCTYPE html><html lang="en"><meta charset="utf-8"><p id="phrase">Scope   approved</p><p id="bad">Scope approved &lt;script&gt;x&lt;/script&gt;</p></html>');
  fs.writeFileSync(flow,JSON.stringify([{"action":"expectTextExact","selector":"#phrase","value":"Scope approved"},{"action":"expectText","selector":"#bad","value":"Scope approved"},{"action":"expectTextExact","selector":"#bad","value":"Scope approved"}]));
  const r=run(html,flow,path.join(dir,'out'));
  assert.equal(r.status,1);
  for(const v of r.data.viewports){
   assert.deepEqual(v.functional.map(s=>s.outcome),['pass','pass','fail']);
   assert.equal(v.functional[2].observed,'Scope approved <script>x</script>');
   assert.match(v.functional[2].message,/whole text/);
  }
  assert.match(r.html,/&lt;script&gt;x&lt;\/script&gt;/);
  assert.doesNotMatch(r.html,/<script\b/i);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('action-review is explicit and unavailable for URLs',()=>{
 const invalid=spawnSync(process.execPath,[cli,path.join(fixtureDir,'ready.html'),'--action-review','review.html'],{encoding:'utf8'});
 assert.equal(invalid.status,2);
 assert.match(invalid.stderr,/needs --actions/);
 const remote=spawnSync(process.execPath,[cli,'https://example.test','--allow-remote','--actions',path.join(fixtureDir,'flow.json'),'--action-review','review.html'],{encoding:'utf8'});
 assert.equal(remote.status,2);
 assert.match(remote.stderr,/only supported for offline local HTML fixtures/);
});
