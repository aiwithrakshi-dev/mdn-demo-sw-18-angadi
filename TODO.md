<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Required outcomes

## Latest requested update — landing walkthrough

- [x] Embed the existing generated video in “The Angadi product walkthrough” immediately after the hero, with an actual play button, native controls, responsive sources, captions, chapters and transcript. Enable playback at the user's explicit request while retaining honest `syncPassed: false` metadata; this request does not claim the historical film audit passed or authorize site publication. Real desktop/phone playback passes; see `docs/LANDING_VIDEO_AUDIT.md`.

## 1. Non-negotiable constraints

These win over anything else in this prompt.

1. **Frontend:** React 18+ with TypeScript and Vite as an installable PWA (seller app offline-tolerant), Tailwind CSS driven only by the Section 6 tokens, shadcn/ui (Radix) restyled to the tokens, React Router, TanStack Query and Table, React Hook Form with Zod, Recharts, lucide-react, **GSAP 3 with `@gsap/react`** (ScrollTrigger, Flip, SplitText, DrawSVG; all free in the standard `gsap` package) for motion and the product film, **React Three Fiber with drei** for 3D, and Lenis on the landing page only. Storefront pages are server-rendered HTML with a tiny script so they open instantly from Instagram.
2. **Backend:** Node.js 20+, Express with TypeScript, REST under `/api/v1`, Zod on every input, pino, node-cron, a database-backed job queue (row locking, retries, concurrency) for images, labels, reminders and reports, `sharp` for product images, `qrcode` for QR codes, headless Chromium (Playwright) for packing slips, labels, invoices and the film, and `ffmpeg` (via `ffmpeg-static`) for the film.
3. **Database: use the database that Manus provisions and manages for this web app (Manus's built-in database).** Do not use Supabase. Do not use Firebase, MongoDB Atlas, PlanetScale, Neon, Redis or any other external database or queue service. Never ask the user to create a database account, paste a connection string or connect anything. Use Drizzle ORM with the dialect matching the SQL engine Manus provides, with real migrations and a real seed script. Store images and PDFs in Manus's built-in file storage.
4. **Works with dummy data from the first minute:** three seeded sellers with live storefronts, 180 products, 400 orders across every status, customers with repeat purchases, conversations, shipments and reports (Section 8), so every screen is meaningful and every button does something real.
5. **Working login:** email-and-password authentication for sellers and their staff (Section 10) with seeded demo accounts; buyers never need an account.
6. **No payment integration:** no Razorpay, Cashfree, Stripe, payment gateway, card form, wallet or subscription. Angadi never processes, holds or verifies money. Buyers either pay the seller directly in their own UPI app using the seller's UPI ID and QR (an optional detail the seller provides), or choose cash on delivery; the seller marks orders paid. A "Simulated payment" mode exists for the demo, always badged. Plan usage is shown, labelled "Demo plan, no billing".
7. **No API keys required:** Instagram comments and DMs, the WhatsApp Business API and Shiprocket run as **simulated adapters** with a "Simulated" badge. The real paths need no keys: the storefront link for bios and stories, WhatsApp click-to-chat links (`wa.me`) carrying the full order, buyer confirmation and tracking pages, courier and tracking numbers entered by the seller, and labels printed from the app. If Manus's built-in LLM is available it may suggest product titles and reply wording under the Section 9.8 guard; everything works without it.
8. **Fair selling by design:** every storefront shows the seller's name, address, contact, return, refund and delivery terms and the full price with every charge before the order is placed; no dark patterns (no fake timers, fake stock counts, pre-ticked add-ons or hidden charges); buyers' personal data is used only for their order, with a clear notice.
9. **Production quality:** strict TypeScript, no console errors, responsive from 320 px to 1920 px (phone first), keyboard accessible, WCAG 2.2 AA, light and dark themes, loading, empty and error states everywhere, 60 fps motion, storefront LCP under 2 seconds on 4G, and a clean Section 15 audit.
10. **Multi-tenant, one repository:** every seller is an organisation, every row carries `org_id`, every query is scoped on the server, and buyers' order links expose only their order. npm workspaces `client/`, `server/`, `film/` (Section 13) and `shared/` (schemas, types, message templates, language packs); Express serves the app, storefronts and API from one origin.
11. **Product film:** a narrated 100 to 130 second product video in the exact layout, pacing and audio standard of Section 13, voiced by Manus, with picture and sound checked against each other, stored in the app and embedded on the landing page directly after the introduction.
12. **mydesignnexus credit, watermark and contact:** "Design & developed by mydesignnexus — https://www.mydesignnexus.in/" in all code and on every page, the "mydesignnexus" watermark badge on every frame of every video, and "WhatsApp Contact: +91 8861 241984" on the landing page, public pages and videos (Section 14).

---

## 2. Install and use the design skills (first)

Use the open-source skill library **https://github.com/aiwithrakshi-dev/claude-design-skills**. Each skill is a folder with a `SKILL.md`, at `plugins/<plugin>/skills/<skill>/SKILL.md`.

### 2.1 Install into the Manus Skills library

1. On the Skills page, click **+ Add → Import from GitHub** and paste each skill folder URL: `https://github.com/aiwithrakshi-dev/claude-design-skills/tree/main/plugins/<plugin>/skills/<skill>`
2. If a folder URL is not accepted, clone the repository, zip each skill folder on its own (with `SKILL.md` at the top of the zip), and add it with **+ Add → Upload a Skill**.
3. Review each `SKILL.md` and any scripts before use; never run a script you have not read.
4. Also clone the repo into your sandbox and read each listed `SKILL.md` in full before the phase that uses it.

### 2.2 Skills to install, by phase (paths relative to `plugins/`)

**Design foundations:** `website-dev-ux-product/skills/ux-design-from-scratch`, `ux-color`, `ux-typography`, `ux-layout-spacing-grids`, `ux-iconography` (all in `website-dev-ux-product/skills/`), `website-dev-design-taste/skills/design-taste-frontend`, `website-dev-mengto-collection/skills/no-ai-design-slop` (a quality gate on every screen), `website-dev-mengto-collection/skills/beautiful-shadows`.

**Motion and 3D:** from `website-dev-gsap/skills/`: `gsap-core`, `gsap-react`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance`; from `website-dev-mengto-collection/skills/`: `animation-systems`, `cinematic-gsap-lenis-motion-system`, `gsap-scrolltrigger-storytelling`, `masked-reveal`, `3d-feature-objects`, `build-threejs-scroll-worlds`, `optimize-web-animations`; from `website-dev-emil-motion/skills/`: `emil-design-eng`, `animation-performance`, `choreograph`, `remove-animations`.

**Screens and components** (in `website-dev-ux-product/skills/`): `ux-login-signup`, `ux-onboarding`, `ux-dashboard`, `ux-tables`, `ux-cards`, `ux-inputs-and-forms`, `ux-selection-controls`, `ux-buttons`, `ux-navigation`, `ux-menus`, `ux-search`, `ux-modals-and-dialogs`, `ux-tooltips`, `ux-empty-states`, `ux-loaders-and-progress`, `ux-error-recovery`, `ux-notifications-and-toasts`, `ux-activity-feed`, `ux-settings`, `ux-microcopy`, `ux-contact-support`, `ux-landing-page`; plus `website-dev-mengto-collection/skills/product-proof-saas`.

**Audit and verification (used in Sections 15 and 16):** `ux-heuristics-audit`, `ux-accessibility-audit`, `ux-aesthetics-audit`, `ux-mobile-responsiveness-audit`, `ux-microcopy-audit`, `ux-information-architecture-audit`, `ux-dark-patterns-audit`, `ux-design-review` (in `website-dev-ux-product/skills/`); `website-dev-interface-guidelines/skills/web-interface-guidelines`; `improve-ui`, `baseline-ui`, `fixing-accessibility`, `fixing-metadata`, `fixing-motion-performance` (in `website-dev-ui-polish/skills/`); `website-dev-emil-motion/skills/break-ui`; and from `website-dev-mengto-collection/skills/`: `audit-ai-design-slop`, `stitched-full-page-capture` (reliable full-page screenshots), `workflow-score-to-target` (score every screen out of 10 and raise it), `audit-verify-explain-grade-5` (prove every claim with evidence) and `iterate-until-verified` (the final loop).

Skip `ux-checkout-payment`. Record in `docs/SKILLS_USED.md` each skill, how it was installed, and which screens or systems it shaped.

---

## 3. The product

**Problem:** a saree seller in Mysuru with 40,000 followers spends her evenings answering "price?", copying addresses from chats, checking UPI screenshots that may be fake, and writing tracking numbers by hand, while cash-on-delivery orders from strangers come back unopened.

### 3.1 Key definitions (use these exact meanings everywhere)

- **Seller:** an organisation with a shop name, slug, WhatsApp number, optional UPI ID and QR, pickup address, policies (returns, refunds, exchanges, delivery estimates, shipping fees, COD fee and limit) and languages.
- **Storefront:** the public shop at `/s/:slug` with collections, product pages, a cart and checkout; every product and collection has a short link and a QR code.
- **Product:** title, description, images, price, MRP, variants (size, colour) with stock, and optional details (fabric, care, country of origin, net quantity for packaged goods).
- **Order:** created at checkout with an order number, items, buyer name, phone and address, charges and payment method. Statuses: New → Confirmed → Packed → Shipped → Delivered, or Cancelled, Returned or RTO (returned to origin).
- **Confirmed:** for UPI, the seller has marked the order paid after checking their own UPI app; for COD, the buyer has tapped "Confirm my order" on their order link (or the seller confirmed by phone).
- **Order link:** `/o/:token`, the buyer's private page with the summary, payment instructions, the confirm button for COD, tracking and the seller's contact.
- **Reply kit:** saved replies for comments and DMs, each with the right product or catalog link, in English, Kannada and Hindi.
- **Repeat buyer:** a customer (matched by phone) with two or more delivered orders.

### 3.2 Roles and permissions (enforce on the server for every endpoint)

| Permission | Platform admin | Seller owner | Staff (orders and packing) | Buyer (no account) |
|---|---|---|---|---|
| Admin console, templates, watermark, sellers | Yes | No | No | No |
| Shop settings, policies, UPI details, team | No | Yes | No | No |
| Products, collections, stock | No | Yes | Stock only | View storefront |
| Orders: view, confirm, pack, ship, cancel | No | Yes | Yes (no cancel after payment) | Own order link |
| Mark paid, refunds noted | No | Yes | No | No |
| Inbox and reply kit (simulated channels) | No | Yes | Yes | No |
| Customers and reports | No | Yes | View | No |
| Reset demo data, delete shop | No | Yes | No | No |

Hide controls a role cannot use, or disable them with a tooltip saying why.

---

## 4. Routes

**Public:** `/` landing (Section 12.1) with the product film right after the introduction (Section 13), `/s/:slug` (storefront), `/s/:slug/p/:product`, `/s/:slug/c/:collection`, `/s/:slug/cart`, `/s/:slug/checkout`, `/s/:slug/policies`, `/o/:token` (buyer order page), `/login`, `/signup`, `/forgot-password`, `/reset-password/:token`, `/invite/:token`, `/guides` (feature clips), `/privacy`, `/terms`, `/humans.txt`, 404.

**Seller app (PWA):** `/app` (today: new orders, to confirm, to pack, to ship, sales), `/app/orders` and `/app/orders/:id`, `/app/products` and `/app/products/:id`, `/app/collections`, `/app/inbox` (simulated Instagram and WhatsApp), `/app/replies` (reply kit), `/app/customers` and `/app/customers/:id`, `/app/shipping` (labels, pickups), `/app/reports`, `/app/share` (links, QR codes, bio and story kit), `/app/team`, `/app/design-system`, `/app/about`, and settings (shop, policies, payments, delivery, languages, notifications, data, account).

**Platform admin:** `/admin`, `/admin/sellers`, `/admin/templates`, `/admin/watermark`, `/admin/users`, `/admin/system` (health, job runs, queue, simulated outbox).

**App shell:** a bottom bar on phones (Today, Orders, Products, Inbox, More) and a sidebar on desktop; top bar with shop switcher, search, notifications and a demo banner; the Section 14 credit in the More sheet and at the foot of the sidebar.

---

## 5. Core flows that must work end to end

1. **Demo sign-in** with "Try a demo account" chips, landing on Today.
2. **Seller onboarding:** shop name and slug, WhatsApp number, optional UPI ID and QR, pickup address, policies, delivery fees and COD rules, languages; add products by photo, CSV or form; the storefront is live with its link, QR and a bio-and-story kit.
3. **From Instagram:** a buyer taps the bio link, a product link or a story QR; the storefront opens instantly.
4. **Reply kit:** the seller answers "price?" in seconds by copying the right reply with its product link; in the simulated inbox, keyword comments get the reply automatically.
5. **Checkout:** cart, name, phone, address with PIN code lookup, delivery choice, every charge shown, payment method; the order is created and the buyer can also send it to the seller on WhatsApp in one tap with the full summary and order link.
6. **Pay or confirm:** UPI orders show the seller's UPI ID, QR and amount, and the buyer can add the UPI reference; the seller checks their UPI app and marks the order paid. COD orders ask the buyer to tap "Confirm my order" on the order link; unconfirmed COD orders get a reminder and are flagged.
7. **Fulfil:** the order board moves orders through Confirmed, Packed and Shipped; packing slips and shipping labels print as PDF (single or batch); the seller enters the courier and tracking number (or uses the simulated Shiprocket adapter).
8. **Track:** the buyer's order link shows status and the courier's tracking link; status changes send WhatsApp click-to-chat messages the seller can send in one tap.
9. **Customers and reports:** repeat buyers, sales, average order value, COD confirmation and RTO rates, top products.
10. **Invite, password reset and reset demo data** work end to end in demo mode (Section 10, item 4).

---

## 6. Design system (follow it exactly)

The source of truth for every pixel and motion. Write it into `DESIGN.md` before feature code, implement it as tokens (Section 6.9), and build every screen only from these tokens and components. If a skill suggests a change, log it in `docs/DECISIONS.md` and update `DESIGN.md` first.

### 6.1 Theme: "Morning bazaar"

Friendly, quick and trustworthy: warm cream paper, one rani-pink for action, leaf green for money received and delivered, marigold for anything waiting. Product photos are the stars; the chrome stays light and large enough for thumbs. Light is the default; dark is a full theme. No surface gradients, glass, neon, purple, emoji icons or stock photos; nothing that imitates WhatsApp's or Instagram's look.

### 6.2 Colour tokens

| Token | Light (default) | Dark | Use |
|---|---|---|---|
| `--paper` | `#FFF9F4` | `#141012` | App and storefront background |
| `--surface` | `#FFFFFF` | `#1D181B` | Cards, sheets, order slips |
| `--surface-2` | `#F6EEE8` | `#272026` | Hover, inputs at rest |
| `--line` | `#EADFD6` | `#3A3036` | Hairlines, perforations |
| `--ink` | `#1E1418` | `#F6EEF1` | Text |
| `--ink-2` | `#6A5C62` | `#BBAAB2` | Secondary text |
| `--primary` | `#B0174E` | `#FF7AA8` | Primary buttons, links, focus ring |
| `--on-primary` | `#FFFFFF` | `#2A0614` | Text on primary |
| `--paid` | `#2E7D4F` | `#5CC98F` | Paid, confirmed, delivered |
| `--waiting` | `#8A5D00` | `#F2C14E` | Awaiting payment or confirmation |
| `--info` | `#2457A8` | `#7FB2F5` | Shipped, in transit |
| `--error` | `#B42318` | `#F47067` | Cancelled, RTO, failed, destructive actions |

Rules: text meets WCAG 2.2 AA and graphics 3:1 in both themes; every status shows a word and an icon; sellers can set one accent colour for their storefront, which is checked for contrast and adjusted automatically if it fails.

### 6.3 Typography

**Lexend** (400 to 700) for everything in the interface and storefronts (chosen for readability), **Roboto Mono** (400, 500) for order numbers, UPI IDs and tracking numbers, **Noto Sans Kannada** and **Noto Sans Devanagari** (400, 600) for Kannada and Hindi. Only these weights, `font-display: swap`; storefronts load one Latin weight pair and subset scripts on demand.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 56 / 60 (clamp 36 to 56) | 700 | Landing hero only |
| `h1` | 26 / 32 | 700 | Page titles, storefront shop name |
| `h2` | 20 / 28 | 600 | Section titles |
| `h3` | 16 / 24 | 600 | Card titles, product names |
| `body` | 16 / 24 | 400 | Default text (16 px minimum on phones) |
| `body-sm` | 14 / 20 | 400 | Meta |
| `label` | 13 / 16 | 600 | Labels, pills (sentence case) |
| `figure-xl` | 36 / 40 | 700, tabular | Sales and KPIs |

Money "₹1,299" (and "MRP ₹1,799" struck through only when true), order numbers "#AN-1048", dates "Today, 4:15 pm"; sentence case everywhere.

### 6.4 Space, layout, shape and depth

- Spacing tokens 4, 8, 12, 16, 20, 24, 32, 40, 56, 80. Page padding 16 on phones and 24 on desktop; 16 between cards; 8 between an icon and its label.
- Phone first: a single column up to 600 px, two-column product grids on phones, three to four on desktop; the seller's main action sits in a sticky bottom bar above the safe area.
- Product images keep a 4:5 box with `object-fit: cover`; galleries swipe.
- Control heights 40 and 48 (48 on phones); touch targets at least 48 × 48 on phones. Radius 8 (inputs, pills), 12 (buttons, cards), 20 (sheets, browser frames). Shadows from `beautiful-shadows`: `shadow-1` (popovers), `shadow-2` (sheets, browser frames).
- **Order-slip motif:** a perforated dashed edge, like a paper bill: order cards, the buyer's order page, receipts and landing section dividers; no other decorative shapes.

### 6.5 Components and states

Build once in `client/src/components/ui/`: Button (three variants, two sizes), form controls, Tabs, Dialog, Sheet, Popover, Tooltip, Toast, Skeleton, EmptyState, ErrorState, StatusPill, KPI, ChartCard, DataTable, PageHeader, and **StorefrontHeader**, **ProductTile**, **ProductGallery**, **VariantPicker**, **CartSheet**, **CheckoutForm** (with PIN code lookup), **ChargesSummary**, **PaymentChoice**, **UpiPayCard** (seller's QR, UPI ID copy, amount, reference field), **OrderSlip**, **OrderBoard**, **OrderTimeline**, **LabelPreview**, **ReplyKitCard** (copy reply with link), **InboxThread** (simulated), **CustomerCard** (repeat badge), **ShareKit** (links, QR, story image), **SalesChart**, **BrowserFrame** (used in the film), **Credit** and **WhatsAppButton** (Section 14). Every interactive component has hover, active, focus-visible (2 px `--primary` ring, 2 px offset), disabled and loading states.

### 6.6 Motion system (GSAP)

Motion feels quick and cheerful, never in the way of buying. Tokens in `client/src/motion/tokens.ts` (the film uses `film/tokens.ts`): durations `xs` 0.1 s, `sm` 0.18 s, `md` 0.28 s, `lg` 0.45 s, `hero` 0.9 to 1.2 s (landing only); eases `power3.out` (enter) and `power2.in` (exit); stagger 0.03 s (max 12 items); entrance offsets 8 to 12 px. Storefronts use only CSS transitions under 0.2 s (no GSAP), to stay light.

**Primitives** in `client/src/motion/` (scoped `useGSAP`): `<Reveal>`, `<Stagger>`, `useFlipList`, `<DrawPerforation>`, `useCountTo`.

**Signature moments (seller app):**
1. **New order:** an OrderSlip slides in from the top with its perforated edge drawing.
2. **Paid or confirmed:** the slip's status pill flips to green.
3. **Packed and shipped:** the slip moves to its next column with Flip.
4. **Daily sales:** the Today total counts up once on open.

**Rules:** animate only `transform`, `opacity` and SVG strokes; nothing over 0.5 s; no motion during checkout beyond button feedback; `gsap.matchMedia()` makes everything instant under reduced motion.

### 6.7 3D system (React Three Fiber)

Only on the landing page, the sign-in and sign-up side panel, and the onboarding finish screen; never in the seller app's working screens or storefronts.

- **"From stall to doorstep":** a small paper-craft market stall under an awning; products hop into a paper bag, an order slip with a perforated edge pins to it, and the bag glides along a little road to a doorstep. Scrubbed on the landing page, a slow drift with pointer tilt (up to 6°) on sign-in, settling once at onboarding finish.
- **Build:** simple low-poly shapes in token colours, one key light, a contact shadow; lazy (under 200 KB gzip); `<Canvas dpr={[1, 1.5]} frameloop="demand">`; paused off screen.
- **Fallbacks:** a WebP poster without WebGL, under reduced motion or Save-Data, or with 4 GB of memory or less. LCP never waits for 3D.

### 6.8 Icons and imagery

lucide-react at 1.5 px stroke, 20 or 24 px on phones. Instagram and WhatsApp are named in plain text with neutral icons, never their logos or colours. Product images come from sellers' uploads; seed images are illustrated.

### 6.9 Enforcement and the living style guide

1. **Single source:** `client/src/styles/tokens.css` holds every variable for both themes (storefronts share it); `tailwind.config.ts` **replaces** (not extends) the colour, font size, radius, shadow and spacing scales; the film reads the same tokens through `film/tokens.ts`.
2. **Lint:** `npm run lint:design` fails on colour literals and pixel font sizes outside the token files, on Tailwind arbitrary values, and on `gsap` calls that skip the motion tokens.
3. **Living style guide** at `/app/design-system`: colours with contrast ratios, type in three scripts, spacing, radius, shadows, every component in every state (each order status), motion with replay, the 3D scene, the film layouts and the Credit component.
4. **Visual regression:** Playwright screenshots of the style guide, twelve key screens (storefront pages included) and one frame of each film layout in both themes, locked after the Section 15 audit.
5. **Design conformance check** after every phase, logged in `docs/DESIGN_CONFORMANCE.md`.

---

## 7. Data model (Manus database through Drizzle ORM)

Tables in `server/src/db/schema/`, migrations with drizzle-kit applied on boot. Every tenant table has `id`, indexed `org_id`, `created_at`, `updated_at`; soft delete on products and customers; money in integer paise.

**Identity and shops:** `users` (email unique, name, password_hash, platform_role, theme, failed_logins, locked_until), `sessions` (token_hash, expires_at), `organizations` (shop_name, slug unique, whatsapp_number, upi_id, upi_qr_path, accent_colour, logo_path, pickup_address JSON, legal_name, gstin optional, languages, policies JSON (returns, refunds, exchanges, delivery estimates), delivery JSON (fees by zone, free-delivery threshold, COD fee, COD limit, COD requires confirmation), watermark_on), `memberships` (role), `invites` and `password_resets` (token_hash, expires_at, used_at).

**Catalog:** `products` (title, slug, description, images JSON, price_paise, mrp_paise, details JSON (fabric, care, country of origin, net quantity), status, short_code), `variants` (product_id, options JSON, sku, price_paise, stock), `collections` and `collection_products`, `pincodes` (bundled India Post directory: pincode, office, district, state, delivery).

**Orders:** `customers` (phone unique per shop, name, addresses JSON, tags, orders_count, delivered_count, notes, consent_at), `carts` (token, items JSON, expires_at), `orders` (number unique per shop, customer_id, items JSON snapshot, subtotal, delivery_fee, cod_fee, discount, total (all paise), payment_method (upi_direct, cod, simulated), payment_status (awaiting, buyer_says_paid, paid, refunded_noted), upi_reference, status, token_hash for the order link, buyer_confirmed_at, notes, source (storefront, whatsapp, instagram, manual)), `order_events` (order_id, from, to, by, at, note), `shipments` (order_id, courier, tracking_number, tracking_url, label_path, provider (manual, shiprocket_simulated), status, shipped_at, delivered_at), `returns` (order_id, reason, status).

**Conversations (simulated channels):** `conversations` (channel (instagram_dm, instagram_comment, whatsapp), customer_handle, last_message_at, status, simulated), `messages` (conversation_id, direction, body, product_id optional, at), `reply_templates` (title, body per language, trigger_keywords, link_target), `auto_replies` (keyword, template_id, channel, enabled).

**System:** `integrations` (kind (instagram, whatsapp_cloud, shiprocket, email), status, simulated, settings JSON), `outbox`, `usage_events`, `notifications`, `audit_log`, `jobs`, `job_runs`, `videos` (kind (film, feature_clip), chapter, file paths JSON, captions and chapters paths, poster_path, duration_s, app_version, sync_passed).

**Invariants (unit-tested):** order items, prices and charges are snapshotted at checkout and never change silently; stock never goes below zero (reserved at order, released on cancel); totals equal the sum of their parts; only the seller owner marks an order paid; a COD order that needs confirmation cannot be packed until confirmed (or the owner overrides with a note); order links expose only their order; buyers' data is used only for their orders.

---

## 8. Seed data

`npm run seed` is idempotent (demo organisations only), deterministic (`faker.seed(18)`) and dates everything relative to today; Settings → Data → "Reset demo data" re-runs it for one shop. Everything is fictional; phones are `+91 90000 0XXXX`, UPI IDs end in `@demo` and can never resolve to a real account, emails use `.demo`, and product images are illustrated.

- **Mysuru Silk Saree House** (`/s/mysurusilk`): 80 sarees and blouses with colour variants, COD needing confirmation, Kannada and English.
- **Chai & Crumbs Home Bakery** (`/s/chaicrumbs`, Bengaluru): 40 cakes, cookies and snacks with delivery zones and same-day slots, packaged-goods details, English and Hindi.
- **Hassan Handmade Jewellery** (`/s/hassanhandmade`): 60 earrings and necklaces, UPI only.

Across the shops: 400 orders in every status over the last 90 days (with a few RTOs and returns), 260 customers with 70 repeat buyers, shipments with tracking numbers, simulated Instagram comments and DMs asking "price?", saved replies and auto-replies in three languages, and daily sales history.

**Demo accounts (password `Demo@12345` for all):**

| Email | Role | Shop |
|---|---|---|
| `owner@mysurusilk.demo` | Seller owner | Mysuru Silk Saree House |
| `packer@mysurusilk.demo` | Staff | Mysuru Silk Saree House |
| `owner@chaicrumbs.demo` | Seller owner | Chai & Crumbs Home Bakery |
| `owner@hassanhandmade.demo` | Seller owner | Hassan Handmade Jewellery |
| `staff@hassanhandmade.demo` | Staff | Hassan Handmade Jewellery |
| `admin@angadi.demo` | Platform admin | All (admin console) |

With `DEMO_MODE=true` the sign-in page shows "Try a demo account" chips, and each storefront shows a small "Demo shop" ribbon.

---

## 9. Storefront, checkout, WhatsApp, payments, fulfilment and replies

Business logic lives in `server/src/domain/` and `shared/` as pure, unit-tested functions; routes only validate, authorise and call them.

### 9.1 Storefront

Server-rendered pages with a tiny script, Open Graph tags per shop, collection and product (so links preview well in Instagram and WhatsApp), WebP images with `srcset`, search, collections, policies and a cart kept on the server behind a cookie token. Every storefront shows the seller's legal name, address and contact, return, refund, exchange and delivery terms, and product details (country of origin and net quantity for packaged goods). PIN code lookup uses the bundled All India Pincode Directory published by India Post on data.gov.in, under the Government Open Data License – India (credited on the policies page).

### 9.2 Checkout, charges and fair design (hard rules, tested)

Totals are computed on the server; every charge (delivery by zone, COD fee) appears before the buyer places the order; nothing is pre-ticked; there are no countdown timers, invented scarcity or "others are viewing" messages, in line with the CCPA's Guidelines for Prevention and Regulation of Dark Patterns, 2023 (no false urgency, basket sneaking, drip pricing or confirm-shaming); "Low stock" shows only when stock is genuinely 3 or fewer. A short notice says the buyer's name, phone and address go only to this shop for this order. Bot protection: a honeypot field, per-phone and per-IP order limits, and the seller's optional rule that COD orders need buyer confirmation.

### 9.3 WhatsApp click-to-chat

`wa.me` links with URL-encoded messages, no API: after checkout the buyer can send the order to the seller (summary, total, payment method, order link); the seller app has "Send on WhatsApp" buttons for every status (payment details, confirmation request, packed, shipped with tracking, delivered, thank you) that open WhatsApp with the message ready, in the customer's language. Templates live in `shared/messages/` for English, Kannada and Hindi; messages stay under 1,500 characters.

### 9.4 Payments without integration

- **UPI direct:** the order page shows the seller's own UPI ID and QR (uploaded by the seller, or generated from their UPI ID as a standard UPI payment link with the amount and order number) and an "Open UPI app" button on phones. The buyer may add the UPI reference and tap "I've paid", which sets "Buyer says paid"; the seller checks their own UPI app and taps "Mark paid". A screenshot or reference is never treated as proof.
- **Cash on delivery:** the buyer confirms on the order link; after 2 hours without confirmation the seller gets a reminder to send, and after 24 hours the order is flagged "Unconfirmed COD".
- **Simulated payment** for the demo only, badged. Refunds are recorded as notes with a reference; Angadi never moves money.

### 9.5 Fulfilment and shipping

The order board (tabs on phones, columns on desktop) with batch actions; packing slips and shipping labels as PDF (A6 or four per A4 page) with from and to addresses, order number, COD amount when due, and a Code 128 barcode of the order number; courier and tracking number entry with editable tracking-link templates per courier; Delivered, RTO and Returned statuses with stock restored where right. The simulated Shiprocket adapter creates a demo tracking number and label, badged.

### 9.6 Reply kit and inbox

Saved replies per language with the right product or catalog link, copied in one tap; the simulated inbox (Instagram comments and DMs, WhatsApp) auto-answers keyword messages ("price", "rate", "how much", "ಬೆಲೆ", "कीमत") with the matching reply and lets the seller turn a conversation into an order. Angadi never messages real accounts automatically.

### 9.7 Customers and reports

Customers matched by phone with order history and a repeat badge; tags and segments (for example "not ordered in 60 days"); follow-up messages are sent one by one through click-to-chat, never in bulk, and buyers can opt out of offers from their order page. Reports: sales by day, orders by status, average order value, repeat rate, COD confirmation and RTO rates, top products and collections.

### 9.8 AI help and its guard

If Manus's built-in LLM is available it can suggest product titles and descriptions from the seller's photos and notes, and reword replies. The guard rejects any material, origin, size, claim or discount the seller did not provide; suggestions need the seller's approval.

### 9.9 Share kit and jobs

Short links and QR codes for the shop, collections and products; a 1080 × 1920 story image per product (photo, name, price and link); the storefront doubles as the link-in-bio page. Jobs (database queue and node-cron, logged in `job_runs`): image processing, labels and slips, COD reminders and flags, cart expiry, daily summaries and clean-up; idempotent and locked. Simulated adapters: Instagram, WhatsApp Cloud API, Shiprocket and email.

---

## 10. Authentication and security

1. **Passwords:** bcrypt (cost 12) or argon2id; at least 10 characters with a letter and a number; reject common passwords.
2. **Sessions:** random 32-byte token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie `ag_session`, 30 days with sliding renewal (sellers stay signed in on their phone); only its SHA-256 hash is stored. Lockout for 15 minutes after 5 failed attempts; all sign-ins audit-logged.
3. **Reset and invites:** random, hashed, single-use tokens (reset 30 minutes, invites 7 days), sent to the simulated outbox; with `DEMO_MODE=true` the link is also shown on screen, labelled "Demo mode: this link would be emailed."
4. **Buyers:** no accounts; order links are hashed 32-byte tokens that expose only that order and expire 90 days after delivery; cart tokens expire after 7 days.
5. **Isolation:** `requireOrg` scopes every seller query; tests try cross-shop access and guessed order links and expect 404.
6. **Authorisation** matches Section 3.2; marking paid, cancelling, refunds noted and stock changes are audit-logged.
7. **Headers and limits:** strict CSP on app and storefronts; `X-Requested-With` on writes; rate limits on checkout and sign-in; type-sniffed image uploads (10 MB); formula injection escaped in CSV exports; no personal data in logs or URLs.
8. **Privacy:** buyer data kept for 24 months by default (configurable) for returns and records, then deleted; shop export and deletion in Settings → Data; a buyer can ask the seller to delete their data from the order page.

---

## 11. API (`/api/v1`)

REST JSON with shared Zod schemas; errors as `{ error: { code, message, fields? } }`; cursor pagination (max 100); new-order updates over Server-Sent Events (`GET /orders/stream`); storefront pages served as HTML from `/s/*` and `/o/*`.

Resource groups: `auth`, `shop` (settings, policies, delivery, payments details), `products`, `variants`, `collections`, `uploads`, `storefront` (public: cart, checkout, PIN lookup), `orders` (status moves, mark paid, notes), `order-links` (public: confirm, "I've paid", opt-out), `shipments` (labels, slips, tracking), `returns`, `customers`, `messages` (click-to-chat templates), `inbox` (simulated), `replies`, `share` (links, QR, story images), `reports`, `team`, `notifications`, `activity`, `integrations`, `videos` (public metadata, captions, chapters, clips), `admin/*`.

---

## 12. Screens

Every screen has loading skeletons, an empty state with one clear next action, an error state with retry, and works at 320 px.

- **Today (seller home):** new orders, to confirm, awaiting payment, to pack, to ship, today's sales and quick links to share the shop.
- **Orders:** OrderBoard with filters and search; **order detail** with OrderTimeline, items, buyer, payment, shipment, notes and every "Send on WhatsApp" action.
- **Products and collections:** grid with stock; product editor with photos, variants, price, MRP, details and the storefront preview.
- **Inbox (simulated) and reply kit:** threads, keyword auto-replies, saved replies with copy buttons.
- **Customers:** list with repeat badges and segments; customer detail with orders and notes.
- **Shipping:** labels and slips to print, courier and tracking entry in bulk.
- **Share:** shop link, QR codes, story images and the bio kit. **Reports, team, settings, admin, about and design system:** as in Sections 4, 6.9 and 14.
- **Storefront (public):** shop header, collections, product grid, product page with gallery and variants, cart sheet, checkout, policies.
- **Order page (public):** the OrderSlip, payment instructions or the COD confirm button, tracking, the seller's WhatsApp, and data and offer choices.

### 12.1 Landing page (for Instagram and WhatsApp sellers)

Sections in order:

1. **Introduction (hero):** "From 'price?' to packed, in one app." with the stall-to-doorstep 3D scene, a one-line explanation, "Try the demo" and "Watch the product film" (smooth-scrolls to the film and focuses its play button).
2. **Product film, immediately after the introduction** (Section 13.8). Nothing may be placed between the hero and this section.
3. The problem in three short statements.
4. The pinned scroll story: storefront, reply kit, checkout to WhatsApp, pay or confirm, pack and ship, repeat buyers.
5. A live demo storefront on a phone frame (demo data, labelled).
6. Honest by design: no payment middleman, no hidden charges, no fake urgency, buyers' data used only for their order.
7. Kannada, Hindi and English throughout; FAQ; final call to action.
8. Contact us: WhatsApp +91 8861 241984 (Section 14.3).
9. Footer with the mydesignnexus credit and contact (Section 14).

Use SplitText for the hero line once and Lenis for smooth scroll. No invented customer logos, testimonials, statistics or platform logos.

---

## 13. Product film (professional narrated SaaS video)

Make one polished product film that explains every main feature: narrated, chapter by chapter, with the message on the left and the real app in a browser frame on the right, in the format of mydesignnexus's product videos. **If a reference video (for example `swagata-desk-demo.mp4`) is attached to this task, study it frame by frame and match its layout, pacing and sound; this section describes it.** Produce the film after the Section 15 and 16 audits pass. Everything lives in the `film/` workspace; `npm run film` runs the whole pipeline, sync check included.

### 13.1 Format

| Property | Requirement |
|---|---|
| Size and rate | 1920 × 1080, 30 fps (plus a 1280 × 720 version) |
| Length | 100 to 130 seconds |
| Structure | Introduction, seven feature chapters numbered "02 / 08" to "08 / 08", then a contact outro |
| Chapter length | 11 to 15 seconds, cut on the first word of the chapter's narration |
| Narration | Generated by Manus, about 140 words a minute, about 250 to 300 words in total |
| Sound | Voice over a soft royalty-free music bed, mixed continuously from first frame to the fade-out |
| Persistent elements | Logo and product name top left, chapter counter top right, the "mydesignnexus" badge bottom right on every frame |

### 13.2 Layouts (pixel positions at 1920 × 1080; build them as React scenes in `film/`)

**Introduction (01, about 12 seconds):** `--paper` background with two large soft circles (pale pink cut off at the top right, pale marigold at the bottom left). Left column from x 110: logo tile (60 px) and "Angadi" in Lexend 44 px bold; an uppercase eyebrow pill ("CHECKOUT FOR INSTAGRAM SELLERS"); a 68 px Lexend bold headline, at most four lines ("From 'price?' to packed, in one app."); a 30 px subline in `--ink-2`; outlined chips ("Storefront · WhatsApp · UPI or COD", "Kannada · Hindi · English", "Labels & tracking"). Right: a BrowserFrame (about 860 × 620, radius 20, `shadow-2`, window dots, URL pill "angadi.app/app") showing Today, with a phone frame of a storefront overlapping its lower right corner. At about 4 seconds a `--primary` callout card pops in over the frame's lower left corner ("Your shop link, ready for your bio" / "Orders arrive on WhatsApp, complete").

**Feature chapter (02 to 08):** same background without circles. Logo tile (40 px) and name at x 80, y 44; counter pill "03 / 08" top right. Left column x 80 to 620: eyebrow pill; a 50 px Lexend bold headline, at most three lines; three 26 px bullets with 28 px filled `--primary` check circles, each at most two lines; at y 840 a highlight card (525 × 110, white, 2 px `--primary` border, 8 px accent bar inside the left edge, 26 px bold `--primary` title, 20 px subline). Right: a BrowserFrame from x 660, y 132 to x 1840, y 940, URL pill showing the real route, playing the chapter's screen clip.

**Contact outro (about 10 seconds):** full-bleed `--primary` darkened 60 % with two large, slightly lighter circles. Centred: white logo tile (76 px) and "Angadi" in white Lexend 60 px bold; the two-line tagline (52 px, white, bold); a 26 px line "Sarees · Bakes · Jewellery · Anything you sell | Kannada · Hindi · English"; a white pill (about 980 × 78): "WhatsApp Contact: +91 8861 241984 · Start Free Today" in `--primary` Lexend 30 px bold; below it "Design & developed by mydesignnexus — https://www.mydesignnexus.in/" in 24 px bold light pink.

**Badge:** 192 × 52, radius 8, 24 px from the bottom and right edges, `--primary` darkened 40 %, "mydesignnexus" in white 20 px bold over "mydesignnexus.in" in 14 px, on every frame (semi-transparent white outline on the outro).

### 13.3 Chapters

| # | Eyebrow | Headline | Highlight card | Screen clip (real route) |
|---|---|---|---|---|
| 02 | YOUR STOREFRONT | A shop link for your bio in minutes | Opens instantly from Instagram | Onboarding, then the storefront on a phone |
| 03 | REPLY KIT | Answer "price?" in one tap | Replies with the right link | Reply kit and simulated inbox |
| 04 | CHECKOUT TO WHATSAPP | Orders arrive complete on WhatsApp | Every charge shown upfront | Storefront checkout, then click-to-chat |
| 05 | PAY OR CONFIRM | Fewer fake orders, no middleman | UPI to you, COD confirmed | Order page: UPI details and COD confirm |
| 06 | ORDER BOARD | Every order, every status | Packed and shipped in batches | Order board with batch actions |
| 07 | LABELS & TRACKING | Print labels, share tracking | Buyers track on their own link | Labels, tracking entry, buyer order page |
| 08 | REPEAT BUYERS | Know who buys again | Follow up one by one | Customers and reports |

Write three bullets per chapter from the real features in Sections 3 to 12 (each under 60 characters). Every feature in the feature matrix (Section 16) must appear in a headline, bullet, highlight or narration line; record this in `film/coverage.md`, and fail the build if any row is missing.

### 13.4 Narration (generated by Manus)

- Write `film/script.json`: per chapter, its on-screen text and narration beats, each beat one sentence tied to one on-screen event (the cut, a bullet, a click in the clip, the highlight card).
- The first line: "Welcome to Angadi, the simple way for Instagram sellers to take orders on WhatsApp." Then the value line, two or three sentences per chapter, a credit line ("Designed and developed by MyDesignNexus.") and the close: "Contact us on WhatsApp at plus nine one, eight eight six one, two four one nine eight four, to get started free today."
- Speak only what is on screen, in the order it appears; plain, warm, confident Indian-English; no claims the product cannot back up.
- Generate the speech with **Manus's own voice output (text to speech)**, one WAV per beat at 48 kHz, with correct pronunciation of Angadi ("un-ga-dee"), Mysuru, Hassan, UPI and COD. Only if Manus voice output is unavailable, use a bundled offline Piper voice; never an API key, never a real person's voice. Note the voice and settings in `film/README.md`.

### 13.5 Timing: audio first, then picture

1. Measure each beat's duration and word timestamps (Manus speech to text, or bundled offline whisper.cpp) into `film/timeline.json`; leave 0.5 to 1.2 seconds between chapters.
2. Build one paused GSAP master timeline from `timeline.json`: the chapter cut lands on its first word; the headline rises in over 0.4 seconds; each bullet fades and slides in (12 px) as its phrase begins; the highlight card appears with the chapter's final clause; the browser frame eases from 0.98 to 1.0 scale over the chapter; cuts between chapters are hard cuts (or a 6-frame crossfade); the intro callout card pops in with its sentence; the outro holds until the audio has faded.
3. Record each chapter's screen clip from the real app and seeded workspace (headed Chromium under Xvfb at 1440 × 934, the frame's aspect ratio, captured with ffmpeg `x11grab` at 30 fps; Playwright `recordVideo` only as a noted fallback), driven by the same timeline so each click lands on the word that names it; frozen clock, cursor dot with click ripples, no demo banner; log each action's time, route and anchor text.

### 13.6 Render and mix

- Render frame by frame: open the film page in headless Chromium at 1920 × 1080, seek the master timeline and each embedded clip (`currentTime`, wait for `seeked`) for every frame at 30 fps, capture, and pipe the frames to ffmpeg.
- Music: a calm royalty-free bed the project owns (generated by Manus if it can make music, otherwise a soft pad synthesised in code), continuous, 10 to 12 dB under the voice while speaking and never louder than the voice.
- Master to −16 to −17 LUFS integrated with true peak at or below −1.5 dBTP; fade the voice and music out over the last 1.5 seconds.

| File | Format |
|---|---|
| `angadi-product-film-1080p.mp4`, `-720p.mp4` | H.264 High, CRF 20, yuv420p, AAC 160 kbps at 48 kHz, `+faststart`; 1080p under 40 MB |
| `angadi-product-film-1080p.webm` | VP9 with Opus |
| `clips/<chapter>.mp4` | Each chapter on its own with a 3-second mini outro (contact pill and credit), for `/guides` |
| `poster.webp`, `captions.en.vtt`, `chapters.vtt`, `transcript.md` | Poster from the intro once the callout card is visible; text from the script and measured timings |

MP4 metadata on every file: `title`, `artist` ("mydesignnexus") and `comment` ("Design & developed by mydesignnexus — https://www.mydesignnexus.in/").

### 13.7 Sync and quality check (must pass before publishing)

1. Transcribe the final mix with word timestamps and compare with `script.json`, the timeline and the recorder log: word error rate under 5 %; chapter cuts within ±200 ms of their first word; bullets and clicks within ±250 ms of their words; highlight cards within ±300 ms; the counter matching the chapter.
2. Sample one frame per second: the badge is present on every sample; OCR finds "+91 8861 241984" and "mydesignnexus.in" on the outro and the right headline on each chapter.
3. Sound: loudness and true peak within target; no clipping; no silence over 1.4 seconds before the final fade; music at least 10 dB under speech.
4. Watch and listen to the whole film with Manus's video understanding and confirm, chapter by chapter, that what is said is what is shown, in the same order, and that text is readable at 720p.
5. Write `film/SYNC_REPORT.md` (one row per beat: expected, actual, offset, status) and `film/QA.md`; fix and re-render until every row passes. Re-run `npm run film` whenever the interface changes.

### 13.8 On the landing page, directly after the introduction

- A section `id="film"` headed "See Angadi in 2 minutes" (duration from the metadata) with a reserved 16:9 frame (max width 1120 px, radius 16, `shadow-2`), the poster and a large play button with a perforated order-slip edge.
- `<video controls playsinline preload="none">` with WebM then MP4 sources (720p below 768 px), English captions on by default and chapters; loads only when played; never autoplays with sound.
- Chapter chips that seek, "Read the transcript", "Voiceover generated with AI", and a "Questions? Chat on WhatsApp" button (Section 14.3).
- `/guides` shows the chapter clips; each landing feature section links to its clip. Store everything in Manus file storage with metadata in `videos`, served with range requests and immutable caching; `VideoObject` JSON-LD for each video; the hero, never the film, is the LCP element.

---

## 14. mydesignnexus credit, watermark and contact (in all code, every page and every video)

Angadi is designed and developed by mydesignnexus. Add the credit, the "mydesignnexus" watermark and the WhatsApp contact in Phase 2, before feature code, so every file, screen and video starts with them.

### 14.1 One source of truth

`shared/credits.ts` holds the only copy of the wording and the contact; every other place imports it or is generated from it:

```ts
export const CREDIT = {
  name: 'mydesignnexus',
  url: 'https://www.mydesignnexus.in/',
  line: 'Design & developed by mydesignnexus — https://www.mydesignnexus.in/',
  watermark: 'mydesignnexus',
  watermarkSub: 'mydesignnexus.in',
  contact: {
    label: 'WhatsApp Contact',
    whatsapp: '+91 8861 241984',
    link: 'https://wa.me/918861241984?text=Hi%2C%20I%20would%20like%20to%20know%20more%20about%20Angadi',
  },
} as const;
```

### 14.2 Watermark in all code

**Header in every hand-written source file** (`.ts`, `.tsx`, `.js`, `.css`, `.html`, migrations, scripts, Markdown), as its first lines, in that language's comment syntax:

```ts
/*!
 * Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
```

Use `/*!` so minifiers keep it, `<!-- … -->` in HTML and emails, `--` in SQL and `#` in shell and YAML; add it to file generators too. Then:

1. **Built bundles:** a Vite and Rollup `banner` on every JS and CSS chunk, with esbuild `legalComments` set to keep it.
2. **Package and project files:** `"author": "mydesignnexus (https://www.mydesignnexus.in/)"` in every `package.json`; a Credits section in `README.md`; a `NOTICE` file; `/humans.txt`; `<meta name="author" content="mydesignnexus">` and `<link rel="author" href="/humans.txt">` on every page; an `X-Built-By: mydesignnexus` header on API responses; one `console.info` line at start-up with the credit.
3. **Guard:** `npm run check:credits` fails the build if any source file lacks the header, any bundle lacks the banner, any route lacks the visible credit or contact (checked by Playwright), any film frame sample lacks the badge, or the wording or number anywhere differs from `shared/credits.ts`. It runs in every build and in the Section 15 audit.

### 14.3 Visible credit, watermark and contact

| Where | What |
|---|---|
| Angadi's own pages: landing, sign-in, sign-up, password pages, `/guides`, privacy, terms, 404 | Footer line "Design & developed by mydesignnexus — https://www.mydesignnexus.in/" (the URL is a link that opens in a new tab with `rel="noopener"`) and "WhatsApp Contact: +91 8861 241984" |
| App shell | The credit at the foot of the sidebar (a tooltip icon when collapsed) and in the phone "More" sheet; credits, contact and version on `/app/about` |
| Every video (product film and chapter clips) | The "mydesignnexus" badge from first frame to last (Section 13.2) and the contact outro or mini outro with the WhatsApp pill and the credit line |
| Sellers' storefronts and buyers' order pages | Only a small footer line "Shop powered by Angadi · Design & developed by mydesignnexus"; never the floating mydesignnexus button or contact, so buyers always know which number belongs to the seller |
| Emails, slips, labels and exports | The credit line in email footers and in the footer of packing slips (not on shipping labels, which must stay clean for couriers); a `CREDITS.txt` in every zip. Sellers' product photos are never altered |
| Social share image | Small "mydesignnexus" text on the Open Graph image |
| Contact us | A "Contact us" section on the landing page just before the footer, with the number shown as text, a WhatsApp button (`CREDIT.contact.link`, click-to-chat with the message pre-filled, no API or tracking) and a `tel:+918861241984` link; a 56 px floating WhatsApp button on Angadi's own public pages (never on storefronts or order pages) that never covers video controls, page content or the phone bottom bar; the same contact in the help menu |

### 14.4 Rules

- The credit and contact use `body-sm` in `--ink-2` with at least 4.5:1 contrast in both themes, are keyboard-focusable, have accessible names ("Chat with mydesignnexus on WhatsApp"), and follow the spacing tokens; the Section 15 audit checks them on every route and viewport.
- Never hide them: no `display: none`, zero opacity, text smaller than 12 px, background-coloured text or covering elements.
- The `Credit` and `WhatsAppButton` components appear in the living style guide in both themes.

---

## 15. Post-build UI audit (after development, before delivery)

When every feature is built, stop and audit the whole interface; nothing ships until this passes. During development, run `npm run audit:ui -- --quick` on changed routes after each phase.

### 15.1 Screen inventory

`docs/SCREEN_INVENTORY.md`: every route, tab, dialog, sheet, menu and toast (storefront pages, the buyer order page and `/guides` included) with its states (loading, empty, error, populated, long content, permission-limited), its roles and an ID (S-01 …) used in every finding.

### 15.2 Capture matrix

Capture every inventory item at 360 × 740, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900 and 1920 × 1080, light and dark, with seeded data (full pages via `stitched-full-page-capture`), plus `break-ui` worst cases: very long product names and addresses, Kannada and Hindi text, a cart with 25 items, 300 orders in one status, products with 10 photos or none, zero items, counts over 99, a 320 px phone on slow 3G.

### 15.3 Automated layout checks (`scripts/ui-audit.ts`, Playwright)

It visits every item at every viewport and theme, writes JSON and Markdown results, boxes offending elements in red on the screenshots, and fails on:

1. **Overflow:** page `scrollWidth` wider than the viewport; elements past the viewport or their scroll container; flex or grid children wider than their parent (usually a missing `min-width: 0`); fixed widths that do not fit at 360 px.
2. **Clipping:** text overflowing its box unless deliberately truncated with an ellipsis and a tooltip; line clamps only where designed.
3. **Overlap:** interactive elements, labels or icons whose boxes intersect; sticky headers, the phone bottom bar, toasts or floating buttons covering content or the focused element (WCAG 2.4.11).
4. **Spacing:** every computed margin, padding and gap is a spacing token (Section 6.4); equal siblings have identical gaps; page, header and section gaps match Section 6.4; no content touches a container edge.
5. **Alignment:** header, content and cards share grid edges; row items share a centre line or baseline; icons are optically centred; table numbers are right-aligned; form labels and inputs line up.
6. **Sizing:** buttons 32, 40 or 48 px high; icon-only buttons square; touch targets at least 44 × 44 px on phones and 24 × 24 px on desktop (WCAG 2.5.8); inputs 40 px; loading buttons keep their width.
7. **Typography:** family, size, weight and line height come from the type scale; at most three sizes in one card; body lines 45 to 80 characters; headings use `text-wrap: balance`.
8. **Colour and focus:** every computed colour is a token value; axe-core contrast passes; every focusable element shows the focus ring.
9. **Images and media:** every image, logo, poster and canvas has dimensions or `aspect-ratio` set; aspect ratio matches the file within 2 % unless `object-fit: cover` is intended; no upscaling beyond 1.25 ×; `srcset` and `sizes` on raster images; lazy below the fold, eager with `fetchpriority="high"` for the LCP image; meaningful `alt` or `alt=""`; token spacing between images and their text.
10. **Flex and grid health:** `gap`, not margins, between children; wrapped rows keep their gaps; equal-height cards in a row; grids collapse at the documented breakpoints without orphan cards; no nested scroll areas on phones except tables.
11. **Stability:** CLS under 0.05 per screen, both on load and when data arrives; skeletons match the final layout's dimensions; no interaction causes a long task over 50 ms.
12. **States:** the loading, empty, error and long-content versions of each inventory item exist and render correctly.
13. **Commerce and media:** prices never wrap and every charge is visible before "Place order"; no dark patterns (no timers, invented scarcity or pre-ticked items); order statuses read clearly without colour alone; product images keep their 4:5 boxes; the sticky bottom bar never hides the last item; Kannada and Hindi text shapes correctly (no broken conjuncts); the product film sits directly after the introduction in a reserved 16:9 frame with poster, captions, chapters and controls, and never autoplays with sound.
14. **Credits and contact:** the mydesignnexus credit and the WhatsApp contact are present, linked, readable (4.5:1) and evenly spaced on every route, viewport and theme; the floating WhatsApp button never overlaps content or controls (Section 14).

### 15.4 Component audit (by eye, against Sections 6.4 and 6.5)

- **Buttons:** one primary per view; sentence-case verb labels; 16 px icons with an 8 px gap; destructive actions styled and confirmed; consistent placement (page actions top right, dialog primary bottom right with Cancel to its left, the main phone action sticky above the safe area); disabled buttons explain why.
- **Forms:** labels above fields, helper text below, errors replace helper text with an icon and a fix; 16 px between fields and 32 px between groups; field widths match the expected input.
- **Cards, tables, dialogs:** consistent card padding; 44 px table rows with sticky headers and truncation tooltips; dialogs 480, 640 or 800 px wide with 24 px padding and a scrolling body, never a scrolling footer.
- **Navigation, toasts and empty states:** clear active states, one toast position, and every empty state with an illustration, one sentence and one action.

### 15.5 Expert review and scores

Run the Section 2.2 audit skills on every screen, then score each out of 10 with `workflow-score-to-target` on layout and spacing, alignment, hierarchy, typography, colour, components and states, responsiveness, accessibility, motion and copy. Target: at least 9 on every line.

### 15.6 Manual passes

Keyboard only through every Section 5 flow; a screen reader on the storefront, cart and checkout (charges announced), the buyer order page, the seller's Today and order board, and the landing film (captions, chapters and transcript); 200 % zoom and 320 px reflow (WCAG 1.4.10); the text-spacing override (WCAG 1.4.12); and the storefront, checkout and seller Today on a low-end Android profile (4 × CPU slowdown, slow 4G).

### 15.7 Report and fix loop

Log every finding in `docs/UI_AUDIT_REPORT.md`: ID, screen, viewport, theme, issue, the rule it breaks (a section here or a WCAG criterion), severity (Critical: blocks a task or breaks layout; High: obvious defect or accessibility failure; Medium: off the design system; Low: polish), annotated screenshot, fix and status. Fix every Critical, High and Medium finding; fix or justify each Low. Re-run and re-capture with `iterate-until-verified` until a full run shows zero failures, then lock the visual baselines. Include before-and-after pairs for the 15 biggest fixes and a plain-language summary written with `audit-verify-explain-grade-5`.

---

## 16. Feature execution audit (frontend, backend and database)

After the UI audit, prove that every feature really works end to end.

1. **Feature matrix:** `docs/FEATURE_MATRIX.md` lists every feature, screen control and Section 5 flow with its API endpoints, the tables it reads and writes, the roles allowed, and the automated test that proves it. No row may have an empty cell.
2. **Click-every-control crawler (`scripts/click-audit.ts`):** as each role in a freshly seeded sandbox organisation, it visits every route, opens every tab, menu and dialog, and uses every enabled button, link, toggle, option and row action. It fails on a dead control (no request, navigation or visible change), an unexpected 4xx or 5xx, a console error or unhandled rejection, a spinner over 10 seconds, a form that accepts invalid or rejects valid data, and a disabled control with no reason.
3. **Persistence:** after every create, update and delete, reload the page and see the change, read it back through the API, then restart the server and see it again. This proves the data lives in the Manus database, not in memory or `localStorage`. Orders, labels, images and the product film must still open and play after a restart.
4. **No fake data:** remove hard-coded business data, `Math.random` in components and placeholder text from the client; change seed values and confirm every number changes with them.
5. **Roles and isolation:** generated tests call every endpoint as every role and from another organisation, and expect exactly the 200, 403 or 404 that Section 3.2 implies.
6. **Flow runs:** Playwright runs every Section 5 flow on desktop and phone viewports, including seller onboarding, a buyer order from a product link on a phone, sending it on WhatsApp, a UPI order marked paid, a COD order confirmed by the buyer and another left unconfirmed until flagged, batch packing, labels and slips, tracking entry, delivery, an RTO with stock restored, a simulated inbox auto-reply, and a repeat buyer; it triggers every scheduled job by hand and checks its effect in the database.
7. **Numbers, links and files:** recompute every order total and report from raw rows; confirm stock never goes negative under parallel orders; open every `wa.me` message and check it stays complete and readable; scan every label barcode; check storefront Open Graph previews; `ffprobe` the film and every clip (duration, resolution, frame rate, audio, `faststart`); confirm `film/SYNC_REPORT.md` and `film/coverage.md` pass and the stored film version matches the deployed app; confirm the WhatsApp link opens `wa.me/918861241984` with the pre-filled message.
8. **Report:** `docs/FEATURE_AUDIT_REPORT.md` shows every matrix row passing; fix failures and re-run until clean.

---

## 17. Production readiness

- **Tests:** Vitest for totals and charges (delivery zones, COD fee and limit, free-delivery threshold), stock reservation and release (including parallel orders), order status rules, COD confirmation timing, `wa.me` message building and length, UPI payment link building, PIN lookup, label and slip rendering, the AI guard and the credits check; Supertest for auth, shop isolation, order-link access, checkout rate limits and role limits; Playwright for Sections 15 and 16 on phone viewports, a short film run with the sync check, and visual regression. Results in `docs/TEST_REPORT.md`.
- **Performance budgets:** storefront pages under 60 KB of JS and 150 KB total before images, LCP under 2 seconds on 4G and under 3 seconds on slow 3G, CLS under 0.05; seller app JS under 220 KB gzip and an installable PWA that opens offline to cached orders; 3D under 200 KB and lazy on the landing page only; landing LCP under 2.5 s, INP under 200 ms; Lighthouse 95+ on storefronts and 90+ on the landing page.
- **Reliability and code:** error boundaries; request IDs; transactions around checkout and stock; idempotent jobs; validated environment variables (`SESSION_SECRET`, `APP_URL`, `DEMO_MODE`, `JOB_CONCURRENCY`, `AI_PROVIDER`); ESLint, Prettier, `lint:design` and `check:credits` clean; zero TypeScript errors; scripts `audit:ui`, `audit:click` and `film`.
- **Deploy** on Manus hosting with migrations and seed on first deploy; confirm headless Chromium and ffmpeg run in the deployed environment, and show both on `/admin/system`.

---

## 18. Build phases

1. Skills and plan. 2. Design system (tokens, fonts in three scripts, components, motion, 3D, style guide, `lint:design`) and the credits module with headers, banner, footers, contact and `check:credits` (Section 14). 3. Data and seed, including the PIN code directory. 4. Auth, roles and shop isolation. 5. Shop settings, policies and products. 6. Storefront pages, cart and checkout with fair-design rules. 7. Orders, order links, UPI direct and COD confirmation. 8. WhatsApp click-to-chat templates. 9. Order board, slips, labels and tracking. 10. Reply kit and the simulated inbox. 11. Customers, reports and the share kit. 12. PWA, notifications, jobs, settings and admin. 13. Landing page with the film section, `/guides` and Contact us. 14. Tests, performance and hardening. 15. Post-build UI audit (Section 15) until clean. 16. Feature execution audit (Section 16) until clean. 17. Product film (Section 13): script, Manus voiceover, timing, screen clips, render, sync check, embed after the introduction. 18. Checklist and deliverables.

---

## 19. Do not

Use Supabase or any external database, or ask the user to connect one. Integrate a payment gateway, take, hold or verify money, or add subscriptions or third-party analytics. Require any API key. Message real Instagram or WhatsApp accounts automatically, or send bulk messages. Treat a payment screenshot or reference as proof. Show fake timers, invented scarcity, pre-ticked add-ons or charges that appear after the order is placed. Use buyers' data for anything but their order and the offers they did not opt out of. Imitate WhatsApp's or Instagram's logos or look. Put the mydesignnexus floating button or contact on sellers' storefronts or order pages. Remove, hide or shorten the mydesignnexus credit, badge or WhatsApp contact on Angadi's own pages and videos. Publish a film that skips a feature, lacks the badge, or whose sound and picture are out of step; autoplay it with sound, or put anything between the hero and the film. Skip or shorten the Section 13, 15 or 16 work. Ship placeholders, dead buttons, hard-coded demo data in components, "coming soon" or lorem ipsum. Use emoji icons, purple gradients, glassmorphism or decorative 01/02/03 markers outside the film's chapter counter.

---

## 20. Final acceptance checklist

Verify on the deployed app, tick in `docs/ACCEPTANCE.md`, and fix any failure before reporting completion.

- [ ] All six demo accounts sign in; a sixth wrong password locks the account for 15 minutes; staff cannot mark paid or cancel paid orders.
- [ ] A new seller onboards and has a live storefront with link, QR codes and a story image; links preview with title, image and price.
- [ ] A buyer on a 360 px phone orders from a product link, sees every charge before placing it, gets an order link, and sends the complete order to the seller on WhatsApp in one tap.
- [ ] A UPI order shows the seller's UPI details and payment link; "I've paid" sets "Buyer says paid"; only the owner marks it paid.
- [ ] A COD order is confirmed by the buyer on the order link; another stays unconfirmed, gets a reminder and is flagged at 24 hours.
- [ ] Orders move through the board in batches; slips and labels print with scannable barcodes; tracking numbers reach the buyer's order page; an RTO restores stock.
- [ ] The reply kit copies replies with links; the simulated inbox auto-replies to "price?" in three languages; customers show repeat badges; reports match recomputation.
- [ ] **Product film:** 100 to 130 seconds in the Section 13 layouts; Manus voiceover in sync (`film/SYNC_REPORT.md` all passing, every feature in `film/coverage.md`); sound within limits; the badge on every frame; directly after the landing introduction with poster, captions, chapters and transcript; clips on `/guides`; no sound autoplay or layout shift.
- [ ] **Credits and contact:** `check:credits` passes; the full credit and the WhatsApp contact show on Angadi's own pages and the app; storefronts and order pages show only the small "powered by" line; emails and slips carry the credit; labels stay clean.
- [ ] `docs/UI_AUDIT_REPORT.md`: the layout checks pass at all seven viewports (plus 320 px) in both themes, every screen scores at least 9 on every line, and no Critical, High or Medium finding is open.
- [ ] `docs/FEATURE_AUDIT_REPORT.md`: every feature matrix row passes, the crawler finds no dead controls or errors, and data survives a server restart.
- [ ] `lint:design`, the style guide and visual regression pass; reduced motion is respected; 3D only on the three allowed screens with fallbacks; performance targets met; all tests pass; zero serious or critical axe violations.
- [ ] The repository contains no Supabase, payment gateway, analytics or third-party database code or dependency.

---

## 21. Deliverables

Report back with: (1) the live URL, demo accounts and the three demo storefront links; (2) the product film and clip files, links to `/#film` and `/guides`, and `film/coverage.md`, `SYNC_REPORT.md` and `QA.md`; (3) phone-size screenshots of a storefront, product page, checkout, order page (UPI and COD), Today, the order board, order detail, labels, reply kit, inbox and customers, plus the landing hero, film and Contact us sections; (4) a sample label and packing slip PDF; (5) `README.md` (setup, environment, scripts, architecture, Section 3.1 definitions, Section 9.2 and 9.4 rules, connecting the Instagram, WhatsApp Cloud and Shiprocket APIs later, re-rendering the film); (6) `DESIGN.md` and every `docs/` file named above; (7) anything not completed, why, and the exact next step, or a statement that nothing is outstanding.


## Current phase progress (2026-12-04)

This note supplements, and does not replace or weaken, the requirements above. Verified local progress: the original v19 seed is clean at 180 products, 400 orders and 260 customers, with per-shop products 80/40/60, orders 200/100/100, customers 110/80/70, 140 delivered orders and 70 repeat customers; aggregate, seed-history and shipment mismatches are zero after repair, while fictional QA rows remain preserved. TypeScript is clean; **17 Vitest tests across 5 files pass** (including structured-variant React-crash/quantity/paise regressions); design-literal lint reports 0 violations; and the API audit is 17/17.

The historical extended audit is 20 pass, 1 direct-development-storage failure and 2 warnings. A newer focused live repair pass is green: the label is 31,595 bytes/one A6 page with From, the slip is 38,449 bytes/one A6 page with From, exact Section 14 credit and COD-due marker, both barcodes decode Code 128, and the story is a 1080×1920/1,250,210-byte PNG with the real managed Rosewood cotton blouse photo, ₹1,799, wrapped HTTPS link, watermark and no buyer PII. Official samples are updated from live endpoint outputs. Private-upload/SSRF/oversize/timeout, paid-vs-due, batch-PDF and restart matrices remain open; the sample QR still needs production-origin configuration.

Buyer phone real SSR product/cart/checkout/COD confirmation passed; the prior `ECONNRESET` was superseded by a server restart and no known current checkout-stability bug remains. Actual order-table checkbox Pack selected/Ship selected was recorded for two orders; mixed eligibility and full control crawl remain open. The local production PWA is 5/5, while physical Android install, cross-account isolation and deployed verification remain open. Admin/settings source branches exist, but complete every-role/all-control/restart evidence is unverified. The 107-package prohibited-name audit is narrow evidence, not a full security scan.

The full design skill-library import/review requested in Section 2 is not complete; this is a design skill-library gap, not an invented account/data-import requirement. The UI evidence now consists of a 416-entry composite with 42 known implemented findings, 41/42 targeted rechecks passing and the final focused 320 px shipping case passing; the order-detail structured-variant crash was fixed and regression-tested. The composite is not a fresh full run and does not close exhaustive geometry/state/roles/manual/stress/Section 15 or establish 9+ scores.

The 123.5-second film uses Manus narration (9 chapter WAVs, 18 beats, 256 words) and 9 real UI recordings. The corrected draft in `film/output-verified-paths` includes asset paths, byte ranges, `seeked`/timeline-time handling, highlights, real phone capture and measured cuts, but it is not complete or QA-approved. Canonical coverage is 40/40 rows, all `UNCOVERED` for final visual validation; strict picture offsets, click/bullet/highlight/OCR/whole-watch, chapter lengths, loudness and manifest remain open. The fail-closed release check is wired into the film scripts and currently fails. No media has been uploaded, the R3F scene is absent (illustrated fallback only), and all 13 acceptance boxes remain open: no publishing and no permanent live URL.
