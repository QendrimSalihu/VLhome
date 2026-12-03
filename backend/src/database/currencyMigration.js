import { createDatabaseBackupNow } from "../utils/autoBackup.js";

/*
  One-time switch of the shop currency from EUR to MKD (Macedonian denar).

  Runs at startup only while app_settings.currency is not 'MKD'. Before writing, a consistent DB snapshot is
  taken; all changes happen in one transaction. Rate: 61.5 MKD per EUR (the fixed rate used for the BURDEM
  catalogue). Amounts are rounded to whole denars.

  - products: price, discount_price
  - delivery_zones: fee (+ currency_symbol 'MKD')
  - app_settings: free_shipping_threshold
  - orders / order_items: amounts converted so totals and reports are in one currency; the amounts customers
    actually paid in EUR are kept in total_eur / delivery_fee_eur / price_eur so no record is lost.

  A fresh, empty database is created directly in MKD and only gets the currency flag.
*/
export const EUR_TO_MKD = 61.5;

export async function migrateCurrencyToMkd(db, { freshDatabase }) {
  const current = await db.get("SELECT value FROM app_settings WHERE key = 'currency'");
  if (current?.value === "MKD") return;

  if (freshDatabase) {
    await db.run("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('currency', 'MKD')");
    return;
  }

  const backup = await createDatabaseBackupNow("para_kalimit_ne_MKD");
  const r = EUR_TO_MKD;
  await db.exec("BEGIN IMMEDIATE");
  try {
    await db.run(
      `UPDATE orders
       SET total_eur = total, delivery_fee_eur = delivery_fee,
           total = ROUND(total * ?), delivery_fee = ROUND(COALESCE(delivery_fee, 0) * ?)
       WHERE total_eur IS NULL`,
      [r, r]
    );
    await db.run(
      `UPDATE order_items
       SET price_eur = price, total_eur = total, price = ROUND(price * ?), total = ROUND(total * ?)
       WHERE price_eur IS NULL`,
      [r, r]
    );
    await db.run("UPDATE products SET price = ROUND(price * ?), discount_price = ROUND(COALESCE(discount_price, 0) * ?)", [r, r]);
    await db.run("UPDATE delivery_zones SET fee = ROUND(fee * ?), currency_symbol = 'MKD'", [r]);
    await db.run(
      "UPDATE app_settings SET value = CAST(CAST(ROUND(CAST(value AS REAL) * ?) AS INTEGER) AS TEXT) WHERE key = 'free_shipping_threshold'",
      [r]
    );
    for (const [key, value] of [["currency", "MKD"], ["currency_eur_rate", String(r)], ["currency_migrated_at", new Date().toISOString()]]) {
      await db.run("INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)", [key, value]);
    }
    await db.exec("COMMIT");
  } catch (error) {
    await db.exec("ROLLBACK").catch(() => {});
    throw error;
  }
  const check = await db.get(
    "SELECT (SELECT COUNT(*) FROM products) AS products, (SELECT COUNT(*) FROM orders) AS orders, (SELECT value FROM app_settings WHERE key = 'free_shipping_threshold') AS threshold"
  );
  console.log(`Currency switched to MKD at ${r}: ${check.products} products, ${check.orders} orders, free shipping from ${check.threshold} MKD. Backup: ${backup}`);
}
