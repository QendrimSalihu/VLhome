#!/usr/bin/env node
/*
  Import the BURDEM supplier catalogue into VLERA Home through the admin API.

    node tools/catalog-import/import-catalog.mjs --catalog <folder> [--skus file.json | --all] [--dry-run] [--base URL]

  - Admin login from the environment: VLERA_ADMIN_EMAIL, VLERA_ADMIN_PASSWORD (never stored in files).
  - Idempotent: products are matched on their supplier SKU; running it again changes nothing, and pictures are
    only uploaded when they are new or changed (signature = SHA-256 of the picture files).
  - Prices: price_mkd is final (+40 % and VAT included); it is only converted to EUR at map.eur_rate, to the cent.
  - Pictures are uploaded as they are (the server stores a resized WebP, never cropped); AVIF is converted to
    lossless PNG first because the upload endpoint does not accept AVIF.
  - Every real run: dry-run of the whole selection first, then the import (the server snapshots the DB before writing).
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
if (!CATALOG) throw new Error("--catalog <folder> is required");

const map = JSON.parse(fs.readFileSync(path.join(here, "burdem-map.json"), "utf8"));
const namesSq = JSON.parse(fs.readFileSync(path.join(here, "burdem-names-sq.json"), "utf8"));
const catalog = JSON.parse(fs.readFileSync(path.join(CATALOG, "data", "catalog.json"), "utf8"));

// ---------- select ----------
const visible = catalog.products.filter((p) => p.is_active && p.price_mkd != null && !p.is_loyalty_reward);
let selected;
if (has("all")) selected = visible;
else {
  const skus = JSON.parse(fs.readFileSync(arg("skus", path.join(here, "test-20-skus.json")), "utf8"));
  const bySku = new Map(visible.map((p) => [p.sku, p]));
  selected = skus.map((s) => bySku.get(s) || (() => { throw new Error(`SKU ${s} is not a visible catalogue article`); })());
}
const missingNames = selected.filter((p) => !namesSq[p.sku]);
if (missingNames.length) throw new Error(`No Albanian name for ${missingNames.length} SKUs, e.g. ${missingNames.slice(0, 5).map((p) => p.sku).join(", ")}`);

// ---------- map ----------
const categoryOf = new Map();
for (const c of map.categories) for (const id of c.supplier_category_ids) categoryOf.set(id, c);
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
const ATTR = { "Капацитет": ["Kapaciteti", "Капацитет"], "Димензии": ["Dimensionet", "Димензии"], "Тежина": ["Pesha", "Тежина"] };
const UNIT = { metre: ["Çmimi është për 1 metër.", "Цената е за 1 метар."], set: ["Çmimi është për setin.", "Цената е за сетот."] };

// Facts from the catalogue only (no invented text), one line each, Albanian and Macedonian.
function describe(p) {
  const sq = [], mk = [];
  const brand = brands.get(p.brand_id);
  if (brand) { sq.push(`Marka: ${brand}`); mk.push(`Бренд: ${brand}`); }
  if (p.model_code) { sq.push(`Modeli: ${p.model_code}`); mk.push(`Модел: ${p.model_code}`); }
  const attrs = attrsOf.get(p.sku) || [];
  for (const a of attrs) {
    const [aSq, aMk] = ATTR[a.name] || [a.name, a.name];
    sq.push(`${aSq}: ${a.value}`); mk.push(`${aMk}: ${a.value}`);
  }
  if (p.size_label && !attrs.length) { sq.push(`Madhësia: ${p.size_label}`); mk.push(`Големина: ${p.size_label}`); }
  sq.push(`Kodi i artikullit: ${p.sku}`); mk.push(`Шифра: ${p.sku}`);
  if (UNIT[p.sale_unit]) { sq.push(UNIT[p.sale_unit][0]); mk.push(UNIT[p.sale_unit][1]); }
  return { sq: sq.join("\n"), mk: mk.join("\n") };
}

const toEur = (mkd) => Math.round((Number(mkd) / map.eur_rate) * 100) / 100;

function imageFiles(p) {
  return (imagesOf.get(p.sku) || []).map((i) => path.join(CATALOG, "public", i.path.replace(/^\//, "")));
}
function imageSig(files) {
  const h = crypto.createHash("sha256");
  for (const f of files) h.update(path.basename(f)).update(crypto.createHash("sha256").update(fs.readFileSync(f)).digest());
  return h.digest("hex");
}

// ---------- API ----------
let cookie = "";
async function api(method, url, body, { form } = {}) {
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
}

let sharp = null;
async function readForUpload(file) {
  if (!/\.avif$/i.test(file)) return { bytes: fs.readFileSync(file), name: path.basename(file), type: /\.png$/i.test(file) ? "image/png" : "image/jpeg" };
  if (!sharp) sharp = createRequire(path.join(here, "../../backend/package.json"))("sharp");
  const bytes = await sharp(file).png({ compressionLevel: 9 }).toBuffer(); // lossless, same pixels, no resize
  return { bytes, name: path.basename(file).replace(/\.avif$/i, ".png"), type: "image/png" };
}
async function upload(file) {
  const { bytes, name, type } = await readForUpload(file);
  const form = new FormData();
  form.append("image", new Blob([bytes], { type }), name);
  return (await api("POST", "/api/uploads/image", undefined, { form })).path;
}
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

// ---------- run ----------
async function main() {
  // Asks in the terminal when the environment has no login; the password is not echoed.
  async function ask(question, { hidden = false } = {}) {
    const readline = await import("node:readline");
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => { if (s.startsWith(question)) process.stdout.write(question); };
    const answer = await new Promise((resolve) => rl.question(question, resolve));
    rl.close();
    if (hidden) process.stdout.write("\n");
    return answer.trim();
  }
  const email = process.env.VLERA_ADMIN_EMAIL || (await ask("Admin email: "));
  const password = process.env.VLERA_ADMIN_PASSWORD || (await ask("Admin password (hidden): ", { hidden: true }));
  if (!email || !password) throw new Error("Admin email and password are required.");
  await api("POST", "/api/admin/login", { email, password });

  const state = new Map((await api("GET", `/api/admin/catalog/state?source=${map.source}`)).items.map((r) => [r.source_sku, r]));
  const usedCategories = [...new Set(selected.map((p) => categoryOf.get(p.category_id)))];
  const rows = selected.map((p) => {
    const cat = categoryOf.get(p.category_id);
    if (!cat) throw new Error(`No VLERA category for supplier category ${p.category_id} (sku ${p.sku})`);
    const files = imageFiles(p);
    if (!files.length || files.some((f) => !fs.existsSync(f))) throw new Error(`Picture missing for ${p.sku}`);
    const d = describe(p);
    return {
      p, files, sig: imageSig(files),
      row: {
        sku: p.sku, category: cat.name, title: namesSq[p.sku], title_mk: p.name,
        description: d.sq, description_mk: d.mk, price: toEur(p.price_mkd), rating_value: map.rating_value,
        stock_qty: p.in_stock ? 999 : 0, is_active: 1, is_new_arrival: p.is_new ? 1 : 0
      }
    };
  });
  const categories = usedCategories.map((c) => ({ name: c.name, name_mk: c.name_mk }));

  console.log(`Selected ${rows.length} articles, ${categories.length} categories, base ${BASE}${DRY ? " (DRY RUN)" : ""}`);
  const dry = await api("POST", "/api/admin/catalog/import", { source: map.source, dry_run: true, categories, products: rows.map((r) => r.row) });
  console.log(`Dry run: ${dry.products.created.length} new, ${dry.products.updated.length} updated, ${dry.products.unchanged.length} unchanged; new categories: ${dry.categories.created.join(", ") || "-"}`);
  for (const u of dry.products.updated.slice(0, 15)) console.log(`  would update ${u.sku} (id ${u.id}): ${u.fields.join(", ")}`);
  const pending = dry.products.created.length + dry.products.updated.length + dry.categories.created.length + dry.categories.updated.length;
  if (!DRY && !pending) console.log("Nothing to change: the site already matches the catalogue for this selection.");
  if (!DRY && pending) await runImport();

  async function runImport() {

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

    const totals = { created: 0, updated: 0, unchanged: 0, deactivated: 0, backups: [] };
    for (let i = 0; i < rows.length; i += BATCH) {
      const batch = rows.slice(i, i + BATCH);
      const res = await api("POST", "/api/admin/catalog/import", { source: map.source, categories, products: batch.map((r) => r.row) });
      for (const k of ["created", "updated", "unchanged", "deactivated"]) totals[k] += res.products[k].length;
      totals.backups.push(res.backup);
      console.log(`Batch ${i / BATCH + 1}: +${res.products.created.length} new, ${res.products.updated.length} updated, ${res.products.unchanged.length} unchanged (backup ${res.backup})`);
    }
    console.log("DONE", JSON.stringify(totals));
  }
}

main().catch((error) => {
  console.error(`IMPORT STOPPED: ${error.message}`);
  process.exitCode = 1;
});
