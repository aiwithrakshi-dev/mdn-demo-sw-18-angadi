<!-- Angadi film · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Angadi product film workspace

This folder is a reusable 1920×1080, 30 fps, split-column product-film workflow. It does not modify `client/`, `server/`, or `package.json`. The render page is HTML with a GSAP-powered, paused, seekable master scene; it is intentionally framework-neutral so the parent can run it from the existing workspace without adding dependencies.

## Current readiness

- **Overall release state: `BLOCKED / NOT APPROVED`.** `film/coverage.md` now contains all 40 canonical IDs from `docs/FEATURE_MATRIX.md`; its rows deliberately distinguish authored script evidence, real source footage, and final visual validation. It does not claim strict all-feature, all-click, all-bullet, or whole-film coverage.
- `script.json` is the source of truth: 9 chapters (introduction, 7 feature chapters, contact outro), 18 authored beats, exact Section 13 opening/closing, and 256 authored tokens.
- **Audio measurement is complete for 9 chapter WAVs, not 18 beat WAVs.** Raw sources are 24 kHz mono. `scripts/measure-audio.py` trims the measured speech envelope, resamples the derived master to 48 kHz mono, inserts 0.6 s inter-chapter holds, and regenerates `timeline.json`, captions, chapters, transcript, and `audio/measurement.json`. The measured narration master is 123.5 s.
- The timeline records chapter-duration exceptions rather than hiding them: introduction and storefront are over the nominal 15-second guidance; short feature chapters are held to the 11-second minimum. The exact seven-feature 11–15-second release gate remains open and is enforced by `film/scripts/release-check.mjs`.
- **Authentic route capture completed:** the current guarded capture has 9 real source clips and route screenshots in `film/public/captures/` and `film/public/clips/`, with no current `ECONNRESET` claim. The earlier checkout reset is superseded by the completed current capture record; source capture still does not equal final-film visual validation.
- Capture recording attempted to hide `.demo-ribbon`/`.seller-demo-banner`, but authoritative frame review found the demo banner in source frame content contrary to the film specification. Keep that caveat visible; do not claim a clean final frame. The approved source-image fallback is illustration-only, while the actual generated/source visuals appear photorealistic; no new assets are required for this pass.
- The corrected draft in `film/output-verified-paths/` was rendered after the path, HTTP byte-range, seeked-media, `timeline.time`, highlight-placement, and real-phone fixes. It remains a **draft, not QA-approved**. The earlier `film/output-corrected/` attempt stayed white because HTTP did not provide ranges and `currentTime` remained 0; that attempt was stopped.
- The current default film/release preflight is expected to fail its missing-coverage prerequisite until the parent wires the corrected render and release-check sequence. The `pnpm film` script exists, but script existence is not a render or release pass.

## Current QA boundary

The authoritative original QA remains blocked:

| Check | Current original result |
|---|---|
| Final-mix WER | **7.031% — FAIL** (strict gate under 5%) |
| Integrated loudness | **−16.96 LUFS — PASS** for the prior target range |
| True peak | **−1.31 dBTP — FAIL** against ≤ −1.50 dBTP |
| Original picture | **FAIL** — blank browser panes; intro gradient-phone placeholder |
| Corrected-draft QA | **NOT APPROVED** — no final visual, whole-watch, click, bullet, highlight, OCR, or release pass claimed |

The corrected draft’s normalization target was **−16.5 LUFS / −2.0 dBTP**. Fresh final-file measurement is **−17.46 LUFS (FAIL)** and **−1.85 dBTP (passes peak ceiling)**. Direct exported frames and independent whole-film review found loading/skeleton panes during narration. See [CORRECTED_DRAFT_QA.md](CORRECTED_DRAFT_QA.md) and `corrected-draft-results.json`; no release is approved. Historical original QA above remains unchanged in scope.

## Measured audio procedure

```bash
# Re-run local STT first if narration changes; then rebuild measured artifacts.
for f in film/audio/01-introduction.wav film/audio/02-storefront.wav film/audio/03-reply-kit.wav film/audio/04-checkout-whatsapp.wav film/audio/05-pay-confirm.wav film/audio/06-order-board.wav film/audio/07-labels-tracking.wav film/audio/08-repeat-buyers.wav film/audio/09-outro.wav; do
  manus-speech-to-text --granularity word --terminal-max-len-single=5000 "$f"
done
python3 film/scripts/measure-audio.py
```

The derived master is built from measured first/last speech timestamps, not old planned anchors. Authored captions use `script.json` text while `transcript.md` records STT evidence alongside each beat. Release checking additionally requires a non-empty exact file at `film/audio/<beat.id>.wav` for each of the 18 authored beat IDs; the current 9 chapter WAV set therefore does not satisfy that gate.

## Authentic capture procedure

Start the parent app at `http://localhost:3000` and run the guarded capture:

```bash
FILM_BASE_URL=http://localhost:3000 \
FILM_EMAIL='owner@mysurusilk.demo' \
FILM_PASSWORD='Demo@12345' \
HEADLESS=0 \
xvfb-run -a node film/scripts/capture-real-routes.mjs
```

The script logs in with `POST /api/v1/auth/login`, fetches the public shop, creates a real cart, calls the server quote endpoint, creates a real COD checkout order, and uses the returned private token for the buyer order route. It records real route anchors and selected actions in `capture-log.json`; no placeholder order token is accepted. The capture log is source-footage provenance only. It cannot turn a blank/placeholder final render into visual coverage.

## Render procedure

The root `pnpm film` command runs render followed by the release checker. It fails closed on unverified canonical coverage before an expensive release render. An explicit `--draft` render is possible for diagnosis, but cannot approve or publish media. Direct scripts remain available:

```bash
node film/scripts/render.mjs --plan
node film/scripts/render.mjs
node film/scripts/release-check.mjs
```

The renderer expects `film/audio/narration.wav`, `film/public/captures/*.png`, and a real `film/public/clips/<chapter>.mp4` for every chapter. It renders the paused GSAP scenes at 1920×1080/30 fps, creates an owned synthesized pad bed, mixes/fades the narration and bed, and writes MP4/720p/WebM/poster/caption/chapter/clip outputs under `film/output/` only after capture preflight passes. The separate checker emits status only and never uploads, deploys, or publishes.

## Required publication gate

After the corrected render, measure final-mix STT/WER, ffprobe media properties, integrated loudness/true peak, one-second watermark/OCR samples, 720p readability, whole-film understanding, all 18 picture/action rows, bullet reveals, click timing, highlight placement, and every canonical coverage row. Update `SYNC_REPORT.md` and `QA.md` only when each row is supported by evidence. The corrected draft is not a pre-approval, and no manifest, upload, hosting, or release claim is allowed while any gate is blocked.

## Credits

Every film frame is intended to carry the persistent `mydesignnexus / mydesignnexus.in` badge. The contact outro and metadata use the exact required credit: `Design & developed by mydesignnexus — https://www.mydesignnexus.in/` and `WhatsApp Contact: +91 8861 241984`.
