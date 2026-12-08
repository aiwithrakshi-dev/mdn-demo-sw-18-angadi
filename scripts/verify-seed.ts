/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { getPool } from "../server/db";

const SHOPS = [
  { slug: "mysurusilk", orders: 200, customers: 110, products: 80, repeatCustomers: 35 },
  { slug: "chaicrumbs", orders: 100, customers: 80, products: 40, repeatCustomers: 20 },
  { slug: "hassanhandmade", orders: 100, customers: 70, products: 60, repeatCustomers: 15 },
] as const;
const STATUS_CYCLE = ["new", "confirmed", "packed", "shipped", "cancelled", "returned", "rto"] as const;
const SEED_ORDER_WHERE = "o.number BETWEEN 'AN-1001' AND 'AN-1400' AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade')";
const SEED_CUSTOMER_WHERE = "c.phone LIKE '+91 90000 0%' AND CHAR_LENGTH(c.phone)=15 AND org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade')";

async function main() {
  const pool = await getPool();
  if (!pool) throw new Error("Managed database is unavailable");
  const failures: string[] = [];
  const query = async (sql: string, params: unknown[] = []) => {
    const [rows] = await pool.query(sql, params);
    return rows as any[];
  };
  const expect = (condition: boolean, message: string) => {
    if (!condition) failures.push(message);
  };

  try {
    const versions = await query("SELECT version, applied_at FROM angadi_seed_versions ORDER BY version");
    const products = await query(`SELECT org.slug, COUNT(*) AS count FROM products p JOIN organizations org ON org.id=p.org_id WHERE (p.short_code REGEXP '^MYS-[0-9]{4}$' AND org.slug='mysurusilk') OR (p.short_code REGEXP '^CHA-[0-9]{4}$' AND org.slug='chaicrumbs') OR (p.short_code REGEXP '^HAS-[0-9]{4}$' AND org.slug='hassanhandmade') GROUP BY org.slug ORDER BY org.slug`);
    const orders = await query(`SELECT org.slug, COUNT(*) AS count, SUM(o.status='delivered') AS delivered FROM orders o JOIN organizations org ON org.id=o.org_id WHERE ${SEED_ORDER_WHERE} GROUP BY org.slug ORDER BY org.slug`);
    const statusRows = await query(`SELECT o.status, COUNT(*) AS count FROM orders o JOIN organizations org ON org.id=o.org_id WHERE ${SEED_ORDER_WHERE} GROUP BY o.status ORDER BY o.status`);
    const seedCustomers = await query(`SELECT org.slug, COUNT(*) AS count FROM customers c JOIN organizations org ON org.id=c.org_id WHERE ${SEED_CUSTOMER_WHERE} GROUP BY org.slug ORDER BY org.slug`);
    const totalKnownShopCustomers = await query("SELECT COUNT(*) AS count FROM customers c JOIN organizations org ON org.id=c.org_id WHERE org.slug IN ('mysurusilk','chaicrumbs','hassanhandmade')");
    const deliveredRepeat = await query(`SELECT COUNT(*) AS count FROM (SELECT c.id FROM customers c JOIN organizations org ON org.id=c.org_id JOIN orders o ON o.customer_id=c.id WHERE ${SEED_CUSTOMER_WHERE.replace("c.phone", "c.phone")} AND o.status='delivered' GROUP BY c.id HAVING COUNT(*) >= 2) repeats`);
    const seedDelivered = await query(`SELECT COUNT(*) AS count FROM orders o JOIN organizations org ON org.id=o.org_id WHERE ${SEED_ORDER_WHERE} AND o.status='delivered'`);
    const aggregateMismatches = await query(`SELECT COUNT(*) AS count FROM (SELECT c.id, c.orders_count, c.delivered_count, COUNT(o.id) AS actual_orders, COALESCE(SUM(o.status='delivered'),0) AS actual_delivered FROM customers c JOIN organizations org ON org.id=c.org_id LEFT JOIN orders o ON o.customer_id=c.id WHERE ${SEED_CUSTOMER_WHERE} GROUP BY c.id, c.orders_count, c.delivered_count HAVING c.orders_count <> COUNT(o.id) OR c.delivered_count <> COALESCE(SUM(o.status='delivered'),0)) mismatches`);
    const eventMismatches = await query(`SELECT COUNT(*) AS count FROM order_events e JOIN orders o ON o.id=e.order_id JOIN organizations org ON org.id=o.org_id WHERE ${SEED_ORDER_WHERE} AND e.note='Seeded demo history' AND e.to_status<>o.status`);
    const missingDeliveredShipments = await query(`SELECT COUNT(*) AS count FROM orders o JOIN organizations org ON org.id=o.org_id LEFT JOIN shipments s ON s.order_id=o.id WHERE ${SEED_ORDER_WHERE} AND o.status='delivered' AND s.id IS NULL`);

    const expectedProducts = Object.fromEntries(SHOPS.map((shop) => [shop.slug, shop.products]));
    const expectedOrders = Object.fromEntries(SHOPS.map((shop) => [shop.slug, shop.orders]));
    const expectedCustomers = Object.fromEntries(SHOPS.map((shop) => [shop.slug, shop.customers]));
    for (const row of products) expect(Number(row.count) === expectedProducts[row.slug], `${row.slug}: expected ${expectedProducts[row.slug]} original seed products, got ${row.count}`);
    for (const row of orders) expect(Number(row.count) === expectedOrders[row.slug], `${row.slug}: expected ${expectedOrders[row.slug]} seed orders, got ${row.count}`);
    for (const row of seedCustomers) expect(Number(row.count) === expectedCustomers[row.slug], `${row.slug}: expected ${expectedCustomers[row.slug]} original seed customers, got ${row.count}`);
    expect(products.reduce((sum, row) => sum + Number(row.count), 0) === 180, "expected exactly 180 original seed products");
    expect(orders.reduce((sum, row) => sum + Number(row.count), 0) === 400, "expected exactly 400 seed orders");
    expect(seedCustomers.reduce((sum, row) => sum + Number(row.count), 0) === 260, "expected exactly 260 original seed customers");
    expect(Number(seedDelivered[0]?.count) === 140, `expected exactly 140 delivered seed orders (70 repeat customers × 2), got ${seedDelivered[0]?.count}`);
    expect(Number(deliveredRepeat[0]?.count) === 70, `expected exactly 70 seed customers with two delivered orders, got ${deliveredRepeat[0]?.count}`);
    expect(Number(aggregateMismatches[0]?.count) === 0, `seed customer aggregate mismatches: ${aggregateMismatches[0]?.count}`);
    expect(Number(eventMismatches[0]?.count) === 0, `seed history event mismatches: ${eventMismatches[0]?.count}`);
    expect(Number(missingDeliveredShipments[0]?.count) === 0, `delivered seed orders without shipments: ${missingDeliveredShipments[0]?.count}`);

    const expectedStatuses: Record<string, number> = { new: 0, confirmed: 0, packed: 0, shipped: 0, delivered: 0, cancelled: 0, returned: 0, rto: 0 };
    for (const shop of SHOPS) {
      for (let localIndex = 0; localIndex < shop.orders; localIndex += 1) {
        if (localIndex < shop.repeatCustomers * 2) expectedStatuses.delivered += 1;
        else expectedStatuses[STATUS_CYCLE[(localIndex - shop.repeatCustomers * 2) % STATUS_CYCLE.length]] += 1;
      }
    }
    const actualStatuses = Object.fromEntries(statusRows.map((row) => [row.status, Number(row.count)]));
    for (const status of Object.keys(expectedStatuses)) expect(actualStatuses[status] === expectedStatuses[status], `${status}: expected ${expectedStatuses[status]}, got ${actualStatuses[status] ?? 0}`);

    const report = {
      ok: failures.length === 0,
      versions,
      originalSeedProducts: products,
      seedOrders: orders,
      seedStatuses: statusRows,
      originalSeedCustomers: seedCustomers,
      allCustomersInKnownShops: Number(totalKnownShopCustomers[0]?.count),
      deliveredSeedOrders: Number(seedDelivered[0]?.count),
      seedCustomersWithAtLeastTwoDeliveredOrders: Number(deliveredRepeat[0]?.count),
      aggregateMismatches: Number(aggregateMismatches[0]?.count),
      historyEventMismatches: Number(eventMismatches[0]?.count),
      missingDeliveredShipments: Number(missingDeliveredShipments[0]?.count),
      failures,
    };
    console.log(JSON.stringify(report, null, 2));
    if (failures.length) process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

await main();
