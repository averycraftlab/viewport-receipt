const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {validate}=require('../copy-proof.cjs');
const root=path.resolve(__dirname,'..');
test('copy proof rejects out-of-scope and malformed inputs',()=>{
 const c={version:1,title:'Demo',artifacts:[{label:'A',file:'../private.html',width:400,height:400,rules:[{id:'data',selector:'#value',expected:'x'}]}]};
 assert.throws(()=>validate(c));c.artifacts[0].file='demo.html';c.artifacts[0].rules.push(c.artifacts[0].rules[0]);assert.throws(()=>validate(c));
});
test('copy proof CLI catches stale, clipped and hidden facts across three formats, then passes repaired frames',async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'copy-proof-'));
 try{
  for(const [variant,expected,code] of [['before',['pass','pass','pass','stale','pass','clipped','pass','pass','hidden'],1],['after',Array(9).fill('pass'),0]]){
   const output=path.join(temp,variant);
   const result=spawnSync(process.execPath,['audit.cjs','copy-proof','examples/copy-proof/'+variant+'.json','--out',output],{cwd:root,encoding:'utf8'});
   assert.equal(result.status,code,result.stderr);
   const report=JSON.parse(await fs.readFile(path.join(output,'copy-proof.json'),'utf8'));assert.deepEqual(report.artifacts.flatMap(a=>a.results.map(x=>x.status)),expected);
   const html=await fs.readFile(path.join(output,'copy-proof.html'),'utf8');assert.equal((html.match(/data:image\/png;base64,/g)||[]).length,3);assert.match(html,/One brief\. Three formats\./);
  }
 }finally{await fs.rm(temp,{recursive:true,force:true})}
});
test('missing, ambiguous, split inline text and complex CSS are distinguished',async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'copy-proof-edges-'));
 try{
  const html='<html lang="en"><body><p id="good">Required <span>approved</span> copy</p><p id="wrong">Different text</p><p class="duplicate">Required</p><p class="duplicate">Required</p><p id="complex" style="transform:translateX(0px)">Required</p><p id="nonet"><script>document.write("Required")</script></p></body></html>';
  await fs.writeFile(path.join(temp,'frame.html'),html);
  const rules=[['inline','#good','Required approved copy'],['missing','#wrong','Required'],['ambiguous','.duplicate','Required'],['complex','#complex','Required'],['script','#nonet','Required']].map(([id,selector,expected])=>({id,selector,expected}));
  await fs.writeFile(path.join(temp,'contract.json'),JSON.stringify({version:1,title:'Edge fixture',artifacts:[{label:'Frame',file:'frame.html',width:400,height:400,rules}]}));
  const {run}=require('../copy-proof.cjs');const r=await run(path.join(temp,'contract.json'),path.join(temp,'result'));
  assert.deepEqual(r.artifacts[0].results.map(x=>x.status),['pass','missing','review','review','missing']);
 }finally{await fs.rm(temp,{recursive:true,force:true})}
});
