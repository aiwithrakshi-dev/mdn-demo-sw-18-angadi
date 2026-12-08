<!--
 Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 mydesignnexus
-->
# Supplemental backend extensions report

## Scope

Implemented only the supplemental backend in `server/extensions.ts`, its mount in `server/_core/index.ts`, the narrowly exported auth/database helpers in `server/api-v1.ts`, and a local `bwip-js` declaration. No client or package files were changed. Existing seller sessions are reused through the primary API's `loadAuth`, and every seller route resolves `currentOrg(req)` before accessing tenant data.

## Delivered routes

- `GET /api/v1/share/qr?text=...&format=png|svg` returns binary PNG or SVG QR output. Payloads are Zod-validated, capped at 2,000 characters, and reject `javascript:`, `data:`, and `vbscript:` schemes. The extension router is mounted before the old text stub, so the existing `/share` response's `qrPath` now works.
- `GET /api/v1/orders/:id/packing-slip` and `/slip` render an A6 PDF with from/to address, item table, order number, COD amount when due, Code 128 barcode, and the required mydesignnexus credit. `GET /api/v1/orders/:id/label` and `GET /api/v1/shipments/:id/label` render a clean A6 courier label with from/to address, order number, COD amount when due, and Code 128 barcode; the shipping label deliberately omits the credit.
- Rendered PDFs are uploaded with `storagePutPrivate`, recorded in `documents`, and returned only as a five-minute signed URL after org/role authorization. Label storage is also reflected in `shipments.label_path`.
- `GET|POST /api/v1/share/story` generates a 1080x1920 PNG using `sharp`, writes it to built-in public storage, and returns its persisted storage URL/key and dimensions. Product identity, price, shop, and safe storefront link are read from the requesting org.
- `POST /api/v1/uploads/image` accepts a multipart image, enforces the built-in 10 MB limit, type-sniffs/decodes with `sharp`, permits only JPEG/PNG/WebP, stores privately, records metadata in `uploads`, and returns a short-lived signed URL. `GET /api/v1/uploads/:id` re-authorizes the org before issuing another signed URL.
- `GET /api/v1/team` is owner/platform-admin only and returns the current org's members by joining memberships and users; staff and cross-shop access are denied by the existing org/role helpers.
- `POST /api/v1/admin/jobs/run` manually drains a validated bounded number of jobs; `GET /api/v1/admin/jobs` reports queue and recent runs. `GET /api/v1/admin/system` reports queue state, concurrency, node-cron cadence, Playwright executable availability, and ffmpeg version for platform admins.

## Queue and scheduler

On database-ready startup, additive `documents`, `uploads`, `jobs`, and `job_runs` tables are created with indexes and idempotency keys. A node-cron UTC worker runs every minute, schedules COD reminder jobs after two hours, COD flag jobs after 24 hours, and cart-expiry jobs. Jobs use a conditional claim (`status='queued'` update with a unique worker token), bounded concurrency from `JOB_CONCURRENCY` (default 2, max 10), exponential retry delay up to three attempts, and one `job_runs` row per execution. COD reminders write a simulated outbox record; COD flags append an explicit unconfirmed note; expired carts are deleted. Label/slip render job types are also supported for future asynchronous callers.

## Authorization and data handling

The extension reuses the primary API's session cookie loader, `requireAuth`, `currentOrg`, `currentRole`, and API error envelope. Order/shipment/document/upload queries include `org_id` constraints. Sensitive PDFs and uploaded images never use public storage; only short-lived Forge signed URLs are returned after authorization. Story images are public by design for social sharing and contain no buyer data.

## Verification evidence

- `pnpm check` passed after the final implementation.
- `pnpm exec prettier --write server/extensions.ts server/_core/index.ts server/types/bwip-js.d.ts` completed successfully.
- Installed runtime dependencies were confirmed before implementation: `@playwright/test` resolves, `bwip-js`, `qrcode`, and `sharp` resolve, and `ffmpeg` is installed (`6.1.1-3ubuntu5`).
- Worker startup is deliberately nonblocking: the server binds and exposes health/API routes first, then starts the node-cron worker from the `listen` callback with an isolated catch so queue-table or storage setup errors cannot prevent HTTP readiness. No duplicate development server was started; endpoint execution should be run by the parent against the platform-managed runtime once it is available. Storage-backed PDF/upload routes additionally require the already-configured Manus Forge storage environment.

## Parent coordination note

No package install is needed: all requested runtime dependencies were already present. The parent should exercise the sample PDF/label routes with a seeded authenticated owner/staff session and verify the returned signed URLs plus barcode scan in the final HTTP/Playwright QA pass.
