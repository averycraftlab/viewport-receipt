import {build} from 'esbuild';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const {outputFiles}=await build({entryPoints:['fixture.jsx'],bundle:true,write:false,platform:'browser',format:'iife',minify:true,legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'}});
const js=outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const css=await readFile('styles.css','utf8');
await mkdir('dist',{recursive:true});
for(const variant of ['corrected','regression']){
 await writeFile('dist/'+variant+'.html','<!doctype html><html lang="en" data-variant="'+variant+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Radix component interoperability</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js+'</script></body></html>');
}
