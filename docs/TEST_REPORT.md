<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Angadi test and verification report

## Verdict

**Local verification is mixed; deployed acceptance is not established.** This report records the checks that were actually reported, not the checks requested by the prompt but not run. It intentionally does not imply exhaustive per-control crawling, manual screen-reader testing, 9+ expert scoring, performance budgets, crawler-visible publication, or a final film sync pass.

## Recorded checks

| Check | Command/artifact | Result recorded | Scope and limitation |
|---|---|---|---|
| TypeScript | `pnpm check` | **PASS** at the current checkpoint | Compiler check only. It does not exercise routes, browser behavior, database restart, or deployed environment. |
| Unit tests | `pnpm test` | **PASS: 17 Vitest tests across 5 files** | Adds structured-variant React-crash, quantity and paise regressions to the recorded order rules/auth/logout/platform integration coverage. It is not the full Section 17 Vitest/Supertest/Playwright suite. |
| Production build | `pnpm build` | **PASS with warnings** | Build completed. Vite warned about a non-module platform config script and large chunks. It does not prove runtime deployment. |
| Build sizes | 4 December final post-accessibility build output | Root JavaScript **172.24 KB gzip** plus seller JavaScript **144.00 KB gzip** = **316.24 KB combined**, above the 220 KB seller-app target | No Lighthouse, low-end, LCP/CLS/INP or other performance acceptance should be claimed. |
| Design lint | `pnpm lint:design` | **0 violations reported** | Narrow literal/token lint only; not a full geometry, visual regression, accessibility or manual design review. |
| Source/bundle credit check | `pnpm check:credits` / prebuild output | **PASS for source headers and requested bundle banners** | The script itself states route visibility and film badge sampling are separate checks; those remain open. |
| Seed verifier | `pnpm exec tsx scripts/verify-seed.ts` | **PASS after v19 repair:** 180 products, 400 seed orders, 260 seed customers, 70 repeat customers, 140 delivered seed orders; per-shop 80/40/60 products, 200/100/100 orders, 110/80/70 customers; zero aggregate/history/shipment mismatches; extra QA rows preserved | Original-seed counts and reconciliation are clean; QA rows remain intentionally distinct. |
| API audit | `node scripts/api-audit.mjs` / `docs/audit/api-results.json` | **17 pass, 0 fail** out of 17 | This is a local API audit pass for the recorded checks. It does not prove server restart persistence, exhaustive endpoint/role coverage, browser controls, UI semantics or deployment. |
| Buyer/browser flow | phone browser run and SSR evidence | Real SSR product, cart, checkout and COD confirmation passed on phone; the earlier checkout `ECONNRESET` was superseded by a server restart and no current stability bug is known | This is not click-every-control or deployed acceptance. UPI, unconfirmed reminder/flag, RTO, mixed batch, restart breadth, every role and all routes remain open. |
| SSR focused harness | `docs/SSR_REPORT.md` | **PASS for no-write harness**: 200 shop (80 products), product, collection and policies; invalid route escaped | Harness used captured/mock API data and did not prove actual deployed router mounting, cart/order SSR, writes or full app runtime. |
| UI audit | `docs/UI_AUDIT_REPORT.md`, `docs/audit/ui-results.json`, targeted rechecks | Baseline composite: 416 entries and 42 known implemented findings; 41/42 targeted cases passed, then the final 320 px shipping case passed; order-detail structured-variant crash fixed and regression-tested | Not an exhaustive inventory/geometry/manual/stress/all-role gate. Composite is not a fresh full run and no 9+ score is established. |
| Populated UI audit | Latest composite is **26 routes × 8 viewports × 2 themes = 416 entries**; focused shipping recheck passes | It does not cover exhaustive inventory/geometry/manual screen-reader/stress/all-role checks | **Targeted repair evidence recorded; Section 15 remains open.** |
| Film audio/timing | `film/QA.md`, `film/timeline.json` and capture artifacts | Manus narration measures 123.5 s: 9 WAVs, 18 beats and 256 words; 9 real UI recordings were rendered into the draft path | One WAV per chapter rather than per beat; intro/storefront chapters exceed 15 s; strict beat/bullet/clique mapping and whole-watch review are not passed. |
| Film capture/sync | `film/capture-log.json`, `film/output-verified-paths`, `film/scripts/release-check.mjs` | **FAILED/UNVERIFIED**: original master remains a historical failure (WER **7.031%**, true peak **−1.31 dBTP**, blank browser panes); corrected draft has asset-path/byte-range/seeked/timeline-time/highlight/real-phone/measured-cut repairs but is not complete or QA-approved | Strict sync has not passed. Canonical film coverage is 40/40 `UNCOVERED` for final visual validation; the film Section gate keeps the full transcript unreleased until the release check passes; no media upload or release manifest exists. `film/QA.md` and `film/SYNC_REPORT.md` remain historical/original QA ownership boundaries. |
| PWA | `docs/PWA.md`, `docs/audit/pwa-results.json` | **PASS: 5/5 local production checks** for worker control, cached orders, buyer-private-cache exclusion, logout purge and no recovery after logout | Physical Android install, cross-account device isolation, reconnect writes and deployed verification remain **Not verified**. |
| PDF/QR/story/storage | `docs/audit/pdf-story-repair-results.json`, official sample PDFs, focused live endpoint run | **Focused live pass:** label 31,595 bytes/one A6 page with From; slip 38,449 bytes/one A6 page with From, Section 14 credit and COD-due marker; both Code 128 barcodes decode; story is 1080×1920 PNG/1,250,210 bytes with real managed product pixels and no buyer PII | Full authorized-private-upload/SSRF/oversize/timeout, paid-vs-due, batch-PDF/restart/deployed storage and production-origin QR checks remain open. |

