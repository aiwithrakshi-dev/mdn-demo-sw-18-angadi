/*!
 * Angadi storefront SSR · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * Morning bazaar public catalog pages: real API data, escaped output, and tiny native JS.
 */
import { Router, type Request, type Response } from "express";

const APP_URL = process.env.APP_URL ?? "";
const SSR_TIMEOUT_MS = 3500;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,119}$/;
const ASSETS = {
  hero: "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-1.webp",
  saree: "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-2.webp",
  green: "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-3.webp",
  cake: "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-4.webp",
  jewellery: "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-5.webp",
} as const;

type Row = Record<string, any>;
type StorePayload = { shop: Row; products: Row[]; collections: Row[] };
type ProductPayload = { shop: Row; product: Row };

class PublicDataError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function text(value: unknown, fallback = ""): string {
  return value === null || value === undefined ? fallback : String(value);
}

function parseMaybeJson<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") return value as T;
  try { return JSON.parse(String(value)) as T; } catch { return fallback; }
}

function validSegment(value: unknown, fallback = "item"): string {
  const raw = String(value ?? "");
  return SLUG_RE.test(raw) ? raw : encodeURIComponent(raw).replaceAll("%", "");
}

function money(paise: unknown): string {
  const amount = Number(paise ?? 0) / 100;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number.isFinite(amount) ? amount : 0);
}

function productImage(product: Row): string {
  const source = text(parseMaybeJson<unknown[]>(product.images, [])[0] ?? product.image, "");
  if (source.startsWith("/manus-storage/")) return source;
  if (source.includes("cake")) return ASSETS.cake;
  if (source.includes("jewellery")) return ASSETS.jewellery;
  if (source.includes("saree-2") || source.includes("saree-3")) return ASSETS.green;
  return ASSETS.saree;
}

function productVariants(product: Row): Row[] {
  return parseMaybeJson<Row[]>(product.variants, []).map((variant) => ({
    ...variant,
    id: Number(variant.id),
    stock: Number(variant.stock ?? 0),
    pricePaise: Number(variant.pricePaise ?? variant.price_paise ?? product.pricePaise ?? product.price_paise ?? 0),
    options: parseMaybeJson<Row>(variant.options, {}),
  }));
}

function productPrice(product: Row, variants = productVariants(product)): number {
  const available = variants.find((variant) => variant.stock > 0) ?? variants[0];
  return Number(available?.pricePaise ?? product.pricePaise ?? product.price_paise ?? 0);
}

function optionLabel(options: unknown): string {
  const object = parseMaybeJson<Row>(options, {});
  const values = Object.values(object).filter((value) => value !== null && value !== undefined && String(value) !== "");
  return values.length ? values.map(String).join(" · ") : "Standard";
}

function safeHost(value: string): string | null {
  try {
    const parsed = new URL(value.includes("://") ? value : `https://${value}`);
    if (!/^[a-z0-9.-]+(?::\d+)?$/i.test(parsed.host)) return null;
    return parsed.origin;
  } catch { return null; }
}

function publicOrigin(req: Request): string {
  const configured = safeHost(APP_URL);
  if (configured) return configured;
  const forwardedProto = text(req.header("x-forwarded-proto"), req.protocol).split(",")[0].trim();
  const protocol = forwardedProto === "https" ? "https" : "http";
  const host = text(req.header("x-forwarded-host"), req.header("host"));
  return safeHost(`${protocol}://${host}`) ?? `http://127.0.0.1:${process.env.PORT ?? "3000"}`;
}

function canonical(req: Request, path: string): string {
  return `${publicOrigin(req)}${path}`;
}

function apiOrigin(): string {
  const configured = safeHost(process.env.SSR_API_ORIGIN ?? "");
  return configured ?? `http://127.0.0.1:${process.env.PORT ?? "3000"}`;
}

