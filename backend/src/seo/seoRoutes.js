import { Router } from "express";
import { getDb } from "../database/connection.js";
import { skopjeToday } from "../repositories/discountRepository.js";

/*
  Search-engine and ad-platform pages, served on the shop domain through Vercel rewrites (see /vercel.json):
    /p/:id/:slug[?lang=sq|en]  -> /seo/product/:id   product page with its real title, price, description,
                                                      structured data (schema.org Product/Offer/Breadcrumb),
                                                      canonical + hreflang + Open Graph already in the HTML
    /sitemap.xml               -> /seo/sitemap.xml    every visible product (3 languages), categories, pages
    /feeds/products.xml        -> /seo/feeds/products.xml?lang=mk   Google Merchant Center + Meta catalogue feed
  The product page uses the deployed product.html as its template, so the design stays in one place.
  Macedonian is the default language (no ?lang); Albanian and English are ?lang=sq / ?lang=en.
*/

// Product pages are the shop page itself (same scripts as the static pages on Vercel): the API security
// policy that helmet adds for JSON responses does not apply to them.
function htmlPage(res) {
  res.removeHeader("Content-Security-Policy");
  res.removeHeader("Cross-Origin-Embedder-Policy");
  return res.type("html");
}

export const SITE = (process.env.PUBLIC_SITE_URL || "https://www.vlerahome.com").replace(/\/+$/, "");
const LANGS = ["mk", "sq", "en"];
const DEFAULT_LANG = "mk";
const STORE = "VLERA Luxury Home";
const FREE_SHIPPING_FALLBACK = 4613;

const T = {
  mk: { home: "Почетна", shop: "Продавница", currency: "ден", inStock: "На залиха", out: "Нема на залиха", suffix: "Купи онлајн во Македонија", pay: "Плаќање при достава", ship: "Брза достава низ цела Македонија" },
  sq: { home: "Ballina", shop: "Dyqani", currency: "den", inStock: "Ne stok", out: "Pa stok", suffix: "Bli online në Maqedoni", pay: "Pagesa në dorëzim", ship: "Dërgesë e shpejtë në gjithë Maqedoninë" },
  en: { home: "Home", shop: "Shop", currency: "MKD", inStock: "In stock", out: "Out of stock", suffix: "Buy online in North Macedonia", pay: "Cash on delivery", ship: "Fast delivery across North Macedonia" }
};

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const xml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
const jsonLd = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c");
const money = (n, lang) => `${Math.round(Number(n) || 0).toLocaleString("de-DE")} ${T[lang].currency}`;

