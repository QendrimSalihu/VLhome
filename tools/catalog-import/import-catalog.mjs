#!/usr/bin/env node
/*
  Import the BURDEM supplier catalogue into VLERA Home through the admin API.

    node tools/catalog-import/import-catalog.mjs --catalog <folder> [--skus file.json | --all] [--dry-run] [--base URL]

  - Admin login: VLERA_ADMIN_EMAIL / VLERA_ADMIN_PASSWORD from the environment, otherwise asked in the terminal
    (password hidden). Never stored in files.
  - Idempotent: products are matched on their supplier SKU; running it again changes nothing, and pictures are
    only uploaded when they are new or changed (signature = SHA-256 of the picture files).
  - Prices: price_mkd is final (+40 % and VAT included). The shop sells in MKD, so it is sent unchanged
    (rounded to whole denars). Only a server that has not yet switched currency gets EUR (MKD / eur_rate).
  - Texts: Macedonian = the catalogue name; Albanian and English from burdem-names.json, which may also set a
    VLERA category per article (needed for the supplier groups listed in map.review_categories).
    Descriptions are facts from the catalogue only (brand, model, attributes, item code), in all three languages.
  - Pictures are uploaded as they are (the server stores a resized WebP, never cropped); AVIF is converted to
    lossless PNG first because the upload endpoint does not accept AVIF.
  - Every run: dry run of the whole selection first; the real import only when something would change (the
    server snapshots the DB once, before the first batch it writes).
*/
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const has = (name) => args.includes(`--${name}`);

const CATALOG = arg("catalog");
const BASE = (arg("base", "https://vlhome.onrender.com") || "").replace(/\/$/, "");
const DRY = has("dry-run");
const BATCH = 50;
const UPLOAD_CONCURRENCY = 3;

const ATTR = {
  "Капацитет": ["Kapaciteti", "Капацитет", "Capacity"],
  "Димензии": ["Dimensionet", "Димензии", "Dimensions"],
  "Тежина": ["Pesha", "Тежина", "Weight"]
};
const UNIT = {
  metre: ["Çmimi është për 1 metër.", "Цената е за 1 метар.", "Price per metre."],
  set: ["Çmimi është për setin.", "Цената е за сетот.", "Price per set."]
};

