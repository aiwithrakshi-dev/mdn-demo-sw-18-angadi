/*!
 * Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import type { Pool } from "mysql2/promise";
import { getPool } from "./db";

const DEMO_PASSWORD = "Demo@12345";
const INITIAL_SEED_VERSION = 18;
const REPAIR_SEED_VERSION = 19;
const PRODUCT_IMAGE_SEED_VERSION = 20;
const SEED_ORDER_START = 1001;
const SEED_ORDER_END = 1400;
const NON_DELIVERED_STATUS_CYCLE = ["new", "confirmed", "packed", "shipped", "cancelled", "returned", "rto"] as const;

type ShopSeed = {
  name: string;
  slug: string;
  city: string;
  count: number;
  orderCount: number;
  customerCount: number;
  repeatCustomerCount: number;
  whatsapp: string;
  upi: string | null;
  languages: string[];
  type: "saree" | "cake" | "jewellery";
};

const SHOPS: ShopSeed[] = [
  { name: "Mysuru Silk Saree House", slug: "mysurusilk", city: "Mysuru", count: 80, orderCount: 200, customerCount: 110, repeatCustomerCount: 35, whatsapp: "+919000000101", upi: "mysurusilk@demo", languages: ["en", "kn"], type: "saree" },
  { name: "Chai & Crumbs Home Bakery", slug: "chaicrumbs", city: "Bengaluru", count: 40, orderCount: 100, customerCount: 80, repeatCustomerCount: 20, whatsapp: "+919000000202", upi: "chaicrumbs@demo", languages: ["en", "hi"], type: "cake" },
  { name: "Hassan Handmade Jewellery", slug: "hassanhandmade", city: "Hassan", count: 60, orderCount: 100, customerCount: 70, repeatCustomerCount: 15, whatsapp: "+919000000303", upi: "hassanhandmade@demo", languages: ["en", "kn", "hi"], type: "jewellery" },
];

const ACCOUNTS = [
  { email: "owner@mysurusilk.demo", name: "Mysuru owner", role: "owner", shop: "mysurusilk" },
  { email: "packer@mysurusilk.demo", name: "Mysuru packer", role: "staff", shop: "mysurusilk" },
  { email: "owner@chaicrumbs.demo", name: "Chai owner", role: "owner", shop: "chaicrumbs" },
  { email: "owner@hassanhandmade.demo", name: "Hassan owner", role: "owner", shop: "hassanhandmade" },
  { email: "staff@hassanhandmade.demo", name: "Hassan staff", role: "staff", shop: "hassanhandmade" },
  { email: "admin@angadi.demo", name: "Angadi admin", role: "admin", shop: null },
] as const;

const MANAGED_PRODUCT_IMAGES = {
  saree: [
    "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-2.webp",
    "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-3.webp",
  ],
  cake: [
    "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-4.webp",
  ],
  jewellery: [
    "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-5.webp",
  ],
} as const;

function imagesFor(type: ShopSeed["type"], index: number) {
  const images = MANAGED_PRODUCT_IMAGES[type];
  const primary = images[index % images.length];
  const secondary = images.length > 1 ? images[(index + 1) % images.length] : undefined;
  return secondary && secondary !== primary ? [primary, secondary] : [primary];
}

const imageFor = (type: ShopSeed["type"], index: number) => imagesFor(type, index)[0];

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function query(pool: Pool, sql: string, params: unknown[] = []) {
  const [result] = await pool.query(sql, params);
  return result as any;
}

async function insertMany(pool: Pool, tableSql: string, rows: unknown[][]) {
  if (!rows.length) return;
  const placeholders = rows.map(() => `(${rows[0].map(() => "?").join(",")})`).join(",");
  await query(pool, `${tableSql} VALUES ${placeholders}`, rows.flat());
}

const DDL = [
  `CREATE TABLE IF NOT EXISTS organizations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_name VARCHAR(180) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    legal_name VARCHAR(180), whatsapp_number VARCHAR(32) NOT NULL,
    upi_id VARCHAR(180), upi_qr_path VARCHAR(500), accent_colour VARCHAR(16) NOT NULL DEFAULT '#B0174E',
    logo_path VARCHAR(500), pickup_address JSON NOT NULL, gstin VARCHAR(32), languages JSON NOT NULL,
    policies JSON NOT NULL, delivery JSON NOT NULL, watermark_on BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS memberships (
    id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, org_id INT NOT NULL, role ENUM('seller_owner','staff') NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY memberships_user_org_unique (user_id, org_id)
  )`,
  `CREATE TABLE IF NOT EXISTS auth_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL,
    platform_role ENUM('seller','admin') NOT NULL DEFAULT 'seller', failed_logins INT NOT NULL DEFAULT 0, locked_until TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS invites (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, email VARCHAR(320) NOT NULL, role ENUM('staff') NOT NULL DEFAULT 'staff',
    token_hash VARCHAR(64) NOT NULL UNIQUE, expires_at TIMESTAMP NOT NULL, used_at TIMESTAMP NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL, used_at TIMESTAMP NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, title VARCHAR(220) NOT NULL, slug VARCHAR(180) NOT NULL, description TEXT NOT NULL,
    images JSON NOT NULL, price_paise INT NOT NULL, mrp_paise INT NOT NULL, details JSON NOT NULL,
    status ENUM('draft','active','archived') NOT NULL DEFAULT 'active', short_code VARCHAR(24) NOT NULL, deleted_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY products_org_slug_unique (org_id, slug)
  )`,
  `CREATE TABLE IF NOT EXISTS variants (
    id INT AUTO_INCREMENT PRIMARY KEY, product_id INT NOT NULL, options JSON NOT NULL, sku VARCHAR(80) NOT NULL UNIQUE,
    price_paise INT NULL, stock INT NOT NULL DEFAULT 0, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS collections (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, name VARCHAR(160) NOT NULL, slug VARCHAR(160) NOT NULL,
    description TEXT NOT NULL, image_path VARCHAR(500), created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, UNIQUE KEY collections_org_slug_unique (org_id, slug)
  )`,
  `CREATE TABLE IF NOT EXISTS collection_products (
    id INT AUTO_INCREMENT PRIMARY KEY, collection_id INT NOT NULL, product_id INT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY collection_products_unique (collection_id, product_id)
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, phone VARCHAR(32) NOT NULL, name VARCHAR(180) NOT NULL, addresses JSON NOT NULL,
    tags JSON NOT NULL, orders_count INT NOT NULL DEFAULT 0, delivered_count INT NOT NULL DEFAULT 0, notes TEXT, consent_at TIMESTAMP NULL,
    opted_out BOOLEAN NOT NULL DEFAULT FALSE, deleted_at TIMESTAMP NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, UNIQUE KEY customers_org_phone_unique (org_id, phone)
  )`,
  `CREATE TABLE IF NOT EXISTS carts (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, token VARCHAR(64) NOT NULL UNIQUE, items JSON NOT NULL,
    expires_at TIMESTAMP NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, customer_id INT NOT NULL, number VARCHAR(40) NOT NULL, items JSON NOT NULL,
    subtotal INT NOT NULL, delivery_fee INT NOT NULL, cod_fee INT NOT NULL, discount INT NOT NULL DEFAULT 0, total INT NOT NULL,
    payment_method ENUM('upi_direct','cod','simulated') NOT NULL, payment_status ENUM('awaiting','buyer_says_paid','paid','refunded_noted') NOT NULL DEFAULT 'awaiting',
    upi_reference VARCHAR(120), status ENUM('new','confirmed','packed','shipped','delivered','cancelled','returned','rto') NOT NULL DEFAULT 'new',
    token_hash VARCHAR(64) NOT NULL UNIQUE, buyer_confirmed_at TIMESTAMP NULL, notes TEXT,
    source ENUM('storefront','whatsapp','instagram','manual') NOT NULL DEFAULT 'storefront',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY orders_org_number_unique (org_id, number)
  )`,
  `CREATE TABLE IF NOT EXISTS order_events (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL, from_status VARCHAR(40), to_status VARCHAR(40) NOT NULL,
    by_user_id INT NULL, note TEXT, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS shipments (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL UNIQUE, courier VARCHAR(100), tracking_number VARCHAR(120), tracking_url VARCHAR(500),
    label_path VARCHAR(500), provider ENUM('manual','shiprocket_simulated') NOT NULL DEFAULT 'manual', status VARCHAR(40) NOT NULL DEFAULT 'pending',
    shipped_at TIMESTAMP NULL, delivered_at TIMESTAMP NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS conversations (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, channel ENUM('instagram_dm','instagram_comment','whatsapp') NOT NULL,
    customer_handle VARCHAR(180) NOT NULL, last_message_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, status VARCHAR(40) NOT NULL DEFAULT 'open',
    simulated BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY, conversation_id INT NOT NULL, direction ENUM('inbound','outbound') NOT NULL, body TEXT NOT NULL,
    product_id INT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS reply_templates (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, title VARCHAR(180) NOT NULL, body_en TEXT NOT NULL, body_kn TEXT NOT NULL,
    body_hi TEXT NOT NULL, trigger_keywords JSON NOT NULL, link_target VARCHAR(220), created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS integrations (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NULL, kind VARCHAR(80) NOT NULL, status VARCHAR(40) NOT NULL DEFAULT 'connected',
    simulated BOOLEAN NOT NULL DEFAULT TRUE, settings JSON NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS activity (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, user_id INT NULL, kind VARCHAR(80) NOT NULL, message TEXT NOT NULL,
    entity_type VARCHAR(80), entity_id INT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS outbox (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NULL, kind VARCHAR(80) NOT NULL, recipient VARCHAR(320) NOT NULL, payload JSON NOT NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'queued', created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS angadi_seed_versions (
    id INT AUTO_INCREMENT PRIMARY KEY, version INT NOT NULL UNIQUE, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS pincodes (
    id INT AUTO_INCREMENT PRIMARY KEY, pincode VARCHAR(6) NOT NULL UNIQUE, office VARCHAR(180) NOT NULL, district VARCHAR(120) NOT NULL,
    state VARCHAR(120) NOT NULL, delivery BOOLEAN NOT NULL DEFAULT TRUE
  )`,
];

function seedProductTitle(shop: ShopSeed, index: number) {
  if (shop.slug === "mysurusilk" && index === 0) return "Rani pink silk saree";
  if (shop.slug === "mysurusilk" && index === 1) return "Forest green Mysuru silk";
  if (shop.slug === "mysurusilk" && index === 2) return "Classic ivory silk saree";
  const palettes = ["Rani pink", "Forest green", "Marigold", "Indigo", "Ivory", "Rosewood", "Peacock blue", "Mango yellow"];
  const nouns = shop.type === "saree" ? ["silk saree", "cotton blouse", "bridal saree", "handloom drape"] : shop.type === "cake" ? ["tea cake", "cream cake", "cookie box", "millet bake"] : ["drop earrings", "temple necklace", "beaded studs", "silver hoops"];
  return `${palettes[index % palettes.length]} ${nouns[index % nouns.length]}`;
}

async function seedUsers(pool: Pool) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const ids = new Map<string, number>();
  for (const account of ACCOUNTS) {
    await query(pool, `INSERT INTO users (openId, name, email, loginMethod, role) VALUES (?, ?, ?, 'password', ?) ON DUPLICATE KEY UPDATE name=VALUES(name), email=VALUES(email), role=VALUES(role)`, [account.email, account.name, account.email, account.role === "admin" ? "admin" : "user"]);
    const rows = await query(pool, `SELECT id FROM users WHERE openId = ? LIMIT 1`, [account.email]);
    const userId = Number(rows[0].id);
    ids.set(account.email, userId);
    await query(pool, `INSERT INTO auth_accounts (user_id, password_hash, platform_role) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash), platform_role=VALUES(platform_role), failed_logins=0, locked_until=NULL`, [userId, passwordHash, account.role === "admin" ? "admin" : "seller"]);
  }
  return ids;
}

type SeedCustomer = { id: number; phone: string };

function parseTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  try {
    const parsed = JSON.parse(String(value ?? "[]"));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function sortSeedCustomers(rows: SeedCustomer[]) {
  return rows.sort((left, right) => {
    const leftIndex = Number(left.phone.split(" ").at(-1));
    const rightIndex = Number(right.phone.split(" ").at(-1));
    return leftIndex - rightIndex || left.id - right.id;
  });
}

async function getSeedCustomers(pool: Pool, orgId: number) {
  const rows = await query(pool, `SELECT id, phone FROM customers WHERE org_id = ? AND phone LIKE '+91 90000 0%' AND CHAR_LENGTH(phone)=15 ORDER BY id ASC`, [orgId]);
  return sortSeedCustomers(rows.map((row: any) => ({ id: Number(row.id), phone: String(row.phone) })));
}

function shopForIndex(index: number) {
  let offset = 0;
  for (const shop of SHOPS) {
    if (index < offset + shop.orderCount) return { shop, localIndex: index - offset };
    offset += shop.orderCount;
  }
  return { shop: SHOPS.at(-1)!, localIndex: SHOPS.at(-1)!.orderCount - 1 };
}

function assignmentFor(shop: ShopSeed, localIndex: number, customers: SeedCustomer[]) {
  const repeatRows = shop.repeatCustomerCount * 2;
  if (localIndex < repeatRows) return { customer: customers[Math.floor(localIndex / 2)], status: "delivered" as const };
  const remainingIndex = localIndex - repeatRows;
  const nonRepeatCustomers = customers.slice(shop.repeatCustomerCount);
  const customer = remainingIndex < nonRepeatCustomers.length
    ? nonRepeatCustomers[remainingIndex]
    : customers[(remainingIndex - nonRepeatCustomers.length) % shop.repeatCustomerCount];
  return { customer, status: NON_DELIVERED_STATUS_CYCLE[remainingIndex % NON_DELIVERED_STATUS_CYCLE.length] };
}

function paymentStatusFor(status: string, paymentMethod: string, orderIndex: number) {
  if (["confirmed", "packed", "shipped", "delivered"].includes(status)) return "paid";
  if (status === "cancelled") return "refunded_noted";
  return paymentMethod === "cod" && orderIndex % 4 === 0 ? "buyer_says_paid" : "awaiting";
}

async function refreshCustomerAggregates(pool: Pool, seedCustomerIds: Set<number>) {
  await query(pool, `UPDATE customers c SET orders_count=(SELECT COUNT(*) FROM orders o WHERE o.customer_id=c.id), delivered_count=(SELECT COUNT(*) FROM orders o WHERE o.customer_id=c.id AND o.status='delivered')`);
  if (!seedCustomerIds.size) return;
  const rows = await query(pool, `SELECT c.id, c.tags, COUNT(o.id) AS orders_count, COALESCE(SUM(o.status='delivered'), 0) AS delivered_count FROM customers c LEFT JOIN orders o ON o.customer_id=c.id WHERE c.id IN (${Array.from(seedCustomerIds, () => "?").join(",")}) GROUP BY c.id, c.tags`, Array.from(seedCustomerIds));
  for (const row of rows) {
    const deliveredCount = Number(row.delivered_count);
    const tags = parseTags(row.tags).filter((tag) => tag !== "repeat" && tag !== "fakerepeat");
    if (deliveredCount >= 2) tags.push("repeat");
    await query(pool, `UPDATE customers SET orders_count=?, delivered_count=?, tags=? WHERE id=?`, [Number(row.orders_count), deliveredCount, JSON.stringify(tags), Number(row.id)]);
  }
}

async function repairSeedOrders(pool: Pool) {
  const orgRows = await query(pool, `SELECT id, slug FROM organizations WHERE slug IN ('mysurusilk','chaicrumbs','hassanhandmade')`);
  const orgIds = new Map<string, number>(orgRows.map((row: any) => [String(row.slug), Number(row.id)]));
  const customersByShop = new Map<string, SeedCustomer[]>();
  const seedCustomerIds = new Set<number>();
  for (const shop of SHOPS) {
    const customers = await getSeedCustomers(pool, orgIds.get(shop.slug)!);
    customersByShop.set(shop.slug, customers);
    for (const customer of customers) seedCustomerIds.add(customer.id);
  }
  const orders = await query(pool, `SELECT o.id, o.number, o.payment_method, o.created_at FROM orders o JOIN organizations org ON org.id=o.org_id WHERE o.number BETWEEN 'AN-1001' AND 'AN-1400' AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade') ORDER BY CAST(SUBSTRING(o.number, 4) AS UNSIGNED), o.id`);
  for (const row of orders) {
    const orderIndex = Number(String(row.number).slice(3)) - SEED_ORDER_START;
    const { shop, localIndex } = shopForIndex(orderIndex);
    const assignment = assignmentFor(shop, localIndex, customersByShop.get(shop.slug) ?? []);
    if (!assignment.customer) continue;
    const buyerConfirmedAt = ["confirmed", "packed", "shipped", "delivered"].includes(assignment.status) ? row.created_at : null;
    await query(pool, `UPDATE orders SET org_id=?, customer_id=?, status=?, payment_status=?, buyer_confirmed_at=? WHERE id=? AND number BETWEEN 'AN-1001' AND 'AN-1400'`, [orgIds.get(shop.slug), assignment.customer.id, assignment.status, paymentStatusFor(assignment.status, String(row.payment_method), orderIndex), buyerConfirmedAt, Number(row.id)]);
  }
  await query(pool, `UPDATE order_events e JOIN orders o ON o.id=e.order_id JOIN organizations org ON org.id=o.org_id SET e.to_status=o.status WHERE o.number BETWEEN 'AN-1001' AND 'AN-1400' AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade') AND e.note='Seeded demo history'`);
  await query(pool, `INSERT INTO order_events (order_id, from_status, to_status, by_user_id, note) SELECT o.id, NULL, o.status, NULL, 'Seeded demo history' FROM orders o JOIN organizations org ON org.id=o.org_id LEFT JOIN order_events e ON e.order_id=o.id AND e.note='Seeded demo history' WHERE o.number BETWEEN 'AN-1001' AND 'AN-1400' AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade') AND e.id IS NULL`);
  await query(pool, `UPDATE shipments s JOIN orders o ON o.id=s.order_id JOIN organizations org ON org.id=o.org_id SET s.status=o.status, s.shipped_at=CASE WHEN o.status IN ('shipped','delivered') THEN COALESCE(s.shipped_at, o.created_at) ELSE s.shipped_at END, s.delivered_at=CASE WHEN o.status='delivered' THEN COALESCE(s.delivered_at, o.created_at) ELSE s.delivered_at END WHERE o.number BETWEEN 'AN-1001' AND 'AN-1400' AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade')`);
  await query(pool, `INSERT INTO shipments (order_id, courier, tracking_number, tracking_url, label_path, provider, status, shipped_at, delivered_at) SELECT o.id, 'Simulated Courier', CONCAT('TRK', LPAD(o.id, 8, '0')), CONCAT('https://tracking.example.test/TRK', LPAD(o.id, 8, '0')), NULL, 'shiprocket_simulated', 'delivered', o.created_at, o.created_at FROM orders o JOIN organizations org ON org.id=o.org_id LEFT JOIN shipments s ON s.order_id=o.id WHERE o.number BETWEEN 'AN-1001' AND 'AN-1400' AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade') AND o.status='delivered' AND s.id IS NULL`);
  await refreshCustomerAggregates(pool, seedCustomerIds);
  return { repairedOrders: orders.length, seedCustomerIds };
}

async function repairProductImages(pool: Pool) {
  const rows = await query(pool, `SELECT p.id, p.short_code, org.slug FROM products p JOIN organizations org ON org.id=p.org_id WHERE p.deleted_at IS NULL AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade')`);
  for (const row of rows) {
    const type = row.slug === "mysurusilk" ? "saree" : row.slug === "chaicrumbs" ? "cake" : "jewellery";
    const prefix = row.slug === "mysurusilk" ? "MYS-" : row.slug === "chaicrumbs" ? "CHA-" : "HAS-";
    if (!String(row.short_code ?? "").startsWith(prefix)) continue;
    const index = Math.max(0, Number(String(row.short_code).slice(prefix.length)) - 1);
    await query(pool, `UPDATE products SET images=? WHERE id=?`, [JSON.stringify(imagesFor(type, index)), Number(row.id)]);
  }
  return rows.length;
}

export async function ensureAngadiDatabase() {
  const pool = await getPool();
  if (!pool) return { ready: false, seeded: false };
  for (const statement of DDL) await query(pool, statement);
  const versions = await query(pool, `SELECT version FROM angadi_seed_versions ORDER BY version`);
  if (!versions.some((row: any) => Number(row.version) === PRODUCT_IMAGE_SEED_VERSION)) {
    await repairProductImages(pool);
    await query(pool, `INSERT IGNORE INTO angadi_seed_versions (version) VALUES (?)`, [PRODUCT_IMAGE_SEED_VERSION]);
  }
  if (versions.some((row: any) => Number(row.version) === REPAIR_SEED_VERSION)) {
    const deliveredRows = await query(pool, `SELECT COUNT(*) AS count FROM orders o JOIN organizations org ON org.id=o.org_id WHERE o.number BETWEEN 'AN-1001' AND 'AN-1400' AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade') AND o.status='delivered'`);
    const seedCustomerRows = await query(pool, `SELECT COUNT(*) AS count FROM customers c JOIN organizations org ON org.id=c.org_id WHERE c.phone LIKE '+91 90000 0%' AND CHAR_LENGTH(c.phone)=15 AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade')`);
    if (Number(deliveredRows[0]?.count) === 140 && Number(seedCustomerRows[0]?.count) === 260) {
      await refreshCustomerAggregates(pool, new Set());
      return { ready: true, seeded: false };
    }
  }
  const knownOrgRows = await query(pool, `SELECT id FROM organizations WHERE slug IN ('mysurusilk','chaicrumbs','hassanhandmade')`);
  const existingSeedOrders = await query(pool, `SELECT o.id FROM orders o JOIN organizations org ON org.id=o.org_id WHERE o.number BETWEEN 'AN-1001' AND 'AN-1400' AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade') LIMIT 1`);
  const hasExistingSeed = versions.length > 0 || knownOrgRows.length > 0 || existingSeedOrders.length > 0;
  if (!hasExistingSeed) {
    const userIds = await seedUsers(pool);
    const orgIds = new Map<string, number>();
    for (const shop of SHOPS) {
      const policies = { returns: "7 days unused", refunds: "Refunds after inspection", exchanges: "One exchange within 7 days", deliveryEstimate: shop.type === "cake" ? "Same day in Bengaluru" : "3–7 working days" };
      const delivery = { fees: { local: shop.type === "cake" ? 4000 : 6000, national: 8000 }, freeDeliveryThreshold: 250000, codFee: shop.type === "saree" ? 3000 : 0, codLimit: 500000, codRequiresConfirmation: shop.type === "saree" };
      await query(pool, `INSERT INTO organizations (shop_name, slug, legal_name, whatsapp_number, upi_id, pickup_address, languages, policies, delivery) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE shop_name=VALUES(shop_name), whatsapp_number=VALUES(whatsapp_number)`, [shop.name, shop.slug, shop.name, shop.whatsapp, shop.upi, JSON.stringify({ line1: `${shop.name} pickup`, city: shop.city, state: "Karnataka", pincode: shop.slug === "chaicrumbs" ? "560001" : shop.slug === "hassanhandmade" ? "573201" : "570001" }), JSON.stringify(shop.languages), JSON.stringify(policies), JSON.stringify(delivery)]);
      const rows = await query(pool, `SELECT id FROM organizations WHERE slug = ? LIMIT 1`, [shop.slug]);
      orgIds.set(shop.slug, Number(rows[0].id));
    }
    for (const account of ACCOUNTS.filter((item) => item.shop)) {
      const orgId = orgIds.get(account.shop!);
      const userId = userIds.get(account.email);
      if (orgId && userId) await query(pool, `INSERT IGNORE INTO memberships (user_id, org_id, role) VALUES (?, ?, ?)`, [userId, orgId, account.role === "owner" ? "seller_owner" : "staff"]);
    }
    const productIds = new Map<string, number[]>();
    for (const shop of SHOPS) {
      const orgId = orgIds.get(shop.slug)!;
      const rows: unknown[][] = [];
      for (let index = 0; index < shop.count; index += 1) {
        const title = seedProductTitle(shop, index);
        const price = shop.type === "saree" ? 129900 + (index % 9) * 10000 : shop.type === "cake" ? 65000 + (index % 8) * 5000 : 79900 + (index % 10) * 8000;
        rows.push([orgId, title, `${slugify(title)}-${index + 1}`, `A thoughtfully made ${title.toLowerCase()} from ${shop.name}.`, JSON.stringify(imagesFor(shop.type, index)), price, price + Math.round(price * 0.25), JSON.stringify({ fabric: shop.type === "saree" ? "Mysuru silk" : undefined, care: "Store in a cool dry place", countryOfOrigin: "India", netQuantity: shop.type === "cake" ? "1 box" : undefined }), "active", `${shop.slug.slice(0, 3).toUpperCase()}-${String(index + 1).padStart(4, "0")}`]);
      }
      await insertMany(pool, `INSERT IGNORE INTO products (org_id, title, slug, description, images, price_paise, mrp_paise, details, status, short_code)`, rows);
      const products = await query(pool, `SELECT id, title, price_paise, slug FROM products WHERE org_id = ? AND deleted_at IS NULL ORDER BY id ASC`, [orgId]);
      productIds.set(shop.slug, products.map((row: any) => Number(row.id)));
      await insertMany(pool, `INSERT IGNORE INTO variants (product_id, options, sku, price_paise, stock)`, products.map((row: any, index: number) => [Number(row.id), JSON.stringify({ colour: ["Rani pink", "Forest green", "Ivory", "Marigold"][index % 4] }), `${shop.slug.slice(0, 4).toUpperCase()}-${Number(row.id)}`, Number(row.price_paise), 6 + (index % 12)]));
      const collectionRows = ["New arrivals", "Best sellers", shop.type === "saree" ? "Silk edit" : shop.type === "cake" ? "Tea-time favourites" : "Everyday shine"].map((name) => [orgId, name, slugify(name), `A collection from ${shop.name}.`, imageFor(shop.type, 0)]);
      await insertMany(pool, `INSERT INTO collections (org_id, name, slug, description, image_path)`, collectionRows);
      const collections = await query(pool, `SELECT id FROM collections WHERE org_id = ? ORDER BY id ASC`, [orgId]);
      const collectionIds = collections.map((row: any) => Number(row.id));
      const productRows = await query(pool, `SELECT id FROM products WHERE org_id = ? AND deleted_at IS NULL ORDER BY id ASC`, [orgId]);
      await insertMany(pool, `INSERT IGNORE INTO collection_products (collection_id, product_id)`, productRows.map((row: any, index: number) => [collectionIds[index % collectionIds.length], Number(row.id)]));
      const owner = ACCOUNTS.find((account) => account.shop === shop.slug && account.role === "owner");
      const userId = owner ? userIds.get(owner.email) : null;
      await query(pool, `INSERT INTO reply_templates (org_id, title, body_en, body_kn, body_hi, trigger_keywords, link_target) VALUES (?, 'Price and product link', ?, ?, ?, ?, ?)`, [orgId, `Hi! This is available at ₹{price}. See details: {link}`, `ನಮಸ್ಕಾರ! ಇದರ ಬೆಲೆ ₹{price}. ವಿವರಗಳು: {link}`, `नमस्ते! इसकी कीमत ₹{price} है। विवरण: {link}`, JSON.stringify(["price", "rate", "how much", "ಬೆಲೆ", "कीमत"]), products[0]?.slug ?? null]);
      await query(pool, `INSERT INTO integrations (org_id, kind, status, simulated, settings) VALUES (?, 'whatsapp', 'connected', TRUE, ?), (?, 'instagram', 'connected', TRUE, ?), (?, 'shiprocket', 'connected', TRUE, ?)`, [orgId, JSON.stringify({ badge: "Simulated" }), orgId, JSON.stringify({ badge: "Simulated" }), orgId, JSON.stringify({ badge: "Simulated" })]);
      if (userId) await query(pool, `INSERT INTO activity (org_id, user_id, kind, message) VALUES (?, ?, 'seed', 'Demo catalog is ready')`, [orgId, userId]);
    }
    const customerRows: unknown[][] = [];
    let customerIndex = 0;
    for (const shop of SHOPS) {
      const orgId = orgIds.get(shop.slug)!;
      for (let localIndex = 0; localIndex < shop.customerCount; localIndex += 1) {
        customerIndex += 1;
        customerRows.push([orgId, `+91 90000 0${String(customerIndex).padStart(4, "0")}`, `${["Ananya", "Kavya", "Meera", "Rohan", "Nisha", "Arjun"][customerIndex % 6]} ${customerIndex}`, JSON.stringify([{ line1: `${customerIndex} Demo Street`, city: shop.city, state: "Karnataka", pincode: customerIndex % 2 ? "560001" : "570001" }]), JSON.stringify([]), 0, 0, null]);
      }
    }
    await insertMany(pool, `INSERT IGNORE INTO customers (org_id, phone, name, addresses, tags, orders_count, delivered_count, consent_at)`, customerRows);
    const customersByShop = new Map<string, SeedCustomer[]>();
    for (const shop of SHOPS) customersByShop.set(shop.slug, await getSeedCustomers(pool, orgIds.get(shop.slug)!));
    const allProducts = await query(pool, `SELECT p.id, p.org_id, p.title, p.price_paise, p.images, v.id AS variant_id FROM products p JOIN variants v ON v.product_id = p.id WHERE p.deleted_at IS NULL ORDER BY p.id ASC`);
    const ordersRows: unknown[][] = [];
    for (let index = 0; index < SEED_ORDER_END - SEED_ORDER_START + 1; index += 1) {
      const { shop, localIndex } = shopForIndex(index);
      const orgId = orgIds.get(shop.slug)!;
      const scopedProducts = allProducts.filter((row: any) => Number(row.org_id) === orgId);
      const customer = assignmentFor(shop, localIndex, customersByShop.get(shop.slug) ?? []).customer;
      const product = scopedProducts[localIndex % scopedProducts.length];
      const qty = (index % 3) + 1;
      const subtotal = Number(product.price_paise) * qty;
      const paymentMethod = shop.type === "jewellery" ? "upi_direct" : index % 3 === 0 ? "cod" : "upi_direct";
      const status = assignmentFor(shop, localIndex, customersByShop.get(shop.slug) ?? []).status;
      const paymentStatus = paymentStatusFor(status, paymentMethod, index);
      const number = `AN-${SEED_ORDER_START + index}`;
      const productImages = Array.isArray(product.images) ? product.images : JSON.parse(String(product.images));
      const item = { productId: Number(product.id), variantId: Number(product.variant_id), title: product.title, qty, pricePaise: Number(product.price_paise), image: productImages[0] };
      const deliveryFee = subtotal >= 250000 ? 0 : 6000;
      const codFee = paymentMethod === "cod" ? Number(shop.type === "saree" ? 3000 : 0) : 0;
      const total = subtotal + deliveryFee + codFee;
      const tokenHash = crypto.createHash("sha256").update(`seed-${number}`).digest("hex");
      const createdAt = new Date(Date.now() - (index % 90) * 86_400_000 - (index % 24) * 3_600_000);
      ordersRows.push([orgId, Number(customer.id), number, JSON.stringify([item]), subtotal, deliveryFee, codFee, 0, total, paymentMethod, paymentStatus, null, status, tokenHash, ["confirmed", "packed", "shipped", "delivered"].includes(status) ? createdAt : null, status === "new" ? null : "Seeded demo order", index % 4 === 0 ? "whatsapp" : "storefront", createdAt]);
    }
    await insertMany(pool, `INSERT IGNORE INTO orders (org_id, customer_id, number, items, subtotal, delivery_fee, cod_fee, discount, total, payment_method, payment_status, upi_reference, status, token_hash, buyer_confirmed_at, notes, source, created_at)`, ordersRows);
    const seededOrders = await query(pool, `SELECT o.id, o.number, o.status, o.created_at FROM orders o JOIN organizations org ON org.id=o.org_id WHERE o.number BETWEEN 'AN-1001' AND 'AN-1400' AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade') ORDER BY o.id ASC`);
    await insertMany(pool, `INSERT INTO order_events (order_id, from_status, to_status, by_user_id, note)`, seededOrders.map((row: any) => [Number(row.id), null, row.status, null, "Seeded demo history"]));
    await insertMany(pool, `INSERT IGNORE INTO shipments (order_id, courier, tracking_number, tracking_url, label_path, provider, status, shipped_at, delivered_at)`, seededOrders.filter((row: any) => ["shipped", "delivered", "rto", "returned"].includes(row.status)).map((row: any) => [Number(row.id), "Simulated Courier", `TRK${String(row.id).padStart(8, "0")}`, `https://tracking.example.test/TRK${String(row.id).padStart(8, "0")}`, null, "shiprocket_simulated", row.status, ["shipped", "delivered"].includes(row.status) ? row.created_at : null, row.status === "delivered" ? row.created_at : null]));
    for (const shop of SHOPS) {
      const orgId = orgIds.get(shop.slug)!;
      const product = productIds.get(shop.slug)![0];
      const conversation = await query(pool, `INSERT INTO conversations (org_id, channel, customer_handle, simulated) VALUES (?, 'instagram_comment', ?, TRUE)`, [orgId, `demo_${shop.slug}`]);
      await query(pool, `INSERT INTO messages (conversation_id, direction, body, product_id) VALUES (?, 'inbound', 'price?', ?)`, [conversation.insertId, product]);
      await query(pool, `INSERT INTO messages (conversation_id, direction, body, product_id) VALUES (?, 'outbound', 'Thanks for asking — this product is available in our demo storefront.', ?)`, [conversation.insertId, product]);
    }
    await query(pool, `INSERT INTO pincodes (pincode, office, district, state, delivery) VALUES ('560001','Bengaluru GPO','Bengaluru Urban','Karnataka',TRUE),('570001','Mysuru HO','Mysuru','Karnataka',TRUE),('573201','Hassan HO','Hassan','Karnataka',TRUE) ON DUPLICATE KEY UPDATE office=VALUES(office)`);
    await query(pool, `INSERT IGNORE INTO angadi_seed_versions (version) VALUES (?)`, [INITIAL_SEED_VERSION]);
  }
  const repair = await repairSeedOrders(pool);
  await query(pool, `INSERT IGNORE INTO angadi_seed_versions (version) VALUES (?)`, [REPAIR_SEED_VERSION]);
  return { ready: true, seeded: !hasExistingSeed, repairedOrders: repair.repairedOrders };
}