const CYR = { а: "a", б: "b", в: "v", г: "g", д: "d", ѓ: "gj", е: "e", ж: "zh", з: "z", ѕ: "dz", и: "i", ј: "j", к: "k", л: "l", љ: "lj", м: "m", н: "n", њ: "nj", о: "o", п: "p", р: "r", с: "s", т: "t", ќ: "kj", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", џ: "dj", ш: "sh", й: "j", я: "ja", ю: "ju", ы: "y", э: "e", ё: "e", ь: "", ъ: "" };
export function slugify(text) {
  const s = String(text || "")
    .toLowerCase()
    .replace(/[Ѐ-ӿ]/g, (ch) => CYR[ch] ?? "")
    .replace(/ë/g, "e").replace(/ç/g, "c")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  return s || "produkt";
}

const pick = (row, field, lang) => (lang !== "sq" && String(row?.[`${field}_${lang}`] || "").trim()) || String(row?.[field] || "").trim();
const langOf = (req) => (LANGS.includes(String(req.query.lang)) ? String(req.query.lang) : DEFAULT_LANG);
const withLang = (path, lang) => (lang === DEFAULT_LANG ? path : `${path}${path.includes("?") ? "&" : "?"}lang=${lang}`);
const productPath = (p) => `/p/${p.id}/${slugify(p.title_mk || p.title)}`;
export const productUrl = (p, lang = DEFAULT_LANG) => `${SITE}${withLang(productPath(p), lang)}`;
function imageUrl(path) {
  const raw = String(path || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${SITE}/${raw.replace(/^\/+/, "")}`;
}
function galleryOf(p) {
  let list = [];
  try { list = Array.isArray(p.gallery_paths) ? p.gallery_paths : JSON.parse(p.gallery_paths || "[]"); } catch { list = []; }
  return [p.image_path, ...list].filter(Boolean).map(imageUrl).filter((v, i, a) => a.indexOf(v) === i);
}
const plain = (text) => String(text || "").replace(/\s+/g, " ").trim();
function metaDescription(p, lang) {
  const desc = plain(pick(p, "description", lang));
  const price = money(activePrice(p), lang);
  const base = desc ? `${desc.slice(0, 120)}${desc.length > 120 ? "…" : ""}` : pick(p, "title", lang);
  return `${base} · ${price} · ${T[lang].pay}. ${T[lang].ship}.`.slice(0, 300);
}
// Real brand only (catalogue descriptions carry "Бренд: X" / "Brand: X" / "Marka: X"); never invent one.
function brandOf(p) {
  for (const field of ["description_mk", "description_en", "description"]) {
    const m = String(p?.[field] || "").match(/(?:Бренд|Brand|Marka|Brendi)\s*:\s*([^\n·|,;]+?)(?=\s+(?:Модел|Model|Шифра|Code|Kodi|Shifra)\s*:|\n|$)/i);
    if (m && m[1].trim()) return m[1].trim().slice(0, 70);
  }
  return "";
}
const hasDiscount = (p) => Number(p.discount_price) > 0 && Number(p.discount_price) < Number(p.price);
const activePrice = (p) => (hasDiscount(p) ? Number(p.discount_price) : Number(p.price));
const inStock = (p) => Number(p.stock_qty ?? 1) > 0;

async function freeShippingThreshold(db) {
  const row = await db.get("SELECT value FROM app_settings WHERE key = 'free_shipping_threshold'").catch(() => null);
  return Number(row?.value) || FREE_SHIPPING_FALLBACK;
}

// ---------------- template (the deployed product.html), cached ----------------
const templates = new Map();
async function template(name) {
  const hit = templates.get(name);
  if (hit && Date.now() - hit.at < 5 * 60 * 1000) return hit.html;
  const res = await fetch(`${SITE}/${name}`, { headers: { "User-Agent": "vlera-seo-renderer" } });
  if (!res.ok) {
    if (hit) return hit.html;
    throw new Error(`template ${name}: HTTP ${res.status}`);
  }
  const html = await res.text();
  templates.set(name, { html, at: Date.now() });
  return html;
}

function setInner(html, id, value) {
  const re = new RegExp(`(<([a-z0-9]+)[^>]*\\bid="${id}"[^>]*>)([\\s\\S]*?)(</\\2>)`, "i");
  return html.replace(re, (_m, open, _tag, _old, close) => `${open}${value}${close}`);
}

// ---------------- product page ----------------
async function renderProduct(req, res) {
  const id = Number(req.params.id);
  const lang = langOf(req);
  const db = await getDb();
  const p = Number.isInteger(id) && id > 0
    ? await db.get(
      `SELECT p.*, c.name AS category_name, c.name_mk AS category_name_mk, c.name_en AS category_name_en
       FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`, [id])
    : null;
  if (!p || Number(p.is_active ?? 1) !== 1) {
    const html = await template("404.html").catch(() => "<!DOCTYPE html><title>404</title><h1>404</h1>");
    res.status(404).set("Cache-Control", "public, max-age=60, s-maxage=300");
    return htmlPage(res).send(html.replace("<head>", `<head>\n  <base href="/">\n  <meta name="robots" content="noindex">`));
  }
  // old or wrong slug -> one permanent address per product and language
  const wanted = productPath(p);
  if (`/p/${id}/${req.params.slug || ""}` !== wanted) {
    return res.redirect(301, withLang(wanted, lang));
  }

  const name = pick(p, "title", lang);
  const category = pick(p, "category_name", lang);
  const description = pick(p, "description", lang);
  const images = galleryOf(p);
  const price = activePrice(p);
  const url = productUrl(p, lang);
  const title = `${name} – ${money(price, lang)} | VLERA`;
  const metaDesc = metaDescription(p, lang);
  const threshold = await freeShippingThreshold(db);
  const today = skopjeToday();
  const yearAhead = `${Number(today.slice(0, 4)) + 1}${today.slice(4)}`;

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl(p)}#product`,
    name,
    description: plain(description || name).slice(0, 4900),
    image: images.length ? images : undefined,
    sku: p.source_sku || String(p.id),
    category: category || undefined,
    brand: brandOf(p) ? { "@type": "Brand", name: brandOf(p) } : undefined,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "MKD",
      price: String(Math.round(price)),
      priceValidUntil: hasDiscount(p) && p.discount_ends_at ? p.discount_ends_at : yearAhead,
      availability: inStock(p) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: STORE },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: price >= threshold ? "0" : "150", currency: "MKD" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "MK" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 3, unitCode: "DAY" }
        }
      }
    }
  };
  if (hasDiscount(p)) {
    productLd.offers.priceSpecification = [
      { "@type": "UnitPriceSpecification", price: String(Math.round(price)), priceCurrency: "MKD" },
      { "@type": "UnitPriceSpecification", priceType: "https://schema.org/StrikethroughPrice", price: String(Math.round(p.price)), priceCurrency: "MKD" }
    ];
  }
  const crumbsLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: T[lang].home, item: `${SITE}${withLang("/", lang)}` },
      { "@type": "ListItem", position: 2, name: category || T[lang].shop, item: `${SITE}${withLang(`/shop.html?category=${encodeURIComponent(p.category_name || "")}`, lang)}` },
      { "@type": "ListItem", position: 3, name, item: url }
    ]
  };

  const alternates = LANGS.map((l) => `  <link rel="alternate" hreflang="${l}" href="${esc(productUrl(p, l))}">`).join("\n");
  const ogLocale = { mk: "mk_MK", sq: "sq_AL", en: "en_US" }[lang];
  const head = `
  <meta name="description" content="${esc(metaDesc)}">
  <link rel="canonical" href="${esc(url)}">
${alternates}
  <link rel="alternate" hreflang="x-default" href="${esc(productUrl(p))}">
  <meta property="og:type" content="product">
  <meta property="og:site_name" content="${STORE}">
  <meta property="og:locale" content="${ogLocale}">
  <meta property="og:title" content="${esc(name)}">
  <meta property="og:description" content="${esc(metaDesc)}">
  <meta property="og:url" content="${esc(url)}">
${images.slice(0, 4).map((src) => `  <meta property="og:image" content="${esc(src)}">`).join("\n")}
  <meta property="product:price:amount" content="${Math.round(price)}">
  <meta property="product:price:currency" content="MKD">
  <meta property="product:availability" content="${inStock(p) ? "in stock" : "out of stock"}">
  <meta property="product:condition" content="new">
  <meta property="product:retailer_item_id" content="${p.id}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${jsonLd(productLd)}</script>
  <script type="application/ld+json">${jsonLd(crumbsLd)}</script>
  <script>window.__VLERA_PRODUCT_ID__=${p.id};</script>`;

  let html = await template("product.html");
  html = html
    .replace(/<html lang="[^"]*">/i, `<html lang="${lang}">`)
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`)
    .replace(/<head>/i, `<head>
  <base href="/">`)
    .replace(/(<meta charset="[^"]*">)/i, `$1${head}`);
  const priceHtml = hasDiscount(p)
    ? `${esc(money(price, lang))} <span class="old-price">${esc(money(p.price, lang))}</span>`
    : esc(money(price, lang));
  html = setInner(html, "product-title", esc(name));
  html = setInner(html, "product-title-2", esc(name));
  html = setInner(html, "product-category", esc(category));
  html = setInner(html, "product-price", priceHtml);
  html = setInner(html, "product-description", esc(description));
  html = html.replace(/class="container product-loading" id="product-view" aria-busy="true"/, 'class="container" id="product-view"');
  if (images[0]) {
    html = html.replace(/(<img[^>]*id="product-image"[^>]*?)src="[^"]*"([^>]*?)alt="[^"]*"/i, `$1src="${esc(images[0])}"$2alt="${esc(name)}"`);
    html = html.replace(/(<img[^>]*id="product-image"[^>]*?)class="product-detail-image is-pending"/i, '$1class="product-detail-image"');
  }
  res.set("Cache-Control", "public, max-age=0, s-maxage=600, stale-while-revalidate=86400");
  res.set("Content-Language", lang);
  return htmlPage(res).send(html);
}

// ---------------- sitemap ----------------
async function sitemap(_req, res) {
  const db = await getDb();
  const products = await db.all(
    "SELECT id, title, title_mk, image_path, updated_at FROM products WHERE COALESCE(is_active, 1) = 1 ORDER BY id"
  );
  const cats = await db.all(
    `SELECT c.name, MAX(p.updated_at) updated FROM categories c JOIN products p ON p.category_id = c.id AND COALESCE(p.is_active, 1) = 1
     GROUP BY c.id ORDER BY c.name`
  );
  const day = (v) => (v ? String(v).slice(0, 10) : skopjeToday());
  const alt = (fn) => LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${xml(fn(l))}"/>`).join("") +
    `<xhtml:link rel="alternate" hreflang="x-default" href="${xml(fn(DEFAULT_LANG))}"/>`;
  const urls = [];
  const add = (fn, lastmod, extra = "") => {
    for (const l of LANGS) urls.push(`<url><loc>${xml(fn(l))}</loc><lastmod>${lastmod}</lastmod>${alt(fn)}${extra}</url>`);
  };
  for (const page of ["/", "/shop.html", "/offers.html", "/categories.html", "/about.html", "/contact.html", "/privacy.html"]) {
    add((l) => `${SITE}${withLang(page, l)}`, skopjeToday());
  }
  for (const c of cats) add((l) => `${SITE}${withLang(`/shop.html?category=${encodeURIComponent(c.name)}`, l)}`, day(c.updated));
  for (const p of products) {
    const img = imageUrl(p.image_path);
    add((l) => productUrl(p, l), day(p.updated_at), img ? `<image:image><image:loc>${xml(img)}</image:loc></image:image>` : "");
  }
  res.set("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>`);
}

