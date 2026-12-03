import { getDb } from "../database/connection.js";
import { badRequest, HttpError } from "../utils/httpError.js";

/*
  Discounts (admin "Zbritjet"): a discount is products.discount_price (whole denars, below price).
  products.discount_ends_at  – optional last day (YYYY-MM-DD, Skopje time); the day after, the discount is removed.
  products.promo_featured    – 1 = shown in the discounts pop-up on the shop.
  The pop-up texts and options live in app_settings (promo_popup_*).
*/

export const PROMO_POPUP_DEFAULTS = {
  promo_popup_enabled: "0",
  promo_popup_title_mk: "Специјални попусти",
  promo_popup_title_sq: "Oferta speciale",
  promo_popup_title_en: "Special offers",
  promo_popup_text_mk: "Избрани производи по намалени цени – само за ограничено време.",
  promo_popup_text_sq: "Produkte të zgjedhura me çmime të ulura – vetëm për një kohë të kufizuar.",
  promo_popup_text_en: "Selected products at reduced prices – for a limited time only.",
  promo_popup_frequency: "session",
  promo_popup_delay: "6",
  promo_popup_version: "1"
};
const PROMO_KEYS = Object.keys(PROMO_POPUP_DEFAULTS);

const LIST_FIELDS = `
  p.id, p.title, p.title_mk, p.title_en, p.price, p.discount_price, p.discount_ends_at, p.promo_featured,
  p.image_path, p.stock_qty, COALESCE(p.is_active, 1) AS is_active, p.source_sku, p.category_id,
  c.name AS category_name, c.name_mk AS category_name_mk, c.name_en AS category_name_en`;

/** Today's date in Skopje (YYYY-MM-DD): discounts end at the end of their last day, local time. */
export function skopjeToday(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Skopje", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function shape(row) {
  if (!row) return row;
  const price = Number(row.price || 0);
  const discount = Number(row.discount_price || 0);
  const active = discount > 0 && discount < price;
  return {
    ...row,
    price,
    discount_price: active ? discount : 0,
    percent: active ? Math.round((1 - discount / price) * 100) : 0,
    promo_featured: Number(row.promo_featured || 0),
    discount_ends_at: row.discount_ends_at || null
  };
}

