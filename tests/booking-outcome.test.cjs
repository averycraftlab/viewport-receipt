const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {mkdtempSync,readFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const cases=[
 ['successful outcome','after.html','booking-flow.json',0,['pass','pass','pass','pass']],
 ['same slot, failed outcome with weak assertion','booking-failed.html','booking-slot-only-flow.json',0,['pass','pass','pass','pass']],
 ['same slot, failed outcome with strengthened assertion','booking-failed.html','booking-flow.json',1,['pass','pass','pass','fail']]
];
for(const [name,fixture,actions,exit,outcomes] of cases){
 test(name,{timeout:120000},()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'viewport-receipt-outcome-'));
  try{
   const report=path.join(dir,'report.json');
   const r=spawnSync(process.execPath,[path.join(root,'audit.cjs'),path.join(root,'examples',fixture),'--actions',path.join(root,'examples',actions),'--screens',dir,'--output',report,'--brief',path.join(dir,'repair.md')],{encoding:'utf8',timeout:90000});
   assert.ifError(r.error);
   assert.equal(r.status,exit,r.stdout+'\n'+r.stderr);
   const data=JSON.parse(readFileSync(report,'utf8'));
   assert.deepEqual(data.viewports.map(v=>v.width),[360,1280]);
   for(const v of data.viewports){
    assert.deepEqual(v.findings,[],'pre-action layout at '+v.width);
    assert.deepEqual(v.functional.map(f=>f.outcome),outcomes,'actions at '+v.width);
    if(exit===1) assert.match(v.functional[3].message,/Expected substring not observed/);
   }
  }finally{rmSync(dir,{recursive:true,force:true});}
 });
}
