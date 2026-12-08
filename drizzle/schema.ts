/*!
 * Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import {
  bigint,
  boolean,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/mysql-core";

/** Starter identity table. Existing columns are intentionally preserved. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const organizations = mysqlTable("organizations", {
  id: int("id").autoincrement().primaryKey(),
  shopName: varchar("shop_name", { length: 180 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  legalName: varchar("legal_name", { length: 180 }),
  whatsappNumber: varchar("whatsapp_number", { length: 32 }).notNull(),
  upiId: varchar("upi_id", { length: 180 }),
  upiQrPath: varchar("upi_qr_path", { length: 500 }),
  accentColour: varchar("accent_colour", { length: 16 }).default("#B0174E").notNull(),
  logoPath: varchar("logo_path", { length: 500 }),
  pickupAddress: json("pickup_address").notNull(),
  gstin: varchar("gstin", { length: 32 }),
  languages: json("languages").notNull(),
  policies: json("policies").notNull(),
  delivery: json("delivery").notNull(),
  watermarkOn: boolean("watermark_on").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const memberships = mysqlTable("memberships", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  orgId: int("org_id").notNull(),
  role: mysqlEnum("role", ["seller_owner", "staff"]).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => ({ userOrgUnique: unique("memberships_user_org_unique").on(table.userId, table.orgId) }));

export const authAccounts = mysqlTable("auth_accounts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  platformRole: mysqlEnum("platform_role", ["seller", "admin"]).default("seller").notNull(),
  failedLogins: int("failed_logins").default(0).notNull(),
  lockedUntil: timestamp("locked_until"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const sessions = mysqlTable("sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
});

export const invites = mysqlTable("invites", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  role: mysqlEnum("role", ["staff"]).default("staff").notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const passwordResets = mysqlTable("password_resets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id").notNull(),
  title: varchar("title", { length: 220 }).notNull(),
  slug: varchar("slug", { length: 180 }).notNull(),
  description: text("description").notNull(),
  images: json("images").notNull(),
  pricePaise: int("price_paise").notNull(),
  mrpPaise: int("mrp_paise").notNull(),
  details: json("details").notNull(),
  status: mysqlEnum("status", ["draft", "active", "archived"]).default("active").notNull(),
  shortCode: varchar("short_code", { length: 24 }).notNull(),
  deletedAt: timestamp("deleted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => ({ orgSlugUnique: unique("products_org_slug_unique").on(table.orgId, table.slug) }));

export const variants = mysqlTable("variants", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("product_id").notNull(),
  options: json("options").notNull(),
  sku: varchar("sku", { length: 80 }).notNull().unique(),
  pricePaise: int("price_paise"),
  stock: int("stock").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const collections = mysqlTable("collections", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 160 }).notNull(),
  description: text("description").notNull(),
  imagePath: varchar("image_path", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => ({ orgSlugUnique: unique("collections_org_slug_unique").on(table.orgId, table.slug) }));

export const collectionProducts = mysqlTable("collection_products", {
  id: int("id").autoincrement().primaryKey(),
  collectionId: int("collection_id").notNull(),
  productId: int("product_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({ membershipUnique: unique("collection_products_unique").on(table.collectionId, table.productId) }));

export const customers = mysqlTable("customers", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id").notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  name: varchar("name", { length: 180 }).notNull(),
  addresses: json("addresses").notNull(),
  tags: json("tags").notNull(),
  ordersCount: int("orders_count").default(0).notNull(),
  deliveredCount: int("delivered_count").default(0).notNull(),
  notes: text("notes"),
  consentAt: timestamp("consent_at"),
  optedOut: boolean("opted_out").default(false).notNull(),
  deletedAt: timestamp("deleted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => ({ orgPhoneUnique: unique("customers_org_phone_unique").on(table.orgId, table.phone) }));

export const carts = mysqlTable("carts", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id").notNull(),
  token: varchar("token", { length: 64 }).notNull().unique(),
  items: json("items").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id").notNull(),
  customerId: int("customer_id").notNull(),
  number: varchar("number", { length: 40 }).notNull(),
  items: json("items").notNull(),
  subtotal: int("subtotal").notNull(),
  deliveryFee: int("delivery_fee").notNull(),
  codFee: int("cod_fee").notNull(),
  discount: int("discount").default(0).notNull(),
  total: int("total").notNull(),
  paymentMethod: mysqlEnum("payment_method", ["upi_direct", "cod", "simulated"]).notNull(),
  paymentStatus: mysqlEnum("payment_status", ["awaiting", "buyer_says_paid", "paid", "refunded_noted"]).default("awaiting").notNull(),
  upiReference: varchar("upi_reference", { length: 120 }),
  status: mysqlEnum("status", ["new", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned", "rto"]).default("new").notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  buyerConfirmedAt: timestamp("buyer_confirmed_at"),
  notes: text("notes"),
  source: mysqlEnum("source", ["storefront", "whatsapp", "instagram", "manual"]).default("storefront").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => ({ orgNumberUnique: unique("orders_org_number_unique").on(table.orgId, table.number) }));

export const orderEvents = mysqlTable("order_events", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("order_id").notNull(),
  fromStatus: varchar("from_status", { length: 40 }),
  toStatus: varchar("to_status", { length: 40 }).notNull(),
  byUserId: int("by_user_id"),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const shipments = mysqlTable("shipments", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("order_id").notNull().unique(),
  courier: varchar("courier", { length: 100 }),
  trackingNumber: varchar("tracking_number", { length: 120 }),
  trackingUrl: varchar("tracking_url", { length: 500 }),
  labelPath: varchar("label_path", { length: 500 }),
  provider: mysqlEnum("provider", ["manual", "shiprocket_simulated"]).default("manual").notNull(),
  status: varchar("status", { length: 40 }).default("pending").notNull(),
  shippedAt: timestamp("shipped_at"),
  deliveredAt: timestamp("delivered_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const conversations = mysqlTable("conversations", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id").notNull(),
  channel: mysqlEnum("channel", ["instagram_dm", "instagram_comment", "whatsapp"]).notNull(),
  customerHandle: varchar("customer_handle", { length: 180 }).notNull(),
  lastMessageAt: timestamp("last_message_at").defaultNow().notNull(),
  status: varchar("status", { length: 40 }).default("open").notNull(),
  simulated: boolean("simulated").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  conversationId: int("conversation_id").notNull(),
  direction: mysqlEnum("direction", ["inbound", "outbound"]).notNull(),
  body: text("body").notNull(),
  productId: int("product_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const replyTemplates = mysqlTable("reply_templates", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  bodyEn: text("body_en").notNull(),
  bodyKn: text("body_kn").notNull(),
  bodyHi: text("body_hi").notNull(),
  triggerKeywords: json("trigger_keywords").notNull(),
  linkTarget: varchar("link_target", { length: 220 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const integrations = mysqlTable("integrations", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id"),
  kind: varchar("kind", { length: 80 }).notNull(),
  status: varchar("status", { length: 40 }).default("connected").notNull(),
  simulated: boolean("simulated").default(true).notNull(),
  settings: json("settings").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const activity = mysqlTable("activity", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id").notNull(),
  userId: int("user_id"),
  kind: varchar("kind", { length: 80 }).notNull(),
  message: text("message").notNull(),
  entityType: varchar("entity_type", { length: 80 }),
  entityId: int("entity_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const outbox = mysqlTable("outbox", {
  id: int("id").autoincrement().primaryKey(),
  orgId: int("org_id"),
  kind: varchar("kind", { length: 80 }).notNull(),
  recipient: varchar("recipient", { length: 320 }).notNull(),
  payload: json("payload").notNull(),
  status: varchar("status", { length: 40 }).default("queued").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const seedVersions = mysqlTable("angadi_seed_versions", {
  id: int("id").autoincrement().primaryKey(),
  version: int("version").notNull().unique(),
  appliedAt: timestamp("applied_at").defaultNow().notNull(),
});

export const pincodes = mysqlTable("pincodes", {
  id: int("id").autoincrement().primaryKey(),
  pincode: varchar("pincode", { length: 6 }).notNull().unique(),
  office: varchar("office", { length: 180 }).notNull(),
  district: varchar("district", { length: 120 }).notNull(),
  state: varchar("state", { length: 120 }).notNull(),
  delivery: boolean("delivery").default(true).notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Organization = typeof organizations.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Customer = typeof customers.$inferSelect;
