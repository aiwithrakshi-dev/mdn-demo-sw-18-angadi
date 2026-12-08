/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const origin = process.env.AUDIT_BASE_URL;
if (!origin) throw new Error('Set AUDIT_BASE_URL to the managed Preview origin. Direct localhost bypasses managed storage.');
const browser = await chromium.launch();
const results = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const mediaBeforePlay = [];
    page.on('request', request => {
      if (/\.(mp4|webm)(?:\?|$)/.test(request.url())) mediaBeforePlay.push(true);
    });
    await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('#film-play').waitFor();
    assert.equal(await page.locator('#film-title').innerText(), 'The Angadi product walkthrough');
    assert(await page.locator('#film').evaluate(section => Boolean(section.previousElementSibling?.querySelector('.hero'))));
    assert.equal(await page.locator('#film video').count(), 0);
    assert.equal(mediaBeforePlay.length, 0, 'Video must not download before the user plays it.');
    await page.getByRole('button', { name: 'Watch the product film', exact: true }).click();
    await page.waitForFunction(() => document.activeElement?.id === 'film-play');
    await page.locator('#film-play').click();
    await page.waitForFunction(() => {
      const v = document.querySelector('#film video');
      return v && v.readyState >= 2 && !v.paused && v.currentTime > 0.3;
    }, { timeout: 30000 });
    await page.waitForFunction(() => {
      const v = document.querySelector('#film video');
      return v?.textTracks[0]?.cues?.length > 0;
    }, { timeout: 15000 });
    const media = await page.locator('#film video').evaluate(v => ({
      width: v.videoWidth, height: v.videoHeight, duration: v.duration,
      currentTime: v.currentTime, paused: v.paused, controls: v.controls,
      playsInline: v.playsInline, preload: v.preload, autoplay: v.autoplay,
      source: new URL(v.currentSrc).pathname,
      captions: { mode: v.textTracks[0]?.mode, cues: v.textTracks[0]?.cues?.length },
      chaptersTrack: Boolean(v.querySelector('track[kind="chapters"]')),
    }));
    assert.equal(media.width, width === 390 ? 1280 : 1920);
    assert.equal(media.autoplay, false);
    assert(media.controls && media.playsInline && media.chaptersTrack);
    assert.equal(media.captions.mode, 'showing');
    await page.getByRole('button', { name: 'Labels & tracking', exact: true }).click();
    await page.waitForFunction(() => {
      const v = document.querySelector('#film video');
      return v && v.currentTime >= 85.3 && !v.seeking && v.readyState >= 2;
    });
    await page.locator('#film video').evaluate(v => v.pause());
    await page.getByRole('button', { name: 'Read the transcript', exact: true }).click();
    assert.equal(await page.locator('#film .transcript section').count(), 9);
    await page.getByRole('button', { name: 'Close transcript', exact: true }).click();
    assert.equal(await page.locator('#film [role="alert"]').count(), 0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
    assert.deepEqual(errors, []);
    await page.locator('#film').screenshot({ path: `docs/screenshots/walkthrough-${width === 390 ? 'phone' : 'desktop'}.png` });
    results.push({ width, status: 'PASS', immediatelyAfterHero: true, noMediaDownloadBeforePlay: true, heroButtonFocusesPlay: true, playback: media, chapterSeek: 'PASS', transcriptSections: 9, overflow, errors });
    await page.close();
    console.log(`PASS walkthrough ${width}px`, JSON.stringify(media));
  }
} finally {
  await browser.close();
  await fs.writeFile('docs/audit/film-embed-results.json', JSON.stringify({ scope: 'Landing embed playback only; not full film-content acceptance', results }, null, 2) + '\n');
}
