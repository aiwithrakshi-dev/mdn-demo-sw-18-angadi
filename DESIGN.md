<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Morning bazaar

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

