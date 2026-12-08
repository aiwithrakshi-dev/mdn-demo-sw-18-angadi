<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Order-detail recheck — 4 December 2026

**Targeted result: 6/6 pass. This is not full UI acceptance.** The authenticated `/app/orders/:id` page was checked using an existing fictional audit order and private stored browser state. No new login or private buyer token was recorded.

The previous desktop recheck found serious axe `label-content-name-mismatch` on `.seller-brand`. Hiding only the decorative tile did not fix it. The final repair removed the overriding `aria-label`, allowing the visible `angadi` wordmark to supply the natural link name, while keeping the decorative tile `aria-hidden="true"`.

| Width | Theme | Page ready | Horizontal overflow | Serious/critical axe | Page/console errors |
|---:|---|---|---|---|---|
| 320 | light | Pass | None | None | None |
| 320 | dark | Pass | None | None | None |
| 390 | light | Pass | None | None | None |
| 390 | dark | Pass | None | None | None |
| 1440 | light | Pass | None | None | None |
| 1440 | dark | Pass | None | None | None |

Latest sanitized results: [order-detail-recheck.json](audit/order-detail-recheck.json). This closes the confirmed focused brand-name defect only. It does not establish exhaustive route/state/role coverage, keyboard or screen-reader acceptance, visual scoring, or a fresh full Section 15 audit.

## Public landing-demo counters

The separate `/api/v1/public/demo` query now counts today's paid, nonterminal orders for sales; `toPack` means confirmed, and `toShip` means packed. Read-only comparison with the authenticated dashboard and raw managed database matched: sales 138,900 paise, 31 new orders, 23 to pack and 22 to ship. These are time-sensitive fictional demo counts, not marketing statistics.
