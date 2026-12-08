<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Corrected draft QA — NOT RELEASE APPROVED

**Verdict: FAIL / DRAFT ONLY. No upload, landing-page release, or publication is approved.** This report covers `film/output-verified-paths/`, not the historical original in `film/output/`. The original `QA.md`, `SYNC_REPORT.md`, and `sync-results.json` remain historical and unchanged.

The asset-path, HTTP byte-range, seeked-media, GSAP-time, highlight-placement and real-phone changes allowed real UI to appear in the exported film. They did **not** solve the source recordings' loading/skeleton frames or establish correct narration/action timing. The film still fails acceptance.

## Measured exports

Measured with `python3 film/scripts/inspect-draft.py`; complete probes, hashes and actual input loudness are in `corrected-draft-results.json`.

| Artifact | Measurements | Status |
|---|---|---|
| 1080p MP4 | 5,813,881 bytes; 123.500 s; 1920×1080; H.264 High; 30 fps; AAC 48 kHz; moov before mdat | Media properties pass only; under 40 MB |
| 720p MP4 | 4,884,491 bytes; 123.500 s; 1280×720; H.264 High; 30 fps; AAC 48 kHz; faststart | Media properties pass only |
| 1080p WebM | 5,805,187 bytes; 123.528 s; 1920×1080; VP9/Opus 48 kHz; 30 fps | Media properties pass only |
| Eight intro/feature clips | All probeable H.264 High + AAC 48 kHz, 1920×1080, 30 fps, faststart; each includes a three-second outro | Not release-approved; inherit visual/sync defects |
| Artist/comment metadata | `mydesignnexus`; exact required credit comment | Present in probed exports |
| Integrated loudness | **−17.46 LUFS**, measured final-file input | **FAIL**, outside −17 to −16 |
| True peak | **−1.85 dBTP**, measured final-file input | Passes ≤−1.50 ceiling |
| Loudness range | 3.60 LU | Measurement only |

Master SHA-256: `84b1bf0824e6e435c180c3cccbe2d0e2a7b53308de7d0a674162ad116771fcfa`.

The `−16.5 LUFS / −2.0 dBTP` filter setting was a processing target, not an achieved measurement. The values above use `input_i` and `input_tp` from a fresh ffmpeg measurement, not hypothetical normalized output values.

Clip durations in chapter order, including mini-outros: intro 19.821333 s; storefront 20.188000 s; replies 17.888000 s; checkout 14.021333 s; pay/confirm 14.021333 s; board 14.021333 s; labels/tracking 14.021333 s; repeat buyers 16.488000 s. These do not cure the source chapter-duration exceptions.

## Picture and whole-film review

Representative final-export frames were extracted at 10, 25, 40, 54, 67, 80, 93, 106 and 118 seconds; 720p frames at 25, 54, 93 and 118 seconds. Evidence is retained locally in `film/qa-evidence/corrected-draft/`.

Direct inspection confirms real product UI at 25 seconds and a real storefront phone in the introduction, replacing the prior gradient placeholder. However, the 10-second Today view contains loading skeletons; the 54-second checkout view says “Opening the shop…”; the 80-second order-board view and 93-second shipping list still show skeleton content. This is not a valid final demonstration of those features. The 118-second outro visibly contains the required contact number and full credit. These observations are representative samples, not a frame-complete pass.

A separate full-file `manus-analyze-video` review also rejected the draft. Its approximate chapter observations were: real intro/storefront UI; loading panes during replies, checkout, pay/confirm, board and labels/tracking narration; an especially weak customer-to-reports sequence with empty/loading customer content. It observed legible editorial text and a persistent watermark, but model observations do not establish every-frame OCR or subsecond sync. Its exact timestamp descriptions are approximate, not authoritative action timing.

**720p:** sampled editorial headlines are readable, but loading views do not demonstrate the required commerce actions; no complete small-text/readability pass is claimed.

## Gates still failed or unverified

- Canonical coverage remains **40/40 `UNCOVERED`** for strict final visual validation. Script/source references are not visual acceptance.
- Final corrected-mix WER was **not remeasured**. Historical original WER is 7.031% and fails the under-5% rule; it must not be relabelled as a new measurement.
- Eighteen picture offsets, individual bullet reveals, click offsets, highlight offsets, and word-accurate chapter picture cuts remain unverified. Several sampled visual/narration mismatches are confirmed.
- There are nine chapter WAVs rather than eighteen independently generated beat WAVs; chapter-duration exceptions remain.
- Demo ribbons remain visible, contrary to the capture specification. The source screen recording used the documented Playwright fallback rather than the required headed capture dimensions.
- Every-one-second badge/contact/headline OCR, stem-level music-to-speech measurement, silence/clipping review and complete 720p watch have not passed.
- The final master predates the last seller-brand accessibility/public-demo counter repairs, so it is not a release recording of the final code checkpoint.

## Exact next steps

Finish the UI and feature audits first. Then rewrite/map the narration to all forty canonical features, generate one Manus WAV per beat with acceptable chapter lengths, record stable loaded UI after explicit data-ready assertions, omit demo banners in recording mode, and drive clicks/reveals from measured word timing. Use two-pass loudness normalization with peak headroom and remeasure the encoded final mix. Rerender and repeat WER, action/picture sync, OCR, music/silence, 720p and whole-film review. Update the canonical release evidence only when every condition passes. Keep `syncPassed` false and do not upload or publish until the fail-closed release command genuinely passes.
