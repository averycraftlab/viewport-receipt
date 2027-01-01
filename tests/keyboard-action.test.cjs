const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const cli=path.join(root,'audit.cjs');

function run(dir,steps,label){
 const flow=path.join(dir,label+'.json'),out=path.join(dir,label);
 fs.writeFileSync(flow,JSON.stringify(steps));
 const r=spawnSync(process.execPath,[cli,path.join(dir,'fixture.html'),'--actions',flow,'--action-review',path.join(out,'review.html'),'--screens',out,'--output',path.join(out,'report.json'),'--brief',path.join(out,'repair.md')],{encoding:'utf8',timeout:90000});
 assert.ifError(r.error);
 return {r,out,data:r.status!==2?JSON.parse(fs.readFileSync(path.join(out,'report.json'),'utf8')):null};
}
test('explicit keyboard traversal observes focus and never dispatches to a falsely declared target',{timeout:120000},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'viewport-keyboard-'));
 try{
  fs.writeFileSync(path.join(dir,'fixture.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><title>Keyboard test</title><body style="font:16px system-ui"><button id="first">First</button><button id="second">Second</button><p id="events">No input.</p><script>document.addEventListener("keydown",e=>{if(e.key==="Enter")document.querySelector("#events").textContent="Input dispatched";});</script></body></html>');
  const valid=run(dir,[
   {action:'pressKey',selector:'body',value:'Tab'},
   {action:'expectFocused',selector:'#first'},
   {action:'pressKey',selector:'#first',value:'Tab'},
   {action:'expectFocused',selector:'#second'},
   {action:'pressKey',selector:'#second',value:'Shift+Tab'},
   {action:'expectFocused',selector:'#first'},
   {action:'expectTextExact',selector:'#events',value:'No input.'}
  ],'valid');
  assert.equal(valid.r.status,0,valid.r.stderr);
  for(const v of valid.data.viewports){
   assert.equal(v.functional.length,7);
   assert.equal(v.functional[1].observed,'focused (#first)');
   assert.equal(v.functional[3].observed,'focused (#second)');
   assert.equal(v.functional[5].observed,'focused (#first)');
   assert.equal(v.functional[4].key,'Shift+Tab');
  }
  const wrong=run(dir,[{action:'pressKey',selector:'#second',value:'Enter'}],'wrong');
  assert.equal(wrong.r.status,1,wrong.r.stderr);
  for(const v of wrong.data.viewports){
   assert.equal(v.functional.length,1);
   const f=v.functional[0];
   assert.equal(f.observed,'not focused (active: body)');
   assert.match(f.message,/Key was not sent/);
   // The fixture changes visible text on *any* keydown Enter. If a key was sent,
   // or if locator.press() had auto-focused #second, the screenshots would differ.
   assert.deepEqual(fs.readFileSync(path.join(wrong.out,v.screenshot)),fs.readFileSync(path.join(wrong.out,f.screenshot)));
  }
  const missing=run(dir,[{action:'expectFocused',selector:'#first'}],'missing');
  assert.equal(missing.r.status,1,missing.r.stderr);
  for(const v of missing.data.viewports){
   const f=v.functional[0];
   assert.equal(f.observed,'not focused (active: body)');
   assert.deepEqual(fs.readFileSync(path.join(missing.out,v.screenshot)),fs.readFileSync(path.join(missing.out,f.screenshot)));
  }
  const invalid=run(dir,[{action:'pressKey',selector:'body',value:'Control+l'}],'invalid');
  assert.equal(invalid.r.status,2);
  assert.match(invalid.r.stderr,/Invalid action script/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