// ---------------- Google Merchant Center / Meta catalogue feed ----------------
async function productFeed(req, res) {
  const lang = langOf(req);
  const db = await getDb();
  const rows = await db.all(
    `SELECT p.*, c.name AS category_name, c.name_mk AS category_name_mk, c.name_en AS category_name_en
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE COALESCE(p.is_active, 1) = 1 AND COALESCE(p.image_path, '') <> '' AND p.price > 0
     ORDER BY p.id`
  );
  const items = rows.map((p) => {
    const images = galleryOf(p);
    const title = pick(p, "title", lang);
    const desc = plain(pick(p, "description", lang)) || `${title} – ${STORE}. ${T[lang].pay}. ${T[lang].ship}.`;
    const sale = hasDiscount(p)
      ? `<g:sale_price>${Math.round(p.discount_price)} MKD</g:sale_price>` +
        (p.discount_ends_at ? `<g:sale_price_effective_date>${skopjeToday()}T00:00+01:00/${p.discount_ends_at}T23:59+01:00</g:sale_price_effective_date>` : "")
      : "";
    return `<item>
<g:id>${p.id}</g:id>
<g:title>${xml(title.slice(0, 150))}</g:title>
<g:description>${xml(desc.slice(0, 5000))}</g:description>
<g:link>${xml(productUrl(p, lang))}</g:link>
<g:image_link>${xml(images[0])}</g:image_link>
${images.slice(1, 11).map((src) => `<g:additional_image_link>${xml(src)}</g:additional_image_link>`).join("\n")}
<g:availability>${inStock(p) ? "in_stock" : "out_of_stock"}</g:availability>
<g:price>${Math.round(p.price)} MKD</g:price>${sale}
<g:condition>new</g:condition>
${brandOf(p) ? `<g:brand>${xml(brandOf(p))}</g:brand>
` : ""}<g:identifier_exists>no</g:identifier_exists>
<g:product_type>${xml(pick(p, "category_name", lang))}</g:product_type>
<g:custom_label_0>${hasDiscount(p) ? "discount" : "full-price"}</g:custom_label_0>
<g:custom_label_1>${xml(p.category_name || "")}</g:custom_label_1>
</item>`;
  });
  res.set("Cache-Control", "public, max-age=0, s-maxage=1800, stale-while-revalidate=86400");
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${STORE}</title>
<link>${SITE}</link>
<description>${xml(`${STORE} – ${T[lang].suffix}`)}</description>
${items.join("\n")}
</channel>
</rss>`);
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const router = Router();
router.get("/product/:id/:slug?", wrap(renderProduct));
router.get("/sitemap.xml", wrap(sitemap));
router.get("/feeds/products.xml", wrap(productFeed));
export default router;
