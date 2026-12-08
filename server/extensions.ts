/*!
 * Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { Router } from "express";
import multer from "multer";
import cron from "node-cron";
import { chromium } from "@playwright/test";
import bwip from "bwip-js";
import QRCode from "qrcode";
import sharp from "sharp";
import { z } from "zod";
import {
  dbExecute,
  dbQuery,
  ApiError,
  currentOrg,
  currentRole,
  loadAuth,
  parseJson,
  requireAuth,
} from "./api-v1";
import {
  storageGetSignedUrl,
  storagePutPrivate,
  storagePutPublic,
} from "./storage";

const JOB_CONCURRENCY = Math.max(
  1,
  Math.min(10, Number(process.env.JOB_CONCURRENCY ?? 2))
);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});
let workerStarted = false;
let runningJobs = 0;

type Row = Record<string, any>;

type Job = {
  id: number;
  org_id: number | null;
  type: string;
  payload: Row;
  attempts: number;
  max_attempts: number;
};

function validate<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues)
      fields[issue.path.join(".")] = issue.message;
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Please check the highlighted fields.",
      fields
    );
  }
  return result.data;
}

function roleAllowed(req: Request, roles: string[]) {
  const role = String(currentRole(req));
  if (!roles.includes(role))
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Your role cannot perform this action."
    );
}

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(
    /[&<>\"']/g,
    char =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ] ?? char
  );
}

function moneyPaise(value: unknown) {
  return `₹${(Number(value ?? 0) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}
function addressValue(value: unknown) {
  const address = typeof value === "object" && value ? (value as Row) : {};
  return [
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.pincode,
  ]
    .filter(Boolean)
    .join(", ");
}
function safeJsonObject(value: unknown) {
  return value && typeof value === "object" ? (value as Row) : {};
}

const qrQuerySchema = z.object({
  text: z.string().trim().min(1).max(2000),
  format: z.enum(["png", "svg"]).default("png"),
});
const numericIdSchema = z.coerce.number().int().positive();
const runSchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(JOB_CONCURRENCY)
    .default(JOB_CONCURRENCY),
});
const storySchema = z.object({ productId: z.coerce.number().int().positive() });

const STORY_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
const STORY_IMAGE_TIMEOUT_MS = 5000;
const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;
const APPROVED_MANAGED_ASSETS = {
  saree: "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-2.webp",
  green: "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-3.webp",
  cake: "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-4.webp",
  jewellery: "/manus-storage/public/async-images/gzZXKD0jf4KG9q4lcHHFPY/image-5.webp",
} as const;

function safeOrigin(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw || raw === "null") return null;
  try {
    const parsed = new URL(raw);
    if (parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash)
      return null;
    if (parsed.protocol === "https:") return parsed.origin;
    if (parsed.protocol !== "http:") return null;
    const hostname = parsed.hostname.toLowerCase();
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1")
      return parsed.origin;
    return null;
  } catch {
    return null;
  }
}

function publicOrigin(req: Request): string {
  const requestOrigin = safeOrigin(req.header("origin"));
  if (requestOrigin) return requestOrigin;
  const configuredOrigin = safeOrigin(process.env.APP_URL);
  if (configuredOrigin) return configuredOrigin;
  throw new ApiError(
    500,
    "PUBLIC_ORIGIN_UNAVAILABLE",
    "A validated public origin is required to create a share image."
  );
}

function managedKeyFromSource(source: unknown): string | null {
  const raw = String(source ?? "").trim();
  const seed = raw.match(/^\/assets\/(saree|cake|jewellery)-(\d+)\.webp$/i);
  if (seed) {
    const family = seed[1].toLowerCase();
    if (family === "cake") return APPROVED_MANAGED_ASSETS.cake.slice("/manus-storage/".length);
    if (family === "jewellery") return APPROVED_MANAGED_ASSETS.jewellery.slice("/manus-storage/".length);
    return /saree-[23]\.webp$/i.test(raw)
      ? APPROVED_MANAGED_ASSETS.green.slice("/manus-storage/".length)
      : APPROVED_MANAGED_ASSETS.saree.slice("/manus-storage/".length);
  }
  if (!raw.startsWith("/manus-storage/")) return null;
  const encoded = raw.slice("/manus-storage/".length);
  if (!encoded || /[?#\\\u0000-\u001f]/.test(encoded)) return null;
  let key = encoded;
  try {
    key = decodeURIComponent(encoded);
  } catch {
    return null;
  }
  if (/[?#\\\u0000-\u001f]/.test(key)) return null;
  const parts = key.split("/");
  if ((parts[0] !== "public" && parts[0] !== "private") || parts.some(part => !part || part === "." || part === ".."))
    return null;
  if (!/^[\x21-\x7e]+$/.test(key)) return null;
  return key;
}

function productImageSource(product: Row): string {
  const images = parseJson<unknown[]>(product.images, []);
  const source = images.find(item => typeof item === "string" && item.trim()) ?? product.image;
  if (!source || typeof source !== "string")
    throw new ApiError(
      422,
      "PRODUCT_IMAGE_UNAVAILABLE",
      "This product has no supported managed image; the story was not created."
    );
  return source;
}

async function readBoundedImage(source: unknown): Promise<{ bytes: Buffer; contentType: string }> {
  const key = managedKeyFromSource(source);
  if (!key)
    throw new ApiError(
      422,
      "PRODUCT_IMAGE_UNAVAILABLE",
      "The product image is unavailable because only approved managed storage images are supported."
    );
  const signedUrl = await storageGetSignedUrl(key, 300);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), STORY_IMAGE_TIMEOUT_MS);
  try {
    const response = await fetch(signedUrl, { redirect: "error", signal: controller.signal });
    if (!response.ok)
      throw new Error(`managed image returned HTTP ${response.status}`);
    const contentLength = Number(response.headers.get("content-length") ?? 0);
    if (contentLength > STORY_IMAGE_MAX_BYTES)
      throw new Error("managed image exceeds the story size limit");
    if (!response.body) throw new Error("managed image response had no body");
    const reader = response.body.getReader();
    const chunks: Buffer[] = [];
    let total = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > STORY_IMAGE_MAX_BYTES) {
        await reader.cancel();
        throw new Error("managed image exceeds the story size limit");
      }
      chunks.push(Buffer.from(part.value));
    }
    if (!total) throw new Error("managed image was empty");
    const bytes = Buffer.concat(chunks);
    const metadata = await sharp(bytes, { limitInputPixels: 25_000_000 }).metadata();
    if (!metadata.format || !metadata.width || !metadata.height)
      throw new Error("managed image is not a decodable raster image");
    const contentType = metadata.format === "jpeg" ? "image/jpeg" : `image/${metadata.format}`;
    return { bytes, contentType };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const detail = error instanceof Error ? error.message : String(error);
    throw new ApiError(
      422,
      "PRODUCT_IMAGE_UNAVAILABLE",
      `The managed product image could not be loaded safely (${detail}).`
    );
  } finally {
    clearTimeout(timer);
  }
}

async function storyImageData(source: unknown): Promise<string> {
  const { bytes } = await readBoundedImage(source);
  const rendered = await sharp(bytes, { limitInputPixels: 25_000_000 })
    .rotate()
    .resize(936, 980, { fit: "contain", background: "#F6EEE8" })
    .png()
    .toBuffer();
  if (rendered.length < 128)
    throw new ApiError(422, "PRODUCT_IMAGE_UNAVAILABLE", "The managed product image produced no usable pixels.");
  return rendered.toString("base64");
}

function storyHtml(org: Row, product: Row, imageBase64: string, shopUrl: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}html,body{margin:0;padding:0;background:#FFF9F4;color:#1E1418;font-family:Arial,sans-serif}body{width:${STORY_WIDTH}px;height:${STORY_HEIGHT}px;overflow:hidden}.story{width:${STORY_WIDTH}px;height:${STORY_HEIGHT}px;padding:88px 72px 72px;display:flex;flex-direction:column;background:#FFF9F4}.photo-frame{width:936px;height:980px;display:grid;place-items:center;border-radius:28px;background:#F6EEE8;overflow:hidden}.photo-frame img{display:block;width:936px;height:980px;object-fit:contain}.product-title{max-width:936px;margin:64px 0 0;font-size:52px;line-height:1.12;font-weight:700;overflow-wrap:anywhere;word-break:break-word}.price{margin:24px 0 0;color:#B0174E;font-size:66px;line-height:1.05;font-weight:700}.shop{margin:32px 0 0;color:#6A5C62;font-size:34px;line-height:1.2;overflow-wrap:anywhere}.link{margin:28px 0 0;color:#6A5C62;font-size:28px;line-height:1.25;overflow-wrap:anywhere;word-break:break-word}.watermark{margin-top:auto;color:#6A5C62;font-size:22px;line-height:1.2;letter-spacing:.06em}
  </style></head><body><main class="story"><div class="photo-frame"><img src="data:image/png;base64,${imageBase64}" alt="${escapeHtml(product.title)}"></div><div class="product-title">${escapeHtml(product.title)}</div><div class="price">${escapeHtml(moneyPaise(product.price_paise))}</div><div class="shop">Shop from ${escapeHtml(org.shop_name)}</div><div class="link">${escapeHtml(shopUrl)}</div><div class="watermark">mydesignnexus</div></main></body></html>`;
}

async function extensionTables() {
  await dbExecute(`CREATE TABLE IF NOT EXISTS documents (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, order_id INT NOT NULL, kind VARCHAR(40) NOT NULL,
    storage_key VARCHAR(500) NOT NULL, content_type VARCHAR(120) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY documents_order_kind_unique (order_id, kind), KEY documents_org_idx (org_id)
  )`);
  await dbExecute(`CREATE TABLE IF NOT EXISTS uploads (
    id INT AUTO_INCREMENT PRIMARY KEY, org_id INT NOT NULL, storage_key VARCHAR(500) NOT NULL, content_type VARCHAR(120) NOT NULL,
    size_bytes INT NOT NULL, width INT NULL, height INT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY uploads_org_idx (org_id)
  )`);
  await dbExecute(`CREATE TABLE IF NOT EXISTS jobs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY, org_id INT NULL, type VARCHAR(80) NOT NULL, payload JSON NOT NULL,
    job_key VARCHAR(180) NOT NULL UNIQUE, status ENUM('queued','running','succeeded','failed') NOT NULL DEFAULT 'queued',
    available_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, attempts INT NOT NULL DEFAULT 0, max_attempts INT NOT NULL DEFAULT 3,
    locked_at TIMESTAMP NULL, locked_by VARCHAR(80) NULL, last_error TEXT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, KEY jobs_ready_idx (status,available_at)
  )`);
  await dbExecute(`CREATE TABLE IF NOT EXISTS job_runs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY, job_id BIGINT NULL, org_id INT NULL, type VARCHAR(80) NOT NULL, status VARCHAR(30) NOT NULL,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, finished_at TIMESTAMP NULL, duration_ms INT NULL, error TEXT NULL,
    KEY job_runs_org_idx (org_id), KEY job_runs_started_idx (started_at)
  )`);
}

async function enqueue(
  type: string,
  jobKey: string,
  payload: Row,
  orgId: number | null,
  availableAt = new Date()
) {
  await dbExecute(
    `INSERT IGNORE INTO jobs (org_id,type,payload,job_key,status,available_at) VALUES (?,?,?,?, 'queued',?)`,
    [orgId, type, JSON.stringify(payload), jobKey, availableAt]
  );
}

async function scheduleDueJobs() {
  await dbExecute(`INSERT IGNORE INTO jobs (org_id,type,payload,job_key,status,available_at)
    SELECT org_id,'cod_reminder',JSON_OBJECT('orderId',id),CONCAT('cod-reminder:',id),'queued',CURRENT_TIMESTAMP
    FROM orders WHERE payment_method='cod' AND buyer_confirmed_at IS NULL AND status IN ('new','confirmed')
    AND created_at <= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 2 HOUR)`);
  await dbExecute(`INSERT IGNORE INTO jobs (org_id,type,payload,job_key,status,available_at)
    SELECT org_id,'cod_flag',JSON_OBJECT('orderId',id),CONCAT('cod-flag:',id),'queued',CURRENT_TIMESTAMP
    FROM orders WHERE payment_method='cod' AND buyer_confirmed_at IS NULL AND status IN ('new','confirmed')
    AND created_at <= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 24 HOUR)`);
  await dbExecute(`INSERT IGNORE INTO jobs (org_id,type,payload,job_key,status,available_at)
    SELECT org_id,'cart_expiry',JSON_OBJECT('cartId',id),CONCAT('cart-expiry:',id),'queued',CURRENT_TIMESTAMP
    FROM carts WHERE expires_at <= CURRENT_TIMESTAMP`);
}

async function claimJob(): Promise<Job | null> {
  const workerId = crypto.randomUUID();
  const rows =
    await dbQuery(`SELECT id,org_id,type,payload,attempts,max_attempts FROM jobs
    WHERE status='queued' AND available_at<=CURRENT_TIMESTAMP ORDER BY id LIMIT 1`);
  const candidate = rows[0];
  if (!candidate) return null;
  const locked = await dbExecute(
    `UPDATE jobs SET status='running',locked_at=CURRENT_TIMESTAMP,locked_by=?,attempts=attempts+1 WHERE id=? AND status='queued'`,
    [workerId, candidate.id]
  );
  if (!locked.affectedRows) return null;
  return {
    ...candidate,
    id: Number(candidate.id),
    org_id: candidate.org_id === null ? null : Number(candidate.org_id),
    payload:
      typeof candidate.payload === "string"
        ? JSON.parse(candidate.payload)
        : candidate.payload,
    attempts: Number(candidate.attempts) + 1,
    max_attempts: Number(candidate.max_attempts),
  };
}

async function executeJob(job: Job) {
  const started = Date.now();
  let status = "succeeded";
  let errorText: string | null = null;
  try {
    const orderId = Number(job.payload?.orderId);
    if (job.type === "cod_reminder" && orderId) {
      await dbExecute(
        `INSERT INTO outbox (org_id,kind,recipient,payload) SELECT org_id,'cod_reminder',c.phone,JSON_OBJECT('orderId',o.id,'number',o.number,'simulated',true) FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.id=? AND o.buyer_confirmed_at IS NULL`,
        [orderId]
      );
    } else if (job.type === "cod_flag" && orderId) {
      await dbExecute(
        `UPDATE orders SET notes=CONCAT(COALESCE(notes,''), ?) WHERE id=? AND payment_method='cod' AND buyer_confirmed_at IS NULL`,
        [
          `[Unconfirmed COD after 24 hours] ${new Date().toISOString()}\n`,
          orderId,
        ]
      );
    } else if (job.type === "cart_expiry") {
      await dbExecute(
        `DELETE FROM carts WHERE id=? AND expires_at<=CURRENT_TIMESTAMP`,
        [Number(job.payload?.cartId)]
      );
    } else if (job.type === "render_label" && orderId) {
      await renderOrderDocument(orderId, Number(job.org_id), "label");
    } else if (job.type === "render_slip" && orderId) {
      await renderOrderDocument(orderId, Number(job.org_id), "packing-slip");
    }
    await dbExecute(
      `UPDATE jobs SET status='succeeded',locked_at=NULL,locked_by=NULL,last_error=NULL WHERE id=?`,
      [job.id]
    );
  } catch (error) {
    status = "failed";
    errorText = error instanceof Error ? error.message : String(error);
    const retry = job.attempts < job.max_attempts;
    await dbExecute(
      `UPDATE jobs SET status=?,available_at=IF(?,DATE_ADD(CURRENT_TIMESTAMP,INTERVAL POW(2,?) MINUTE),available_at),locked_at=NULL,locked_by=NULL,last_error=? WHERE id=?`,
      [retry ? "queued" : "failed", retry, job.attempts, errorText, job.id]
    );
  } finally {
    await dbExecute(
      `INSERT INTO job_runs (job_id,org_id,type,status,finished_at,duration_ms,error) VALUES (?,?,?,?,CURRENT_TIMESTAMP,?,?)`,
      [job.id, job.org_id, job.type, status, Date.now() - started, errorText]
    );
  }
}

async function runWorkerOnce(limit = JOB_CONCURRENCY) {
  await extensionTables();
  await scheduleDueJobs();
  const claimed: Job[] = [];
  for (let index = 0; index < limit; index += 1) {
    const job = await claimJob();
    if (!job) break;
    claimed.push(job);
  }
  await Promise.all(claimed.map(job => executeJob(job)));
  return claimed.length;
}

export async function startExtensionWorker() {
  if (workerStarted) return;
  await extensionTables();
  workerStarted = true;
  cron.schedule(
    "* * * * *",
    () => {
      if (runningJobs) return;
      runningJobs = 1;
      runWorkerOnce()
        .catch(error => console.error("[jobs] worker failed", error))
        .finally(() => {
          runningJobs = 0;
        });
    },
    { timezone: "UTC" }
  );
}

async function getOrderForDocument(orderId: number, orgId: number) {
  const rows = await dbQuery(
    `SELECT o.*,c.name AS customer_name,c.phone AS customer_phone,c.addresses AS customer_addresses,
    org.shop_name,org.legal_name,org.whatsapp_number,org.pickup_address
    FROM orders o JOIN customers c ON c.id=o.customer_id JOIN organizations org ON org.id=o.org_id
    WHERE o.id=? AND o.org_id=? LIMIT 1`,
    [orderId, orgId]
  );
  if (!rows[0]) throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");
  return rows[0] as Row;
}

async function barcodeData(value: string) {
  const png = await bwip.toBuffer({
    bcid: "code128",
    text: value,
    scale: 3,
    height: 12,
    includetext: true,
    textxalign: "center",
  });
  return png.toString("base64");
}

function paymentState(order: Row): string {
  const method = String(order.payment_method ?? "").toLowerCase();
  const paid = String(order.payment_status ?? "").toLowerCase() === "paid";
  if (method === "cod") return paid ? "COD paid" : "COD due";
  return paid ? "Paid" : "Payment not verified";
}

function paymentLine(order: Row): string {
  return `${paymentState(order)} · ${moneyPaise(order.total)}`;
}

function documentHtml(
  order: Row,
  kind: "label" | "packing-slip",
  barcode: string
) {
  const customerAddress = parseJson<Row[]>(order.customer_addresses, []);
  const toAddress = addressValue(customerAddress.at(-1));
  const fromAddress = addressValue(parseJson(order.pickup_address, {}));
  const senderAddress = fromAddress || String(order.shop_name ?? order.legal_name ?? "Seller address unavailable");
  const items = parseJson<Row[]>(order.items, []);
  const itemRows = items.length
    ? items
        .map(
          item =>
            `<tr><td>${escapeHtml(item.title)}</td><td>${escapeHtml(item.qty)}</td><td>${moneyPaise(item.pricePaise)}</td></tr>`
        )
        .join("")
    : `<tr><td colspan="3">No items recorded</td></tr>`;
  const label = kind === "label";
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page{size:A6;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0}body{padding:5mm;font-family:Arial,sans-serif;color:#1e1418;font-size:${label ? "9px" : "10px"};line-height:1.25}.sheet{width:100%;border:1px solid #222;padding:4.5mm;background:#fff}.brand{font-size:${label ? "10px" : "11px"};font-weight:bold;margin-bottom:5px;overflow-wrap:anywhere}.muted,.label{color:#6a5c62;font-size:8px}.label{text-transform:uppercase;letter-spacing:.08em}.order{font:700 ${label ? "15px" : "17px"} monospace;overflow-wrap:anywhere;margin:3px 0 6px}.rule{border-top:1px dashed #555;margin:6px 0}.address{line-height:1.35;margin:3px 0 6px;overflow-wrap:anywhere}.address-block{break-inside:avoid;page-break-inside:avoid}.barcode-wrap{break-inside:avoid;page-break-inside:avoid;margin-top:5mm}.barcode{display:block;width:100%;height:${label ? "22mm" : "24mm"};object-fit:contain;object-position:center}.payment-line{font-size:8px;font-weight:bold;margin-top:2mm;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;margin-top:6px;table-layout:fixed}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th,td{text-align:left;padding:3px 2px;border-bottom:1px solid #eadfd6;overflow-wrap:anywhere;vertical-align:top}th{font-size:8px;color:#6a5c62}th:nth-child(2),td:nth-child(2){width:13%;text-align:center}th:nth-child(3),td:nth-child(3){width:29%;text-align:right}.total{font-weight:bold;text-align:right;margin-top:7px;overflow-wrap:anywhere}.credit{break-inside:avoid;page-break-inside:avoid;color:#6a5c62;font-size:8px;margin-top:8px;overflow-wrap:anywhere}.slip-footer{break-inside:avoid;page-break-inside:avoid}
  </style></head><body><main class="sheet">${label ? `<div class="brand">${escapeHtml(order.shop_name)}</div><div class="address-block"><div class="label">From</div><div class="address"><strong>${escapeHtml(order.shop_name)}</strong><br>${escapeHtml(senderAddress)}</div><div class="label">Ship to</div><div class="address"><strong>${escapeHtml(order.customer_name)}</strong><br>${escapeHtml(order.customer_phone)}<br>${escapeHtml(toAddress)}</div></div><div class="rule"></div><div class="label">Order</div><div class="order">${escapeHtml(order.number)}</div><div class="barcode-wrap"><img class="barcode" src="data:image/png;base64,${barcode}" alt="Code 128 ${escapeHtml(order.number)}"></div><div class="payment-line">${escapeHtml(paymentLine(order))}</div>` : `<div class="brand">${escapeHtml(order.shop_name)} · Packing slip</div><div class="order">${escapeHtml(order.number)}</div><div class="address-block"><div class="muted">From</div><div class="address">${escapeHtml(senderAddress)}</div><div class="muted">To</div><div class="address"><strong>${escapeHtml(order.customer_name)}</strong><br>${escapeHtml(order.customer_phone)}<br>${escapeHtml(toAddress)}</div></div><table><thead><tr><th>Item</th><th>Qty</th><th>Price</th></tr></thead><tbody>${itemRows}</tbody></table><div class="total">Total ${moneyPaise(order.total)}${String(order.payment_method ?? "").toLowerCase() === "cod" ? ` · ${escapeHtml(paymentState(order))}` : ""}</div><div class="slip-footer"><div class="rule"></div><div class="barcode-wrap"><img class="barcode" src="data:image/png;base64,${barcode}" alt="Code 128 ${escapeHtml(order.number)}"></div><div class="credit">Design &amp; developed by mydesignnexus — https://www.mydesignnexus.in/</div></div>`}</main></body></html>`;
}

async function renderOrderDocument(
  orderId: number,
  orgId: number,
  kind: "label" | "packing-slip"
) {
  const order = await getOrderForDocument(orderId, orgId);
  const barcode = await barcodeData(order.number);
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 420, height: 650 },
      deviceScaleFactor: 1,
    });
    await page.setContent(documentHtml(order, kind, barcode), {
      waitUntil: "load",
    });
    const pdf = await page.pdf({
      format: "A6",
      printBackground: true,
      preferCSSPageSize: true,
    });
    const stored = await storagePutPrivate(
      `orders/${orgId}/${orderId}-${kind}.pdf`,
      pdf,
      "application/pdf"
    );
    await dbExecute(
      `INSERT INTO documents (org_id,order_id,kind,storage_key,content_type) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE storage_key=VALUES(storage_key),content_type=VALUES(content_type)`,
      [orgId, orderId, kind, stored.key, "application/pdf"]
    );
    if (kind === "label")
      await dbExecute(
        `INSERT INTO shipments (order_id,label_path) VALUES (?,?) ON DUPLICATE KEY UPDATE label_path=VALUES(label_path)`,
        [orderId, stored.key]
      );
    return { key: stored.key, bytes: Buffer.from(pdf).length };
  } finally {
    await browser.close();
  }
}

async function documentResponse(
  req: Request,
  res: Response,
  orderId: number,
  kind: "label" | "packing-slip"
) {
  const { org } = await currentOrg(req);
  roleAllowed(req, ["seller_owner", "staff", "platform_admin"]);
  const result = await renderOrderDocument(orderId, Number(org.id), kind);
  const signedUrl = await storageGetSignedUrl(result.key, 300);
  return res.json({
    document: {
      kind,
      orderId,
      storageKey: result.key,
      signedUrl,
      contentType: "application/pdf",
      bytes: result.bytes,
      private: true,
    },
  });
}

function browserStatus() {
  try {
    const browser = chromium.executablePath();
    return { available: true, executablePath: browser };
  } catch {
    return { available: false };
  }
}
function ffmpegStatus() {
  try {
    return {
      available: true,
      version: execFileSync("ffmpeg", ["-version"], {
        encoding: "utf8",
        timeout: 2000,
      }).split("\n")[0],
    };
  } catch {
    return { available: false };
  }
}

export function createExtensionRouter() {
  const router = Router();
  for (const method of ["get", "post", "put", "patch", "delete"] as const) {
    const original = router[method].bind(router) as (...args: any[]) => unknown;
    (router as any)[method] = (path: string, ...handlers: RequestHandler[]) =>
      original(
        path,
        ...handlers.map(
          handler => (req: Request, res: Response, next: NextFunction) =>
            Promise.resolve(handler(req, res, next)).catch(next)
        )
      );
  }
  router.use(loadAuth);

  router.get("/share/qr", async (req, res) => {
    requireAuth(req);
    const input = validate(qrQuerySchema, req.query);
    const text = input.text;
    const format = input.format;
    if (/^(javascript|data|vbscript):/i.test(text))
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "A safe QR payload is required."
      );
    if (format === "svg") {
      res
        .type("image/svg+xml")
        .set("Cache-Control", "private, max-age=300")
        .send(
          await QRCode.toString(text, {
            type: "svg",
            margin: 2,
            errorCorrectionLevel: "M",
          })
        );
    } else {
      if (format !== "png")
        throw new ApiError(
          400,
          "VALIDATION_ERROR",
          "QR format must be png or svg."
        );
      res
        .type("image/png")
        .set("Cache-Control", "private, max-age=300")
        .send(
          await QRCode.toBuffer(text, {
            type: "png",
            margin: 2,
            errorCorrectionLevel: "M",
            width: 640,
          })
        );
    }
  });

  router.post("/uploads/image", upload.single("file"), async (req, res) => {
    const { org } = await currentOrg(req);
    roleAllowed(req, ["seller_owner", "staff", "platform_admin"]);
    const file = req.file;
    if (!file)
      throw new ApiError(400, "VALIDATION_ERROR", "An image file is required.");
    const metadata = await sharp(file.buffer).metadata();
    const format = metadata.format;
    if (!format || !["jpeg", "png", "webp"].includes(format))
      throw new ApiError(
        400,
        "UNSUPPORTED_IMAGE",
        "Only JPEG, PNG, and WebP images are accepted."
      );
    const contentType = format === "jpeg" ? "image/jpeg" : `image/${format}`;
    const stored = await storagePutPrivate(
      `uploads/${org.id}/${crypto.randomUUID()}.${format}`,
      file.buffer,
      contentType
    );
    const result = await dbExecute(
      `INSERT INTO uploads (org_id,storage_key,content_type,size_bytes,width,height) VALUES (?,?,?,?,?,?)`,
      [
        org.id,
        stored.key,
        contentType,
        file.size,
        metadata.width ?? null,
        metadata.height ?? null,
      ]
    );
    return res.status(201).json({
      upload: {
        id: Number(result.insertId),
        storageKey: stored.key,
        contentType,
        sizeBytes: file.size,
        width: metadata.width ?? null,
        height: metadata.height ?? null,
        private: true,
        signedUrl: await storageGetSignedUrl(stored.key, 300),
      },
    });
  });

  router.get("/uploads/:id", async (req, res) => {
    const { org } = await currentOrg(req);
    const id = validate(numericIdSchema, req.params.id);
    const row = (
      await dbQuery("SELECT * FROM uploads WHERE id=? AND org_id=? LIMIT 1", [
        id,
        org.id,
      ])
    )[0];
    if (!row) throw new ApiError(404, "UPLOAD_NOT_FOUND", "Upload not found.");
    return res.json({
      upload: {
        id,
        contentType: row.content_type,
        signedUrl: await storageGetSignedUrl(row.storage_key, 300),
        private: true,
      },
    });
  });

  router.get("/orders/:id/packing-slip", async (req, res) =>
    documentResponse(
      req,
      res,
      validate(numericIdSchema, req.params.id),
      "packing-slip"
    )
  );
  router.get("/orders/:id/slip", async (req, res) =>
    documentResponse(
      req,
      res,
      validate(numericIdSchema, req.params.id),
      "packing-slip"
    )
  );
  router.get("/orders/:id/label", async (req, res) =>
    documentResponse(
      req,
      res,
      validate(numericIdSchema, req.params.id),
      "label"
    )
  );
  router.get("/shipments/:id/label", async (req, res) => {
    const { org } = await currentOrg(req);
    roleAllowed(req, ["seller_owner", "staff", "platform_admin"]);
    const shipment = (
      await dbQuery(
        "SELECT s.order_id FROM shipments s JOIN orders o ON o.id=s.order_id WHERE s.id=? AND o.org_id=? LIMIT 1",
        [Number(req.params.id), org.id]
      )
    )[0];
    if (!shipment)
      throw new ApiError(404, "SHIPMENT_NOT_FOUND", "Shipment not found.");
    return documentResponse(req, res, Number(shipment.order_id), "label");
  });
  router.get("/shipments/:id/slip", async (req, res) => {
    const { org } = await currentOrg(req);
    roleAllowed(req, ["seller_owner", "staff", "platform_admin"]);
    const shipment = (
      await dbQuery(
        "SELECT s.order_id FROM shipments s JOIN orders o ON o.id=s.order_id WHERE s.id=? AND o.org_id=? LIMIT 1",
        [validate(numericIdSchema, req.params.id), org.id]
      )
    )[0];
    if (!shipment)
      throw new ApiError(404, "SHIPMENT_NOT_FOUND", "Shipment not found.");
    return documentResponse(
      req,
      res,
      Number(shipment.order_id),
      "packing-slip"
    );
  });

  router.get("/team", async (req, res) => {
    const { org } = await currentOrg(req);
    roleAllowed(req, ["seller_owner", "platform_admin"]);
    const members = await dbQuery(
      `SELECT u.id,u.name,u.email,m.role,m.created_at AS joinedAt
      FROM memberships m JOIN users u ON u.id=m.user_id
      WHERE m.org_id=? ORDER BY m.role='seller_owner' DESC,u.name ASC`,
      [org.id]
    );
    return res.json({
      items: members.map((member: Row) => ({
        id: Number(member.id),
        name: member.name,
        email: member.email,
        role: member.role,
        joinedAt: member.joinedAt,
      })),
    });
  });

  const renderStory = async (req: Request, res: Response) => {
    const { org } = await currentOrg(req);
    roleAllowed(req, ["seller_owner", "staff", "platform_admin"]);
    const input = validate(
      storySchema,
      req.method === "POST" ? req.body : req.query
    );
    const product = (
      await dbQuery(
        "SELECT id,title,price_paise,slug,images FROM products WHERE id=? AND org_id=? AND deleted_at IS NULL LIMIT 1",
        [input.productId, org.id]
      )
    )[0];
    if (!product)
      throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");
    const source = productImageSource(product);
    const imageBase64 = await storyImageData(source);
    const origin = publicOrigin(req);
    const shopUrl = `${origin}/s/${encodeURIComponent(String(org.slug))}/p/${encodeURIComponent(String(product.slug))}`;
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({
        viewport: { width: STORY_WIDTH, height: STORY_HEIGHT },
        deviceScaleFactor: 1,
      });
      await page.setContent(storyHtml(org, product, imageBase64, shopUrl), {
        waitUntil: "load",
      });
      const png = await page.screenshot({ type: "png" });
      const stored = await storagePutPublic(
        `stories/${org.id}/${product.id}.png`,
        png,
        "image/png"
      );
      return res.json({
        story: {
          productId: product.id,
          url: stored.url,
          storageKey: stored.key,
          width: STORY_WIDTH,
          height: STORY_HEIGHT,
          contentType: "image/png",
        },
      });
    } finally {
      await browser.close();
    }
  };

  router.get("/share/story", renderStory);
  router.post("/share/story", renderStory);

  router.post("/admin/jobs/run", async (req, res) => {
    const auth = requireAuth(req);
    if (auth.user.platform_role !== "admin")
      throw new ApiError(403, "FORBIDDEN", "Platform admin access required.");
    const limit = Math.max(
      1,
      Math.min(JOB_CONCURRENCY, Number(req.body?.limit ?? JOB_CONCURRENCY))
    );
    return res.json({ success: true, processed: await runWorkerOnce(limit) });
  });
  router.get("/admin/jobs", async (req, res) => {
    const auth = requireAuth(req);
    if (auth.user.platform_role !== "admin")
      throw new ApiError(403, "FORBIDDEN", "Platform admin access required.");
    const [queue, runs] = await Promise.all([
      dbQuery("SELECT status,COUNT(*) AS count FROM jobs GROUP BY status"),
      dbQuery("SELECT * FROM job_runs ORDER BY started_at DESC LIMIT 50"),
    ]);
    return res.json({ queue, runs });
  });
  router.get("/admin/system", async (req, res) => {
    const auth = requireAuth(req);
    if (auth.user.platform_role !== "admin")
      throw new ApiError(403, "FORBIDDEN", "Platform admin access required.");
    const counts = await dbQuery(
      "SELECT status,COUNT(*) AS count FROM jobs GROUP BY status"
    );
    return res.json({
      database: true,
      simulatedAdapters: ["instagram", "whatsapp", "shiprocket", "email"],
      demoMode: process.env.DEMO_MODE !== "false",
      credit:
        "Design & developed by mydesignnexus — https://www.mydesignnexus.in/",
      node: process.version,
      playwright: browserStatus(),
      ffmpeg: ffmpegStatus(),
      jobs: {
        concurrency: JOB_CONCURRENCY,
        queue: counts,
        worker: "node-cron every minute",
      },
    });
  });

  router.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (error instanceof ApiError)
        return res.status(error.status).json({
          error: {
            code: error.code,
            message: error.message,
            ...(error.fields ? { fields: error.fields } : {}),
          },
        });
      if ((error as any)?.code === "LIMIT_FILE_SIZE")
        return res.status(413).json({
          error: {
            code: "UPLOAD_TOO_LARGE",
            message: "Images must be 10 MB or smaller.",
          },
        });
      console.error("[extensions]", error);
      return res.status(500).json({
        error: {
          code: "INTERNAL_ERROR",
          message: "Something went wrong. Please try again.",
        },
      });
    }
  );
  return router;
}
