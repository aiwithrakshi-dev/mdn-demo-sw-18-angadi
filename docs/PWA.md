<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Seller PWA

Angadi owns `/manifest.webmanifest`, 192/512-pixel install icons, and `/sw.js`. Production registers the worker after window load; development does not cache Vite source modules. The manifest opens `/app` in standalone mode.

The worker network-first caches the seller shell and previously opened dashboard, order, product, collection and account-context responses. Private buyer-token responses are not cached. Offline writes are not queued: reconnect before changing stock, orders or settings. The shared API clears seller caches when signing in or out, and authorization failures purge cached seller data. Static hashed build assets are cached separately. This is limited offline tolerance, not a full background-sync implementation.

## Current evidence (2026-12-04)

`docs/audit/pwa-results.json` records **5/5 pass** against built production assets with a finite local API proxy: the worker controls the seller shell; previously opened orders have a durable offline response; buyer private-order responses are excluded from the worker cache; logout clears seller account/order cache entries; and offline use after logout cannot recover the prior seller or orders. This is local production evidence, not a deployed or physical-device acceptance pass.

Physical Android installation, cross-account isolation on a real device, deployed-build verification and reconnect-write behavior remain open. Offline writes are not queued; reconnect before changing stock, orders or settings.
