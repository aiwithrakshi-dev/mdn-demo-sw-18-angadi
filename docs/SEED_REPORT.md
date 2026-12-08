<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Angadi seed repair report

## Scope

This change adds an additive, version-gated seed repair at version **19**. The initial deterministic seed definition is recorded as version **18**. Existing version-1 databases with the legacy demo data are treated as already initialized and receive only the v19 repair; the repair path never calls `seedUsers`, so it does not reset demo passwords or rewrite existing user records.

Only the exact seed order range `AN-1001` through `AN-1400`, joined to the three known seed organization slugs (`mysurusilk`, `chaicrumbs`, and `hassanhandmade`), is eligible for order repair. Orders from API checkouts, audit flows, film captures, or other numbers are outside the repair predicate. Product rows, item JSON, price snapshots, photos, settings, and all non-seed/test records are not rewritten.

## Deterministic seed definition

The initial seed contains 180 products, 260 fictional seed customers, and 400 orders distributed as follows:

| Shop | Products | Orders | Customers | Repeat customers |
|---|---:|---:|---:|---:|
| Mysuru Silk Saree House | 80 | 200 | 110 | 35 |
| Chai & Crumbs Home Bakery | 40 | 100 | 80 | 20 |
| Hassan Handmade Jewellery | 60 | 100 | 70 | 15 |

For each shop, the first `2 × repeat customers` local order rows are paired by `floor(localIndex / 2)` and assigned `delivered`, `paid`, and a buyer-confirmation timestamp. The remaining local rows assign every non-repeat customer once, then use extra repeat customers. Their status cycle is exactly:

```text
new, confirmed, packed, shipped, cancelled, returned, rto
```

No later row receives `delivered`, yielding exactly 140 delivered seed orders (70 repeat customers × 2) and exactly 70 seed customers with at least two delivered orders. Seed timestamps remain deterministic relative to the current time over a 90-day window, as in the existing seed design.

## Repair behavior

For legacy seed orders, v19 updates only the seed order's organization assignment, customer assignment, status, payment status, and buyer-confirmation timestamp. It deliberately leaves `items`, item-level prices, order totals, token hashes, numbers, and created timestamps intact.

Seed history rows with note `Seeded demo history` are aligned to the repaired order status. Missing seed history rows may be added only for the exact seed orders. Existing seed shipments are aligned to their seed order status, and a shipment is added only when a repaired seed order is newly `delivered` and has no shipment. No unrelated event or shipment is modified.

Customer `orders_count` and `delivered_count` are recalculated from actual orders. For seed customers, only the synthetic `repeat`/`fakerepeat` marker is normalized: it is removed when delivered orders are fewer than two and `repeat` is added when delivered orders are at least two. Other customer tags are preserved. Non-seed/test customer tags are not rewritten.

## Verification

Run the read-only managed-pool verifier with:

```bash
pnpm exec tsx scripts/verify-seed.ts
```

The verifier checks exact original-seed product, order, and customer counts; the 200/100/100 order split; the 110/80/70 seed-customer split; deterministic status counts; exactly 140 delivered seed orders; exactly 70 seed customers with at least two delivered orders; aggregate counters; aligned seed history; and the absence of delivered seed orders without shipments. It also reports the total number of customers in the known shops separately, because real checkout flows may make that total greater than the original 260 seed customers.
