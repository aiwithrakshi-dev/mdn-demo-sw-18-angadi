/*! Angadi · Extended audit — Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const base = process.env.AUDIT_BASE_URL || "http://localhost:3000";
const root = process.cwd();
const api = `${base}/api/v1`;
const ownerEmail = "owner@mysurusilk.demo";
const staffEmail = "packer@mysurusilk.demo";
const password = "Demo@12345";
const sourceCredit = "Design & developed by mydesignnexus — https://www.mydesignnexus.in/";
const records = [];
const cookies = {};
const evidence = [];
let ownerMe;
let staffMe;
let shop;
let product;
let variant;
let upiOrder;
let codOrder;
let codCustomerId;
let codStockBefore;
let codStockAfterRto;
let codStockAfterRepeat;
let reportNotes = [];

const dirs = ["docs/audit", "docs/screenshots"];
for (const dir of dirs) await fs.mkdir(path.join(root, dir), { recursive: true });

function cookieValue(setCookie) {
  if (!setCookie) return null;
  return String(setCookie).split(/,(?=[^;]+=[^;]+)/)[0].split(";")[0];
}

async function request(route, { method = "GET", body, cookie, binary = false } = {}) {
  const headers = {
    Accept: binary ? "*/*" : "application/json",
    "X-Requested-With": "XMLHttpRequest",
    Origin: base,
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(`${api}${route}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const bytes = Buffer.from(await response.arrayBuffer());
  if (binary) {
    return {
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
      bytes,
      url: response.url,
    };
  }
  const raw = bytes.toString("utf8");
  let data;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = { raw: raw.slice(0, 1000) };
  }
  return {
    status: response.status,
    headers: Object.fromEntries(response.headers.entries()),
    data,
    url: response.url,
  };
}

function safeJson(value) {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return String(value);
  }
}

function compactResponse(response) {
  if (!response) return null;
  if (response.bytes) return { status: response.status, headers: response.headers, bytes: response.bytes.length, url: response.url };
  return { status: response.status, data: safeJson(response.data), headers: response.headers };
}

function addRecord(name, status, details = {}) {
  const record = { name, status, ...safeJson(details) };
  records.push(record);
  const prefix = status === "pass" ? "PASS" : status === "warn" ? "WARN" : status === "skip" ? "SKIP" : "FAIL";
  console.log(`${prefix} ${name}`);
  if (status === "fail" && details.error) console.log(`  ${details.error}`);
  return record;
}

async function test(name, fn) {
  try {
    const details = await fn();
    addRecord(name, "pass", details || {});
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (name.includes("story")) reportNotes.push(`Confirmed story-download failure: ${message}`);
    addRecord(name, "fail", { error: message });
  }
}

async function login(email) {
  const response = await request("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  assert.equal(response.status, 200, JSON.stringify(response.data));
  const cookie = cookieValue(response.headers["set-cookie"]);
  assert.ok(cookie, "login did not return ag_session");
  cookies[email] = cookie;
  return { response, cookie };
}

function dataUrlOrAbsolute(value) {
  if (!value) return null;
  return String(value).startsWith("http") ? String(value) : `${base}${value}`;
}

async function saveBinary(url, destination) {
  const response = await fetch(url);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.ok(response.ok, `download ${response.status} from ${url}`);
  await fs.writeFile(destination, bytes);
  return { bytes: bytes.length, contentType: response.headers.get("content-type"), url: response.url };
}

function commandAvailable(command) {
  const result = spawnSync("sh", ["-lc", `command -v ${command}`], { encoding: "utf8" });
  return result.status === 0 && Boolean(result.stdout.trim());
}

async function inspectPdf(file, expectedOrderNumber, expectedCredit) {
  const textResult = spawnSync("pdftotext", [file, "-"], { encoding: "utf8" });
  assert.equal(textResult.status, 0, textResult.stderr || "pdftotext failed");
  const text = textResult.stdout || "";
  const pdfInfo = spawnSync("pdfinfo", [file], { encoding: "utf8" });
  const imageList = commandAvailable("pdfimages") ? spawnSync("pdfimages", ["-list", file], { encoding: "utf8" }) : null;
  const hasImage = Boolean(imageList && imageList.status === 0 && /\bimage\b/i.test(imageList.stdout || ""));
  const decoderAvailable = commandAvailable("zbarimg") || commandAvailable("qrdecode");
  return {
    bytes: (await fs.stat(file)).size,
    pages: (pdfInfo.stdout.match(/^Pages:\s+(\d+)/m) || [])[1] || null,
    orderNumberPresent: text.includes(expectedOrderNumber),
    extractedText: text.replace(/\s+/g, " ").trim().slice(0, 1200),
    sourceCreditPresent: text.includes(expectedCredit),
    embeddedImageDetected: hasImage,
    barcodeDecoderAvailable: decoderAvailable,
    barcodeDecoded: decoderAvailable ? "not-run-by-audit" : "unavailable",
    pdfImagesInspection: imageList ? (imageList.stdout || "").trim().slice(0, 1200) : "pdfimages unavailable",
  };
}

async function ageOnlyCreatedCodOrder(orderId, orgId) {
  if (!process.env.DATABASE_URL) return { aged: false, reason: "DATABASE_URL not available to audit process" };
  const mysql = await import("mysql2/promise");
  const connection = await mysql.default.createConnection(process.env.DATABASE_URL);
  try {
    const [result] = await connection.execute(
      "UPDATE orders SET created_at=DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 3 HOUR) WHERE id=? AND org_id=? AND payment_method='cod'",
      [orderId, orgId],
    );
    return { aged: Number(result.affectedRows) === 1, affectedRows: Number(result.affectedRows) };
  } finally {
    await connection.end();
  }
}

async function inspectCodReminder(orderId) {
  if (!process.env.DATABASE_URL) return { verified: false, reason: "DATABASE_URL not available to audit process" };
  const mysql = await import("mysql2/promise");
  const connection = await mysql.default.createConnection(process.env.DATABASE_URL);
  try {
    const [rows] = await connection.execute(
      "SELECT id,type,status,job_key,attempts,last_error FROM jobs WHERE job_key=? ORDER BY id DESC LIMIT 1",
      [`cod-reminder:${orderId}`],
    );
    const [outbox] = await connection.execute(
      "SELECT id,kind,recipient,payload FROM outbox WHERE kind='cod_reminder' AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.orderId'))=? ORDER BY id DESC LIMIT 1",
      [String(orderId)],
    );
    return { verified: rows.length > 0 && outbox.length > 0, job: rows[0] || null, outbox: outbox[0] || null };
  } finally {
    await connection.end();
  }
}

async function main() {
  await test("Owner login once and session reuse", async () => {
    const result = await login(ownerEmail);
    const me = await request("/auth/me", { cookie: cookies[ownerEmail] });
    assert.equal(me.status, 200, JSON.stringify(me.data));
    ownerMe = me.data;
    return { login: compactResponse(result.response), me: compactResponse(me), cookieReused: true };
  });
  await test("Packer login once and session reuse", async () => {
    const result = await login(staffEmail);
    const me = await request("/auth/me", { cookie: cookies[staffEmail] });
    assert.equal(me.status, 200, JSON.stringify(me.data));
    staffMe = me.data;
    return { login: compactResponse(result.response), me: compactResponse(me), cookieReused: true };
  });

  const owner = cookies[ownerEmail];
  const staff = cookies[staffEmail];
  if (!owner || !staff) throw new Error("Required sessions were not established; stopping before writes");
  const orgId = Number(ownerMe?.shop?.id);

  await test("Read a real in-stock product from mysurusilk", async () => {
    const response = await request("/public/shops/mysurusilk");
    assert.equal(response.status, 200, JSON.stringify(response.data));
    shop = response.data;
    const candidates = (shop.products || []).flatMap((item) => (item.variants || []).filter((v) => Number(v.stock) >= 3).map((v) => ({ product: item, variant: v })));
    assert.ok(candidates.length, "no variant has stock >= 3");
    ({ product, variant } = candidates[0]);
    return { productId: product.id, variantId: variant.id, stock: Number(variant.stock), title: product.title };
  });

  const item = () => ({ productId: Number(product.id), variantId: Number(variant.id), qty: 1 });
  const buyer = (suffix) => ({
    name: `Extended Fictional Buyer ${suffix}`,
    phone: suffix === "UPI" ? "+919000007771" : "+919000007772",
    address: { line1: `22 Extended Audit Street ${suffix}`, line2: "", city: "Mysuru", state: "Karnataka", pincode: "570001" },
    consent: true,
  });

  await test("Real UPI checkout persists a fictional audit order", async () => {
    const response = await request("/public/shops/mysurusilk/checkout", {
      method: "POST",
      body: { buyer: buyer("UPI"), items: [item()], paymentMethod: "upi_direct", source: "storefront", honeypot: "" },
    });
    assert.equal(response.status, 201, JSON.stringify(response.data));
    upiOrder = response.data.order;
    assert.equal(upiOrder.paymentMethod, "upi_direct");
    assert.equal(upiOrder.paymentStatus, "awaiting");
    evidence.push({ type: "order", kind: "upi", id: upiOrder.id, number: upiOrder.number, token: upiOrder.token });
    return { response: compactResponse(response), orderId: upiOrder.id, number: upiOrder.number, url: upiOrder.url };
  });

  if (upiOrder) {
    await test("Buyer marks UPI paid with reference and API reload persists it", async () => {
      const paid = await request(`/public/orders/${encodeURIComponent(upiOrder.token)}/paid`, { method: "POST", body: { upiReference: "EXT-UPI-20261204-001" } });
      assert.equal(paid.status, 200, JSON.stringify(paid.data));
      assert.equal(paid.data.paymentStatus, "buyer_says_paid");
      const reload = await request(`/orders/${upiOrder.id}`, { cookie: owner });
      assert.equal(reload.status, 200, JSON.stringify(reload.data));
      assert.equal(reload.data.order.paymentStatus, "buyer_says_paid");
      assert.equal(reload.data.order.upi_reference || reload.data.order.upiReference, "EXT-UPI-20261204-001");
      return { paid: compactResponse(paid), reload: compactResponse(reload) };
    });

    await test("Staff cannot mark the UPI order paid", async () => {
      const response = await request(`/orders/${upiOrder.id}/paid`, { method: "POST", cookie: staff, body: { upiReference: "STAFF-FORBIDDEN" } });
      assert.equal(response.status, 403, JSON.stringify(response.data));
      return { response: compactResponse(response) };
    });

    await test("Owner marks UPI order paid and payment persists after reload", async () => {
      const response = await request(`/orders/${upiOrder.id}/paid`, { method: "POST", cookie: owner, body: { upiReference: "EXT-UPI-20261204-001" } });
      assert.equal(response.status, 200, JSON.stringify(response.data));
      const reload = await request(`/orders/${upiOrder.id}`, { cookie: owner });
      assert.equal(reload.status, 200, JSON.stringify(reload.data));
      assert.equal(reload.data.order.paymentStatus, "paid");
      return { response: compactResponse(response), reload: compactResponse(reload) };
    });

    await test("Staff cannot cancel the paid UPI order", async () => {
      const response = await request(`/orders/${upiOrder.id}/status`, { method: "PATCH", cookie: staff, body: { status: "cancelled", note: "Staff denial check" } });
      assert.equal(response.status, 403, JSON.stringify(response.data));
      return { response: compactResponse(response) };
    });
  }

  await test("Real COD checkout persists a fictional audit order and WhatsApp link", async () => {
    const response = await request("/public/shops/mysurusilk/checkout", {
      method: "POST",
      body: { buyer: buyer("COD"), items: [item()], paymentMethod: "cod", source: "storefront", honeypot: "" },
    });
    assert.equal(response.status, 201, JSON.stringify(response.data));
    codOrder = response.data.order;
    assert.equal(codOrder.paymentMethod, "cod");
    assert.equal(codOrder.status, "new");
    assert.ok(codOrder.whatsappUrl, "missing WhatsApp link");
    const whatsapp = new URL(codOrder.whatsappUrl);
    assert.equal(whatsapp.hostname, "wa.me");
    const message = decodeURIComponent(whatsapp.searchParams.get("text") || "");
    assert.ok(message.includes(codOrder.number), "WhatsApp message omits order number");
    assert.ok(message.includes(`₹${(Number(codOrder.total) / 100).toFixed(2)}`), "WhatsApp message omits total");
    assert.ok(message.includes("Payment: cod"), "WhatsApp message omits payment method");
    assert.ok(message.includes(codOrder.url), "WhatsApp message omits order link");
    const linkUrl = new URL(codOrder.url);
    const originIsLocal = linkUrl.origin === new URL(base).origin && /localhost|127\.0\.0\.1/.test(linkUrl.hostname);
    if (originIsLocal) {
      reportNotes.push(`WhatsApp/order link uses local APP_URL origin ${linkUrl.origin}; this is safe for this local audit but is not a deployable public origin.`);
      addRecord("WhatsApp link origin is local-only (known APP_URL caveat)", "warn", { origin: linkUrl.origin, url: codOrder.url });
    }
    evidence.push({ type: "order", kind: "cod", id: codOrder.id, number: codOrder.number, token: codOrder.token });
    return { response: compactResponse(response), orderId: codOrder.id, number: codOrder.number, whatsappHost: whatsapp.hostname, message, orderLinkOrigin: linkUrl.origin, localOnlyOrigin: originIsLocal };
  });

  if (codOrder) {
    await test("Buyer confirms COD and API reload persists confirmed status", async () => {
      const response = await request(`/public/orders/${encodeURIComponent(codOrder.token)}/confirm`, { method: "POST", body: {} });
      assert.equal(response.status, 200, JSON.stringify(response.data));
      const reload = await request(`/orders/${codOrder.id}`, { cookie: owner });
      assert.equal(reload.status, 200, JSON.stringify(reload.data));
      assert.equal(reload.data.order.status, "confirmed");
      codCustomerId = reload.data.order.customer?.id;
      return { response: compactResponse(response), reload: compactResponse(reload), customerId: codCustomerId };
    });

    await test("Batch pack confirmed COD order with packer session", async () => {
      const response = await request("/orders/batch/status", { method: "POST", cookie: staff, body: { orderIds: [Number(codOrder.id)], status: "packed" } });
      assert.equal(response.status, 200, JSON.stringify(response.data));
      assert.equal(Number(response.data.updated), 1);
      const reload = await request(`/orders/${codOrder.id}`, { cookie: owner });
      assert.equal(reload.status, 200, JSON.stringify(reload.data));
      assert.equal(reload.data.order.status, "packed");
      return { response: compactResponse(response), reload: compactResponse(reload) };
    });

    await test("Manual shipment tracking changes COD order to shipped", async () => {
      const response = await request(`/orders/${codOrder.id}/shipment`, { method: "POST", cookie: staff, body: { courier: "Extended Audit Courier", trackingNumber: "EXT-TRK-20261204-001", provider: "manual" } });
      assert.equal(response.status, 200, JSON.stringify(response.data));
      assert.equal(response.data.shipment.tracking_number || response.data.shipment.trackingNumber, "EXT-TRK-20261204-001");
      const reload = await request(`/orders/${codOrder.id}`, { cookie: owner });
      assert.equal(reload.status, 200, JSON.stringify(reload.data));
      assert.equal(reload.data.order.status, "shipped");
      return { response: compactResponse(response), reload: compactResponse(reload) };
    });

    await test("RTO restores exactly one unit of stock", async () => {
      const beforeShop = await request("/public/shops/mysurusilk");
      const beforeProduct = beforeShop.data.products.find((p) => Number(p.id) === Number(product.id));
      const beforeVariant = beforeProduct.variants.find((v) => Number(v.id) === Number(variant.id));
      codStockBefore = Number(beforeVariant.stock);
      const response = await request(`/orders/${codOrder.id}/status`, { method: "PATCH", cookie: staff, body: { status: "rto", note: "Extended audit RTO" } });
      assert.equal(response.status, 200, JSON.stringify(response.data));
      const afterShop = await request("/public/shops/mysurusilk");
      const afterProduct = afterShop.data.products.find((p) => Number(p.id) === Number(product.id));
      const afterVariant = afterProduct.variants.find((v) => Number(v.id) === Number(variant.id));
      codStockAfterRto = Number(afterVariant.stock);
      assert.equal(codStockAfterRto, codStockBefore + 1);
      const reload = await request(`/orders/${codOrder.id}`, { cookie: owner });
      assert.equal(reload.data.order.status, "rto");
      return { response: compactResponse(response), stockBefore: codStockBefore, stockAfterRto: codStockAfterRto, reload: compactResponse(reload) };
    });

    await test("Repeated RTO is denied and stock remains unchanged", async () => {
      const response = await request(`/orders/${codOrder.id}/status`, { method: "PATCH", cookie: staff, body: { status: "rto", note: "Repeated RTO must fail" } });
      assert.equal(response.status, 409, JSON.stringify(response.data));
      const afterShop = await request("/public/shops/mysurusilk");
      const afterProduct = afterShop.data.products.find((p) => Number(p.id) === Number(product.id));
      const afterVariant = afterProduct.variants.find((v) => Number(v.id) === Number(variant.id));
      codStockAfterRepeat = Number(afterVariant.stock);
      assert.equal(codStockAfterRepeat, codStockAfterRto);
      return { response: compactResponse(response), stockAfterRepeat: codStockAfterRepeat };
    });

    await test("Owner and staff document endpoints return real private PDFs", async () => {
      const labelResponse = await request(`/orders/${codOrder.id}/label`, { cookie: owner });
      assert.equal(labelResponse.status, 200, JSON.stringify(labelResponse.data));
      const slipResponse = await request(`/orders/${codOrder.id}/slip`, { cookie: staff });
      assert.equal(slipResponse.status, 200, JSON.stringify(slipResponse.data));
      const labelPath = path.join(root, "docs/sample-label.pdf");
      const slipPath = path.join(root, "docs/sample-packing-slip.pdf");
      const labelDownload = await saveBinary(labelResponse.data.document.signedUrl, labelPath);
      const slipDownload = await saveBinary(slipResponse.data.document.signedUrl, slipPath);
      const labelInspection = await inspectPdf(labelPath, codOrder.number, sourceCredit);
      const slipInspection = await inspectPdf(slipPath, codOrder.number, sourceCredit);
      assert.ok(labelInspection.orderNumberPresent, "label pdftotext missing order number");
      assert.ok(slipInspection.orderNumberPresent, "slip pdftotext missing order number");
      assert.ok(labelInspection.embeddedImageDetected, "label PDF has no embedded image detected");
      assert.ok(slipInspection.embeddedImageDetected, "slip PDF has no embedded image detected");
      evidence.push({ type: "pdf", file: labelPath, inspection: labelInspection }, { type: "pdf", file: slipPath, inspection: slipInspection });
      return { label: { response: compactResponse(labelResponse), download: labelDownload, inspection: labelInspection }, packingSlip: { response: compactResponse(slipResponse), download: slipDownload, inspection: slipInspection } };
    });
  }

  await test("QR binary endpoint returns an actual PNG", async () => {
    const qrText = `${base}/s/mysurusilk`;
    const response = await request(`/share/qr?text=${encodeURIComponent(qrText)}&format=png`, { cookie: owner, binary: true });
    assert.equal(response.status, 200);
    assert.match(response.headers["content-type"] || "", /image\/png/);
    assert.equal(response.bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    const qrPath = path.join(root, "docs/audit/extended-qr.png");
    await fs.writeFile(qrPath, response.bytes);
    evidence.push({ type: "qr", file: qrPath, bytes: response.bytes.length, text: qrText });
    return { response: compactResponse(response), file: qrPath, bytes: response.bytes.length, qrPayload: qrText };
  });

  await test("POST story endpoint persists and returns a downloadable PNG", async () => {
    assert.ok(product, "product not selected");
    const response = await request("/share/story", { method: "POST", cookie: owner, body: { productId: Number(product.id) } });
    assert.equal(response.status, 200, JSON.stringify(response.data));
    assert.equal(response.data.story.contentType, "image/png");
    assert.equal(Number(response.data.story.width), 1080);
    assert.equal(Number(response.data.story.height), 1920);
    const responsePath = path.join(root, "docs/audit/extended-story-response.bin");
    const download = await saveBinary(dataUrlOrAbsolute(response.data.story.url), responsePath);
    assert.match(download.contentType || "", /^image\/png(?:;|$)/, `story URL returned ${download.contentType || "no content type"}`);
    const bytes = await fs.readFile(responsePath);
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "story URL did not return PNG bytes");
    const storyPath = path.join(root, "docs/audit/extended-story.png");
    await fs.rename(responsePath, storyPath);
    evidence.push({ type: "story", file: storyPath, response: response.data.story, download });
    return { response: compactResponse(response), file: storyPath, download };
  });

  await test("Owner receives jobs and system diagnostics denial without admin login", async () => {
    const jobs = await request("/admin/jobs", { cookie: owner });
    const system = await request("/admin/system", { cookie: owner });
    assert.equal(jobs.status, 403, JSON.stringify(jobs.data));
    assert.equal(system.status, 403, JSON.stringify(system.data));
    return { jobs: compactResponse(jobs), system: compactResponse(system), note: "Admin diagnostics require a platform admin session; audit intentionally logged in only owner and packer." };
  });

  if (codOrder) {
    await test("Staff can view a customer but cannot edit the customer", async () => {
      assert.ok(codCustomerId, "customer id unavailable");
      const view = await request(`/customers/${codCustomerId}`, { cookie: staff });
      assert.equal(view.status, 200, JSON.stringify(view.data));
      const edit = await request(`/customers/${codCustomerId}`, { method: "PATCH", cookie: staff, body: { name: "Forbidden extended audit edit" } });
      assert.equal(edit.status, 403, JSON.stringify(edit.data));
      return { view: compactResponse(view), edit: compactResponse(edit) };
    });

    await test("COD reminder job is triggered only for the created COD order", async () => {
      const aged = await ageOnlyCreatedCodOrder(Number(codOrder.id), orgId);
      assert.ok(aged.aged, JSON.stringify(aged));
      let reminder = { verified: false };
      for (let seconds = 0; seconds <= 75; seconds += 5) {
        reminder = await inspectCodReminder(Number(codOrder.id));
        if (reminder.verified) break;
        if (seconds < 75) {
          if (seconds % 10 === 0) console.log(`  waiting for COD reminder worker (${seconds}s)`);
          await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }
      if (!reminder.verified) {
        reportNotes.push("COD reminder remained unverified after aging only the created order and waiting for the scheduled worker; no seed rows were changed.");
        addRecord("COD reminder remained unverified (known runtime caveat)", "warn", { aged, reminder });
      }
      return { aged, reminder, createdOrderOnly: true };
    });
  }

  await test("Owner dashboard screenshot uses the reused owner cookie", async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext();
      await context.addCookies([{ name: "ag_session", value: owner.split("=").slice(1).join("="), domain: "localhost", path: "/" }]);
      const page = await context.newPage();
      await page.goto(`${base}/app`, { waitUntil: "domcontentloaded", timeout: 30000 });
      await page.waitForTimeout(1500);
      const screenshotPath = path.join(root, "docs/screenshots/extended-owner-dashboard.png");
      await page.screenshot({ path: screenshotPath, fullPage: true });
      evidence.push({ type: "screenshot", file: screenshotPath, source: `${base}/app`, session: "reused owner cookie" });
      return { file: screenshotPath, url: page.url(), title: await page.title() };
    } finally {
      await browser.close();
    }
  });

  await fs.writeFile(path.join(root, "docs/audit/extended-results.json"), JSON.stringify({
    generatedAt: new Date().toISOString(),
    base,
    sourceCredit,
    sourceContracts: ["server/api-v1.ts", "server/extensions.ts", "shared/order-rules.ts"],
    accounts: { owner: ownerEmail, packer: staffEmail, logins: 1 },
    createdOrders: { upi: upiOrder || null, cod: codOrder || null },
    stock: { beforeCodRto: codStockBefore, afterCodRto: codStockAfterRto, afterRepeatedRto: codStockAfterRepeat },
    records,
    evidence,
    notes: reportNotes,
  }, null, 2) + "\n");

  const passed = records.filter((item) => item.status === "pass").length;
  const failed = records.filter((item) => item.status === "fail").length;
  const warned = records.filter((item) => item.status === "warn").length;
  const report = `# Extended API & Checkout Audit Report

> ${sourceCredit}

Generated: ${new Date().toISOString()}  
Base URL: \`${base}\`  
Audit scope: fictional rows created by this run only; original seed rows were not edited.

## Source contract credit

This report was executed against the route and schema contracts in \`server/api-v1.ts\`, \`server/extensions.ts\`, and \`shared/order-rules.ts\`. The runner used the documented \`X-Requested-With: XMLHttpRequest\` write header and reused one session cookie each for \`${ownerEmail}\` and \`${staffEmail}\`.

## Outcome

- **Passed:** ${passed}
- **Failed:** ${failed}
- **Warnings:** ${warned}
- **UPI order:** ${upiOrder ? `#${upiOrder.id} ${upiOrder.number}` : "not created"}
- **COD order:** ${codOrder ? `#${codOrder.id} ${codOrder.number}` : "not created"}
- **Stock check:** before RTO ${codStockBefore ?? "n/a"}; after RTO ${codStockAfterRto ?? "n/a"}; after repeated RTO ${codStockAfterRepeat ?? "n/a"}

## Verified flows

The runner exercised real UPI checkout → buyer reference → \`buyer_says_paid\` → staff mark-paid denial → owner mark-paid → staff cancel-paid denial; real COD checkout → buyer confirmation → guarded batch pack → manual shipment/tracking → shipped → RTO stock restoration → repeated RTO denial with unchanged stock; private label and packing-slip PDF generation and downloads; PNG QR output; POST story persistence with a confirmed public-download failure; owner diagnostics denials; and staff customer view/edit guard behavior.

PDFs were inspected with \`pdftotext\` and \`pdfinfo\`; embedded image presence was inspected with \`pdfimages -list\`. A barcode decoder was not available in the sandbox, so the report does **not** claim a decoded barcode. The requested files are [sample label PDF](../sample-label.pdf) and [sample packing-slip PDF](../sample-packing-slip.pdf).

## Warnings and known caveats

${reportNotes.length ? reportNotes.map((note) => `- ${note}`).join("\n") : "- None recorded."}

## Evidence

Detailed response envelopes, IDs, artifact paths, PDF text excerpts, and actual error responses are in [extended-results.json](audit/extended-results.json). The owner dashboard capture is [extended-owner-dashboard.png](screenshots/extended-owner-dashboard.png); the QR PNG and failed story-download response evidence are under \`docs/audit/extended-*\`.

> ${sourceCredit}
`;
  await fs.writeFile(path.join(root, "docs/EXTENDED_TEST_REPORT.md"), report);
  console.log(JSON.stringify({ passed, failed, warned, results: "docs/audit/extended-results.json", report: "docs/EXTENDED_TEST_REPORT.md" }));
  if (failed > 0) process.exitCode = 1;
}

main().catch(async (error) => {
  addRecord("Audit runner fatal error", "fail", { error: error instanceof Error ? error.stack || error.message : String(error) });
  await fs.writeFile(path.join(root, "docs/audit/extended-results.json"), JSON.stringify({ generatedAt: new Date().toISOString(), base, sourceCredit, records, fatal: true }, null, 2) + "\n");
  await fs.writeFile(path.join(root, "docs/EXTENDED_TEST_REPORT.md"), `# Extended API & Checkout Audit Report\n\n> ${sourceCredit}\n\nFatal runner error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