## Test coverage against requested gates

| Requested gate | Current state | Exact next test |
|---|---|---|
| Totals, delivery zones, COD fee/limit/free threshold | Quote invariant has one local pass | Generate a matrix of zones/PINs/payment methods and compare API quote, checkout snapshot and rendered charges. |
| Stock reservation/release and parallel orders | Source transaction/order rule tests exist; no stress result | Run concurrent checkout attempts against one low-stock variant; assert no negative stock, one valid reservation, rollback and idempotent release. |
| Status rules/COD timing | Pure order-rule tests pass; reminder/flag execution not verified | Trigger node-cron/admin job runner at controlled times; read `orders`, `outbox`, `jobs`, `job_runs`, and UI. |
| WhatsApp messages | URL construction exists; no independent complete test | Assert decoded `wa.me` recipient, order summary, status template, language, length ≤1,500 and no automatic send. |
| UPI link/QR | Client QR generation/source exists | Create UPI checkout, scan/open QR/link, assert seller UPI/amount/order number, then buyer-says-paid and owner mark-paid. |
| PIN lookup | Endpoint/source exists | Validate full directory provenance, representative valid/invalid PINs and quote delivery behavior. |
| Label/slip rendering | Focused live one-item label/slip pass for `AN-9274746-9D56`; official samples updated | Run paid-vs-due, long-item/batch, signed-URL expiry, restart and deployed-storage/layout checks; run private/remote image rejection matrix. |
| AI guard | No passing artifact in current evidence | If enabled, run forbidden-material/origin/size/claim/discount inputs and approval flow; otherwise mark unavailable explicitly. |
| Auth/isolation/role limits | Recorded API audit is 17/17 pass; full endpoint/role matrix and restart proof remain open | Rerun every endpoint as owner/staff/admin/cross-org/guessed token and record expected 200/403/404, then repeat after restart. |
| UI audit | Quick audit open; populated audit pending | Finish all seven viewports + 320 px stress, both themes, long states, annotated findings and fixes. |
| Manual accessibility | Not run as a complete gate | Keyboard, screen reader, 200% zoom, 320 reflow, text spacing, low-end Android profile. |
| Performance | Not run as an acceptance gate | Lighthouse/WebPageTest-like 4G/slow-3G run for storefront, landing and seller app; record LCP/CLS/INP/chunks. |
| Film | Corrected draft render exists; strict QA failed/unverified; canonical coverage 40/40 `UNCOVERED` | Finish corrected render, strict transcript/beat/picture/whole-watch and media gates; pass the fail-closed release check before upload/manifest. |
| Deployment | No media upload, no release manifest and no permanent live URL | Deploy only after local gates close; rerun health, migrations/seed, routes, storage, browser and acceptance on a deployed URL. |

## Non-claims

This report does **not** claim: an exhaustive click-every-control crawl; a clean Section 15 audit; any screen-reader pass; manual 200% zoom/320 px/low-end Android pass; any 9+ score; performance budgets; a full PIN directory; interactive R3F; complete deployed server-rendered cart/order acceptance; a final product-film sync; canonical film visual coverage; a media upload or release manifest; or publication. The requested full design skill-library import is also not complete; this is not an account/data-import requirement. The current 107-package prohibited-name audit is narrow evidence, not a full security scan. Those remain open in `OUTSTANDING.md`.

## Latest validation run

On 4 December 2026 the current source passed `pnpm check`, all 17 tests in five files, `pnpm lint:design` (zero reported violations), the source/bundle credit guard, and `pnpm build`. After the managed server restarted, the core API audit passed 17/17 again, including all six demo sign-ins, tenant isolation, private-token rejection, owner/staff restrictions and the COD confirm-to-pack path. That rerun is not the exhaustive restart-persistence matrix. Both the default film preflight and release checker exited 1 as intended while coverage/sync evidence remains incomplete.
