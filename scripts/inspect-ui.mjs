/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.route('**/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-*.webp',r=>r.fulfill({path:'docs/assets/'+r.request().url().split('/').pop(),contentType:'image/webp'}));
const page=await context.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await fs.mkdir('docs/screenshots',{recursive:true});
for(const [name,url] of [['landing','/'],['login','/login'],['storefront','/s/mysurusilk']]){await page.goto(`http://localhost:3000${url}`);await page.waitForTimeout(3000);await page.screenshot({path:`docs/screenshots/${name}-desktop.png`,fullPage:true});console.log(name,await page.title(),await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,text:document.body.innerText.slice(0,150)})));}
await page.setViewportSize({width:390,height:844});await page.goto('http://localhost:3000/');await page.waitForTimeout(1500);await page.screenshot({path:'docs/screenshots/landing-phone.png',fullPage:true});console.log('mobile',await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth})));console.log('ERRORS',errors);await browser.close();
