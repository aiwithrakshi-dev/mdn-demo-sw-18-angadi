<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Angadi implementation and design

Angadi is a mobile-first commerce workspace for Indian Instagram sellers. The user's Morning bazaar design is authoritative: warm cream paper, rani-pink actions, Lexend typography, truthful illustrated merchandise, and a perforated receipt motif. The brand is friendly, quick and trustworthy; the voice says “From ‘price?’ to packed, in one app.” and “Your shop. Your payments. Your customers.” A striped-stall mark pairs with a confident lowercase wordmark.

The React 19/TypeScript/Vite client uses React Router and TanStack Query. Express serves REST at /api/v1 and the app on one origin. Drizzle uses Manus-managed MySQL. Custom email/password sessions implement the explicitly requested seller authentication; no external database, payment gateway or real-message adapter is added. Data is seeded on the server, not embedded as business arrays in components. Three demo shops are backed by persistent rows.

## Structure

client/src/pages owns public, authentication and seller screens; components owns shared accessible controls; styles/tokens.css owns the two palettes and all sizing tokens; motion owns scoped GSAP primitives. server owns database-backed REST, auth and domain logic; drizzle owns committed SQL migrations; shared owns product name, credits, schemas and WhatsApp wording; film owns narration, timing, rendering and QA; docs records decisions, implemented coverage and evidence.

The landing page uses an asymmetric text-led hero with a paper-craft stall-to-doorstep illustration, then the film immediately after it. The seller app uses a cream sidebar, white working surfaces and clear pink active states. Storefronts foreground 4:5 illustrated merchandise. Mobile screens reflow to single-column layouts, with two-column product grids and large controls. Motion is short, scoped and reduced-motion aware; checkout remains still.
