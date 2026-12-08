/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
const root=path.resolve('film');
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,'.'+new URL(req.url,'http://film').pathname);if(!p.startsWith(root+'/'))throw Error('path');let b=await fs.readFile(p);const h={'Content-Type':p.endsWith('.mp4')?'video/mp4':p.endsWith('.html')?'text/html':'application/octet-stream','Accept-Ranges':'bytes'};const m=/bytes=(\d+)-(\d*)/.exec(req.headers.range||'');if(m){const a=Number(m[1]),z=m[2]?Math.min(Number(m[2]),b.length-1):b.length-1;res.writeHead(206,{...h,'Content-Range':`bytes ${a}-${z}/${b.length}`,'Content-Length':z-a+1});res.end(b.subarray(a,z+1))}else{res.writeHead(200,{...h,'Content-Length':b.length});res.end(b)}}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch();
try{
const p=await browser.newPage({viewport:{width:1920,height:1080}});
p.on('pageerror',e=>console.log('PAGEERROR',e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/render.html`);await p.addScriptTag({path:'node_modules/gsap/dist/gsap.min.js'});
const script=JSON.parse(await fs.readFile('film/script.json'));const timeline=JSON.parse(await fs.readFile('film/timeline.json'));
script.chapters=script.chapters.map(c=>({...c,measuredStart:timeline.chapters.find(x=>x.id===c.id).chapterCut,measuredEnd:timeline.chapters.find(x=>x.id===c.id).plannedEnd,measuredBeats:timeline.chapters.find(x=>x.id===c.id).beats,clip:`public/clips/${c.id}.mp4`,poster:`public/captures/${c.id}.png`}));
await p.evaluate(s=>window.__loadFilmScript(s),script);await p.evaluate(()=>window.__setFilmTime(28));await p.waitForTimeout(1500);await p.evaluate(()=>window.__setFilmTime(28));await p.waitForTimeout(200);
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('.scene.is-active .capture,.scene.is-active video,.scene.is-active .highlight')].map(e=>({tag:e.tagName,rect:e.getBoundingClientRect().toJSON(),style:getComputedStyle(e).cssText,display:getComputedStyle(e).display,visibility:getComputedStyle(e).visibility,opacity:getComputedStyle(e).opacity,src:e.src,currentTime:e.currentTime,readyState:e.readyState,videoWidth:e.videoWidth,videoHeight:e.videoHeight}))),null,2));await p.screenshot({path:'/tmp/ag-film-diagnostic.png'});
}finally{await browser.close();server.close()}
