const {test} = require('node:test');
const assert = require('node:assert/strict');
const {audit} = require('../audit.cjs');
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const fixture = name => path.resolve(__dirname,'../examples',name);
test('before exposes narrow overflow and missing language, image alt, and name review', async()=>{
 const r = await audit(fixture('before.html'));
 const codes = r.viewports[0].findings.map(f=>f.code);
 for(const code of ['LAYOUT_OVERFLOW','LANG_MISSING','ALT_MISSING','NAME_REVIEW','SMALL_TARGET']) assert.ok(codes.includes(code),code);
});
test('after removes checked source/layout findings at both widths', async()=>{
 const r=await audit(fixture('after.html'));
 for(const v of r.viewports) assert.deepEqual(v.findings,[]);
});
test('after reserves selected session without submitting real data', async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:360,height:800},offline:true});
  await page.goto(pathToFileURL(fixture('after.html')).href);
  await page.getByRole('radio',{name:/Sunday/}).check();
  await page.getByLabel('Email address').fill('demo@example.test');
  await page.getByRole('button',{name:/Reserve my seat/}).click();
  assert.match(await page.getByRole('status').innerText(),/Sunday, 2pm/);
 }finally{await browser.close();}
});
