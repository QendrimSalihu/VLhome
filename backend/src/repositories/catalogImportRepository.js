import { getDb } from "../database/connection.js";

/*
  Supplier-catalogue import. Products are matched on (source, source_sku), so running the same
  import twice changes nothing, and products that did not come from that source are never touched.

  Fields owned by the catalogue (overwritten on re-import): category, titles, descriptions, price,
  stock, and the pictures when their signature changed.
  Fields owned by the shop admin (set only when the product is first created, then left alone):
  discount, rating, best-seller / new flags, sold and like counters, active flag.
  An article the supplier marks inactive is deactivated (never deleted: orders may reference it).
*/

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

const sameJson = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
const sameNum = (a, b) => Math.abs(Number(a) - Number(b)) < 0.005;

function parseGallery(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const catalogImportRepository = {
  async state(source) {
    const db = await getDb();
    const rows = await db.all(
      `SELECT p.id, p.source_sku, p.source_image_sig, p.image_path, p.gallery_paths, p.title, p.title_mk, p.title_en,
              p.price, p.stock_qty, p.is_active, p.rating_value, c.name AS category_name
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE p.source = ? AND p.source_sku IS NOT NULL
       ORDER BY p.source_sku`,
      [source]
    );
    return rows.map((r) => ({ ...r, gallery_paths: parseGallery(r.gallery_paths) }));
  },

  /** Runs the whole batch in one transaction; dryRun rolls it back and only reports what would change. */
  async apply({ source, categories, products, dryRun }) {
    const db = await getDb();
    const report = { categories: { created: [], updated: [] }, products: { created: [], updated: [], unchanged: [], deactivated: [] } };

    await db.exec("BEGIN IMMEDIATE");
    try {
      // 1. Categories: matched by (Albanian) name; an existing one only gets its Macedonian name filled in.
      const categoryIds = new Map();
      for (const cat of categories) {
        const existing = await db.get("SELECT id, name_mk, name_en FROM categories WHERE name = ?", [cat.name]);
        if (existing) {
          const fillMk = cat.name_mk && !String(existing.name_mk || "").trim();
          const fillEn = cat.name_en && !String(existing.name_en || "").trim();
          if (fillMk || fillEn) {
            await db.run(
              "UPDATE categories SET name_mk = ?, name_en = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
              [fillMk ? cat.name_mk : existing.name_mk || "", fillEn ? cat.name_en : existing.name_en || "", existing.id]
            );
            report.categories.updated.push(cat.name);
          }
          categoryIds.set(cat.name, existing.id);
        } else {
          const maxSort = await db.get("SELECT COALESCE(MAX(sort_order), 0) AS n FROM categories");
          const result = await db.run(
            `INSERT INTO categories (name, name_mk, name_en, description, image_path, slug, sort_order, updated_at)
             VALUES (?, ?, ?, '', '', ?, ?, CURRENT_TIMESTAMP)`,
            [cat.name, cat.name_mk || "", cat.name_en || "", slugify(cat.name), Number(maxSort.n) + 1]
          );
          categoryIds.set(cat.name, result.lastID);
          report.categories.created.push(cat.name);
        }
      }
      const categoryIdFor = async (name) => {
        if (categoryIds.has(name)) return categoryIds.get(name);
        const row = await db.get("SELECT id FROM categories WHERE name = ?", [name]);
        if (!row) throw new Error(`Unknown category "${name}" (send it in "categories").`);
        categoryIds.set(name, row.id);
        return row.id;
      };

      // 2. Products: upsert on (source, source_sku).
      for (const p of products) {
        const categoryId = await categoryIdFor(p.category);
        const current = await db.get("SELECT * FROM products WHERE source = ? AND source_sku = ?", [source, p.sku]);
        const hasImages = p.image_path !== undefined;

        if (!current) {
          const result = await db.run(
            `INSERT INTO products (category_id, title, title_mk, title_en, price, discount_price, rating_value, description, description_mk,
                                   description_en, image_path, gallery_paths, is_new_arrival, is_best_seller, sold_count, stock_qty, set_persons,
                                   is_active, source, source_sku, source_image_sig, updated_at)
             VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, NULL, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
            [
              categoryId, p.title, p.title_mk, p.title_en, p.price, p.rating_value, p.description, p.description_mk, p.description_en,
              hasImages ? p.image_path : "", JSON.stringify(hasImages ? p.gallery_paths : []),
              p.is_new_arrival, p.stock_qty, p.is_active, source, p.sku, hasImages ? p.image_sig : null
            ]
          );
          report.products.created.push({ sku: p.sku, id: result.lastID });
          continue;
        }

        const next = {
          category_id: categoryId,
          title: p.title,
          title_mk: p.title_mk,
          title_en: p.title_en,
          description: p.description,
          description_mk: p.description_mk,
          description_en: p.description_en,
          price: p.price,
          stock_qty: p.stock_qty,
          image_path: hasImages ? p.image_path : current.image_path,
          gallery_paths: hasImages ? p.gallery_paths : parseGallery(current.gallery_paths),
          source_image_sig: hasImages ? p.image_sig : current.source_image_sig,
          is_active: p.is_active ? Number(current.is_active) : 0
        };
        const changed = Object.keys(next).filter((key) => {
          if (key === "gallery_paths") return !sameJson(next[key], parseGallery(current.gallery_paths));
          if (key === "price") return !sameNum(next[key], current.price);
          return String(next[key] ?? "") !== String(current[key] ?? "");
        });
        if (!changed.length) {
          report.products.unchanged.push(p.sku);
          continue;
        }
        await db.run(
          `UPDATE products
           SET category_id = ?, title = ?, title_mk = ?, title_en = ?, description = ?, description_mk = ?, description_en = ?, price = ?, stock_qty = ?,
               image_path = ?, gallery_paths = ?, source_image_sig = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [
            next.category_id, next.title, next.title_mk, next.title_en, next.description, next.description_mk, next.description_en, next.price, next.stock_qty,
            next.image_path, JSON.stringify(next.gallery_paths), next.source_image_sig, next.is_active, current.id
          ]
        );
        if (Number(current.is_active) === 1 && next.is_active === 0) report.products.deactivated.push(p.sku);
        report.products.updated.push({ sku: p.sku, id: current.id, fields: changed });
      }

      await db.exec(dryRun ? "ROLLBACK" : "COMMIT");
    } catch (error) {
      await db.exec("ROLLBACK").catch(() => {});
      throw error;
    }
    return report;
  }
};
