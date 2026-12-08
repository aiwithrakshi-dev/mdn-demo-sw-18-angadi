<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Angadi engineering handoff — 4 December 2026

## Delivery boundary

**Not production-ready or acceptance-complete.** Automatic publication is disabled. No publication, media upload, or permanent live URL is claimed. All **13 deployed acceptance boxes remain open**. Use the Manus Preview to inspect the implementation; saving a checkpoint is not publication.

## Demo access

All six accounts use password **`Demo@12345`**.

| Email | Role | Shop/entry |
|---|---|---|
| `owner@mysurusilk.demo` | Owner | `/s/mysurusilk` |
| `packer@mysurusilk.demo` | Staff | `/s/mysurusilk` |
| `owner@chaicrumbs.demo` | Owner | `/s/chaicrumbs` |
| `owner@hassanhandmade.demo` | Owner | `/s/hassanhandmade` |
| `staff@hassanhandmade.demo` | Staff | `/s/hassanhandmade` |
| `admin@angadi.demo` | Platform admin | `/admin` |

The three relative storefronts above are working demo routes, not published URLs.

## Verified local evidence

- Original seed: **180 products, 400 orders, 260 customers, 70 repeat buyers**; v19 reconciliation found zero aggregate/history/missing-shipment mismatches. Preserve separate fictional QA rows.
- Final source: TypeScript, production build, **17 tests in 5 files**, zero reported design-lint violations and the source/bundle credit guard pass.
- Core API: **17/17** checks pass again after the managed server restart, including six demo sign-ins and selected tenant/token/role/COD guards. This is not the exhaustive persistence/role matrix.
- Local production PWA: **5/5** checks pass for control, cached orders, private-buyer-cache exclusion and logout purge/no recovery. Physical Android/deployed/cross-account acceptance remains open.
- UI: **416-entry latest-evidence composite**, not a fresh full run. The subsequent order-detail brand-name repair passes **6/6** width/theme cases with no overflow, serious/critical axe or console/page errors. Neither result closes Section 15.
- Public demo counters now match authenticated dashboard/raw managed database semantics: paid nonterminal sales today, confirmed to pack, packed to ship.
- Official sample label/slip are real one-page A6 API PDFs; both Code 128 barcodes decoded. Sender address is present; labels omit designer credit and slips include it. Broader PDF/private-upload/storage tests remain open.
- Final build: **172.24 KB root + 144.00 KB seller = 316.24 KB gzip**, over the 220 KB seller-app budget. LCP/CLS/INP/Lighthouse are not accepted.

## Film — failed draft, not released

The corrected draft completed: **123.5 s**, 1080p/30 fps MP4, 720p MP4, WebM, poster, text tracks and eight intro/feature clips with mini-outros. The 1080p MP4 is 5,813,881 bytes and faststart; these are media-property passes only.

Fresh final-file measurement is **−17.46 LUFS (FAIL)** and **−1.85 dBTP (passes peak ceiling)**. Direct exported frames and independent whole-film review confirm loading/skeleton panes while narration describes actions. Corrected-final WER and strict picture/click/bullet/highlight offsets have not passed. Historical original WER remains 7.031% FAIL; do not relabel it as corrected-final measurement. Canonical coverage is **40/40 `UNCOVERED`** for strict final visual validation. The site keeps release gated and no draft is uploaded or embedded as an approved product film.

Read [corrected draft QA](../film/CORRECTED_DRAFT_QA.md), [canonical coverage](../film/coverage.md), [historical original sync](../film/SYNC_REPORT.md) and [historical original QA](../film/QA.md). Reproducibility assets are packaged separately from source; private sessions/tokens/recorder logs are excluded.

## Exact remaining sequence

1. Complete exhaustive UI inventory/state/role/viewport/geometry checks and expert scores; run keyboard, screen reader, zoom/text spacing/reflow and low-end Android evidence. Do not mistake the composite for full acceptance.
2. Implement/run the exhaustive enabled-control crawler and endpoint/role matrix; read back each mutation, restart the server and verify persistence. Prove concurrency/stock, UPI owner verification, COD reminders/flags, mixed batches, tracking and RTO.
3. Execute jobs with controlled timestamps/retries/idempotency and inspect database/outbox effects. Complete private-upload MIME/size/SSRF/timeout tests, signed-URL expiry, paid-vs-due/batch PDFs and deployed storage/QR proof.
4. Close performance, full PIN-directory provenance, requested skill-library, design-system/R3F and physical-device PWA gaps.
5. After UI/features stabilize, rewrite the film against all forty canonical features; generate eighteen beat WAVs, capture loaded UI without recording banners, map clicks/reveals to words, fix duration/loudness, rerender and repeat strict WER/sync/OCR/music/720p/whole-film QA. Keep release blocked until all checks genuinely pass.
6. Deploy only after local gates pass; verify runtime Chromium/ffmpeg, migrations, database/storage, routes, PWA and every deployed acceptance clause. Record a live URL only after successful authorized publication.

## Files and evidence

[README/setup](../README.md), [design system](../DESIGN.md), [outstanding work](OUTSTANDING.md), [test report](TEST_REPORT.md), [UI audit](UI_AUDIT_REPORT.md), [feature audit](FEATURE_AUDIT_REPORT.md), [acceptance](ACCEPTANCE.md), [order-detail recheck](ORDER_DETAIL_RECHECK.md), [PDF/story repair](PDF_STORY_REPAIR.md), [sample label](sample-label.pdf) and [sample packing slip](sample-packing-slip.pdf).

Requested captures are in `docs/screenshots/`, including storefront/product/checkout/UPI/COD, Today/orders/order-detail/labels/replies/inbox/customers and landing hero/film/contact. Raw 416-matrix screenshots are not included in the compact source archive.

A read-only intended-public-surface scan found no embedded actual session cookie, API key, bearer/JWT, signed/private URL or secret credential. Runtime token handling, demo credentials and synthetic fixtures are not secrets. Private ignored browser state and buyer-token artifacts are not delivered.

Design & developed by mydesignnexus — https://www.mydesignnexus.in/

WhatsApp Contact: +91 8861 241984
