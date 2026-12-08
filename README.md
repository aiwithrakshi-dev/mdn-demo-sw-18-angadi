# Angadi

**MDN-DEMO-SW-18** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-18 |
| Live demo | https://angadi-4kjkap2p.manus.space/ |
| Prompt | https://drive.google.com/file/d/1FpvTzK04Boa2xdsYid4RKIeFtoPE9O2c/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/1qN6Nxf0YveX2tsEuuNikV4zcDQ10dvvm/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Angadi

Instagram-to-WhatsApp commerce for small sellers: a public storefront, reply kit, fair checkout, direct UPI or buyer-confirmed COD, order board, packing PDFs, tracking and repeat-buyer records. Built with React 19, TypeScript, Vite, Express, managed MySQL/Drizzle, Radix, Recharts, GSAP, sharp, Playwright and FFmpeg. No external database, payment gateway, billing or automatic real social messaging is used.

## Setup and scripts

Node 22; pnpm 10.18.0. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Use the project Preview. `pnpm build` compiles client/server and `pnpm start` runs the production build. Docker installs Chromium, FFmpeg and Noto fonts. Additive schema setup and version-gated demo seeding run on boot. `pnpm seed` preserves existing data; it is not a destructive reset.

Manus supplies `DATABASE_URL`, `MANUS_API_URL`, and `MANUS_API_KEY` privately. Never expose these to the client or logs. Runtime options: `PORT=3000`, `APP_URL` (canonical origin), `DEMO_MODE=true` for the demonstration, and `JOB_CONCURRENCY=2`. Sessions use random hashed tokens, not a signing-secret scheme.

Checks: `pnpm check`, `pnpm test`, `pnpm lint:design`, `pnpm check:credits`, `pnpm audit:ui`, `pnpm audit:api`, `pnpm audit:click`, and `pnpm film`. Audit commands have the scope recorded in their reports; the click command is a smoke flow, not an exhaustive control crawler.

## Demo accounts

All passwords: **Demo@12345**.

| Email | Role | Shop |
|---|---|---|
| owner@mysurusilk.demo | Owner | /s/mysurusilk |
| packer@mysurusilk.demo | Staff | /s/mysurusilk |
| owner@chaicrumbs.demo | Owner | /s/chaicrumbs |
| owner@hassanhandmade.demo | Owner | /s/hassanhandmade |
| staff@hassanhandmade.demo | Staff | /s/hassanhandmade |
| admin@angadi.demo | Platform admin | /admin |

The original seed has three shops, 180 illustrated products, 400 orders and 260 customers: products 80/40/60, orders 200/100/100, and customers 110/80/70 by shop. The repaired seed has 140 delivered orders belonging to 70 repeat customers; aggregate, seed-history and shipment reconciliation is clean after the v19 repair. Real tests add clearly fictional persisted records to the same managed database and are preserved separately. See docs/SEED_REPORT.md.

## Current phase status (2026-12-04)

Local verification is meaningful but not acceptance-complete: TypeScript is clean; **17 Vitest tests across 5 files pass** (including the structured-variant React-crash, quantity and paise regressions); design-literal lint reports 0 violations; and the recorded API audit is 17/17. The historical extended audit remains 20 pass, 1 historical direct-development-storage failure and 2 warnings. The newer focused live repair pass is green: the fresh label is 31,595 bytes/one A6 page with a From block, the fresh packing slip is 38,449 bytes/one A6 page with From plus the exact Section 14 credit and COD-due marker, both barcodes decode Code 128, and the story is a 1080×1920 PNG (1,250,210 bytes) showing the managed Rosewood cotton blouse photo, ₹1,799 price, wrapped HTTPS link, watermark and no buyer PII. Official sample files were updated from live endpoint outputs. Full private-upload/SSRF/oversize/timeout, paid-vs-due, batch-PDF and restart matrices remain open; the sample QR still needs production-origin configuration.

