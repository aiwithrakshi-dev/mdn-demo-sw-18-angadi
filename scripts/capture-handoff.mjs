/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.AUDIT_BASE_URL||'http://localhost:3000';
const browser=await chromium.launch();
const results=[];
try{
 const context=await browser.newContext({viewport:{width:390,height:844},storageState:process.env.AUDIT_STORAGE_STATE||'/tmp/ag-ui-state.json',reducedMotion:'reduce'});
 await context.route('**/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-*.webp',r=>r.fulfill({path:'docs/assets/'+r.request().url().split('/').pop(),contentType:'image/webp'}));
 const page=await context.newPage();
 await fs.mkdir('docs/screenshots',{recursive:true});
 const capture=async(route,name,anchor)=>{
  await page.goto(base+route,{waitUntil:'domcontentloaded'});
  if(anchor)await page.locator(anchor).first().waitFor({timeout:20000});
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
  const path=`docs/screenshots/${name}-phone.png`;
  await page.screenshot({path,fullPage:false});
  results.push({screen:name,path,width:390,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),route:route.startsWith('/o/')?'/o/:private-token':route});
 };
 const extended=JSON.parse(await fs.readFile(process.env.AUDIT_EXTENDED_RESULTS||'/tmp/ag-private-evidence/extended-results.json','utf8'));
 await capture('/o/'+extended.createdOrders.upi.token,'order-upi','.order-slip');
 const upi=page.locator('.buyer-payment');if(await upi.count()){await upi.first().scrollIntoViewIfNeeded();await page.screenshot({path:'docs/screenshots/order-upi-payment-phone.png'});results.push({screen:'order-upi-payment',path:'docs/screenshots/order-upi-payment-phone.png'});}
 const known=JSON.parse(await fs.readFile('docs/audit-order.json','utf8'));
 await capture('/app/orders/'+known.id,'order-detail','.seller-card');
 await capture('/app/shipping','labels','.seller-shipment-row');
 await capture('/','landing-hero','.hero h1');
 await page.locator('#film').scrollIntoViewIfNeeded();await page.screenshot({path:'docs/screenshots/film-phone.png'});results.push({screen:'film',path:'docs/screenshots/film-phone.png',release:'unreleased; no playable film asserted'});
 await page.locator('#contact').scrollIntoViewIfNeeded();await page.screenshot({path:'docs/screenshots/contact-phone.png'});results.push({screen:'contact',path:'docs/screenshots/contact-phone.png'});
 await fs.writeFile('docs/audit/handoff-captures.json',JSON.stringify({scope:'Requested supplemental phone evidence; not a full UI acceptance pass',results},null,2)+'\n');
 console.log(JSON.stringify({captured:results.length,overflows:results.filter(x=>x.overflow).map(x=>x.screen)}));
}finally{await browser.close()}
