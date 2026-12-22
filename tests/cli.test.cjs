const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const cli=path.resolve(__dirname,'../audit.cjs');
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
test('help displays usage without launching a browser',()=>{
 const r=run('--help'); assert.equal(r.status,0); assert.match(r.stdout,/Usage: viewport-receipt/);
});
test('invalid suffix fails clearly',()=>{
 const r=run('not-a-page.pdf'); assert.equal(r.status,2); assert.match(r.stderr,/local HTML/);
});
test('prohibits remote URL without explicit flag',()=>{
 const r=run('https://example.test'); assert.equal(r.status,2); assert.match(r.stderr,/--allow-remote/);
});
test('unknown flag fails clearly',()=>{
 const r=run('example.html','--nonexistent'); assert.equal(r.status,2); assert.match(r.stderr,/Invalid option/);
});

test('version matches package without launching Chromium',()=>{
 for(const flag of ['--version','-v']){
  const r=run(flag); assert.equal(r.status,0); assert.equal(r.stdout.trim(),require('../package.json').version);
 }
});
