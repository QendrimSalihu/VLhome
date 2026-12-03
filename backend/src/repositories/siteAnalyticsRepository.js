import { getDb } from "../database/connection.js";
import { phoneKeySql, skopjeSql } from "../utils/skopjeTime.js";

const PERIOD_DAYS = { "7d": 7, "30d": 30, "90d": 90, all: null };
const PERIOD_SQL = {
  "7d": "datetime('now', '-7 days')",
  "30d": "datetime('now', '-30 days')",
  "90d": "datetime('now', '-90 days')",
  all: null
};
const CANCELLED = "('E Anuluar', 'Cancelled')";
const LIVE_ORDER = `TRIM(COALESCE(o.status, '')) NOT IN ${CANCELLED}`;
const NET = "(COALESCE(o.total, 0) - COALESCE(o.delivery_fee, 0))";

// [from, to) as SQL expressions for the chosen period and the one before it
function windows(period) {
  const days = PERIOD_DAYS[period];
  if (!days) return { cur: ["'0000-01-01'", "datetime('now', '+1 day')"], prev: null, days: null };
  return {
    cur: [`datetime('now', '-${days} days')`, "datetime('now', '+1 day')"],
    prev: [`datetime('now', '-${days * 2} days')`, `datetime('now', '-${days} days')`],
    days
  };
}

// one key for all spellings of a city: lower case, ë->e, ç->c, without the Albanian article ending
function cityKey(name) {
  const k = String(name || "").toLowerCase().normalize("NFC").replace(/ë/g, "e").replace(/ç/g, "c")
    .replace(/[^a-zЀ-ӿ ]/g, "").trim();
  return k.length > 4 ? k.replace(/[aeiy]+$/, "") : k;
}

const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0);

