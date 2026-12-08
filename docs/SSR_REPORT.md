<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Storefront SSR report

<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

## Scope delivered

The SSR storefront entry pages are implemented in `server/storefront-ssr.ts`, exporting both a named `storefrontRouter` and the default router. It owns only these GET pages:

- `/s/:slug`
- `/s/:slug/p/:product`
- `/s/:slug/c/:collection`
- `/s/:slug/policies`

The parent server should mount `storefrontRouter` before the Vite fallback. `server/_core/index.ts` was not edited by this work.

The router loads authoritative catalog data through the loopback public API (`/api/v1/public/shops/:slug` and `/api/v1/public/shops/:slug/products/:product`) with a bounded 3.5-second timeout. It does not contain demo catalog arrays or duplicate SQL. Invalid route segments are rejected before an API call; all shop, product, collection, policy, title, description, address, and metadata values are HTML-escaped before being placed in the document.

## Page behavior

The HTML follows the existing Morning bazaar design language: warm cream paper, light/dark token values, demo ribbon, legal seller details, 4:5 WebP product media, two-column mobile/four-column desktop catalog layout, collection links, search, product variant/stock/price UI, and small powered-by credit. There is no floating designer contact control and no React, GSAP, or R3F bootstrap on these pages.

Product add-to-bag behavior is handled by `client/public/storefront-lite.js`. It uses the React storefront's established `sessionStorage` token key (`angadi-cart-${slug}`), reads the server cart when a token exists, POSTs a new cart or PUTs an existing cart to the public cart API, preserves product/variant/quantity items, and updates the bag count. The existing React `/cart` and `/checkout` routes remain outside this SSR router.

The native client also provides:

- light/dark theme toggle persisted under `angadi-storefront-theme`;
- collection/catalog search without a framework runtime;
- real variant selection with stock-aware quantity controls and price updates;
- accessible status feedback after an add-to-bag request.

## Assets and metadata

Seed image paths use the same mapping as `productImage` in the React storefront. Non-storage seed paths resolve to the authoritative app assets:

- `/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-1.webp`
- `/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-2.webp`
- `/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-3.webp`
- `/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-4.webp`
- `/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-5.webp`

Each successful page emits a safe title, description, canonical URL, Open Graph type/title/description/url/image, and Twitter card metadata. Canonicals use `APP_URL` when configured, otherwise a validated forwarded/request origin; browser navigation remains relative.

## Byte sizes

Measured on the authored files:

| File | Bytes |
|---|---:|
| `client/public/storefront-lite.js` | 6,415 |
| `client/public/storefront-lite.css` | 10,176 |
| `server/storefront-ssr.ts` | 22,140 |

The tiny storefront JavaScript is substantially below the 60KB requirement.

## Verification

Passed:

- `node --check client/public/storefront-lite.js`
- `pnpm exec esbuild server/storefront-ssr.ts --platform=node --format=esm --packages=external --outfile=.tmp-storefront-ssr.mjs`
- no-write Express harness using the captured real public shop response (`80` real Mysuru products and `3` real collections)

Harness results:

```text
200 /s/mysurusilk                         bytes=58672  realProduct=true  nativeJS=true
200 /s/mysurusilk/p/rani-pink-silk-saree-1 bytes=4393  realProduct=true  nativeJS=true
200 /s/mysurusilk/c/new-arrivals           bytes=21990 realProduct=true  nativeJS=true
200 /s/mysurusilk/policies                 bytes=3716  nativeJS=true
404 /s/%3Cscript%3E                        bytes=800   escapedScript=true
```

The harness exercised the exported router against a mock loopback API serving the captured real API payload; it performed no cart, checkout, or database writes. The existing live development server's `/api/health` returned database-ready, but its public API process could not be used for a clean final live GET because the pre-existing seed startup path currently fails in `server/angadi-db.ts` (`customers` insert value-count mismatch and a seed image JSON parse error). That is outside this owned SSR scope. A later full-project TypeScript run also reported unrelated errors in `client/src/pages/SellerApp.tsx` and `server/api-v1.ts`; the SSR router itself bundled successfully and had no diagnostics in the initial focused TypeScript check.
