#!/usr/bin/env node
/* Angadi film · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */

import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const filmDir = path.resolve(new URL('..', import.meta.url).pathname);
const rootDir = path.resolve(filmDir, '..');
const outputDir = process.env.FILM_OUTPUT_DIR ? path.resolve(process.env.FILM_OUTPUT_DIR) : path.join(filmDir, 'output');
const script = JSON.parse(await fs.readFile(path.join(filmDir, 'script.json'), 'utf8'));
const timeline = JSON.parse(await fs.readFile(path.join(filmDir, 'timeline.json'), 'utf8'));
const mode = process.argv.includes('--plan') ? 'plan' : 'render';
const width = 1920;
const height = 1080;
const fps = 30;
const audioPath = process.env.VOICE_WAV || path.join(filmDir, 'audio', 'narration.wav');
const gsapPath = path.join(rootDir, 'node_modules', 'gsap', 'dist', 'gsap.min.js');
const comment = 'Design & developed by mydesignnexus — https://www.mydesignnexus.in/';

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: rootDir, stdio: ['ignore', 'pipe', 'pipe'], ...options });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr?.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => code === 0 ? resolve({ stdout, stderr }) : reject(new Error(`${command} failed (${code}): ${stderr}`)));
  });
}
async function exists(file) { try { await fs.access(file); return true; } catch { return false; } }
async function probeDuration(file) {
  const result = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file]);
  return Number(result.stdout.trim());
}
function contentType(file) {
  const ext = path.extname(file).toLowerCase();
  return ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.mp4': 'video/mp4', '.webm': 'video/webm', '.png': 'image/png', '.wav': 'audio/wav', '.vtt': 'text/vtt' })[ext] || 'application/octet-stream';
}
function startServer() {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://film.local');
    const requested = url.pathname === '/' ? '/render.html' : url.pathname;
    const file = path.resolve(filmDir, `.${requested}`);
    if (!file.startsWith(filmDir)) { res.writeHead(403); res.end('Forbidden'); return; }
    try {
      const data = await fs.readFile(file);
      const headers = { 'Content-Type': contentType(file), 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
      if (range) {
        const start = Number(range[1]);
        const end = Math.min(data.length - 1, range[2] ? Number(range[2]) : data.length - 1);
        if (start > end || start >= data.length) { res.writeHead(416, { 'Content-Range': `bytes */${data.length}` }); res.end(); return; }
        res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Content-Length': end - start + 1 });
        res.end(data.subarray(start, end + 1));
      } else {
        res.writeHead(200, { ...headers, 'Content-Length': data.length });
        res.end(data);
      }
    } catch { res.writeHead(404); res.end('Not found'); }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}
function preflight() {
  const errors = [];
  if (script.format.width !== width || script.format.height !== height || script.format.fps !== fps) errors.push('script.json format must be 1920x1080 at 30 fps');
  if (script.chapters.length !== 9 || script.chapters.filter((c) => c.kind === 'feature').length !== 7) errors.push('script.json must have 1 intro, 7 features, and 1 outro');
  const words = script.chapters.flatMap((c) => c.beats).map((b) => b.text).join(' ').match(/\b[\w']+\b/g)?.length || 0;
  if (words < 250 || words > 300) errors.push(`narration is ${words} words; expected 250–300`);
  if (!script.chapters[0].beats[0].text.startsWith('Welcome to Angadi, the simple way for Instagram sellers to take orders on WhatsApp.')) errors.push('opening line is not exact');
  if (!script.chapters.at(-1).beats.at(-1).text.endsWith('to get started free today.')) errors.push('closing line is not exact');
  const coverage = fsSync.readFileSync(path.join(filmDir, 'coverage.md'), 'utf8');
  const featureMatrix = fsSync.readFileSync(path.join(rootDir, 'docs', 'FEATURE_MATRIX.md'), 'utf8');
  const featureIds = [...new Set(featureMatrix.match(/F-\d{2}/g) || [])];
  if (featureIds.length < 40) errors.push('feature matrix must contain all 40 known feature IDs');
  for (const id of featureIds) {
    const row = coverage.split('\n').find((line) => line.startsWith(`| ${id} |`));
    if (!row) errors.push(`coverage missing ${id}`);
    else if (!row.trim().endsWith('| VERIFIED |')) errors.push(`coverage unverified ${id}`);
  }
  const chapters = timeline.chapters.map((c) => c.id);
  for (const c of script.chapters) if (!chapters.includes(c.id)) errors.push(`timeline missing ${c.id}`);
  return errors;
}

const errors = preflight();
if (errors.length) {
  const draft = process.argv.includes('--draft') && errors.every((error) => error.startsWith('coverage missing') || error.startsWith('coverage unverified'));
  console.error(`Film preflight ${draft ? 'DRAFT ONLY — release blocked' : 'failed'}:\n- ${errors.join('\n- ')}`);
  if (!draft) process.exit(1);
}
if (mode === 'plan') {
  console.log(JSON.stringify({ status: 'ready_for_parent_audio_and_authentic_captures', words: script.chapters.flatMap((c) => c.beats).map((b) => b.text).join(' ').match(/\b[\w']+\b/g).length, durationPlan: script.format.targetDurationSeconds, voice: script.narration, requiredAudio: audioPath, requiredTimelineStatus: 'measured_audio_ready', requiredAssets: script.chapters.map((c) => `film/public/clips/${c.id}.mp4`) }, null, 2));
  process.exit(0);
}

if (timeline.status !== 'measured_audio_ready') {
  console.error('Render stopped: film/timeline.json is still planned_audio_pending. Measure Manus WAV beat durations and word timestamps first; no sync claim is made.');
  process.exit(1);
}
if (!(await exists(audioPath))) {
  console.error(`Render stopped: missing Manus narration WAV at ${audioPath}. Parent must provide VOICE_WAV or film/audio/narration.wav.`);
  process.exit(1);
}
for (const chapter of script.chapters) {
  const clip = path.join(filmDir, 'public', 'clips', `${chapter.id}.mp4`);
  if (!(await exists(clip))) {
    console.error(`Render stopped: missing authentic clip ${clip}. Run capture-real-routes.mjs after the real authenticated route exists.`);
    process.exit(1);
  }
}

await fs.mkdir(outputDir, { recursive: true });
const duration = await probeDuration(audioPath);
if (duration < 100 || duration > 130) { console.error(`Render stopped: narration duration ${duration.toFixed(2)}s is outside the required 100–130s range.`); process.exit(1); }
const server = await startServer();
const address = server.address();
const port = typeof address === 'object' && address ? address.port : 0;
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/render.html`, { waitUntil: 'load' });
if (!(await exists(gsapPath))) throw new Error(`GSAP bundle missing at ${gsapPath}`);
await page.addScriptTag({ path: gsapPath });
const renderScript = {
  ...script,
  chapters: script.chapters.map((chapter) => ({
    ...chapter,
    measuredStart: timeline.chapters.find((item) => item.id === chapter.id)?.chapterCut ?? chapter.plannedStart,
    measuredEnd: timeline.chapters.find((item) => item.id === chapter.id)?.plannedEnd ?? chapter.plannedEnd,
    measuredBeats: timeline.chapters.find((item) => item.id === chapter.id)?.beats ?? [],
    ...(chapter.kind === 'outro' ? {} : { clip: `public/clips/${chapter.id}.mp4`, poster: `public/captures/${chapter.id}.png` })
  }))
};
await page.evaluate((data) => window.__loadFilmScript(data), renderScript);
await page.waitForFunction(() => window.__filmReady && window.__filmReady());

const silentVideo = path.join(outputDir, 'silent-1080p.mp4');
const ffmpeg = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-vcodec', 'png', '-r', String(fps), '-i', '-', '-t', duration.toFixed(3), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silentVideo], { cwd: rootDir, stdio: ['pipe', 'ignore', 'pipe'] });
let ffmpegError = '';
ffmpeg.stderr.on('data', (chunk) => { ffmpegError += chunk.toString(); });
for (let frame = 0; frame < Math.ceil(duration * fps); frame += 1) {
  const time = frame / fps;
  await page.evaluate(async(t)=>{
    window.__setFilmTime(t);
    const video=document.querySelector('.scene.is-active video');
    if(!video)return;
    const wait=(name)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Film video '+name+' timed out: '+video.src)),10000);video.addEventListener(name,()=>{clearTimeout(timer);resolve()},{once:true});video.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('Film clip could not decode: '+video.src))},{once:true})});
    if(video.readyState<1)await wait('loadedmetadata');
    window.__setFilmTime(t);
    if(video.seeking)await wait('seeked');
    if(video.readyState<2)await wait('loadeddata');
  }, time);
  const png = await page.screenshot({ type: 'png' });
  if (!ffmpeg.stdin.write(png)) await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
  if (frame > 0 && frame % 150 === 0) console.log(`rendered frame ${frame}/${Math.ceil(duration * fps)} (${time.toFixed(2)}s)`);
}
ffmpeg.stdin.end();
await new Promise((resolve, reject) => { ffmpeg.on('close', (code) => code === 0 ? resolve() : reject(new Error(`frame encoder failed: ${ffmpegError}`))); });

const music = path.join(outputDir, 'music-bed.wav');
await run('ffmpeg', ['-y', '-f', 'lavfi', '-i', `aevalsrc=0.08*sin(2*PI*196*t)+0.04*sin(2*PI*247*t)+0.02*sin(2*PI*294*t):s=48000:d=${duration.toFixed(3)}`, '-af', 'lowpass=f=900,afade=t=in:st=0:d=1,afade=t=out:st=' + Math.max(0, duration - 1.5).toFixed(3) + ':d=1.5,volume=0.18', '-ar', '48000', '-ac', '2', music]);
const mixed = path.join(outputDir, 'angadi-product-film-1080p.mp4');
await run('ffmpeg', ['-y', '-i', silentVideo, '-i', audioPath, '-i', music, '-filter_complex', '[1:a]aresample=48000,volume=1.0[voice];[2:a]aresample=48000,volume=0.12[bed];[voice][bed]amix=inputs=2:duration=longest:dropout_transition=2,loudnorm=I=-16.5:TP=-2.0:LRA=7,afade=t=out:st=' + Math.max(0, duration - 1.5).toFixed(3) + ':d=1.5[a]', '-map', '0:v:0', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', '-metadata', 'title=Angadi product film', '-metadata', 'artist=mydesignnexus', '-metadata', `comment=${comment}`, mixed]);
const down = path.join(outputDir, 'angadi-product-film-720p.mp4');
await run('ffmpeg', ['-y', '-i', mixed, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', '-metadata', 'title=Angadi product film', '-metadata', 'artist=mydesignnexus', '-metadata', `comment=${comment}`, down]);
const webm = path.join(outputDir, 'angadi-product-film-1080p.webm');
await run('ffmpeg', ['-y', '-i', mixed, '-c:v', 'libvpx-vp9', '-crf', '32', '-b:v', '0', '-c:a', 'libopus', '-b:a', '128k', '-metadata', 'title=Angadi product film', '-metadata', 'artist=mydesignnexus', '-metadata', `comment=${comment}`, webm]);
await page.evaluate(async (t) => {
  window.__setFilmTime(t);
  const video = document.querySelector('.scene.is-active video');
  if (!video) return;
  if (video.readyState < 1) await new Promise((resolve) => video.addEventListener('loadedmetadata', resolve, { once: true }));
  window.__setFilmTime(t);
  if (video.seeking) await new Promise((resolve) => video.addEventListener('seeked', resolve, { once: true }));
}, Math.min(8.5, duration - 0.1));
const posterPng = path.join(outputDir, 'poster.png');
const posterWebp = path.join(outputDir, 'poster.webp');
await page.screenshot({ path: posterPng, type: 'png' });
const sharpModule = await import('sharp');
await sharpModule.default(posterPng).webp({ quality: 88 }).toFile(posterWebp);
await fs.copyFile(path.join(filmDir, 'captions.en.vtt'), path.join(outputDir, 'captions.en.vtt'));
await fs.copyFile(path.join(filmDir, 'chapters.vtt'), path.join(outputDir, 'chapters.vtt'));
await fs.copyFile(path.join(filmDir, 'transcript.md'), path.join(outputDir, 'transcript.md'));

const outroSource = path.join(outputDir, 'outro-3s.mp4');
await run('ffmpeg', ['-y', '-sseof', '-3', '-i', mixed, '-t', '3', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', outroSource]);
const clipManifest = [];
for (const chapter of renderScript.chapters.filter((c) => c.kind !== 'outro')) {
  const segment = path.join(outputDir, `${chapter.id}-segment.mp4`);
  const clip = path.join(outputDir, 'clips', `${chapter.id}.mp4`);
  await fs.mkdir(path.dirname(clip), { recursive: true });
  const measuredStart = chapter.measuredStart ?? chapter.plannedStart;
  const measuredEnd = chapter.measuredEnd ?? chapter.plannedEnd;
  await run('ffmpeg', ['-y', '-ss', String(measuredStart), '-i', mixed, '-t', String(measuredEnd - measuredStart), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', segment]);
  const list = path.join(outputDir, `${chapter.id}-concat.txt`);
  await fs.writeFile(list, `file '${segment.replaceAll("'", "'\\''")}'\nfile '${outroSource.replaceAll("'", "'\\''")}'\n`);
  await run('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', '-metadata', 'title=Angadi feature clip', '-metadata', 'artist=mydesignnexus', '-metadata', `comment=${comment}`, clip]);
  clipManifest.push({ chapter: chapter.id, path: path.relative(rootDir, clip), status: 'rendered_with_3s_contact_outro' });
}
await fs.writeFile(path.join(outputDir, 'render-manifest.json'), JSON.stringify({ status: 'rendered_pending_sync_report', duration, format: { width, height, fps }, audioPath, voice: script.narration, outputs: ['angadi-product-film-1080p.mp4', 'angadi-product-film-720p.mp4', 'angadi-product-film-1080p.webm', 'poster.webp'], clips: clipManifest, sync: 'NOT RUN — run sync-check.mjs with final STT before publishing' }, null, 2));
await browser.close();
server.close();
console.log(`Rendered ${duration.toFixed(2)}s film to ${path.relative(rootDir, mixed)} and companion outputs.`);
