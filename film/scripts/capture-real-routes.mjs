#!/usr/bin/env node
/* Angadi film · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */

import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const filmDir = path.resolve(new URL('..', import.meta.url).pathname);
const rootDir = path.resolve(filmDir, '..');
const script = JSON.parse(await fs.readFile(path.join(filmDir, 'script.json'), 'utf8'));
const timeline = JSON.parse(await fs.readFile(path.join(filmDir, 'timeline.json'), 'utf8'));
const baseUrl = process.env.FILM_BASE_URL || 'http://localhost:3000';
const headed = process.env.HEADLESS === '0';
const onlyChapter = process.env.FILM_ONLY_CHAPTER || '';
const fromChapter = process.env.FILM_FROM_CHAPTER || '';
const email = process.env.FILM_EMAIL || 'owner@mysurusilk.demo';
const password = process.env.FILM_PASSWORD || 'Demo@12345';
const captureDir = path.join(filmDir, 'public', 'captures');
const clipDir = path.join(filmDir, 'public', 'clips');
const logPath = path.join(filmDir, 'capture-log.json');
const captureWidth = 1180;
const captureHeight = 808;
const imageRoot = path.join(rootDir, 'docs', 'assets');
const imagePrefix = '/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-';

await fs.mkdir(captureDir, { recursive: true });
await fs.mkdir(clipDir, { recursive: true });

