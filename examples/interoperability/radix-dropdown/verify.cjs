'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const output=path.resolve(process.argv[2]||path.join(__dirname,'audit-output'));
fs.mkdirSync(output); // refuse to overwrite evidence from a prior run
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const run=(variant,flow,status)=>{
 const dir=path.join(output,flow+'-'+variant);
 const r=spawnSync(process.execPath,[path.join(root,'audit.cjs'),path.join(__dirname,'dist',variant+'.html'),
  '--actions',path.join(__dirname,flow+'-flow.json'),'--action-review',path.join(dir,'review.html'),
  '--screens',dir,'--output',path.join(dir,'report.json'),'--brief',path.join(dir,'repair.md')],{encoding:'utf8',timeout:90000});
 assert.ifError(r.error);
 assert.equal(r.status,status,r.stdout+'\n'+r.stderr);
 const data=JSON.parse(fs.readFileSync(path.join(dir,'report.json'),'utf8'));
 return {dir,data,exit:r.status};
};
const mouseGood=run('corrected','pointer',0),mouseBad=run('regression','pointer',0);
const keyGood=run('corrected','keyboard',0),keyBad=run('regression','keyboard',1);
const checked=[mouseGood,mouseBad,keyGood,keyBad];
for(const c of checked)assert.deepEqual(c.data.viewports.map(v=>v.width),[360,1280]);
const summary={browser:keyGood.data.browser,packages:{
  radix:require('./node_modules/@radix-ui/react-dropdown-menu/package.json').version,
  react:require('./node_modules/react/package.json').version,
  reactDom:require('./node_modules/react-dom/package.json').version,
  esbuild:require('./node_modules/esbuild/package.json').version
},exits:{pointerCorrected:mouseGood.exit,pointerRegression:mouseBad.exit,keyboardCorrected:keyGood.exit,keyboardRegression:keyBad.exit},viewports:[]};
for(let i=0;i<2;i++){
 const [mg,mb,kg,kb]=checked.map(c=>c.data.viewports[i]);
 assert.deepEqual(mg.findings,[]); assert.deepEqual(mb.findings,[]);
 assert.deepEqual(kg.findings,[]); assert.deepEqual(kb.findings,[]);
 assert.deepEqual(mg.functional.map(s=>s.outcome),['pass','pass','pass']);
 assert.deepEqual(mb.functional.map(s=>s.outcome),['pass','pass','pass']);
 assert.equal(kg.functional.length,16);
 assert(kg.functional.every(s=>s.outcome==='pass'));
 assert.equal(kb.functional.length,15);
 assert(kb.functional.slice(0,14).every(s=>s.outcome==='pass'));
 assert.equal(kb.functional[14].outcome,'fail');
 const initial=checked.map((c,j)=>hash(path.join(c.dir,[mg,mb,kg,kb][j].screenshot)));
 assert(initial.every(h=>h===initial[0]),'all initial screenshots at this width must be byte-identical');
 assert.equal(kg.functional[4].observed,'disabled');
 assert.equal(kg.functional[6].observed,'focused (#export)');
 assert.equal(kg.functional[10].observed,'focused (#png)');
 assert.equal(kg.functional[12].observed,'focused (#export)');
 assert.equal(kg.functional[14].observed,'focused (#menu-trigger)');
 assert.equal(kb.functional[14].observed,'not focused (active: body)');
 assert.equal(kg.functional[15].observed,'No action selected.');
 const goodScreenshot=hash(path.join(keyGood.dir,kg.functional[14].screenshot));
 const badScreenshot=hash(path.join(keyBad.dir,kb.functional[14].screenshot));
 assert.notEqual(goodScreenshot,badScreenshot);
 summary.viewports.push({width:kg.width,initialSha256:initial[0],initialLayoutFindings:0,
   pointerCorrectedPassed:3,pointerRegressionPassed:3,keyboardCorrectedPassed:16,keyboardRegressionPassed:14,
   failureStep:15,remainingNotAttempted:1,expected:'focused',observedCorrected:kg.functional[14].observed,
   observedRegression:kb.functional[14].observed,correctedFocusScreenshotSha256:goodScreenshot,regressionFocusScreenshotSha256:badScreenshot});
}
fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
