const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {spawnSync}=require('node:child_process');
const {contractDiff}=require('../copy-review.cjs');
const root=path.resolve(__dirname,'..');
const fixture=path.join(root,'examples/copy-proof');
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const run=(a,b,out)=>spawnSync(process.execPath,['audit.cjs','copy-review',a,b,'--out',out],{cwd:root,encoding:'utf8'});
test('contract equality ignores file paths and ordering, but rejects weakened or removed checks',async()=>{
 const a=await read(path.join(fixture,'before.json')), b=await read(path.join(fixture,'after.json'));
 b.artifacts.reverse();b.artifacts.forEach(x=>x.rules.reverse());
 assert.deepEqual(contractDiff(a,b),[]);
 const changed=structuredClone(b);
 changed.artifacts[0].rules[0].match='contains';
 changed.artifacts[0].rules[0].selector='body';
 changed.artifacts[0].rules[0].expected='Other copy';
 changed.artifacts[0].rules[0].stale=['old'];
 changed.artifacts[0].rules.pop();
 changed.artifacts[1].width++;
 changed.artifacts.pop();
 const reasons=contractDiff(a,changed).map(d=>d.reason);
 for(const reason of ['Rule match changed','Rule selector changed','Rule expected changed','Rule stale changed','Approved rule removed','Frame dimensions changed','Artifact removed'])assert.ok(reasons.includes(reason),reason);
});
test('copy review real browser evidence distinguishes resolved, regressed, open, retained',async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'copy-review-'));
 try{
  const a=path.join(fixture,'before.json'),b=path.join(fixture,'after.json');
  for(const [label,first,second,expected,code] of [
   ['fixed',a,b,{resolved:3,regressed:0,open:0,retained:6},0],
   ['regressed',b,a,{resolved:0,regressed:3,open:0,retained:6},1],
   ['unchanged',a,a,{resolved:0,regressed:0,open:3,retained:6},1]
  ]){
   const dir=path.join(tmp,label),r=run(first,second,dir);assert.equal(r.status,code,r.stderr);
   const result=await read(path.join(dir,'copy-review.json'));
   assert.deepEqual(result.counts,expected);
   assert.equal(result.verdict,code?'FAIL':'PASS');
   assert.match(result.contractFingerprint,/^[a-f0-9]{64}$/);
   const html=await fs.readFile(path.join(dir,'copy-review.html'),'utf8');
   assert.equal((html.match(/data:image\/png;base64,/g)||[]).length,6);
   assert.equal(result.artifacts.length,3);
   const repeated=run(first,second,dir);assert.equal(repeated.status,2);assert.match(repeated.stderr,/EEXIST/);
   assert.deepEqual((await read(path.join(dir,'copy-review.json'))).counts,expected);
  }
 }finally{await fs.rm(tmp,{recursive:true,force:true})}
});
test('dropped approved field cannot pass review even if remaining candidate rules are valid',async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'copy-review-drift-'));
 try{
  const a=path.join(fixture,'before.json'),b=await read(path.join(fixture,'after.json'));
  b.artifacts[0].rules.pop();const changed=path.join(tmp,'weakened.json');await fs.writeFile(changed,JSON.stringify(b));
  // No files in the revision directory: a genuine contract check must stop before rendering.
  const dir=path.join(tmp,'rejected'),r=run(a,changed,dir);assert.equal(r.status,2,r.stderr);
  const result=await read(path.join(dir,'copy-review.json'));
  assert.equal(result.verdict,'CONTRACT_CHANGED');assert.deepEqual(result.differences,[{artifact:'Website',rule:'Access condition',reason:'Approved rule removed'}]);
  const html=await fs.readFile(path.join(dir,'copy-review.html'),'utf8');
  assert.match(html,/Not compared/);assert.doesNotMatch(html,/data:image/);
  assert.equal((await fs.readdir(dir)).length,2);
 }finally{await fs.rm(tmp,{recursive:true,force:true})}
});
