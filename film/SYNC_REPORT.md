<!-- Angadi film · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Film sync report — original render

**Status: AUDIO TIMING MEASURED; FINAL RELEASE BLOCKED.** The final master was transcribed locally with Manus word timestamps. Chapter-start audio offsets are within 0–20 ms, but this is not a picture-sync pass: the original render shows blank browser panes/placeholder content, so no UI, bullet, click, highlight, or action offset is claimed. The exact 18-row machine-readable record is `film/sync-results.json`.

## Final STT / authored script comparison

- Source: `output/angadi-product-film-1080p.mp4`, duration 123.5 s, local word-level STT JSON: `output/angadi-product-film-1080p_transcription_20261204_074047.json`.
- Direct comparison: 256 authored tokens vs 248 recognized tokens; edit distance 18; **WER 7.031%**. Strict threshold is `<5%`, therefore **FAIL**.
- Main deviations include `English, Kannada, and Hindi` versus STT `Hindi, Kannada, or Hindi`, `mydesignnexus` versus `My Design Nexus`, and authored spoken number words versus grouped numeric recognition. Numeric spelling was not silently normalized.

## Chapter-start audio checks

| Chapter | Cut (s) | Final STT first word (s) | Audio offset | Picture status |
|---|---:|---:|---:|---|
| 01-introduction | 0.00 | 0.02 | +20 ms | **UNVERIFIED / FAIL** — intro browser empty; gradient phone placeholder |
| 02-storefront | 17.38 | 17.40 | +20 ms | **UNVERIFIED / FAIL** — browser pane blank |
| 03-reply-kit | 35.14 | 35.16 | +20 ms | **UNVERIFIED / FAIL** — browser pane blank |
| 04-checkout-whatsapp | 50.58 | 50.60 | +20 ms | **UNVERIFIED / FAIL** — browser pane blank |
| 05-pay-confirm | 62.18 | 62.20 | +20 ms | **UNVERIFIED / FAIL** — browser pane blank |
| 06-order-board | 73.78 | 73.78 | 0 ms | **UNVERIFIED / FAIL** — browser pane blank |
| 07-labels-tracking | 85.38 | 85.40 | +20 ms | **UNVERIFIED / FAIL** — browser pane blank |
| 08-repeat-buyers | 96.98 | 97.00 | +20 ms | **UNVERIFIED / FAIL** — browser pane blank |
| 09-outro | 111.02 | 111.02 | 0 ms | **UNVERIFIED / FAIL** — only outro card is visible |

## Beat/action interpretation

`sync-results.json` contains one row for each of the 18 authored beats, including measured timeline start/end, final-STT first/last word times, audio offset, cue type, and `pictureOffsetMs: null`. Source action-log times are retained only as provenance and are explicitly marked **not word-aligned**; they are relative to the original real-route capture clips, not final-film times. Do not convert them into click/highlight timing claims.

The original renderer’s path defect is confirmed at `scripts/render.mjs:114`: it passes `clips/<id>.mp4` and `captures/<id>.png` while the server resolves under the film root and the real assets live under `public/`. Direct original-film evidence is saved in `qa-evidence/` at 10, 30, 60, 90, and 115 seconds. At 30/60/90 seconds the browser panes are blank beige; at 10 seconds the phone is a stylized gradient placeholder. This is a fatal visual gate failure, not a timing ambiguity.

## Remaining blocked gates

- Picture/chapter/beat sync: **blocked** until corrected rerender is independently reviewed.
- Bullet reveals, clicks, and highlights: **blocked**; no word-aligned final-picture action evidence exists.
- Badge every-one-second presence: **unverified**, despite visibility in the five sampled frames.
- Outro OCR: **unverified** because Tesseract is unavailable; direct visual sample is not an OCR pass.
- Final loudness: **FAIL** on measured true peak −1.31 dBTP against required ≤ −1.50 dBTP (integrated −16.96 LUFS is in range).
- Release: **NOT APPROVED**; no public hosting/upload performed.
