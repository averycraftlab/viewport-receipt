#!/usr/bin/env node
'use strict';
// A controlled example of the screen-to-PDF boundary, not a general PDF checker.
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {run}=require('../../copy-proof.cjs');
const root=path.resolve(__dirname,'..','..');
const width=420,height=580,phrase='Registration required';
const rules=[
 {id:'Event date',selector:'[data-copy="date"]',expected:'May 21, 2027',match:'exact'},
 {id:'Booth',selector:'[data-copy="booth"]',expected:'Booth C08',match:'exact'},
 {id:'Access condition',selector:'[data-copy="condition"]',expected:phrase,match:'exact'}
];
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
async function main(){
 if(process.argv.length!==3)throw Error('Usage: node examples/export-boundary/reproduce.cjs NEW_OUTPUT_DIR');
 const out=path.resolve(process.argv[2]);await fs.mkdir(out);
 const source=await fs.readFile(path.join(root,'examples/copy-proof/flyer-fixed.html'),'utf8');
 const control=source.replace('</style>','@page{size:420px 580px;margin:0}@media print{main{height:580px}} </style>');
 const negative=control.replace('</style>','@media print{[data-copy="condition"]{display:none!important}}</style>');
 assert.notEqual(control,negative);
 const contract={version:1,title:'Print-only omission · controlled flyer',artifacts:['control','negative'].map(label=>({label,file:label+'.html',width,height,rules}))};
 for(const [kind,html] of [['control',control],['negative',negative]])await fs.writeFile(path.join(out,kind+'.html'),html);
 const manifest=path.join(out,'contract.json');await fs.writeFile(manifest,JSON.stringify(contract,null,2)+'\n');
 const screen=await run(manifest,path.join(out,'screen'));
 assert.equal(screen.artifacts.length,2);
 assert.ok(screen.artifacts.every(x=>x.results.every(r=>r.status==='pass')));
 const [a,b]=screen.artifacts;
 assert.equal(a.png,b.png,'Screen captures must be byte-identical in this example');
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const report={scope:'Controlled fictional static HTML; screen and PDF text evidence only',browser:browser.version(),viewport:{width,height},expected:phrase,screenCaptureIdentical:true,screenSha256:digest(Buffer.from(a.png,'base64')),variants:[]};
 try{
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,javaScriptEnabled:false,offline:true,serviceWorkers:'block'});
  await ctx.route('**/*',route=>['file:','data:','about:'].includes(new URL(route.request().url()).protocol)?route.continue():route.abort());
  for(const item of screen.artifacts){
   const label=item.label,pdf=path.join(out,label+'.pdf'),page=await ctx.newPage();
   await page.goto(pathToFileURL(path.join(out,label+'.html')).href,{waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);
   // Print using Chromium's print media rather than emulating screen.
   await page.emulateMedia({media:'print'});
   await page.pdf({path:pdf,preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,margin:{top:0,bottom:0,left:0,right:0}});
   await page.close();
   const info=execFileSync('pdfinfo',[pdf],{encoding:'utf8'});
   const pages=Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);assert.equal(pages,1);
   const size=info.match(/^Page size:\s+(.+)$/m)?.[1];assert.ok(size);
   const text=execFileSync('pdftotext',['-f','1','-l','1','-layout',pdf,'-'],{encoding:'utf8'});
   const normalized=text.replace(/\s+/g,' ').trim();
   const containsRequired=normalized.includes(phrase);
   assert.ok(normalized.includes('May 21, 2027')&&normalized.includes('Booth C08'));
   assert.equal(containsRequired,label==='control');
   await fs.writeFile(path.join(out,label+'-p1.txt'),text);
   execFileSync('pdftoppm',['-f','1','-l','1','-r','144','-png','-singlefile',pdf,path.join(out,label+'-p1')]);
   await fs.writeFile(path.join(out,label+'-screen.png'),Buffer.from(item.png,'base64'));
   report.variants.push({label,screenRules:item.results.map(r=>({id:r.id,status:r.status})),pdfPages:pages,pdfPageSize:size,pdfPage1RequiredPhrasePresent:containsRequired,otherTwoFactsPresent:true,pdfSha256:digest(await fs.readFile(pdf))});
  }
  await ctx.close();
 }finally{await browser.close()}
 assert.equal(report.variants[0].pdfPageSize,report.variants[1].pdfPageSize);
 await fs.writeFile(path.join(out,'evidence.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
