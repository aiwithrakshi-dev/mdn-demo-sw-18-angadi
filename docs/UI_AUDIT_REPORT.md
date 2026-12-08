<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# UI audit — full baseline and targeted repairs

The full populated run covered **416 combinations** (26 routes × 8 viewports × 2 themes) and found **42 blocking combinations**. It is preserved in `audit/ui-full-before-targeted-fixes.json` and `UI_AUDIT_BEFORE_TARGETED_FIXES.md`. Responsive fixes addressed public 320 px navigation, the seller tablet header, team reflow/contrast, and shipment-row reflow.

A stable targeted rerun rechecked all 42: 41 passed and one 320 px shipping case still failed. After the shipment-grid fix, that last case passed (`audit/ui-last-shipping-recheck.json`). `audit/ui-results.json` is the **latest-evidence composite**, not a fresh full run: 416 entries, zero known failures under the implemented overflow/credit/serious-axe/JS-error checks. Historical before/after screenshots and raw targets remain available.

## Scope and acceptance boundary

This does **not** close Section 15. The script does not cover the entire screen inventory, dynamic details/editors/admin/overlays, all loading/empty/error/long-content states, the complete geometry/spacing/focus-obscuration rules, manual screen reader/keyboard/zoom/text-spacing, low-end Android/performance, or expert 9+ scores. Small targets remain recorded for manual review. Visual baselines are not accepted/locked. A newly discovered order-detail structured-variant crash was separately repaired and regression-tested; it was outside this 26-route baseline.

## Confirmed repairs

| Finding | Before | Repair | Current evidence |
|---|---|---|---|
| Public navigation at 320 px | 341 px scroll width | Compact actions; sign-in stays in mobile menu | Targeted rerun |
| Seller topbar at 768 px | 900 px scroll width | Hide oversized global search at tablet size; page search remains available | All affected routes/themes targeted |
| Team row at 320/360 px | 373 px scroll width | Wrap role pills and allow text reflow | Targeted rerun |
| Waiting role contrast | 4.49:1 in light theme | Token surface background | No serious contrast violation in targeted rerun |
| Shipping row at 320 px | 344 px scroll width | Three-column grid with wrapping identifier/status | Final focused case passed |
| Seller order detail | Variant object crashed React | Shared variant/quantity/paise formatting; real address and mapped image | 3 new unit tests; populated phone capture |

No full UI acceptance pass is claimed.

## Additional focused order-detail repair — 4 December 2026

A subsequent order-detail check exposed a desktop brand-link `label-content-name-mismatch` not closed by the earlier composite. The overriding accessible label was removed and the decorative tile remains hidden from the accessibility tree. The final targeted 320/390/1440 px × light/dark recheck passed all six cases: page ready, no horizontal overflow, no serious/critical axe findings and no console/page errors. See [ORDER_DETAIL_RECHECK.md](ORDER_DETAIL_RECHECK.md) and `audit/order-detail-recheck.json`. This is new targeted evidence, not a fresh 416-entry run or full Section 15 acceptance.
