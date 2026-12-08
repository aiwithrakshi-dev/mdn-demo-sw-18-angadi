<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Security fixes

- Order status updates use an explicit forward-only state machine. Terminal orders cannot be resurrected; cancellation is pre-shipping only, while RTO and returns are post-shipping outcomes.
- Status and stock changes are performed in one transaction. Inventory is restored only when the old status was active, making cancellation/RTO/return restoration idempotent.
- COD packing requires buyer confirmation for staff; an owner may override an unconfirmed COD pack only with a non-empty note. Staff cannot cancel paid orders.
- Public order-link responses are allowlisted and never expose token hashes, organization IDs, or customer IDs. Delivered links expire 90 days after the order update timestamp.
- Product/customer/inbox mutations are organization-scoped; staff product edits are stock-only and staff cannot edit or delete customers.
- Settings JSON sections are merged rather than replaced, including the UI `deliveryEstimate` policy key.
- Browser writes require `X-Requested-With: XMLHttpRequest` or a validated same-host Origin. Security response headers include `nosniff` and a strict referrer policy.
- Demo payment behavior is restricted to demo mode; non-demo checkout cannot create paid simulated orders.
