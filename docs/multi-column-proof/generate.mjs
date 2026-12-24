import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
const opts={headless:true};
if(process.env.CHROMIUM_PATH)opts.executablePath=process.env.CHROMIUM_PATH;
const browser=await chromium.launch(opts);
try {
 for(const [file,negative] of [['control.pdf',false],['negative.pdf',true]]){
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  await page.goto(new URL('./slide.html',import.meta.url).href);
  if(negative)await page.addStyleTag({content:'#required-heading{visibility:hidden}'});
  await page.pdf({path:path.join(root,file),printBackground:true,preferCSSPageSize:true});
  await page.close();
 }
}finally{await browser.close()}
