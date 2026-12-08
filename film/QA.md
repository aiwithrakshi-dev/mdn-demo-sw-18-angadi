<!-- Angadi film · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Film QA gate — original render

**Overall result: BLOCKED / RELEASE NOT APPROVED.** This report covers the existing original master at `film/output/angadi-product-film-1080p.mp4` and its existing feature clips only. It does not approve or pre-approve the parent’s corrected rerender. The original render has a fatal visual defect: its browser panes are blank because `render.mjs:114` supplies `clips/<id>.mp4` and `captures/<id>.png`, while the HTTP server serves from the film root and the assets are under `film/public/clips/` and `film/public/captures/`. The intro phone is also a stylized gradient placeholder, not a real UI capture.

## Measured final artifacts

| Artifact | Measured facts |
|---|---|
| `output/angadi-product-film-1080p.mp4` | 4,513,835 bytes; 123.500 s; 1920×1080; H.264; nominal/average 30/30 fps; AAC-LC 48 kHz mono; metadata title `Angadi product film`, artist `mydesignnexus`, exact credit comment present |
| Seven feature clips (`output/clips/02-storefront.mp4` through `08-repeat-buyers.mp4`) | All playable, 1920×1080, H.264 + AAC-LC 48 kHz mono, nominal `r_frame_rate=30/1`; durations/sizes: 02 17.580333 s / 720,903 B; 03 17.149667 s / 694,698 B; 04 17.638997 s / 789,764 B; 05 17.635313 s / 781,826 B; 06 17.685667 s / 755,301 B; 07 16.634000 s / 750,203 B; 08 16.634000 s / 765,733 B |
| Authored structure | 9 chapters, 7 feature chapters, 18 beats, 256 authored tokens; `timeline.json` status `measured_audio_ready`; master duration 123.5 s |

SHA-256 references for the master and all seven feature clips are in `sync-results.json`.

## Gate table

| Gate | Result | Evidence / strict interpretation |
|---|---|---|
| Master format/playability | **PASS (media only)** | ffprobe confirms 1920×1080, 30 fps, 123.500 s, H.264 video, AAC-LC 48 kHz mono audio. This is not a product-demo pass. |
| Script structure | **PASS** | 9 chapters / 7 features / 256 authored tokens; exact opening and closing script lines are present in `script.json`. |
| Final-mix transcription | **AVAILABLE; WER FAIL** | Local word-level Manus STT completed on the final master (`output/angadi-product-film-1080p_transcription_20261204_074047.json`). Direct case/punctuation-normalized comparison: 256 reference tokens, 248 hypothesis tokens, edit distance 18, WER **7.031%**. Strict gate is under 5%. Not silently normalized for numeric spelling. Notable deviation: authored `English, Kannada, and Hindi`; STT heard `Hindi, Kannada, or Hindi`; outro number words were recognized as grouped numerals. |
| Chapter audio starts | **PASS for audio timing only** | Final STT first-word offsets are 0–20 ms from the measured chapter cuts. Picture offsets are not inferred. Full chapter and beat rows are in `sync-results.json`. |
| 18 beat audio rows | **PASS for measured audio timing only** | Final STT first-word offsets are recorded for all 18 beats. All `pictureOffsetMs` values remain null. Click/bullet/highlight timing is not claimed. |
| Authentic UI / whole-film understanding | **FAIL — fatal** | Direct samples at 30 s (storefront), 60 s (checkout), and 90 s (shipping) show fully blank beige browser panes. At 10 s the browser is empty and the phone is a gradient placeholder. The 115 s frame is only the outro card. The whole-film local analyzer independently reports no real UI in chapters 1–8. |
| Capture provenance | **SOURCE EVIDENCE ONLY** | `capture-log.json` records real authenticated route loads and actions, including checkout quote, two confirmed COD-order records, order-board movement/batch action, tracking saves, and customer/report navigation. Those source captures are not visible in the original master because of the render path defect; do not count them as rendered visual passes. |
| Persistent badge | **UNVERIFIED, NOT PASS** | Badge is visibly present in the five sampled frames (10/30/60/90/115 s), but no every-one-second OCR/frame sweep was completed. |
| Outro contact/credit OCR | **UNVERIFIED, NOT PASS** | Direct 115 s frame visibly shows `WhatsApp Contact: +91 8861 241984`, `Design & developed by mydesignnexus — https://www.mydesignnexus.in/`, and the contact card. Tesseract was unavailable, so this is not an OCR pass. |
| Loudness | **FAIL** | Fresh ffmpeg `loudnorm` measurement of the final file: integrated **−16.96 LUFS** (inside −16 to −17 target), true peak **−1.31 dBTP** (fails required ≤ −1.50 dBTP), LRA 3.60 LU. The `output_tp=-1.50` value printed by the filter is a hypothetical normalized output, not the measured file. |
| Music-under-speech / clipping | **UNVERIFIED** | No separate speech/music stem comparison or clipping audit was completed in this bounded pass. |
| 720p readability | **UNVERIFIED** | Existing 720p artifact was not used to claim a readability pass. |
| Feature clips | **NOT APPROVED** | Files are present and probeable, but they inherit the original blank-UI render defect; nominal 30 fps does not establish valid UI coverage or action timing. |
| Upload/hosting | **NOT APPLICABLE** | No public upload or hosting was performed. |

## Direct visual evidence

Saved under the allowed evidence folder: `film/qa-evidence/original-frame-10s.png`, `original-frame-30s.png`, `original-frame-60s.png`, `original-frame-90s.png`, and `original-frame-115s.png`. The 30/60/90 s frames are fatal blank-pane evidence; the 10 s frame shows the fake gradient phone; the 115 s frame shows the closing card. No claim is made that the sampled frames represent every frame.

## Coverage discipline

The eight output clip labels are not eight feature-coverage passes, and the 30-row `coverage.md` matrix is not proof that 40 visual features were rendered. The original render provides no real UI evidence for the seven feature chapters. Keep all feature/action rows blocked until the corrected render is independently inspected.

## Required disposition

Do not publish, share, or mark release-ready. The focused source fix is to make renderer asset URLs resolve to `public/clips/<id>.mp4` and `public/captures/<id>.png`, replace the intro gradient-phone placeholder with the real capture, then rerender to a separate output directory and repeat final STT/WER, loudness, every-sample badge/OCR, 720p, whole-film, and all 18 picture/action timing checks.