export const siteAnalyticsRepository = {
  async record({ eventType, pagePath, visitorId }) {
    const db = await getDb();
    await db.run(
      "INSERT INTO site_analytics_events (event_type, page_path, visitor_id) VALUES (?, ?, ?)",
      [eventType, pagePath, visitorId]
    );
  },

  async recordShopEvent({ type, visitorId, productId, query, results, source, device, value }) {
    const db = await getDb();
    await db.run(
      `INSERT INTO shop_events (type, visitor_id, product_id, query, results, source, device, value)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [type, visitorId || "", productId ?? null, query ?? null, results ?? null, source ?? null, device ?? null, value ?? null]
    );
  },

  async summary(period) {
    const db = await getDb();
    const cutoff = PERIOD_SQL[period];
    const where = cutoff ? `WHERE created_at >= ${cutoff}` : "";
    const totals = await db.get(`
      SELECT
        COUNT(CASE WHEN event_type = 'page_view' THEN 1 END) AS page_views,
        COUNT(DISTINCT CASE WHEN event_type = 'page_view' AND visitor_id <> '' THEN visitor_id END) AS unique_visitors,
        COUNT(CASE WHEN event_type = 'page_view' AND page_path = '/contact.html' THEN 1 END) AS contact_views,
        COUNT(CASE WHEN event_type = 'instagram_click' AND page_path = '/contact.html' THEN 1 END) AS instagram_clicks,
        COUNT(CASE WHEN event_type = 'banner_view' THEN 1 END) AS banner_views,
        COUNT(CASE WHEN event_type = 'banner_click' THEN 1 END) AS banner_clicks
      FROM site_analytics_events ${where}
    `);
    const pages = await db.all(`
      SELECT page_path, COUNT(*) AS views
      FROM site_analytics_events ${where ? `${where} AND` : "WHERE"} event_type = 'page_view'
      GROUP BY page_path
      ORDER BY views DESC, page_path ASC
      LIMIT 10
    `);
    return { period, totals, pages };
  },

  /** Everything the admin "Statistikat" page shows, for one period, on the Skopje clock. */
  async insights(period) {
    const db = await getDb();
    const w = windows(period);
    const [from, to] = w.cur;
    const inCur = (col) => `${col} >= ${from} AND ${col} < ${to}`;
    const LOCAL_O = skopjeSql("o.created_at");
    const LOCAL_E = skopjeSql("created_at");
    const PHONE = phoneKeySql("c.phone");

    // ---- traffic
    const traffic = await db.get(`
      SELECT COUNT(*) AS page_views,
             COUNT(DISTINCT CASE WHEN visitor_id <> '' THEN visitor_id END) AS visitors
      FROM site_analytics_events WHERE event_type = 'page_view' AND ${inCur("created_at")}`);
    const trafficPrev = w.prev ? await db.get(`
      SELECT COUNT(DISTINCT CASE WHEN visitor_id <> '' THEN visitor_id END) AS visitors
      FROM site_analytics_events WHERE event_type = 'page_view' AND created_at >= ${w.prev[0]} AND created_at < ${w.prev[1]}`) : null;

    // ---- sales (orders are the truth: they exist since the shop opened)
    const salesSql = (a, b) => `
      SELECT COUNT(*) AS orders,
             COALESCE(SUM(${NET}), 0) AS revenue,
             COUNT(DISTINCT ${PHONE}) AS customers
      FROM orders o JOIN customers c ON c.id = o.customer_id
      WHERE ${LIVE_ORDER} AND o.created_at >= ${a} AND o.created_at < ${b}`;
    const sales = await db.get(salesSql(from, to));
    const salesPrev = w.prev ? await db.get(salesSql(w.prev[0], w.prev[1])) : null;
    const cancelled = await db.get(`SELECT COUNT(*) AS n FROM orders o WHERE TRIM(COALESCE(o.status, '')) IN ${CANCELLED} AND ${inCur("o.created_at")}`);

    // returning customers: ordered in this period AND had an earlier order (same phone number)
    const returning = await db.get(`
      WITH cur AS (
        SELECT DISTINCT ${PHONE} AS k FROM orders o JOIN customers c ON c.id = o.customer_id
        WHERE ${LIVE_ORDER} AND ${inCur("o.created_at")}
      ),
      first_order AS (
        SELECT ${PHONE} AS k, MIN(o.created_at) AS first_at FROM orders o JOIN customers c ON c.id = o.customer_id
        WHERE ${LIVE_ORDER} GROUP BY 1
      )
      SELECT COUNT(*) AS customers,
             SUM(CASE WHEN f.first_at < ${from} THEN 1 ELSE 0 END) AS returning_n
      FROM cur JOIN first_order f ON f.k = cur.k`);
    const repeatAllTime = await db.get(`
      SELECT COUNT(*) AS customers, SUM(CASE WHEN n > 1 THEN 1 ELSE 0 END) AS repeaters
      FROM (SELECT ${PHONE} AS k, COUNT(*) AS n FROM orders o JOIN customers c ON c.id = o.customer_id WHERE ${LIVE_ORDER} GROUP BY 1)`);

    // ---- day by day (Skopje dates)
    const dailyVisits = await db.all(`
      SELECT date(${LOCAL_E}) AS d, COUNT(*) AS views,
             COUNT(DISTINCT CASE WHEN visitor_id <> '' THEN visitor_id END) AS visitors
      FROM site_analytics_events WHERE event_type = 'page_view' AND ${inCur("created_at")}
      GROUP BY 1 ORDER BY 1`);
    const dailyOrders = await db.all(`
      SELECT date(${LOCAL_O}) AS d, COUNT(*) AS orders, COALESCE(SUM(${NET}), 0) AS revenue
      FROM orders o WHERE ${LIVE_ORDER} AND ${inCur("o.created_at")}
      GROUP BY 1 ORDER BY 1`);

    // ---- when customers order (Skopje clock)
    const byHour = await db.all(`
      SELECT CAST(strftime('%H', ${LOCAL_O}) AS INTEGER) AS h, COUNT(*) AS orders
      FROM orders o WHERE ${LIVE_ORDER} AND ${inCur("o.created_at")} GROUP BY 1`);
    const byWeekday = await db.all(`
      SELECT CAST(strftime('%w', ${LOCAL_O}) AS INTEGER) AS wd, COUNT(*) AS orders, COALESCE(SUM(${NET}), 0) AS revenue
      FROM orders o WHERE ${LIVE_ORDER} AND ${inCur("o.created_at")} GROUP BY 1`);

    // ---- where customers are
    const cityRows = await db.all(`
      SELECT TRIM(c.city) AS city, COUNT(*) AS orders, COALESCE(SUM(${NET}), 0) AS revenue
      FROM orders o JOIN customers c ON c.id = o.customer_id
      WHERE ${LIVE_ORDER} AND ${inCur("o.created_at")} AND TRIM(COALESCE(c.city, '')) <> ''
      GROUP BY TRIM(c.city)`);
    const cityGroups = new Map();
    for (const r of cityRows) {
      const key = cityKey(r.city);
      const g = cityGroups.get(key) || { names: new Map(), orders: 0, revenue: 0 };
      g.names.set(r.city, (g.names.get(r.city) || 0) + r.orders);
      g.orders += r.orders;
      g.revenue += r.revenue;
      cityGroups.set(key, g);
    }
    const cities = [...cityGroups.values()]
      .map((g) => ({ city: [...g.names.entries()].sort((a, b) => b[1] - a[1])[0][0], orders: g.orders, revenue: Math.round(g.revenue) }))
      .sort((a, b) => b.orders - a.orders || b.revenue - a.revenue)
      .slice(0, 12);

    // ---- products: demand (views, cart) next to sales
    const productRows = await db.all(`
      WITH v AS (SELECT product_id, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS viewers
                 FROM shop_events WHERE type = 'product_view' AND ${inCur("created_at")} GROUP BY 1),
           k AS (SELECT product_id, COUNT(*) AS carts FROM shop_events WHERE type = 'add_to_cart' AND ${inCur("created_at")} GROUP BY 1),
           s AS (SELECT oi.product_id, SUM(oi.quantity) AS sold, SUM(oi.total) AS revenue, COUNT(DISTINCT oi.order_id) AS orders
                 FROM order_items oi JOIN orders o ON o.id = oi.order_id
                 WHERE ${LIVE_ORDER} AND ${inCur("o.created_at")} GROUP BY 1)
      SELECT p.id, p.title, p.title_mk, p.image_path, p.price, p.discount_price, p.stock_qty, p.is_active,
             p.category_id, cat.name AS category, cat.name_mk AS category_mk,
             COALESCE(v.views, 0) AS views, COALESCE(v.viewers, 0) AS viewers, COALESCE(k.carts, 0) AS carts,
             COALESCE(s.sold, 0) AS sold, COALESCE(s.revenue, 0) AS revenue, COALESCE(s.orders, 0) AS orders
      FROM products p
      LEFT JOIN categories cat ON cat.id = p.category_id
      LEFT JOIN v ON v.product_id = p.id
      LEFT JOIN k ON k.product_id = p.id
      LEFT JOIN s ON s.product_id = p.id
      WHERE v.views > 0 OR k.carts > 0 OR s.sold > 0`);
    const slim = (p) => ({
      id: p.id, title: p.title_mk || p.title, image_path: p.image_path, price: p.price,
      discount_price: p.discount_price, stock_qty: p.stock_qty, is_active: p.is_active,
      category: p.category_mk || p.category || "", views: p.views, viewers: p.viewers, carts: p.carts,
      sold: p.sold, revenue: p.revenue, orders: p.orders,
      view_to_order: pct(p.orders, p.viewers || p.views)
    });
    const top = (list, key, n = 12) => [...list].sort((a, b) => b[key] - a[key] || b.views - a.views).slice(0, n).map(slim);
    const products = {
      most_viewed: top(productRows.filter((p) => p.views > 0), "views"),
      best_sellers: top(productRows.filter((p) => p.sold > 0), "sold"),
      viewed_not_bought: top(productRows.filter((p) => p.views >= 3 && p.sold === 0), "views"),
      wanted_out_of_stock: top(productRows.filter((p) => Number(p.stock_qty) <= 0 && (p.views > 0 || p.carts > 0)), "views")
    };

    // ---- categories
    const catMap = new Map();
    for (const p of productRows) {
      const key = p.category_id || 0;
      const c = catMap.get(key) || { category: p.category_mk || p.category || "Pa kategori", views: 0, carts: 0, sold: 0, revenue: 0 };
      c.views += p.views; c.carts += p.carts; c.sold += p.sold; c.revenue += p.revenue;
      catMap.set(key, c);
    }
    const categories = [...catMap.values()].sort((a, b) => b.revenue - a.revenue || b.views - a.views).slice(0, 15);

    // ---- searches
    const searches = await db.all(`
      SELECT query, COUNT(*) AS times, COUNT(DISTINCT visitor_id) AS people, MAX(COALESCE(results, 0)) AS results
      FROM shop_events WHERE type = 'search' AND ${inCur("created_at")}
      GROUP BY query ORDER BY times DESC, people DESC LIMIT 25`);
    const searchesNoResult = await db.all(`
      SELECT query, COUNT(*) AS times, COUNT(DISTINCT visitor_id) AS people
      FROM shop_events WHERE type = 'search' AND COALESCE(results, 0) = 0 AND ${inCur("created_at")}
      GROUP BY query ORDER BY times DESC, people DESC LIMIT 25`);
    const searchTotals = await db.get(`
      SELECT COUNT(*) AS searches, SUM(CASE WHEN COALESCE(results, 0) = 0 THEN 1 ELSE 0 END) AS no_result
      FROM shop_events WHERE type = 'search' AND ${inCur("created_at")}`);

    // ---- sources and devices (visits = arrivals; purchases carry the source of their visit)
    const sources = await db.all(`
      SELECT COALESCE(source, 'direct') AS source,
             SUM(CASE WHEN type = 'visit' THEN 1 ELSE 0 END) AS visits,
             SUM(CASE WHEN type = 'purchase' THEN 1 ELSE 0 END) AS orders,
             SUM(CASE WHEN type = 'purchase' THEN COALESCE(value, 0) ELSE 0 END) AS revenue
      FROM shop_events WHERE type IN ('visit', 'purchase') AND ${inCur("created_at")}
      GROUP BY 1 ORDER BY visits DESC`);
    const devices = await db.all(`
      SELECT COALESCE(device, 'desktop') AS device,
             SUM(CASE WHEN type = 'visit' THEN 1 ELSE 0 END) AS visits,
             SUM(CASE WHEN type = 'purchase' THEN 1 ELSE 0 END) AS orders
      FROM shop_events WHERE type IN ('visit', 'purchase') AND ${inCur("created_at")}
      GROUP BY 1 ORDER BY visits DESC`);

    // ---- path to an order: distinct visitors at each step
    const step = async (sql) => Number((await db.get(sql))?.n || 0);
    const funnel = {
      visitors: Number(traffic?.visitors || 0),
      viewed_product: await step(`SELECT COUNT(DISTINCT visitor_id) AS n FROM site_analytics_events
        WHERE event_type = 'page_view' AND page_path = '/product.html' AND visitor_id <> '' AND ${inCur("created_at")}`),
      added_to_cart: await step(`SELECT COUNT(DISTINCT visitor_id) AS n FROM shop_events
        WHERE type = 'add_to_cart' AND visitor_id <> '' AND ${inCur("created_at")}`),
      reached_checkout: await step(`SELECT COUNT(DISTINCT visitor_id) AS n FROM site_analytics_events
        WHERE event_type = 'page_view' AND page_path = '/checkout.html' AND visitor_id <> '' AND ${inCur("created_at")}`),
      ordered: Number(sales?.orders || 0)
    };

    // when the newer measurements started (they only exist from that day on)
    const tracking = await db.get(`
      SELECT (SELECT MIN(created_at) FROM shop_events) AS shop_events_since,
             (SELECT MIN(created_at) FROM site_analytics_events) AS visits_since`);

    const orders = Number(sales?.orders || 0);
    const revenue = Math.round(Number(sales?.revenue || 0));
    const visitors = Number(traffic?.visitors || 0);
    const since = tracking?.visits_since;
    const trackedOrders = since ? Number((await db.get(`
      SELECT COUNT(*) AS n FROM orders o WHERE ${LIVE_ORDER} AND ${inCur("o.created_at")} AND o.created_at >= ?`, [since]))?.n || 0) : 0;
    const prevConversion = w.prev && Number(trafficPrev?.visitors || 0) > 0 && since ? pct(Number((await db.get(`
      SELECT COUNT(*) AS n FROM orders o WHERE ${LIVE_ORDER} AND o.created_at >= ${w.prev[0]} AND o.created_at < ${w.prev[1]} AND o.created_at >= ?`, [since]))?.n || 0), Number(trafficPrev.visitors)) : null;
    return {
      period,
      days: w.days,
      kpis: {
        visitors,
        page_views: Number(traffic?.page_views || 0),
        orders,
        revenue,
        average_order: orders ? Math.round(revenue / orders) : 0,
        conversion: visitors ? pct(trackedOrders, visitors) : null,
        customers: Number(sales?.customers || 0),
        returning_customers: Number(returning?.returning_n || 0),
        returning_share: pct(Number(returning?.returning_n || 0), Number(returning?.customers || 0)),
        cancelled: Number(cancelled?.n || 0),
        all_time_customers: Number(repeatAllTime?.customers || 0),
        all_time_repeaters: Number(repeatAllTime?.repeaters || 0)
      },
      previous: w.prev ? {
        visitors: Number(trafficPrev?.visitors || 0),
        orders: Number(salesPrev?.orders || 0),
        revenue: Math.round(Number(salesPrev?.revenue || 0)),
        average_order: Number(salesPrev?.orders || 0) ? Math.round(Number(salesPrev.revenue) / Number(salesPrev.orders)) : 0,
        conversion: prevConversion,
        // visits were already being counted for the whole previous period (else no visitor comparison)
        visits_complete: Boolean(since) && String(since) <= String((await db.get(`SELECT ${w.prev[0]} AS t`))?.t || "")
      } : null,
      daily: { visits: dailyVisits, orders: dailyOrders },
      by_hour: byHour,
      by_weekday: byWeekday,
      cities,
      products,
      categories,
      searches: { top: searches, no_result: searchesNoResult, totals: searchTotals },
      sources,
      devices,
      funnel,
      tracking
    };
  }
};
