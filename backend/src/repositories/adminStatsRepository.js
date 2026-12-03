import { getDb } from "../database/connection.js";

/*
  Admin dashboard numbers. Orders store created_at in UTC; "today" and the daily chart use Skopje time.
  Cancelled orders are left out of revenue. Revenue = product totals without delivery.
*/
const SKOPJE = "+1 hour"; // CET; the one-hour summer shift is not worth the complexity for a daily chart

export const adminStatsRepository = {
  async dashboard() {
    const db = await getDb();
    const one = (sql, p = []) => db.get(sql, p);
    const all = (sql, p = []) => db.all(sql, p);
    const notCancelled = "status <> 'E Anuluar'";
    const revenue = "COALESCE(total, 0) - COALESCE(delivery_fee, 0)";

    const [today, last30, prev30, allTime, byStatus, needsAction, daily, top, lowStock, catalog, recent] = await Promise.all([
      one(`SELECT COUNT(*) n, COALESCE(SUM(${revenue}), 0) r FROM orders WHERE ${notCancelled} AND date(created_at, '${SKOPJE}') = date('now', '${SKOPJE}')`),
      one(`SELECT COUNT(*) n, COALESCE(SUM(${revenue}), 0) r FROM orders WHERE ${notCancelled} AND created_at >= datetime('now', '-30 days')`),
      one(`SELECT COUNT(*) n, COALESCE(SUM(${revenue}), 0) r FROM orders WHERE ${notCancelled} AND created_at >= datetime('now', '-60 days') AND created_at < datetime('now', '-30 days')`),
      one(`SELECT COUNT(*) n, COALESCE(SUM(${revenue}), 0) r FROM orders WHERE ${notCancelled}`),
      all(`SELECT status, COUNT(*) n FROM orders GROUP BY status`),
      all(`SELECT o.id, o.order_number, c.full_name, o.status, o.created_at FROM orders o LEFT JOIN customers c ON c.id = o.customer_id
           WHERE (o.status = 'Porosia e Pranuar' AND o.created_at < datetime('now', '-2 days'))
              OR (o.status = 'Ne Transport' AND o.created_at < datetime('now', '-10 days'))
           ORDER BY o.created_at ASC LIMIT 200`),
      all(`SELECT date(created_at, '${SKOPJE}') d, COUNT(*) n, COALESCE(SUM(${revenue}), 0) r FROM orders
           WHERE ${notCancelled} AND created_at >= datetime('now', '-30 days') GROUP BY d ORDER BY d`),
      all(`SELECT oi.product_id id, MAX(p.title) title, MAX(p.image_path) image_path, SUM(oi.quantity) qty, SUM(oi.total) r
           FROM order_items oi JOIN orders o ON o.id = oi.order_id LEFT JOIN products p ON p.id = oi.product_id
           WHERE o.${notCancelled} AND o.created_at >= datetime('now', '-90 days')
           GROUP BY oi.product_id ORDER BY qty DESC LIMIT 8`),
      all(`SELECT id, title, stock_qty FROM products WHERE COALESCE(is_active, 1) = 1 AND stock_qty <= 0 ORDER BY title LIMIT 100`),
      one(`SELECT
             SUM(CASE WHEN COALESCE(is_active, 1) = 1 THEN 1 ELSE 0 END) active,
             SUM(CASE WHEN COALESCE(is_active, 1) = 0 THEN 1 ELSE 0 END) hidden,
             SUM(CASE WHEN COALESCE(is_active, 1) = 1 AND COALESCE(discount_price, 0) > 0 AND discount_price < price THEN 1 ELSE 0 END) discounted,
             SUM(CASE WHEN COALESCE(is_active, 1) = 1 AND (COALESCE(title_mk, '') = '' OR COALESCE(title_en, '') = '') THEN 1 ELSE 0 END) missing_translations
           FROM products`),
      all(`SELECT o.id, o.order_number, c.full_name, o.total, o.status, o.created_at FROM orders o LEFT JOIN customers c ON c.id = o.customer_id ORDER BY o.id DESC LIMIT 6`)
    ]);

    return {
      today,
      last30,
      prev30,
      all_time: allTime,
      average_order_30: last30.n ? Math.round(last30.r / last30.n) : 0,
      by_status: byStatus,
      needs_action: needsAction,
      daily,
      top_products: top,
      out_of_stock: lowStock,
      catalog,
      recent_orders: recent
    };
  }
};