The local production PWA evidence is 5/5 (`docs/audit/pwa-results.json`); physical Android installation, cross-account isolation on device and deployed verification remain open. Buyer phone verification passed real SSR product, cart, checkout and COD confirmation; the earlier `ECONNRESET` was superseded by a server restart and there is no known current checkout-stability bug. The order-detail structured-variant crash was fixed with populated phone capture, managed image/address/charges evidence and three new regression tests; checkbox batch pack/ship was recorded for two orders, while mixed-eligibility crawling remains open. The 416-entry UI composite has zero known failures for its implemented overflow/credit/serious-axe/JS-error checks, and the final focused 320 px shipping case passes; this is not a fresh full run or a full Section 15 gate. The production build succeeds, but root 172.24 KB gzip plus seller 144 KB gzip is **316.24 KB combined**, above the 220 KB seller-app budget.

The 123.5-second film work uses Manus narration (9 chapter WAVs, 18 beats, 256 words) and nine real UI recordings. The corrected draft in `film/output-verified-paths` was rendered with asset paths, byte ranges, `seeked`/timeline-time handling, highlights, real phone capture and measured cuts, but it is not complete or QA-approved and no media/manifest has been released. Canonical film coverage is now **40/40 rows, all `UNCOVERED` for final visual validation**; source footage mapped to some core features must not be counted as final coverage. The fail-closed release check is wired into the film scripts and currently fails on approval/hashes/picture offsets/feature coverage/beat WAVs/chapter lengths. The interactive R3F scene is absent; only the illustrated fallback exists.

## Definitions and architecture

A seller is an organisation with a storefront slug, legal/contact details, optional UPI details and policies. Products have stock-bearing variants and prices in integer paise. An order snapshots products and charges. Confirmed means the owner checked a direct UPI payment, or the COD buyer confirmed the private link. Buyers need no account. The reply kit contains saved replies with product/catalog links. A repeat buyer has at least two delivered orders.

`client/src/pages` holds public/auth/buyer/seller interfaces. Catalog/product/collection/policy entry pages are native SSR HTML plus a small script; cart/checkout and buyer order pages remain React. `server/api-v1.ts` owns REST, authorization and transactional operations. `server/extensions.ts` owns stored PDFs, QR/story/upload routes and the durable queue. `server/angadi-db.ts` owns schema/seed. `shared` owns credit and order rules. `film` owns narration, measured timing, authentic recordings and frame rendering. `docs` and `scripts` hold evidence.

## Fair checkout and payments

Every applicable charge is calculated by the server before placing the order. Options are not pre-ticked; no fake timers or scarcity are used. Buyer data goes only to the seller handling the order. Direct UPI references are buyer statements, never proof; only the owner checks their own UPI app and marks paid. COD needs confirmation before packing, unless the owner records an override note. Angadi never processes, holds, verifies or refunds money. Demo UPI IDs cannot accept real payments. WhatsApp opens a prepared message; the user chooses whether to send it.

Single/batch status transitions are guarded and transactional. Permitted cancellation/RTO/return restores stock once; terminal orders cannot be resurrected. Seller resource queries are tenant-scoped. Buyer tokens expose an allowlisted own-order response. Private PDFs/uploads require authorization before issuing a short-lived storage URL.

## Future adapters and film

Instagram, WhatsApp Cloud, Shiprocket and email are simulated. A later real adapter needs provider approval, authenticated credentials, consent and retention controls; do not convert the demo into automatic or bulk sending. Manual courier tracking and click-to-chat work without keys. No payment gateway is part of this product.

Re-render with `pnpm film` after relevant UI changes. See film/README.md for voice settings and capture/render commands. Film publication requires the requested sync and QA evidence, not just a playable MP4. Read docs/ACCEPTANCE.md and docs/OUTSTANDING.md before calling this production-ready. Saving a checkpoint and publishing are separate.

## Credits

**Design & developed by mydesignnexus — https://www.mydesignnexus.in/**

**WhatsApp Contact: +91 8861 241984**
