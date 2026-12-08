<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Independent read-only validation

A separate read-only code review completed on 4 December 2026. TypeScript passed; HTTP checks were blocked by a development restart. No database writes were made by the reviewer.

Critical findings were: raw snake_case fields bypassing COD and paid-cancellation checks; unguarded batch transitions; repeat stock release through terminal-order resurrection; unrestricted buyer-token lifetime and raw fields in public responses; simulated payment not gated by demo mode; staff catalog/customer mutation permissions; and partial settings replacing full delivery/policy JSON.

Integration findings were: product variants/stock not persisted by the editor; missing manual-order, team and collection-detail routes; printing the app instead of shipping PDFs; inconsistent revenue report predicates; and missing storefront SSR.

Hardening findings were: missing write-header/origin checks and rate limits, cookie sliding renewal, and common-password rejection. The parent had already changed public HTTPS cookies to SameSite=None; Secure with separate plain-local handling; the review's cookie snapshot preceded that edit.

The backend remediation owns server/api-v1.ts and shared order guards. The seller remediation owns SellerApp.tsx and seller.css. The extension task owns PDF/QR/upload/queue endpoints and team-list support. The SSR task owns fast public catalog/product/collection/policies entry HTML. These are work allocations, not pass claims. See SECURITY_FIXES.md, SSR_REPORT.md, and TEST_REPORT.md for resulting evidence.