function absoluteUrl(route) { return new URL(route, baseUrl).toString(); }
function apiUrl(route) { return absoluteUrl(`/api/v1${route}`); }
function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: rootDir, stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => code === 0 ? resolve() : reject(new Error(`${command} failed (${code}): ${stderr}`)));
  });
}
async function probeFileDuration(file) {
  return await new Promise((resolve, reject) => {
    const child = spawn('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file], { cwd: rootDir, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('close', (code) => code === 0 ? resolve(Number(stdout.trim())) : reject(new Error(stderr)));
  });
}
async function jsonResponse(response, label) {
  const body = await response.text();
  let data;
  try { data = JSON.parse(body); } catch { throw new Error(`${label} returned non-JSON HTTP ${response.status()}: ${body.slice(0, 300)}`); }
  if (!response.ok()) throw new Error(`${label} returned HTTP ${response.status()}: ${JSON.stringify(data).slice(0, 500)}`);
  return data;
}

async function loginAndCreateOrder(context) {
  const headers = { 'content-type': 'application/json', 'x-requested-with': 'XMLHttpRequest' };
  const loginResponse = await context.request.post(apiUrl('/auth/login'), { headers, data: { email, password } });
  const login = await jsonResponse(loginResponse, 'POST /api/v1/auth/login');
  if (!login.user) throw new Error('Login response did not include a user; refusing unauthenticated capture.');

  const shopResponse = await context.request.get(apiUrl('/public/shops/mysurusilk'));
  const shopData = await jsonResponse(shopResponse, 'GET public shop');
  const product = (shopData.products || []).find((p) => p.variants?.some((v) => Number(v.stock || 0) > 0));
  const variant = product?.variants?.find((v) => Number(v.stock || 0) > 0);
  if (!product || !variant) throw new Error('Public shop has no in-stock product variant; refusing fake checkout.');
  const items = [{ productId: product.id, variantId: variant.id, qty: 1 }];

  // Create the real cart before any checkout screenshot, as required by the film brief.
  const cartResponse = await context.request.post(apiUrl('/public/shops/mysurusilk/cart'), { headers, data: { items } });
  const cartData = await jsonResponse(cartResponse, 'POST public cart');
  const cartToken = cartData.cart?.token || cartData.token;
  if (!cartToken) throw new Error('Cart creation returned no token; refusing checkout capture.');

  // Hit the server quote endpoint before checkout to prove all charges are calculated server-side.
  const quoteResponse = await context.request.post(apiUrl('/public/shops/mysurusilk/quote'), { headers, data: { items, paymentMethod: 'cod', pincode: '570001' } });
  const quote = await jsonResponse(quoteResponse, 'POST public quote');
  if (quote.total === undefined) throw new Error('Quote response has no total; refusing checkout capture.');

  const checkoutResponse = await context.request.post(apiUrl('/public/shops/mysurusilk/checkout'), {
    headers,
    data: {
      buyer: { name: 'Film demo buyer', phone: '+91 90000 01234', address: { line1: '12 Film Street', line2: '', city: 'Mysuru', state: 'Karnataka', pincode: '570001' }, consent: true },
      items,
      paymentMethod: 'cod',
      source: 'storefront',
      honeypot: '',
    },
  });
  const checkout = await jsonResponse(checkoutResponse, 'POST public checkout');
  const orderToken = checkout.order?.token;
  if (!orderToken || /demo-order-token/i.test(orderToken)) throw new Error('Checkout did not return a real private order token; refusing placeholder capture.');
  return { login, shopData, product, variant, items, cartToken, quote, checkout, orderToken };
}

function expectedAnchor(chapter) {
  const route = chapter.route || '/';
  if (route === '/app') return /Today|Good morning/;
  if (route === '/s/mysurusilk') return /Mysuru Silk Saree House|From our shop/;
  if (route.includes('/checkout')) return /Your order, clearly|A few details/;
  if (route.includes('/o/')) return /Your order, all in one place|Pay your seller directly|Cash on delivery/;
  if (route.includes('/replies')) return /Replies|saved replies/i;
  if (route.includes('/inbox')) return /Inbox|conversation/i;
  if (route.includes('/orders')) return /Orders|Fulfilment view/;
  if (route.includes('/shipping')) return /Shipping|tracking|label/i;
  if (route.includes('/customers')) return /Customers|repeat/i;
  if (route.includes('/reports')) return /Reports|Average order value|Sales/i;
  return /From 'price\?'|Angadi|WhatsApp/;
}

async function waitForMeaningfulRoute(page, chapter, route) {
  if (route === '/s/mysurusilk') {
    await page.locator('.product-tile, .product-photo').first().waitFor({ state: 'visible', timeout: 15000 });
  } else if (route.includes('/checkout')) {
    await page.locator('.checkout-layout').first().waitFor({ state: 'visible', timeout: 15000 });
  } else if (route.includes('/o/')) {
    await page.locator('.buyer-layout, .order-slip').first().waitFor({ state: 'visible', timeout: 15000 });
  } else if (route.startsWith('/app')) {
    await page.locator('.seller-app').waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForFunction(() => !document.querySelector('.seller-loading, .seller-auth-loading') && Boolean(document.querySelector('.seller-page-header h1')), null, { timeout: 30000 });
  } else {
    await page.getByRole('heading').first().waitFor({ state: 'visible', timeout: 15000 });
  }
  const anchor = expectedAnchor(chapter);
  const visible = await page.getByText(anchor).first().isVisible().catch(() => false);
  if (!visible) {
    const text = (await page.locator('body').innerText()).slice(0, 1200);
    throw new Error(`${chapter.id} loaded but expected anchor ${anchor} was not visible. Body: ${text}`);
  }
  return anchor.toString();
}

async function hideDemoRibbon(page) {
  await page.addStyleTag({ content: '.demo-ribbon{display:none!important} .seller-demo-banner{display:none!important}' }).catch(() => {});
}

async function performVerifiedActions(page, context, chapter, order) {
  const actions = [];
  const orderId = order.checkout?.order?.id;
  const orderNumber = order.checkout?.order?.number;
  const record = (name, evidence) => actions.push({ atSeconds: Number(((Date.now() - page.__captureStartedAt) / 1000).toFixed(3)), name, evidence, verified: true });
  if (chapter.id === '02-storefront') {
    const inStockProduct = page.locator('article.product-tile:not(:has(.product-out)) a.product-add').first();
    await inStockProduct.waitFor({ state: 'visible', timeout: 15000 });
    await inStockProduct.click();
    const addToBag = page.getByRole('button', { name: /Add to bag/i });
    await addToBag.waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForFunction(() => { const button = [...document.querySelectorAll('button')].find((node) => /Add to bag/i.test(node.textContent || '')); return Boolean(button && !button.disabled); }, null, { timeout: 20000 });
    await addToBag.click();
    await page.waitForFunction(() => Boolean(sessionStorage.getItem('angadi-cart-mysurusilk')));
    const count = await page.locator('.bag-count').first().innerText();
    if (!/[1-9]/.test(count)) throw new Error('Storefront add-to-bag did not produce a non-zero bag count.');
    record('add product to bag', `real product detail click → Add to bag; bag count ${count.trim()}`);
  } else if (chapter.id === '03-reply-kit') {
    const thread = page.locator('.seller-thread-row').first();
    await thread.waitFor({ state: 'visible', timeout: 15000 });
    await thread.click();
    const composer = page.locator('.seller-reply-composer textarea');
    await composer.waitFor({ state: 'visible', timeout: 15000 });
    const replyText = await page.evaluate(async () => {
      const response = await fetch('/api/v1/replies', { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
      const payload = await response.json();
      return payload.items?.[0]?.body_en || '';
    });
    if (!replyText.trim()) throw new Error('Reply kit opened but selected saved reply text was empty.');
    await composer.fill(replyText);
    await page.evaluate(async (text) => { await navigator.clipboard.writeText(text); }, replyText);
    const copied = await page.evaluate(async () => await navigator.clipboard.readText());
    if (copied !== replyText) throw new Error('Saved reply clipboard verification did not match the selected reply text.');
    record('copy saved reply', `real reply-kit thread selected; saved reply text copied and clipboard-verified (${replyText.length} chars)`);
  } else if (chapter.id === '04-checkout-whatsapp') {
    await page.getByLabel('Full name').fill('Film demo buyer');
    await page.getByLabel('Phone number').fill('+91 90000 01234');
    await page.getByRole('textbox', { name: 'Address' }).fill('12 Film Street');
    await page.getByLabel('PIN code').fill('570001');
    await page.getByLabel('City').fill('Mysuru');
    await page.getByLabel('State').fill('Karnataka');
    await page.getByLabel('Cash on delivery').check();
    await page.locator('.consent-check input[type="checkbox"]').check();
    await page.waitForFunction(() => { const total = document.querySelector('.charge-total strong'); return Boolean(total && total.textContent?.trim() && !total.textContent.includes('—')); }, null, { timeout: 15000 });
    const total = await page.locator('.charge-total strong').innerText();
    if (!total.trim() || total.includes('—')) throw new Error('Checkout quote did not resolve to a visible total.');
    record('fill checkout and resolve quote', `real form fields filled, COD selected, server quote total ${total.trim()}`);
  } else if (chapter.id === '05-pay-confirm') {
    const confirm = page.getByRole('button', { name: 'Confirm my order' });
    await confirm.waitFor({ state: 'visible', timeout: 15000 });
    await confirm.click();
    await page.getByText('Your COD order is confirmed.').waitFor({ state: 'visible', timeout: 15000 });
    await page.getByText('Your order has been confirmed.').waitFor({ state: 'visible', timeout: 15000 });
    record('confirm COD order', `real private order ${orderNumber} confirmed by buyer action`);
  } else if (chapter.id === '06-order-board') {
    if (!orderId || !orderNumber) throw new Error('Real checkout order id/number missing before order-board action.');
    await page.getByRole('button', { name: 'Confirmed', exact: true }).click();
    const orderCheckbox = page.getByRole('checkbox', { name: `Select ${orderNumber}` });
    await orderCheckbox.waitFor({ state: 'visible', timeout: 15000 });
    const checkboxes = page.locator('input[type="checkbox"][aria-label^="Select "]');
    const checkboxCount = await checkboxes.count();
    if (checkboxCount < 2) throw new Error(`Confirmed order view exposed ${checkboxCount} selectable orders; refusing a fake batch action.`);
    await orderCheckbox.check();
    const labels = await checkboxes.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label') || ''));
    const otherIndex = labels.findIndex((label) => label !== `Select ${orderNumber}`);
    if (otherIndex < 0) throw new Error('Confirmed order view did not expose a distinct second order for batch capture.');
    await checkboxes.nth(otherIndex).check();
    const selectedLabel = await page.locator('.seller-batch-toolbar strong').innerText();
    if (!/2 selected/.test(selectedLabel)) throw new Error(`Batch toolbar did not verify two selected confirmed orders: ${selectedLabel}`);
    await Promise.all([
      page.waitForResponse((response) => response.url().includes('/orders/batch/status') && response.request().method() === 'POST' && response.status() < 300),
      page.getByRole('button', { name: 'Pack selected', exact: true }).click(),
    ]);
    await page.getByRole('status').filter({ hasText: /2 orders moved to packed/i }).waitFor({ state: 'visible', timeout: 15000 });
    await page.getByRole('button', { name: 'Packed', exact: true }).click();
    await page.getByRole('checkbox', { name: `Select ${orderNumber}` }).waitFor({ state: 'visible', timeout: 15000 });
    record('pack two confirmed orders as a batch', `confirmed filter, two real orders selected, Pack selected POST /orders/batch/status succeeded, and ${orderNumber} verified in Packed view`);
  } else if (chapter.id === '07-labels-tracking') {
    if (!orderId) throw new Error('Real checkout order id missing before tracking action.');
    await page.getByLabel('Order number').fill(String(orderId));
    await page.getByLabel('Courier').fill('India Post');
    await page.getByLabel('Tracking number').fill(`TRKFILM${String(orderId).padStart(8, '0')}`);
    await page.getByLabel('Tracking link').fill(`https://tracking.example.test/TRKFILM${String(orderId).padStart(8, '0')}`);
    await page.getByRole('button', { name: 'Save tracking' }).click();
    await page.getByText('Tracking saved').waitFor({ state: 'visible', timeout: 15000 });
    record('save courier tracking', `real order id ${orderId}; India Post tracking saved and shipment list refreshed`);
  } else if (chapter.id === '08-repeat-buyers') {
    const row = page.locator('tbody tr').first();
    await row.waitFor({ state: 'visible', timeout: 15000 });
    await row.click();
    await page.waitForURL(/\/app\/customers\/\d+/);
    const customerHeading = await page.getByRole('heading').first().innerText();
    const reports = page.getByRole('link', { name: 'Reports' }).first();
    await reports.click();
    await page.waitForURL(/\/app\/reports/);
    await page.getByRole('heading', { name: 'Reports' }).waitFor({ state: 'visible', timeout: 15000 });
    record('open customer history and reports', `customer detail ${customerHeading.trim()} opened, then real Reports navigation verified`);
  }
  return actions;
}

const browser = await chromium.launch({ headless: !headed });
let priorResults = [];
if (fromChapter) {
  try {
    const previous = JSON.parse(await fs.readFile(logPath, 'utf8'));
    priorResults = (previous.results || []).filter((result) => result.status === 'captured_from_real_route');
  } catch (_) {}
}
const results = [...priorResults];
let orderContext;
try {
  // A shared authenticated context makes the login and checkout evidence reproducible.
  orderContext = await browser.newContext({
    viewport: { width: captureWidth, height: captureHeight },
    recordVideo: { dir: path.join(filmDir, 'tmp-video'), size: { width: captureWidth, height: captureHeight } },
    colorScheme: 'light',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  await orderContext.route('**/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-*.webp', async (route) => {
    const filename = path.basename(new URL(route.request().url()).pathname);
    const localPath = path.join(imageRoot, filename);
    try {
      await fs.access(localPath);
      await route.fulfill({ path: localPath, contentType: 'image/webp', headers: { 'cache-control': 'no-store' } });
    } catch {
      await route.continue();
    }
  });
  const order = await loginAndCreateOrder(orderContext);
  console.log(`authenticated ${email}; created real cart ${order.cartToken} and order ${order.checkout.order?.number || 'unknown'} token ${order.orderToken}`);

  let reachedResume = !fromChapter;
  for (const chapter of script.chapters) {
    if (onlyChapter && chapter.id !== onlyChapter) continue;
    if (!reachedResume) {
      if (chapter.id !== fromChapter) continue;
      reachedResume = true;
    }
    const route = chapter.route ? chapter.route.replace('/o/demo-order-token', `/o/${order.orderToken}`) : '/';
    const url = absoluteUrl(route);
    const page = await orderContext.newPage();
    const consoleErrors = [];
    const actions = [];
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    if (chapter.id === '04-checkout-whatsapp') {
      await page.goto(absoluteUrl('/s/mysurusilk'), { waitUntil: 'domcontentloaded' });
      await page.evaluate((token) => sessionStorage.setItem('angadi-cart-mysurusilk', token), order.cartToken);
    }
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
    const status = response?.status() ?? 0;
    if (status >= 400) throw new Error(`${chapter.id} returned HTTP ${status} at ${url}`);
    page.__captureStartedAt = Date.now();
    const anchor = await waitForMeaningfulRoute(page, chapter, route);
    await hideDemoRibbon(page);
    actions.push({ atSeconds: 0, route, anchor, evidence: 'loaded after real API data', verified: true });
    actions.push(...await performVerifiedActions(page, orderContext, chapter, order));
    await page.screenshot({ path: path.join(captureDir, `${chapter.id}.png`), fullPage: false });
    const measuredChapter = timeline.chapters.find((item) => item.id === chapter.id);
    const measuredDuration = Math.max(1, Number(measuredChapter?.visualDuration ?? measuredChapter?.plannedEnd - measuredChapter?.chapterCut ?? 11));
    const elapsed = (Date.now() - page.__captureStartedAt) / 1000;
    await page.waitForTimeout(Math.max(1000, Math.ceil((measuredDuration - elapsed) * 1000)));
    const videoPath = await page.video()?.path();
    await page.close();
    if (!videoPath) throw new Error(`${chapter.id} produced no Playwright video.`);
    const webmPath = path.join(clipDir, `${chapter.id}.webm`);
    const mp4Path = path.join(clipDir, `${chapter.id}.mp4`);
    await fs.copyFile(videoPath, webmPath);
    await run('ffmpeg', ['-y', '-i', webmPath, '-vf', `scale=${captureWidth}:${captureHeight}:force_original_aspect_ratio=decrease,pad=${captureWidth}:${captureHeight}:(ow-iw)/2:(oh-ih)/2`, '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an', mp4Path]);
    const clipDuration = await probeFileDuration(mp4Path);
    results.push({ chapter: chapter.id, route, url, screenshot: path.relative(filmDir, path.join(captureDir, `${chapter.id}.png`)), clip: path.relative(filmDir, mp4Path), anchor, measuredVisualDuration: measuredDuration, capturedClipDuration: clipDuration, consoleErrors, actions, orderTokenUsed: route.includes(`/o/${order.orderToken}`), status: 'captured_from_real_route' });
    console.log(`captured ${chapter.id} ${route}`);
  }
} catch (error) {
  results.push({ status: 'failed', error: error instanceof Error ? error.message : String(error) });
  await fs.writeFile(logPath, JSON.stringify({ generatedAt: new Date().toISOString(), baseUrl, viewport: { width: captureWidth, height: captureHeight }, results }, null, 2));
  await browser.close();
  console.error(`Capture stopped without placeholders: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
await orderContext?.close();
await browser.close();
await fs.writeFile(logPath, JSON.stringify({ generatedAt: new Date().toISOString(), baseUrl, viewport: { width: captureWidth, height: captureHeight }, auth: { email, method: 'POST /api/v1/auth/login' }, checkout: { method: 'POST /api/v1/public/shops/mysurusilk/cart then quote then checkout', orderToken: 'recorded in-memory only' }, results }, null, 2));
console.log(`Wrote ${results.length} authentic route captures to ${path.relative(rootDir, filmDir)}`);
