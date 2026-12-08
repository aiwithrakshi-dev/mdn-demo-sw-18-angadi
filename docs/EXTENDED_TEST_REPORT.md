<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Extended API & Checkout Audit Report

> Design & developed by mydesignnexus — https://www.mydesignnexus.in/

Generated: 2026-12-04T07:30:30.454Z  
Base URL: `http://localhost:3000`  
Audit scope: fictional rows created by this run only; original seed rows were not edited.

## Source contract credit

This report was executed against the route and schema contracts in `server/api-v1.ts`, `server/extensions.ts`, and `shared/order-rules.ts`. The runner used the documented `X-Requested-With: XMLHttpRequest` write header and reused one session cookie each for `owner@mysurusilk.demo` and `packer@mysurusilk.demo`.

## Outcome

- **Passed:** 20
- **Failed:** 1
- **Warnings:** 2
- **UPI order:** #60012 AN-9261928-0219
- **COD order:** #60013 AN-9274746-9D56
- **Stock check:** before RTO 5; after RTO 6; after repeated RTO 6

## Verified flows

The runner exercised real UPI checkout → buyer reference → `buyer_says_paid` → staff mark-paid denial → owner mark-paid → staff cancel-paid denial; real COD checkout → buyer confirmation → guarded batch pack → manual shipment/tracking → shipped → RTO stock restoration → repeated RTO denial with unchanged stock; private label and packing-slip PDF generation and downloads; PNG QR output; POST story persistence with a confirmed public-download failure; owner diagnostics denials; and staff customer view/edit guard behavior.

PDFs were inspected with `pdftotext` and `pdfinfo`; embedded image presence was inspected with `pdfimages -list`. A barcode decoder was not available in the sandbox, so the report does **not** claim a decoded barcode. The requested files are [sample label PDF](../sample-label.pdf) and [sample packing-slip PDF](../sample-packing-slip.pdf).

## Warnings and known caveats

- WhatsApp/order link uses local APP_URL origin http://localhost:3000; this is safe for this local audit but is not a deployable public origin.
- Confirmed story-download failure: story URL returned text/html; charset=utf-8
- COD reminder remained unverified after aging only the created order and waiting for the scheduled worker; no seed rows were changed.

## Evidence

Detailed response envelopes, IDs, artifact paths, PDF text excerpts, and actual error responses are in [extended-results.json](audit/extended-results.json). The owner dashboard capture is [extended-owner-dashboard.png](screenshots/extended-owner-dashboard.png); the QR PNG and failed story-download response evidence are under `docs/audit/extended-*`.

> Design & developed by mydesignnexus — https://www.mydesignnexus.in/
