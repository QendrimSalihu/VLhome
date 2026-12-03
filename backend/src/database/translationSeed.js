import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/*
  Macedonian / English texts for products and categories that existed before the catalogue import
  (seeds/shop-translations-2026-12.json). Runs at every startup and is idempotent:
  - only empty *_mk / *_en fields are filled, so texts edited in admin are never overwritten;
  - a product is only touched while its Albanian title is still the one that was translated.
*/
const here = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = path.join(here, "seeds", "shop-translations-2026-12.json");

const blank = (v) => !String(v ?? "").trim();

export async function applyTranslationSeed(db) {
  if (!fs.existsSync(SEED_FILE)) return;
  const seed = JSON.parse(fs.readFileSync(SEED_FILE, "utf8"));
  let categories = 0;
  let products = 0;
  let descriptions = 0;

  await db.exec("BEGIN IMMEDIATE");
  try {
    for (const [name, [mk, en]] of Object.entries(seed.categories || {})) {
      const row = await db.get("SELECT id, name_mk, name_en FROM categories WHERE name = ?", [name]);
      if (!row || (!blank(row.name_mk) && !blank(row.name_en))) continue;
      await db.run("UPDATE categories SET name_mk = ?, name_en = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [
        blank(row.name_mk) ? mk : row.name_mk,
        blank(row.name_en) ? en : row.name_en,
        row.id
      ]);
      categories += 1;
    }

    for (const [id, [title, mk, en]] of Object.entries(seed.products || {})) {
      const row = await db.get("SELECT id, title, title_mk, title_en FROM products WHERE id = ?", [Number(id)]);
      if (!row || String(row.title).trim() !== String(title).trim()) continue;
      if (!blank(row.title_mk) && !blank(row.title_en)) continue;
      await db.run("UPDATE products SET title_mk = ?, title_en = ? WHERE id = ?", [
        blank(row.title_mk) ? mk : row.title_mk,
        blank(row.title_en) ? en : row.title_en,
        row.id
      ]);
      products += 1;
    }

    for (const [sq, [mk, en]] of Object.entries(seed.descriptions || {})) {
      const r1 = await db.run(
        "UPDATE products SET description_mk = ? WHERE description = ? AND (description_mk IS NULL OR TRIM(description_mk) = '')",
        [mk, sq]
      );
      const r2 = await db.run(
        "UPDATE products SET description_en = ? WHERE description = ? AND (description_en IS NULL OR TRIM(description_en) = '')",
        [en, sq]
      );
      descriptions += (r1.changes || 0) + (r2.changes || 0);
    }
    await db.exec("COMMIT");
  } catch (error) {
    await db.exec("ROLLBACK").catch(() => {});
    throw error;
  }
  if (categories || products || descriptions) {
    console.log(`Translations filled in: ${categories} categories, ${products} products, ${descriptions} descriptions.`);
  }
}