async function fetchApi<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SSR_TIMEOUT_MS);
  try {
    const response = await fetch(`${apiOrigin()}/api/v1${path}`, {
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
      signal: controller.signal,
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new PublicDataError(response.status, text(body?.error?.message, "Storefront data is unavailable."));
    return body as T;
  } catch (error) {
    if (error instanceof PublicDataError) throw error;
    throw new PublicDataError(502, "Storefront data is temporarily unavailable.");
  } finally {
    clearTimeout(timer);
  }
}

function shopPlace(shop: Row): string {
  const address = parseMaybeJson<Row>(shop.pickupAddress ?? shop.pickup_address, {});
  return [address.line1, address.city, address.state, address.pincode].filter(Boolean).map(String).join(", ");
}

function metaTags(title: string, description: string, url: string, image: string): string {
  return [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    `<meta property="og:image" content="${escapeHtml(image)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join("");
}

function layout(req: Request, path: string, title: string, description: string, shop: Row, body: string, image: string = ASSETS.saree): string {
  const slug = validSegment(shop.slug);
  const name = text(shop.shopName ?? shop.shop_name, "Shop");
  const city = text(parseMaybeJson<Row>(shop.pickupAddress ?? shop.pickup_address, {}).city, "India");
  const canonicalUrl = canonical(req, path);
  const whatsapp = text(shop.whatsappNumber ?? shop.whatsapp_number);
  const place = shopPlace(shop);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#FFF9F4">${metaTags(title, description, canonicalUrl, image)}<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="/storefront-lite.css"></head><body><div class="demo-ribbon">Morning bazaar · Demo shop · Fictional products and seller details. No real payments.</div><header class="shop-header wrap"><a class="shop-brand" href="/s/${escapeHtml(slug)}"><span class="shop-monogram" aria-hidden="true">${escapeHtml(name.split(/\s+/).map((part) => part[0]).slice(0, 2).join(""))}</span><span><strong>${escapeHtml(name)}</strong><small>${escapeHtml(city)}, India</small></span></a><nav class="shop-nav" aria-label="Shop navigation"><a href="/s/${escapeHtml(slug)}/policies">Shop policies</a><button class="theme-button" type="button" data-theme-toggle aria-label="Switch colour theme">Theme</button><a class="bag-link" href="/s/${escapeHtml(slug)}/cart" aria-label="Shopping bag"><span aria-hidden="true">Bag</span><span class="bag-count" data-bag-count>0</span></a></nav></header><main class="wrap shop-main" data-shop-slug="${escapeHtml(slug)}">${body}</main><footer class="shop-footer wrap"><div class="shop-footer-info"><div><h3>${escapeHtml(shop.legalName ?? shop.legal_name ?? name)}</h3><p>${escapeHtml(place || "Seller address provided at checkout")}</p></div><div><p>Seller contact: ${escapeHtml(whatsapp || "Shown on the order page")}</p><a href="/s/${escapeHtml(slug)}/policies">Returns, refunds, delivery &amp; buyer data</a></div></div><small class="powered-by">Powered by Angadi · Design &amp; developed by <a href="https://www.mydesignnexus.in/">mydesignnexus</a></small></footer><script defer src="/storefront-lite.js"></script></body></html>`;
}

function errorPage(req: Request, status: number, title: string, message: string, retryPath: string): string {
  const safePath = escapeHtml(retryPath);
  const canonicalUrl = canonical(req, retryPath);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)} · Angadi</title><meta name="description" content="${escapeHtml(message)}"><link rel="canonical" href="${escapeHtml(canonicalUrl)}"><link rel="stylesheet" href="/storefront-lite.css"></head><body><main class="wrap error-page"><p class="section-kicker">Morning bazaar</p><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><a class="button primary" href="${safePath}">Try again</a><p class="powered-by">Powered by Angadi · Design &amp; developed by <a href="https://www.mydesignnexus.in/">mydesignnexus</a></p></main><script defer src="/storefront-lite.js"></script></body></html>`;
}

function renderCollectionCards(shopSlug: string, products: Row[], collections: Row[]): string {
  const chips = [`<a class="chip active" href="/s/${escapeHtml(shopSlug)}">All products <span>${products.length}</span></a>`, ...collections.map((collection) => `<a class="chip" href="/s/${escapeHtml(shopSlug)}/c/${escapeHtml(validSegment(collection.slug))}">${escapeHtml(collection.name)}</a>`)].join("");
  const cards = products.map((product) => {
    const variants = productVariants(product);
    const price = productPrice(product, variants);
    const out = variants.length > 0 && variants.every((variant) => variant.stock <= 0);
    const productSlug = validSegment(product.slug ?? product.id);
    return `<article class="product-tile"><a class="product-photo" href="/s/${escapeHtml(shopSlug)}/p/${escapeHtml(productSlug)}"><img src="${escapeHtml(productImage(product))}" srcset="${escapeHtml(productImage(product))} 1x" alt="${escapeHtml(product.title)}" width="360" height="450" loading="lazy">${out ? `<span class="product-out">Out of stock</span>` : ""}</a><div class="product-info"><a href="/s/${escapeHtml(shopSlug)}/p/${escapeHtml(productSlug)}"><h3>${escapeHtml(product.title)}</h3></a><p>${escapeHtml(text(product.details?.fabric ?? product.details?.material, "Made with care"))}</p><div class="product-price"><strong>${escapeHtml(money(price))}</strong>${Number(product.mrpPaise ?? product.mrp_paise) > price ? `<del>${escapeHtml(money(product.mrpPaise ?? product.mrp_paise))}</del>` : ""}<a class="product-add" href="/s/${escapeHtml(shopSlug)}/p/${escapeHtml(productSlug)}" aria-label="Choose ${escapeHtml(product.title)}">+</a></div></div></article>`;
  }).join("");
  return `<section class="catalog-toolbar"><div class="collection-chips" aria-label="Collections">${chips}</div><label class="search-input"><span class="search-icon" aria-hidden="true">⌕</span><span class="sr-only">Search products</span><input data-catalog-search type="search" placeholder="Find something you love" autocomplete="off"></label></section><div class="catalog-heading"><h2 data-catalog-heading>From our shop</h2><span data-catalog-count>${products.length} products</span></div><div class="product-grid" data-product-grid>${cards}</div><p class="empty-state" data-empty-state hidden>No matching products. Try a different search.</p>`;
}

function renderHome(req: Request, slug: string, data: StorePayload): string {
  const shop = data.shop;
  const name = text(shop.shopName ?? shop.shop_name, "This shop");
  const city = text(parseMaybeJson<Row>(shop.pickupAddress ?? shop.pickup_address, {}).city, "India");
  const products = data.products ?? [];
  const collections = data.collections ?? [];
  const body = `<section class="shop-intro"><p class="section-kicker">Made with care. Chosen by you.</p><h1>${escapeHtml(name)}</h1><p>Browse a real storefront from ${escapeHtml(city)}. Product prices, stock, delivery terms and seller details stay visible before you order.</p><div class="shop-promises"><span>✓ Shop directly with the seller</span><span>✓ Delivery terms shown upfront</span><span>✓ No buyer account needed</span></div></section><section class="shop-catalog">${renderCollectionCards(slug, products, collections)}</section>`;
  return layout(req, `/s/${slug}`, `${name} · Angadi storefront`, `Browse ${name}: products, collections, seller policies and clear delivery terms.`, shop, body, products[0] ? productImage(products[0]) : ASSETS.saree);
}

function renderCollection(req: Request, slug: string, collectionSlug: string, data: StorePayload): string {
  const collection = data.collections.find((item) => String(item.slug) === collectionSlug);
  if (!collection) throw new PublicDataError(404, "Collection not found.");
  const products = data.products.filter((product) => collection.productIds?.includes(Number(product.id)) || collection.product_ids?.includes(Number(product.id)));
  const name = text(data.shop.shopName ?? data.shop.shop_name, "Shop");
  const body = `<div class="shop-breadcrumb"><a href="/s/${escapeHtml(slug)}">← Back to the shop</a><span>Collection</span></div><section class="shop-intro compact"><p class="section-kicker">Collection</p><h1>${escapeHtml(collection.name)}</h1><p>${escapeHtml(collection.description || "A considered edit from this shop.")}</p></section><section class="shop-catalog">${renderCollectionCards(slug, products, data.collections)}</section>`;
  return layout(req, `/s/${slug}/c/${collectionSlug}`, `${collection.name} · ${name}`, text(collection.description, `Browse ${collection.name} from ${name}.`), data.shop, body, products[0] ? productImage(products[0]) : ASSETS.saree);
}

function renderProduct(req: Request, slug: string, productSlug: string, data: ProductPayload): string {
  const shop = data.shop;
  const product = data.product;
  const variants = productVariants(product);
  const first = variants.find((variant) => variant.stock > 0) ?? variants[0];
  const details = parseMaybeJson<Row>(product.details, {});
  const variantHtml = variants.length ? `<div class="variant-group"><label>Choose your variant</label><div class="variant-chips" data-variant-list>${variants.map((variant) => `<button class="chip${variant.id === first?.id ? " active" : ""}" type="button" data-variant-id="${escapeHtml(variant.id)}" data-price="${escapeHtml(variant.pricePaise)}" data-stock="${escapeHtml(variant.stock)}" ${variant.stock <= 0 ? "disabled" : ""}>${escapeHtml(optionLabel(variant.options))}${variant.stock <= 0 ? " · Out of stock" : ""}</button>`).join("")}</div></div>` : "";
  const specs = Object.entries(details).filter(([, value]) => value !== undefined && value !== null && value !== "").map(([key, value]) => `<div><dt>${escapeHtml(key.replaceAll("_", " "))}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
  const price = productPrice(product, variants);
  const productId = Number(product.id);
  const body = `<div class="shop-breadcrumb"><a href="/s/${escapeHtml(slug)}">← Back to the shop</a><span>${escapeHtml(product.title)}</span></div><section class="product-detail" data-product-id="${escapeHtml(productId)}"><div class="product-gallery"><img src="${escapeHtml(productImage(product))}" alt="${escapeHtml(product.title)}" width="600" height="750" fetchpriority="high"></div><div class="product-details"><p class="section-kicker">${escapeHtml(details.fabric ?? details.material ?? "Made with care")}</p><h1>${escapeHtml(product.title)}</h1><div class="product-detail-price"><strong data-product-price>${escapeHtml(money(price))}</strong>${Number(product.mrpPaise ?? product.mrp_paise) > price ? `<del>MRP ${escapeHtml(money(product.mrpPaise ?? product.mrp_paise))}</del>` : ""}</div><p class="price-note">Product price. Delivery and COD fees are shown at checkout.</p><p class="product-description">${escapeHtml(product.description)}</p>${variantHtml}<div class="product-quantity"><label for="product-quantity">Quantity</label><div class="quantity-control"><button type="button" data-qty-minus aria-label="Reduce quantity">−</button><output id="product-quantity" data-qty>1</output><button type="button" data-qty-plus aria-label="Increase quantity">+</button></div></div><div class="product-buy-actions"><button class="button primary" type="button" data-add-to-bag ${!first || first.stock <= 0 ? "disabled" : ""}>Add to bag</button><a class="button secondary" href="/s/${escapeHtml(slug)}/cart">View your bag</a></div><p class="add-status" role="status" data-add-status></p><div class="product-service"><span>✓ ${escapeHtml(shop.policies?.deliveryEstimate ?? shop.policies?.delivery ?? "Delivery estimate in shop policies")}</span><span>✓ Pay directly to the seller, or choose COD</span></div><details class="product-specs" open><summary>Product details</summary><dl>${specs || `<div><dt>Origin</dt><dd>India</dd></div>`}</dl></details><a class="small-link" href="/s/${escapeHtml(slug)}/policies">Returns, delivery &amp; shop policies →</a></div></section>`;
  const name = text(shop.shopName ?? shop.shop_name, "Shop");
  return layout(req, `/s/${slug}/p/${productSlug}`, `${product.title} · ${name}`, text(product.description, `Shop ${product.title} from ${name}.`), shop, body, productImage(product));
}

