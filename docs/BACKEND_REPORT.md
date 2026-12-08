<!--
 Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 mydesignnexus
-->
# Angadi backend report

## Delivered

The Express server now mounts a real `/api/v1` REST API over the managed MySQL `DATABASE_URL`. The starter `users` table remains intact; additive Drizzle schema and migration files cover organizations, memberships, password auth, sessions, invites, resets, products, variants, collections, customers, carts, orders, order events, shipments, simulated inbox/replies, activity, outbox, seed versions, and PIN codes.

Boot applies additive `CREATE TABLE IF NOT EXISTS` preparation and runs deterministic demo seed data only when `angadi_seed_versions.version = 1` is absent. Existing edits are not reset on later boot. Seeded demo data includes six password accounts, three shops, 180 products, 400 initial orders, 260 initial customers, collections, shipments, conversations, replies, simulated integrations, and daily-report source rows. The current shared development database has one extra order/customer from HTTP checkout verification, so direct counts are now 3 shops, 180 products, 401 orders, and 261 customers; this is test data added after the initial 400/260 seed, not a reseed overwrite.

Auth uses bcrypt cost 12, 32-byte random session tokens hashed in MySQL, 30-day sliding sessions in an HttpOnly `ag_session` cookie, five-failure/15-minute lockout, password reset records, simulated outbox links, invite records, and standard validation errors. Every seller query resolves a membership-scoped organization; platform admin can inspect shops. Staff cannot mark orders paid, and cross-shop product access returns 404.

Public APIs include shop catalog, product detail, cart, PIN lookup, non-mutating quote, transactional checkout with row locks and stock decrement, private token-scoped order links, COD confirmation, buyer-says-paid, and buyer opt-out. Checkout snapshots item/pricing/charges, computes delivery and COD fees server-side, and rolls back the transaction on stock failure. `GET /public/demo` returns only safe aggregate values for the landing preview.

Verified with `pnpm check`, HTTP health, six-account owner/staff login behavior, `/auth/me`, seeded public catalog counts, `/dashboard`, `/public/demo`, `/public/shops/mysurusilk/quote`, transactional checkout, public order-link response shape, owner mark-paid, staff 403, and cross-shop 404. The server emits `X-Built-By: mydesignnexus` and the health endpoint reports database readiness.

## Known gaps / next steps

The backend does not yet render server-side HTML storefronts at `/s/*` or `/o/*`; the current public contract is JSON and the parent client can render these routes. PDF packing slips, labels, QR binary generation, image-processing jobs, scheduled COD reminders/flags, SSE fan-out beyond periodic counts, and real job-run tables are not implemented yet. Simulated adapters are intentionally non-networking and clearly marked. Upload presigning and private-file authorization need to be wired if seller uploads are enabled. A complete Supertest/Playwright matrix, stock-concurrency stress suite, and full order-status/RTO restoration suite remain to be added by the final QA pass.
