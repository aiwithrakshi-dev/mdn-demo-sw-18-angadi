/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import fs from 'node:fs/promises';
import path from 'node:path';
const credit='Design & developed by mydesignnexus';
const errors=[];
const extensions=/\.(?:ts|tsx|js|mjs|css|sql|html|md|py)$/;
const skipped=new Set(['node_modules','.git','dist','audio','output','output-corrected','output-verified-paths','qa-evidence','__manus__','__pycache__']);
async function inspect(file){
 const source=await fs.readFile(file,'utf8');
 const lines=source.split(/\r?\n/);
 const first=lines[0].startsWith('#!')?lines[1]:lines[0];
 const beginning=lines[0].startsWith('#!')?lines.slice(1).join('\n'):source;
 const header=beginning.match(/^\s*(?:\/\*![\s\S]*?\*\/|<!--[\s\S]*?-->|#[^\n]*|--[^\n]*)/);
 if(!first?.includes(credit)&&!header?.[0].includes(credit))errors.push('Missing opening source credit: '+file);
}
async function walk(dir){
 for(const entry of await fs.readdir(dir,{withFileTypes:true})){
  if(skipped.has(entry.name))continue;
  const file=path.join(dir,entry.name);
  if(entry.isDirectory())await walk(file);
  else if(extensions.test(file))await inspect(file);
 }
}
for(const dir of ['client/src','client/public','server','shared','scripts','drizzle','film/scripts','docs'])await walk(dir);
for(const entry of await fs.readdir('.',{withFileTypes:true}))if(entry.isFile()&&extensions.test(entry.name))await inspect(entry.name);
for(const file of ['client/index.html','film/render.html','film/README.md','film/QA.md','film/SYNC_REPORT.md','film/coverage.md'])await inspect(file);
const notice=await fs.readFile('NOTICE','utf8');if(!notice.includes(credit))errors.push('NOTICE lacks credit');
const packages=['package.json'];
for(const file of packages){const pkg=JSON.parse(await fs.readFile(file,'utf8'));if(pkg.author!=='mydesignnexus (https://www.mydesignnexus.in/)')errors.push('Package author mismatch: '+file)}
if(process.argv.includes('--bundles')){
 for(const entry of await fs.readdir('dist/public/assets'))if(/\.(js|css)$/.test(entry)){
  if(!(await fs.readFile('dist/public/assets/'+entry,'utf8')).includes(credit))errors.push('Missing bundle banner: '+entry);
 }
}
console.log(errors.length?errors.join('\n'):'Handwritten source/public/config/Markdown credits and requested bundle banners passed.');
console.log('This is a source/bundle guard only. Route visibility/contact contrast and every-frame film badge checks remain separate acceptance gates.');
if(errors.length)process.exitCode=1;
