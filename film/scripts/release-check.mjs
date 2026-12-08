#!/usr/bin/env node
/* Angadi film · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const scriptDir = path.dirname(new URL(import.meta.url).pathname);
const rootDir = path.resolve(scriptDir, '..', '..');
const filmDir = path.join(rootDir, 'film');
const syncPath = path.join(filmDir, 'sync-results.json');
const timelinePath = path.join(filmDir, 'timeline.json');
const canonicalPath = path.join(rootDir, 'docs', 'FEATURE_MATRIX.md');
const coveragePath = path.join(filmDir, 'coverage.md');
const FEATURE_CHAPTER_MIN_SECONDS = 11;
const FEATURE_CHAPTER_MAX_SECONDS = 15;
const PICTURE_OFFSET_LIMIT_MS = 250;

const reasons = [];

function add(condition, message) {
  if (!condition) reasons.push(message);
}

function resolveFromFilm(filePath) {
  if (path.isAbsolute(filePath)) return filePath;
  if (filePath.startsWith('film/')) return path.resolve(rootDir, filePath);
  return path.resolve(filmDir, filePath);
}

function tableRows(markdown) {
  return markdown.split(/\r?\n/)
    .filter((line) => /^\|\s*F-\d+\s*\|/.test(line))
    .map((line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim()));
}

function canonicalRows(markdown) {
  const rows = tableRows(markdown);
  return rows.map((cells) => ({ id: cells[0], feature: cells[1] }));
}

function coverageRows(markdown) {
  const rows = tableRows(markdown);
  return rows.map((cells) => ({
    id: cells[0],
    feature: cells[1],
    status: cells[cells.length - 1],
  }));
}

async function readJson(filePath, label) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch (error) {
    reasons.push(`${label} unreadable: ${error.message}`);
    return null;
  }
}

async function sha256(filePath) {
  const hash = crypto.createHash('sha256');
  const data = await fs.readFile(filePath);
  return hash.update(data).digest('hex');
}

async function checkSync(sync) {
  add(sync?.status === 'PASS', `sync-results.json status must be PASS; found ${JSON.stringify(sync?.status)}`);
  add(sync?.overallRelease === 'APPROVED', `sync-results.json overallRelease must be APPROVED; found ${JSON.stringify(sync?.overallRelease)}`);

  const masterRecord = sync?.mediaMeasurements?.master;
  const artifactSha = sync?.artifactSha256 && typeof sync.artifactSha256 === 'object' ? sync.artifactSha256 : {};
  const artifactKey = Object.keys(artifactSha).find((key) => /angadi-product-film-1080p\.mp4$/.test(key));
  const recordedPath = masterRecord?.path || artifactKey;
  add(Boolean(recordedPath), 'final master path is missing from sync-results.json');
  add(Boolean(artifactKey), 'final master SHA-256 entry is missing from sync-results.json artifactSha256');
  if (recordedPath && artifactKey) {
    const masterPath = resolveFromFilm(recordedPath);
    try {
      const actual = await sha256(masterPath);
      add(actual === artifactSha[artifactKey], `final master SHA-256 mismatch for ${masterPath}`);
    } catch (error) {
      reasons.push(`final master is unreadable at ${masterPath}: ${error.message}`);
    }
  }

  const metadataSyncPassed = sync?.metadata?.syncPassed;
  add(metadataSyncPassed === true, `metadata.syncPassed must be true for full-film release; found ${JSON.stringify(metadataSyncPassed)}`);

  const beats = Array.isArray(sync?.beats) ? sync.beats : [];
  add(beats.length === 18, `sync-results.json must contain exactly 18 beat rows; found ${beats.length}`);
  for (const beat of beats) {
    add(beat.pictureStatus === 'PASS', `${beat.beat || '<missing beat>'} pictureStatus must be PASS; found ${JSON.stringify(beat.pictureStatus)}`);
    add(Number.isFinite(beat.pictureOffsetMs), `${beat.beat || '<missing beat>'} pictureOffsetMs must be numeric and non-null`);
    if (Number.isFinite(beat.pictureOffsetMs)) {
      add(Math.abs(beat.pictureOffsetMs) <= PICTURE_OFFSET_LIMIT_MS, `${beat.beat || '<missing beat>'} pictureOffsetMs ${beat.pictureOffsetMs} exceeds ±${PICTURE_OFFSET_LIMIT_MS} ms`);
    }
  }
}

async function checkTimeline(timeline) {
  const chapters = Array.isArray(timeline?.chapters) ? timeline.chapters : [];
  const featureChapters = chapters.filter((chapter) => chapter.kind === 'feature');
  add(featureChapters.length === 7, `timeline.json must contain 7 feature chapters; found ${featureChapters.length}`);
  for (const chapter of featureChapters) {
    const duration = Number(chapter.visualDuration ?? chapter.measuredDuration ?? chapter.speechDuration);
    add(Number.isFinite(duration), `${chapter.id} measured chapter duration is missing`);
    if (Number.isFinite(duration)) {
      add(duration >= FEATURE_CHAPTER_MIN_SECONDS && duration <= FEATURE_CHAPTER_MAX_SECONDS,
        `${chapter.id} measured chapter duration ${duration.toFixed(2)} s is outside ${FEATURE_CHAPTER_MIN_SECONDS}–${FEATURE_CHAPTER_MAX_SECONDS} s`);
    }
  }

  const beats = chapters.flatMap((chapter) => Array.isArray(chapter.beats) ? chapter.beats : []);
  add(beats.length === 18, `timeline.json must contain exactly 18 authored beats; found ${beats.length}`);
  for (const beat of beats) {
    const wavPath = path.join(filmDir, 'audio', `${beat.id}.wav`);
    try {
      const stat = await fs.stat(wavPath);
      add(stat.isFile() && stat.size > 0, `beat WAV ${path.relative(rootDir, wavPath)} must be a non-empty file`);
    } catch {
      reasons.push(`missing beat WAV ${path.relative(rootDir, wavPath)}`);
    }
  }
}

async function checkCoverage(canonicalMarkdown, coverageMarkdown) {
  const canonical = canonicalRows(canonicalMarkdown);
  const coverage = coverageRows(coverageMarkdown);
  add(canonical.length === 40, `canonical feature matrix must contain 40 rows; found ${canonical.length}`);
  add(coverage.length === 40, `film/coverage.md must contain exactly 40 canonical rows; found ${coverage.length}`);

  const canonicalIds = canonical.map((row) => row.id);
  const coverageIds = coverage.map((row) => row.id);
  add(JSON.stringify(coverageIds) === JSON.stringify(canonicalIds), 'coverage IDs/order must exactly match docs/FEATURE_MATRIX.md F-01 through F-40');
  for (let index = 0; index < Math.min(canonical.length, coverage.length); index += 1) {
    const expected = canonical[index];
    const actual = coverage[index];
    add(actual.id === expected.id, `coverage row ${index + 1} ID mismatch: expected ${expected.id}, found ${actual.id}`);
    add(actual.feature === expected.feature, `${expected.id} feature name must exactly match canonical matrix`);
    add(actual.status === 'VERIFIED', `${actual.id} must end with status VERIFIED; found ${JSON.stringify(actual.status)}`);
  }
}

async function main() {
  const [sync, timeline] = await Promise.all([
    readJson(syncPath, 'sync-results.json'),
    readJson(timelinePath, 'timeline.json'),
  ]);
  let canonicalMarkdown = '';
  let coverageMarkdown = '';
  try {
    [canonicalMarkdown, coverageMarkdown] = await Promise.all([
      fs.readFile(canonicalPath, 'utf8'),
      fs.readFile(coveragePath, 'utf8'),
    ]);
  } catch (error) {
    reasons.push(`coverage input unreadable: ${error.message}`);
  }

  if (sync) await checkSync(sync);
  if (timeline) await checkTimeline(timeline);
  if (canonicalMarkdown && coverageMarkdown) await checkCoverage(canonicalMarkdown, coverageMarkdown);

  if (reasons.length === 0) {
    process.stdout.write('STATUS: PASS\n');
    return;
  }
  process.stdout.write('STATUS: FAIL\n');
  for (const reason of reasons) process.stdout.write(`REASON: ${reason}\n`);
  process.exitCode = 1;
}

await main();