function renderPolicies(req: Request, slug: string, shop: Row): string {
  const name = text(shop.shopName ?? shop.shop_name, "Shop");
  const address = shopPlace(shop);
  const policies = parseMaybeJson<Row>(shop.policies, {});
  const delivery = parseMaybeJson<Row>(shop.delivery, {});
  const policySections = Object.entries(policies).map(([key, value]) => `<section><h2>${escapeHtml(key.replaceAll("_", " "))}</h2><p>${escapeHtml(typeof value === "string" ? value : JSON.stringify(value))}</p></section>`).join("");
  const fees = delivery.fees ? Object.entries(delivery.fees).map(([key, value]) => `${escapeHtml(key)}: ${escapeHtml(money(value))}`).join(" · ") : "Calculated at checkout";
  const body = `<div class="policies-page"><a class="small-link" href="/s/${escapeHtml(slug)}">← Back to the shop</a><p class="section-kicker">Clear and simple</p><h1>Shop policies</h1><p>Know your seller and the terms before you order.</p><section><h2>Your seller</h2><p>${escapeHtml(shop.legalName ?? shop.legal_name ?? name)}</p><p>${escapeHtml(address || "Seller address available on your order")}</p><p>Contact: ${escapeHtml(shop.whatsappNumber ?? shop.whatsapp_number ?? "Shown on your order")}</p></section>${policySections}<section><h2>Delivery charges</h2><p>${fees}. Every applicable delivery and cash-on-delivery charge is shown before you place an order.</p></section><section><h2>Your order data</h2><p>Your name, phone and address go only to this shop to process and deliver your order. Contact the seller to request deletion.</p></section><section><h2>Direct payments</h2><p>Angadi does not process, hold or verify money. UPI references and screenshots are not treated as proof; the seller checks their own UPI app.</p></section><section><h2>PIN code directory</h2><p>Delivery availability is checked against the shop's bundled India Post directory data. Enter your address manually if your PIN is not found.</p></section></div>`;
  return layout(req, `/s/${slug}/policies`, `Shop policies · ${name}`, `Seller, delivery, returns, refunds and buyer data policies for ${name}.`, shop, body);
}