export const discountRepository = {
  /** Products that currently have a discount, newest change first. */
  async listActive() {
    const db = await getDb();
    const rows = await db.all(
      `SELECT ${LIST_FIELDS} FROM products p JOIN categories c ON c.id = p.category_id
       WHERE COALESCE(p.discount_price, 0) > 0 AND p.discount_price < p.price
       ORDER BY p.promo_featured DESC, COALESCE(p.discount_ends_at, '9999-12-31') ASC, p.updated_at DESC`
    );
    return rows.map(shape);
  },

  /**
   * Admin search over every product (also hidden ones): name in any language, article number or id,
   * optionally inside one category. With a category and no text it lists the whole category.
   */
  async search(q, { categoryId = 0, limit = 60 } = {}) {
    const db = await getDb();
    const term = String(q || "").trim();
    const cat = Number(categoryId) || 0;
    if (!term && !cat) return [];
    const where = [];
    const params = [];
    if (term) {
      const like = `%${term}%`;
      where.push("(p.id = ? OR p.title LIKE ? OR p.title_mk LIKE ? OR p.title_en LIKE ? OR p.source_sku LIKE ? OR c.name LIKE ?)");
      params.push(/^d+$/.test(term) ? Number(term) : -1, like, like, like, like, like);
    }
    if (cat) {
      where.push("p.category_id = ?");
      params.push(cat);
    }
    const rows = await db.all(
      `SELECT ${LIST_FIELDS} FROM products p JOIN categories c ON c.id = p.category_id
       WHERE ${where.join(" AND ")}
       ORDER BY COALESCE(p.is_active, 1) DESC, (p.title LIKE ?) DESC, p.title COLLATE NOCASE ASC
       LIMIT ?`,
      [...params, `${term}%`, Math.min(500, Math.max(1, Number(limit) || 60))]
    );
    return rows.map(shape);
  },

  /**
   * Many products at once. action: "discount" (percent of each product's own price), "clear",
   * "feature" / "unfeature" (pop-up). Runs in one transaction; returns how many products changed.
   */
  async bulk(ids, { action, percent, ends_at, featured }) {
    const db = await getDb();
    const list = [...new Set((ids || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 2000);
    if (!list.length) throw badRequest("Zgjedh të paktën një artikull.");
    if (action === "discount") {
      const pct = Number(percent);
      if (!Number.isFinite(pct) || pct < 1 || pct > 90) throw badRequest("Përqindja duhet të jetë 1–90%.");
      if (ends_at && ends_at < skopjeToday()) throw badRequest("Data e mbarimit nuk mund të jetë në të kaluarën.");
    }
    let changed = 0;
    let skipped = 0;
    await db.exec("BEGIN IMMEDIATE");
    try {
      for (let i = 0; i < list.length; i += 400) {
        const chunk = list.slice(i, i + 400);
        const marks = chunk.map(() => "?").join(",");
        let r;
        if (action === "discount") {
          r = await db.run(
            `UPDATE products
             SET discount_price = MAX(1, CAST(ROUND(price * (100 - ?) / 100.0) AS INTEGER)), discount_ends_at = ?, promo_featured = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id IN (${marks}) AND price >= 2`,
            [Number(percent), ends_at || null, featured ? 1 : 0, ...chunk]
          );
        } else if (action === "clear") {
          r = await db.run(
            `UPDATE products SET discount_price = 0, discount_ends_at = NULL, promo_featured = 0, updated_at = CURRENT_TIMESTAMP WHERE id IN (${marks})`,
            chunk
          );
        } else if (action === "feature" || action === "unfeature") {
          // only discounted products can be in the pop-up
          r = await db.run(
            `UPDATE products SET promo_featured = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id IN (${marks}) AND (? = 0 OR (COALESCE(discount_price, 0) > 0 AND discount_price < price))`,
            [action === "feature" ? 1 : 0, ...chunk, action === "feature" ? 1 : 0]
          );
        } else {
          throw badRequest("Veprim i panjohur.");
        }
        changed += r.changes || 0;
      }
      skipped = list.length - changed;
      await db.exec("COMMIT");
    } catch (error) {
      await db.exec("ROLLBACK").catch(() => {});
      throw error;
    }
    return { updated: changed, skipped };
  },

  async setDiscount(productId, { discount_price, ends_at, featured }) {
    const db = await getDb();
    const product = await db.get("SELECT id, price FROM products WHERE id = ?", [productId]);
    if (!product) throw new HttpError(404, "Produkti nuk u gjet.");
    const price = Number(product.price || 0);
    const value = Math.round(Number(discount_price));
    if (!Number.isFinite(value) || value <= 0 || value >= price) {
      throw badRequest(`Çmimi me zbritje duhet të jetë mes 1 dhe ${Math.max(1, Math.round(price) - 1)} den.`);
    }
    if (ends_at && ends_at < skopjeToday()) throw badRequest("Data e mbarimit nuk mund të jetë në të kaluarën.");
    await db.run(
      `UPDATE products SET discount_price = ?, discount_ends_at = ?, promo_featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [value, ends_at || null, featured ? 1 : 0, productId]
    );
    return shape(await db.get(`SELECT ${LIST_FIELDS} FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`, [productId]));
  },

  async setFeatured(productId, featured) {
    const db = await getDb();
    const r = await db.run("UPDATE products SET promo_featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [featured ? 1 : 0, productId]);
    if (!r.changes) throw new HttpError(404, "Produkti nuk u gjet.");
    return { id: productId, promo_featured: featured ? 1 : 0 };
  },

  async clearDiscount(productId) {
    const db = await getDb();
    const r = await db.run(
      "UPDATE products SET discount_price = 0, discount_ends_at = NULL, promo_featured = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [productId]
    );
    if (!r.changes) throw new HttpError(404, "Produkti nuk u gjet.");
    return { id: productId, cleared: true };
  },

  /** Removes discounts whose last day has passed. Returns the number of products changed. */
  async expire() {
    const db = await getDb();
    const r = await db.run(
      `UPDATE products SET discount_price = 0, discount_ends_at = NULL, promo_featured = 0, updated_at = CURRENT_TIMESTAMP
       WHERE discount_ends_at IS NOT NULL AND discount_ends_at <> '' AND discount_ends_at < ?`,
      [skopjeToday()]
    );
    return r.changes || 0;
  },

  async getPopupSettings() {
    const db = await getDb();
    const rows = await db.all(`SELECT key, value FROM app_settings WHERE key IN (${PROMO_KEYS.map(() => "?").join(",")})`, PROMO_KEYS);
    const out = { ...PROMO_POPUP_DEFAULTS };
    for (const row of rows) out[row.key] = row.value;
    if (out.promo_popup_frequency !== "day") out.promo_popup_frequency = "session"; // "always" is retired: once per visit
    return out;
  },

  async savePopupSettings(values) {
    const db = await getDb();
    const current = await this.getPopupSettings();
    const next = { ...current, ...values, promo_popup_version: String(Number(current.promo_popup_version || 1) + 1) };
    for (const key of PROMO_KEYS) {
      await db.run(
        "INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [key, String(next[key] ?? "")]
      );
    }
    return next;
  },

  /** Public: pop-up settings + the featured discounted products that can be bought. */
  async publicPromotions() {
    const db = await getDb();
    const popup = await this.getPopupSettings();
    const rows = await db.all(
      `SELECT ${LIST_FIELDS} FROM products p JOIN categories c ON c.id = p.category_id
       WHERE p.promo_featured = 1 AND COALESCE(p.is_active, 1) = 1 AND COALESCE(p.stock_qty, 0) > 0
         AND COALESCE(p.discount_price, 0) > 0 AND p.discount_price < p.price
       ORDER BY (1.0 - p.discount_price / p.price) DESC, p.updated_at DESC
       LIMIT 12`
    );
    const items = rows.map(shape).map(({ source_sku, category_id, is_active, ...rest }) => rest);
    return { popup, items };
  }
};
