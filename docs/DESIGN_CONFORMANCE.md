<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Design conformance

The Morning bazaar token authority was implemented before the public/seller screens. Light/dark paper, surface, text, primary and semantic colors are in client/src/styles/tokens.css. Additional soft status colors are documented in DECISIONS.md. Public native storefronts use a generated public copy of the same token file.

Auth, storefront, buyer order, and seller styles use shared spacing/type/color variables and Lucide icons. Product boxes retain 4:5 aspect ratios. Public pages and seller shell carry the shared credit; storefronts/order pages use the small powered-by credit only. GSAP hero motion is scoped and reduced-motion-aware. A reusable primitive module includes Reveal, Stagger, Flip, DrawSVG perforation, and count-up helpers; integration of every signature seller motion is incomplete.

The strict lint:design gate reports actual color/pixel-type violations rather than suppressing them. Complete token-only spacing enforcement, every shared component state, all-script style-guide coverage, the interactive R3F stall, exhaustive visual regression, and scores of 9+ on every audit dimension are not established. The generated papercraft WebP is the current 3D fallback; it is not an interactive 3D scene.