async function main() {
  if (!CATALOG) throw new Error("--catalog <folder> is required");
  const map = JSON.parse(fs.readFileSync(path.join(here, "burdem-map.json"), "utf8"));
  const names = JSON.parse(fs.readFileSync(path.join(here, "burdem-names.json"), "utf8"));
  const catalog = JSON.parse(fs.readFileSync(path.join(CATALOG, "data", "catalog.json"), "utf8"));

  // ---------- select ----------
  const visible = catalog.products.filter((p) => p.is_active && p.price_mkd != null && !p.is_loyalty_reward);
  let selected;
  if (has("all")) selected = visible;
  else {
    const skus = JSON.parse(fs.readFileSync(arg("skus", path.join(here, "test-20-skus.json")), "utf8"));
    const bySku = new Map(visible.map((p) => [p.sku, p]));
    selected = skus.map((s) => {
      const p = bySku.get(s);
      if (!p) throw new Error(`SKU ${s} is not a visible catalogue article`);
      return p;
    });
  }
  const missing = selected.filter((p) => !names[p.sku]?.sq || !names[p.sku]?.en);
  if (missing.length) throw new Error(`No Albanian/English name for ${missing.length} SKUs, e.g. ${missing.slice(0, 5).map((p) => p.sku).join(", ")}`);

  // ---------- map ----------
  const categoryOf = new Map();
  for (const c of map.categories) for (const id of c.supplier_category_ids) categoryOf.set(id, c);
  const categoryByName = new Map(map.categories.map((c) => [c.name, c]));
  const vleraCategory = (p) => {
    const override = names[p.sku]?.category;
    if (override) {
      const c = categoryByName.get(override);
      if (!c) throw new Error(`Unknown category "${override}" for ${p.sku}`);
      return c;
    }
    if (map.review_categories.includes(p.category_id)) throw new Error(`SKU ${p.sku}: supplier group needs a category per article`);
    const c = categoryOf.get(p.category_id);
    if (!c) throw new Error(`No VLERA category for supplier category ${p.category_id} (sku ${p.sku})`);
    return c;
  };
  const brands = new Map(catalog.brands.map((b) => [b.id, b.name]));
  const imagesOf = new Map();
  for (const i of [...catalog.product_images].sort((a, b) => a.position - b.position)) {
    if (!imagesOf.has(i.sku)) imagesOf.set(i.sku, []);
    imagesOf.get(i.sku).push(i);
  }
  const attrsOf = new Map();
  for (const a of catalog.product_attributes) {
    if (!attrsOf.has(a.sku)) attrsOf.set(a.sku, []);
    attrsOf.get(a.sku).push(a);
  }

  // Facts from the catalogue only (no invented text), one line each, in Albanian, Macedonian and English.
  const describe = (p) => {
    const sq = [], mk = [], en = [];
    const add = (lSq, lMk, lEn, value) => { sq.push(`${lSq}: ${value}`); mk.push(`${lMk}: ${value}`); en.push(`${lEn}: ${value}`); };
    const brand = brands.get(p.brand_id);
    if (brand) add("Marka", "Бренд", "Brand", brand);
    if (p.model_code) add("Modeli", "Модел", "Model", p.model_code);
    const attrs = attrsOf.get(p.sku) || [];
    for (const a of attrs) {
      const [aSq, aMk, aEn] = ATTR[a.name] || [a.name, a.name, a.name];
      add(aSq, aMk, aEn, a.value);
    }
    if (p.size_label && !attrs.length) add("Madhësia", "Големина", "Size", p.size_label);
    add("Kodi i artikullit", "Шифра", "Item code", p.sku);
    if (UNIT[p.sale_unit]) { sq.push(UNIT[p.sale_unit][0]); mk.push(UNIT[p.sale_unit][1]); en.push(UNIT[p.sale_unit][2]); }
    return { sq: sq.join("\n"), mk: mk.join("\n"), en: en.join("\n") };
  };

  const imageFiles = (p) => (imagesOf.get(p.sku) || []).map((i) => path.join(CATALOG, "public", i.path.replace(/^\//, "")));
  const imageSig = (files) => {
    const h = crypto.createHash("sha256");
    for (const f of files) h.update(path.basename(f)).update(crypto.createHash("sha256").update(fs.readFileSync(f)).digest());
    return h.digest("hex");
  };

  // ---------- API ----------
  let cookie = "";
  const api = async (method, url, body, { form } = {}) => {
    const res = await fetch(BASE + url, {
      method,
      headers: { ...(cookie ? { cookie } : {}), ...(form ? {} : { "content-type": "application/json" }) },
      body: form || (body === undefined ? undefined : JSON.stringify(body))
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0];
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) {
      const detail = json.errors ? " " + JSON.stringify(json.errors).slice(0, 600) : "";
      throw new Error(`${method} ${url} -> ${res.status} ${json.message || ""}${detail}`);
    }
    return json.data;
  };
  let sharp = null;
  const readForUpload = async (file) => {
    if (!/\.avif$/i.test(file)) return { bytes: fs.readFileSync(file), name: path.basename(file), type: /\.png$/i.test(file) ? "image/png" : "image/jpeg" };
    if (!sharp) sharp = createRequire(path.join(here, "../../backend/package.json"))("sharp");
    const bytes = await sharp(file).png({ compressionLevel: 9 }).toBuffer(); // lossless, same pixels, no resize
    return { bytes, name: path.basename(file).replace(/\.avif$/i, ".png"), type: "image/png" };
  };
  const upload = async (file) => {
    const { bytes, name, type } = await readForUpload(file);
    const form = new FormData();
    form.append("image", new Blob([bytes], { type }), name);
    return (await api("POST", "/api/uploads/image", undefined, { form })).path;
  };
  const pool = async (items, n, fn) => {
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
      while (next < items.length) { const i = next++; await fn(items[i], i); }
    }));
  };
  const ask = async (question, { hidden = false } = {}) => {
    const readline = await import("node:readline");
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => { if (s.startsWith(question)) process.stdout.write(question); };
    const answer = await new Promise((resolve) => rl.question(question, resolve));
    rl.close();
    if (hidden) process.stdout.write("\n");
    return answer.trim();
  };

  // ---------- run ----------
  const email = process.env.VLERA_ADMIN_EMAIL || (await ask("Admin email: "));
  const password = process.env.VLERA_ADMIN_PASSWORD || (await ask("Admin password (hidden): ", { hidden: true }));
  if (!email || !password) throw new Error("Admin email and password are required.");
  await api("POST", "/api/admin/login", { email, password });

  const shopCurrency = (await api("GET", "/api/settings")).currency === "MKD" ? "MKD" : "EUR";
  const priceOf = (p) => (shopCurrency === "MKD" ? Math.round(Number(p.price_mkd)) : Math.round((Number(p.price_mkd) / map.eur_rate) * 100) / 100);

  const state = new Map((await api("GET", `/api/admin/catalog/state?source=${map.source}`)).items.map((r) => [r.source_sku, r]));
  const rows = selected.map((p) => {
    const cat = vleraCategory(p);
    const files = imageFiles(p);
    if (!files.length || files.some((f) => !fs.existsSync(f))) throw new Error(`Picture missing for ${p.sku}`);
    const d = describe(p);
    return {
      p, files, sig: imageSig(files),
      row: {
        sku: p.sku, category: cat.name,
        title: names[p.sku].sq, title_mk: p.name, title_en: names[p.sku].en,
        description: d.sq, description_mk: d.mk, description_en: d.en,
        price: priceOf(p), rating_value: map.rating_value,
        stock_qty: p.in_stock ? 999 : 0, is_active: 1, is_new_arrival: p.is_new ? 1 : 0
      }
    };
  });
  const usedCategories = [...new Set(selected.map(vleraCategory))];
  const categories = usedCategories.map((c) => ({ name: c.name, name_mk: c.name_mk, name_en: c.name_en || "" }));

  console.log(`Selected ${rows.length} articles, ${categories.length} categories, prices in ${shopCurrency}, base ${BASE}${DRY ? " (DRY RUN)" : ""}`);
  const dry = { categories: { created: [], updated: [] }, products: { created: [], updated: [], unchanged: [] } };
  for (let i = 0; i < rows.length; i += 250) {
    const r = await api("POST", "/api/admin/catalog/import", { source: map.source, dry_run: true, categories, products: rows.slice(i, i + 250).map((x) => x.row) });
    for (const k of ["created", "updated"]) dry.categories[k].push(...r.categories[k].filter((c) => !dry.categories[k].includes(c)));
    for (const k of ["created", "updated", "unchanged"]) dry.products[k].push(...r.products[k]);
  }
  console.log(`Dry run: ${dry.products.created.length} new, ${dry.products.updated.length} updated, ${dry.products.unchanged.length} unchanged; new categories: ${dry.categories.created.join(", ") || "-"}`);
  for (const u of dry.products.updated.slice(0, 15)) console.log(`  would update ${u.sku} (id ${u.id}): ${u.fields.join(", ")}`);
  const pending = dry.products.created.length + dry.products.updated.length + dry.categories.created.length + dry.categories.updated.length;
  if (DRY) return;
  if (!pending) {
    console.log("Nothing to change: the site already matches the catalogue for this selection.");
    return;
  }

  // Pictures: only for new articles or when the files changed.
  const needImages = rows.filter((r) => state.get(r.p.sku)?.source_image_sig !== r.sig);
  console.log(`Uploading pictures for ${needImages.length} articles (${needImages.reduce((n, r) => n + r.files.length, 0)} files)...`);
  let done = 0;
  await pool(needImages, UPLOAD_CONCURRENCY, async (r) => {
    const paths = [];
    for (const f of r.files) paths.push(await upload(f));
    r.row.image_path = paths[0];
    r.row.gallery_paths = paths.slice(1);
    r.row.image_sig = r.sig;
    if (++done % 25 === 0) console.log(`  ${done}/${needImages.length}`);
  });

  // Only batches with changes are sent; the server snapshots the DB once, before the first batch.
  const changedSkus = new Set([...dry.products.created.map((x) => x.sku), ...dry.products.updated.map((x) => x.sku)]);
  const toSend = rows.filter((r) => changedSkus.has(r.p.sku) || r.row.image_path);
  const totals = { created: 0, updated: 0, unchanged: 0, deactivated: 0, backups: [] };
  for (let i = 0; i < toSend.length; i += BATCH) {
    const batch = toSend.slice(i, i + BATCH);
    const res = await api("POST", "/api/admin/catalog/import", { source: map.source, backup: i === 0, categories, products: batch.map((r) => r.row) });
    for (const k of ["created", "updated", "unchanged", "deactivated"]) totals[k] += res.products[k].length;
    if (res.backup) totals.backups.push(res.backup);
    console.log(`Batch ${i / BATCH + 1}/${Math.ceil(toSend.length / BATCH)}: +${res.products.created.length} new, ${res.products.updated.length} updated, ${res.products.unchanged.length} unchanged ${res.backup ? ` (backup ${res.backup})` : ""}`);
  }
  console.log("DONE", JSON.stringify(totals));
}

main().catch((error) => {
  console.error(`IMPORT STOPPED: ${error.message}`);
  process.exitCode = 1;
});