async function renderRoute(req: Request, res: Response, kind: "home" | "product" | "collection" | "policies") {
  const slug = String(req.params.slug ?? "");
  const retryPath = req.originalUrl.split("?")[0];
  if (!SLUG_RE.test(slug)) return res.status(404).type("html").send(errorPage(req, 404, "This shop link is not available", "The shop link may be incorrect.", retryPath));
  try {
    if (kind === "product") {
      const product = String(req.params.product ?? "");
      if (!SLUG_RE.test(product)) throw new PublicDataError(404, "Product not found.");
      const data = await fetchApi<ProductPayload>(`/public/shops/${encodeURIComponent(slug)}/products/${encodeURIComponent(product)}`);
      return res.status(200).type("html").send(renderProduct(req, slug, product, data));
    }
    const data = await fetchApi<StorePayload>(`/public/shops/${encodeURIComponent(slug)}`);
    if (kind === "collection") {
      const collection = String(req.params.collection ?? "");
      if (!SLUG_RE.test(collection)) throw new PublicDataError(404, "Collection not found.");
      return res.status(200).type("html").send(renderCollection(req, slug, collection, data));
    }
    if (kind === "policies") return res.status(200).type("html").send(renderPolicies(req, slug, data.shop));
    return res.status(200).type("html").send(renderHome(req, slug, data));
  } catch (error) {
    const status = error instanceof PublicDataError ? error.status : 502;
    const title = status === 404 ? "This storefront page is not available" : "We couldn't open this storefront";
    const message = status === 404 ? "The shop, collection, or product may have moved." : "Storefront data is temporarily unavailable. Please try again.";
    return res.status(status).type("html").send(errorPage(req, status, title, message, retryPath));
  }
}

export const storefrontRouter = Router();
storefrontRouter.get("/s/:slug/p/:product", (req, res) => { void renderRoute(req, res, "product"); });
storefrontRouter.get("/s/:slug/c/:collection", (req, res) => { void renderRoute(req, res, "collection"); });
storefrontRouter.get("/s/:slug/policies", (req, res) => { void renderRoute(req, res, "policies"); });
storefrontRouter.get("/s/:slug", (req, res) => { void renderRoute(req, res, "home"); });

export default storefrontRouter;
