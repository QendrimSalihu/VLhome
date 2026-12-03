const HOSTNAME = window.location.hostname || "";
const LOCAL_HOSTS = ["", "localhost", "127.0.0.1"];
const IS_FILE_PROTOCOL = window.location.protocol === "file:";
const IS_PRIVATE_IP = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(HOSTNAME);
const IS_LOCALHOST = LOCAL_HOSTS.includes(HOSTNAME);
const IS_LOCAL_NETWORK = IS_FILE_PROTOCOL || IS_LOCALHOST || IS_PRIVATE_IP;
const API_ORIGIN = IS_LOCAL_NETWORK
  ? `http://${IS_LOCALHOST || IS_FILE_PROTOCOL ? "localhost" : HOSTNAME}:4000`
  : window.location.origin;
const PROD_UPLOADS_ORIGIN = "https://vlhome.onrender.com";
const UPLOADS_ORIGIN = IS_LOCAL_NETWORK ? API_ORIGIN : window.location.origin; // edge-cached copy of ${PROD_UPLOADS_ORIGIN}
const API_BASE = `${API_ORIGIN}/api`;
const CART_KEY = "vlera_cart_tmp";
const CART_BACKUP_KEY = "vlera_cart_tmp_backup";
const WISHLIST_KEY = "vlera_wishlist_tmp";
const ANALYTICS_VISITOR_KEY = "vlera_analytics_visitor";
const PLACEHOLDER_PRODUCT = "./assets/placeholders/product.svg";
const PLACEHOLDER_CATEGORY = "./assets/placeholders/category.svg";
const LANG_KEY = "vlera_lang";
// The shop sells in Macedonian denars (MKD) only. EUR_TO_MKD converts carts saved before the switch.
const EUR_TO_MKD = 61.5;
const FREE_SHIPPING_THRESHOLD_FALLBACK = 4613;
const CATEGORY_STEP = 8;
const ADMIN_STEP = 10;
const ORDER_STATUSES = ["Porosia e Pranuar", "Ne Transport", "E Dorezuar", "E Anuluar"];
const ORDER_STATUS_MAP = {
  Pending: "Porosia e Pranuar",
  Confirmed: "Porosia e Pranuar",
  Shipped: "Ne Transport",
  Delivered: "E Dorezuar",
  Cancelled: "E Anuluar"
};
const I18N = {
  sq: {
    nav_home: "Home",
    nav_shop: "Shop",
    nav_categories: "Kategorite",
    nav_about: "About",
    nav_contact: "Contact",
    search_placeholder: "Kerko produkte...",
    added_to_cart: "Produkti u shtua ne shporte.",
    empty_categories: "Nuk ka kategori ende.",
    empty_products: "Nuk ka produkte ende.",
    empty_products_admin: "Nuk ka produkte ende. Shtoji nga Admin.",
    click_category_products: "Kliko per produktet e kesaj kategorie",
    add_short: "Shto ne Shporte",
    buy_now_short: "Bli Tani",
    empty_cart: "Shporta eshte bosh.",
    empty_wishlist: "Nuk ka produkte ne wishlist.",
    no_search_results: "Nuk u gjet asgje.",
    search_prompt: "Shkruaj nje fjale per kerkim.",
    search_results_for: "Rezultate per",
    fill_required: "Ploteso fushat kryesore.",
    order_saved: "Porosia u ruajt me sukses.",
    choose_zone: "Zgjedh shtetin / zonen",
    nav_cart: "Shporta",
    lang_label: "Gjuha"
  },
  mk: {
    nav_home: "Pocetna",
    nav_shop: "Prodavnica",
    nav_categories: "Kategorii",
    nav_about: "Za nas",
    nav_contact: "Kontakt",
    search_placeholder: "Prebaraj proizvodi...",
    added_to_cart: "Proizvodot e dodaden vo kosnicka.",
    empty_categories: "Se uste nema kategorii.",
    empty_products: "Se uste nema proizvodi.",
    empty_products_admin: "Se uste nema proizvodi. Dodadi od Admin.",
    click_category_products: "Klikni za proizvodite od ovaa kategorija",
    add_short: "Dodaj vo kosnicka",
    buy_now_short: "Kupi sega",
    empty_cart: "Kosnickata e prazna.",
    empty_wishlist: "Nema proizvodi vo listata so zelbi.",
    no_search_results: "Nema rezultati.",
    search_prompt: "Vnesi zbor za prebaruvanje.",
    search_results_for: "Rezultati za",
    fill_required: "Popolni gi glavnite polinja.",
    order_saved: "Narackata e zacuvana uspesno.",
    choose_zone: "Izberi drzava / zona",
    nav_cart: "Kosnicka",
    lang_label: "Jazik"
  }
};

const state = {
  categories: [],
  homeProducts: [],
  bestProducts: [],
  newProducts: [],
  shopProducts: [],
  offersProducts: [],
  searchProducts: [],
  wishlistProducts: [],
  productDetails: null,
  relatedProducts: [],
  adminProducts: [],
  homePagination: { page: 1, totalPages: 1, total: 0, limit: 8 },
  bestPagination: { page: 1, totalPages: 1, total: 0, limit: 8 },
  newPagination: { page: 1, totalPages: 1, total: 0, limit: 8 },
  shopPagination: { page: 1, totalPages: 1, total: 0, limit: 8 },
  offersPagination: { page: 1, totalPages: 1, total: 0, limit: 8 },
  adminProductPagination: { page: 1, totalPages: 1, total: 0, limit: ADMIN_STEP },
  shopFilters: { q: "", category: "", sort: "newest", minPrice: "", maxPrice: "", topSoldOnly: false, newOnly: false, discountOnly: false, page: 1, limit: 8 },
  adminProductFilters: { page: 1, limit: ADMIN_STEP },
  productTotal: 0,
  homeCategoriesVisible: CATEGORY_STEP,
  categoriesPageVisible: CATEGORY_STEP,
  orders: [],
  customers: [],
  contactMessages: [],
  whatsappMessages: [],
  slides: [],
  deliveryZones: [],
  orderPagination: { page: 1, totalPages: 1, total: 0, limit: ADMIN_STEP },
  customerPagination: { page: 1, totalPages: 1, total: 0, limit: ADMIN_STEP },
  contactPagination: { page: 1, totalPages: 1, total: 0, limit: ADMIN_STEP },
  whatsappPagination: { page: 1, totalPages: 1, total: 0, limit: ADMIN_STEP },
  orderStats: { total_orders: 0, pending_orders: 0, total_customers: 0, turnover_total_net: 0, turnover_today_net: 0 },
  orderFilters: { q: "", status: "", page: 1, limit: ADMIN_STEP },
  bestMode: "flagged",
  newMode: "flagged",
  settings: {
    store_name: "VLERA Luxury Home",
    phone: "075465888",
    email: "vlerahomemk@gmail.com",
    instagram_url: "https://www.instagram.com/vlerahomee?igsh=dDBudTY5dmwyM240",
    free_shipping_threshold: String(FREE_SHIPPING_THRESHOLD_FALLBACK)
  },
  adminVisible: {
    categories: ADMIN_STEP,
    zones: ADMIN_STEP,
    slides: ADMIN_STEP,
    customers: ADMIN_STEP,
    contacts: ADMIN_STEP,
    whatsapp: ADMIN_STEP
  }
};

let sliderTimer = null;
const GMAIL_ICON_DATA_URI = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALsAAACUCAMAAAD8tKi7AAABKVBMVEXs7e/sQjVChfY0qFXHFhD6vAU+g/dSju8wp1FCrGLX6ODu7u3b4/Dt7PA4gfhpt4J0o+r29/TQJBvlNDD2nxz09feOsOyHxJrHNTTGCwDt5tPp2tz2wCjs8vTrPS/jb2jqlIv3wjzoopzuwsDfVUviKxntnpXkfHXktbLsOCjmZlvorKfgRzrnKRLlioTnuxHjwcHboqPUkJHw26by047v37Lx7eLrzsvKcnC6Kyq/ExO+R0Pyy2vz5r/PbW23AADz0nm/IyH0x1bWiYXKXFbzwGO4RFPevjBsfsmYPWy4tR5nr1KIU42Vrydob76uKD9mqThSetxQqEONSX6suCyNsjepL0l3X5+kNVTLuCB3qzWgO2B2Ya2RY46gnkxmmO5atHOmwvOi0rA6TThNAAAGAUlEQVR4nO3cDVPbNhgHcNspkOGoJd0MC0YCEpzEcRLKS+OWl9KWbmwMKLB1HewVvv+HmOQQyIskJ7KMxZ3+d71r72Ln14fHiiwrGIaOjo6Ojo6Ojo6Ojo6Ojo6OqgF3f2TF7p30USL5jSCEjgOh3JNS3whEkXc+B7za2NzcrLtOqnoA7MWtbZzXHRm1J6dwwjdvd0o4z3Z263Y6xY+avLO1OtXN0t5+ERc/4X8A2u67A8zuplQieinagRCmfS+PsreY7JT4EnXquz34nf7QhvKvWgA776cGs/o64Tlh/cMAnejfhfIrD/Y/Tg1naStRjWB4MEzH+J0N6dfs9oicZD8JHrwdpWP8waELJY7CYHGPSp9a7Yi/ibNJoxP9p7Aor/SUfrnLtvClBd1dhv1Z6cNGUZIcbi+x6FOri8AWO6uzwaKTvnkDIK6K4KlJyKE2dH9gynHEL9dDth3rGxUj8WgJK43vePb3grWB7iee/SVqlhN+TkGn3PS59o8dUTuz3SO7iVDbTYKHnTZC33Ltq4KfrtD9nm83TX+tItzw0Kis+abJty+Jzgzi7SYycd8I8aFdxkdnacelr4n0DYBuzSf0TO2kb5xJz2w7Ub9kbjeRVwUTlR5PRKstZKpgN02vFk5SehjWvPtjs7abaK1OKj/eJ5VT7/WLEnY81FfHHW2cqodMleym2VqOvSUhPxYYLrcGjlPBjsebIK7pgeEE/f2ijJ1MEWLmN9BeQchU0Y7Hmwavb4ARNvyRY9KxQ/fHCe2m3wwMlh4aQXOUHmM/WhScZRd++rnE1tPspu+vUKcINp4EjPZLrP34l1kxul2YsU7YeKod66njDYC0fomzn+a/mRW5pwcA26ets88sPMNu+l5AGeqDl7Sic+1H5zlsF+sZgOtuWResvmHZ8VA/fEsC3XaL9WKm/fgyT+xCdCOqO87JDhXPtuO+qfTjwStGv3Ds66f5XC65ndE3HDu+qQggtO3o5w0d6vjCtx+dE3pi+/S0NfMrpW94djJFuOsb6C4z+4Vp/+0yJ8Ue5WR0cY9vN/1GxcF1dyoNj/s6in39SwSXZbfOfh/Gx9hN3yyDaBGD/7JR+9V5jy7Jbl0M902cHXd9LaxRP4+4dtwvOcl2y/o62DfxdjzUxxR91L7+JZeTbI/+cvZHaTL7OBm09/WL1LoP9U0a9v5+kWon//j68AhHvn39mnDz6dQd+y/+7JVeuv2qW/TU7LhvelNLyfb106F+ScFuWX91xxu59vXr/Chdvt3q9o1U+zGl6KnYp2fI1FKifemUVvRU7KRvPpfk2Y+u6fJU7NNR38iyX10yqp5O3fG82PrbjJuqjBPU/IcpT6lnLOv5HOvueZL4jfBFFvYi5y50zOA7WycbO7TLY0wUOUX3AhsQ+6P2e9dOVnUT9I0frQBmZAfkbnTFF9OjaAUNZGg3IOCuArCL3gzIojHIrmei4L6ZeLTE/UIOBUbGdmhXY+9KB4PQSnelPnM7WT1am6D06OEJSfZ2nHCZvwrTH+9hpVgBO75oi+0xK49Q+2GnnAJ2ooD1tXHwfvdJrFJ2nP6n1cx+qYVO34q6MnbDLrf4Qz3yqvbAswB17IYTDj89HeqXimOoajfIrhhm0Sk7bVSy4ylClTFF8Gk745Sy41SofYP7BYw+slfNDt22NzxaIo++o081uzH6wAA1N+jbh5Wzk/Fm4EGN16gwnvCqZ8eiTvt+QxjCN6WcVypmJ4FBM8Ij1AzYezvUtJMNSqTpPe52JkXt5Fa25bfo2zpUt+NLNmjGbMNS1270Hss/RXtslLYD/vc1lLbHRNu1Xdu1Xdu1/SnaRTam2orYRfKk7Ubh38zt/wn2u1GYy9z+QvSrjvZNxvZ8/lb4O6a8hn8Uu+j2d4Nf+Eew47JP/C3Hh8D553f7OtOxG91n8qyyLyT6SjWct56nWHe2Hf8w8gsxd+qxpy7MRTt9yH6fgUi0U5Mjw2MyO7CLhZt5Wm6KUn6rhXO7QMvtrAOMhHXHsYvUyICTOPQ82m930tHR0dHR0dHR0dHR0dHR0dERzf8cYP/aQjVC0wAAAABJRU5ErkJggg==";

function getBusinessEmail() {
  return "vlerahomemk@gmail.com";
}

function getMailtoUrl() {
  const email = getBusinessEmail();
  return `mailto:${email}`;
}

function gmailIconMarkup() {
  return `
    <img class="gmail-icon" src="${GMAIL_ICON_DATA_URI}" alt="">
  `;
}

function applyGmailAnchor(a) {
  if (!a) return;
  a.setAttribute("href", getMailtoUrl());
  a.removeAttribute("target");
  a.removeAttribute("rel");
  a.classList.add("gmail-link");
  const iconOnly = a.classList.contains("insta-link-only") || a.classList.contains("wa-link-only") || a.classList.contains("insta-float-btn") || a.classList.contains("wa-float-btn");
  const label = getBusinessEmail();
  const hasSpan = a.querySelector("span");
  if (iconOnly) {
    a.innerHTML = gmailIconMarkup();
    return;
  }
  if (hasSpan) {
    hasSpan.textContent = label;
    if (!a.querySelector(".gmail-icon")) a.insertAdjacentHTML("afterbegin", gmailIconMarkup());
    return;
  }
  a.innerHTML = `${gmailIconMarkup()}<span>${label}</span>`;
}

function freeShippingThreshold() {
  const parsed = Number(state.settings?.free_shipping_threshold);
  if (!Number.isFinite(parsed) || parsed < 0) return FREE_SHIPPING_THRESHOLD_FALLBACK;
  return parsed;
}

function resolveShippingFee(subtotal, zoneFee) {
  const safeSubtotal = Number(subtotal || 0);
  const safeZoneFee = Number(zoneFee || 0);
  return safeSubtotal >= freeShippingThreshold() ? 0 : safeZoneFee;
}

function deliveryDaysByZoneName(zoneName) {
  const key = String(zoneName || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim();
  if (!key) return "";
  if (key.includes("maqedoni") || key.includes("macedonia") || key.includes("makedonija")) return "2-4";
  if (key.includes("kosov")) return "5-8";
  if (key.includes("shqiperi") || key.includes("albania")) return "8-12";
  if (key.includes("bujanoc") || key.includes("bujanovac")) return "10-16";
  return "";
}

function getLang() {
  return "sq";
}

// Shop language chosen by the customer (mk default, sq, en), see assets/js/i18n.js. The page scripts below
// still write Albanian texts (getLang() stays "sq"); i18n.js translates them as they appear.
function uiLang() {
  return window.VleraI18n?.lang?.() || "sq";
}

// Database texts in the shop language: field_mk / field_en, falling back to the Albanian field.
function pickLang(obj, field) {
  const lang = uiLang();
  if (lang !== "sq") {
    const value = String(obj?.[`${field}_${lang}`] || "").trim();
    if (value) return value;
  }
  return String(obj?.[field] || "");
}

const SLUG_CYR = { а: "a", б: "b", в: "v", г: "g", д: "d", ѓ: "gj", е: "e", ж: "zh", з: "z", ѕ: "dz", и: "i", ј: "j", к: "k", л: "l", љ: "lj", м: "m", н: "n", њ: "nj", о: "o", п: "p", р: "r", с: "s", т: "t", ќ: "kj", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", џ: "dj", ш: "sh", й: "j", я: "ja", ю: "ju", ы: "y", э: "e", ё: "e", ь: "", ъ: "" };
function slugify(text) {
  const s = String(text || "")
    .toLowerCase()
    .replace(/[\u0400-\u04FF]/g, (ch) => SLUG_CYR[ch] ?? "")
    .replace(/ë/g, "e").replace(/ç/g, "c")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  return s || "produkt";
}

// /p/<id>/<slug>: the address search engines index (server-rendered, see seoRoutes.js); the language
// stays in the visitor's own choice, so no ?lang here.
function productHref(product) {
  const id = Number(product?.id || product?.product_id || 0);
  if (!id) return "#";
  return `/p/${id}/${slugify(product?.title_mk || product?.title || product?.product_title || "")}`;
}

function productTitle(product) {
  return pickLang(product, "title");
}

function productDescription(product) {
  return pickLang(product, "description");
}

function categoryLabel(category) {
  return pickLang(category, "name");
}

function productCategoryLabel(product) {
  return pickLang(product, "category_name");
}

function setLang(lang) {
  localStorage.removeItem(LANG_KEY);
  document.documentElement.lang = uiLang();
}

function t(key) {
  const lang = getLang();
  return I18N[lang]?.[key] || I18N.sq[key] || key;
}

function ensureOffersNavLinks() {
  document.querySelectorAll(".header .nav").forEach((nav) => {
    if (nav.querySelector("a[href='offers.html']")) return;
    const shopLink = nav.querySelector("a[href='shop.html']");
    const link = document.createElement("a");
    link.href = "offers.html";
    link.id = "i18n-nav-offers";
    link.textContent = "Ofertat";
    if (shopLink && shopLink.nextSibling) nav.insertBefore(link, shopLink.nextSibling);
    else nav.appendChild(link);
  });
}

function setText(selector, value) {
  const el = document.querySelector(selector);
  if (el) el.textContent = value;
}

function normalizeOrderStatus(status) {
  const key = String(status || "").trim();
  return ORDER_STATUS_MAP[key] || key || "Porosia e Pranuar";
}

function getOrderStatusMeta(status) {
  const normalized = normalizeOrderStatus(status);
  if (normalized === "E Dorezuar") return { cls: "done", text: normalized };
  if (normalized === "Ne Transport") return { cls: "shipping", text: normalized };
  if (normalized === "E Anuluar") return { cls: "cancelled", text: normalized };
  return { cls: "received", text: "Porosia e Pranuar" };
}

function getOrderStatusNote(status) {
  const mk = getLang() === "mk";
  const normalized = normalizeOrderStatus(status);
  if (normalized === "Ne Transport") {
    return mk
      ? "Stafi yne e ka derguar porosine ne transport. Ju lutem pritni dorezimin."
      : "Stafi yne e ka derguar porosine ne transport. Ju lutem pritni dorezimin.";
  }
  if (normalized === "E Dorezuar") {
    return mk
      ? "Porosia juaj eshte dorezuar me sukses. Faleminderit per besimin."
      : "Porosia juaj eshte dorezuar me sukses. Faleminderit per besimin.";
  }
  if (normalized === "E Anuluar") {
    return mk
      ? "Kjo porosi eshte anuluar. Na kontaktoni nese deshironi ta riaktivizoni."
      : "Kjo porosi eshte anuluar. Na kontaktoni nese deshironi ta riaktivizoni.";
  }
  return mk
    ? "Porosia juaj eshte pranuar nga stafi yne dhe aktualisht eshte ne transport."
    : "Porosia juaj eshte pranuar nga stafi yne dhe aktualisht eshte ne transport.";
}

function setAttr(selector, attr, value) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

function normalizePhoneInput(value) {
  let raw = String(value || "").replace(/[^\d+]/g, "");
  const hasPlus = raw.startsWith("+");
  raw = raw.replace(/\+/g, "");
  const digits = raw.slice(0, 15);
  return hasPlus ? `+${digits}` : digits;
}

function isValidPhoneDigits(value) {
  const normalized = normalizePhoneInput(value);
  if (!/^\+?\d+$/.test(normalized)) return false;
  const digitCount = normalized.replace(/\D/g, "").length;
  return digitCount >= 6 && digitCount <= 15;
}

function ratingStarsMarkup(value) {
  const numeric = Number(value || 0);
  const safe = Number.isFinite(numeric) ? Math.max(0, Math.min(5, numeric)) : 0;
  const widthPct = (safe / 5) * 100;
  return `
    <span class="stars-rail" aria-hidden="true">
      <span class="stars-base">★★★★★</span>
      <span class="stars-fill" style="width:${widthPct.toFixed(1)}%">★★★★★</span>
    </span>
  `;
}

function relocateHeaderSearchForms() {
  const header = document.querySelector(".header");
  if (!header) return;
  const isMobile = window.matchMedia("(max-width: 760px)").matches;
  const headerActions = document.querySelector(".header .header-actions");
  if (!headerActions) return;

  let row = document.querySelector("#header-search-row");
  if (!row) {
    row = document.createElement("section");
    row.id = "header-search-row";
    row.className = "header-search-row";
    row.innerHTML = `
      <div class="container">
        <div class="header-search-slot"></div>
      </div>
    `;
    header.insertAdjacentElement("afterend", row);
  }

  const slot = row.querySelector(".header-search-slot");
  if (!slot) return;

  if (isMobile) {
    document.querySelectorAll(".header .header-actions form[data-search-form]").forEach((form) => {
      const input = form.querySelector("input[name='q']");
      if (input && !input.dataset.origStyle) {
        input.dataset.origStyle = input.getAttribute("style") || "";
      }
      if (input) input.removeAttribute("style");
      form.classList.add("header-search-form");
      form.dataset.relocated = "1";
      slot.appendChild(form);
    });
    row.style.display = slot.children.length > 0 ? "" : "none";
    return;
  }

  Array.from(slot.querySelectorAll("form[data-search-form]")).forEach((form) => {
    const input = form.querySelector("input[name='q']");
    if (input) {
      const oldStyle = input.dataset.origStyle || "";
      if (oldStyle) input.setAttribute("style", oldStyle);
      else input.removeAttribute("style");
    }
    form.classList.remove("header-search-form");
    form.dataset.relocated = "";
    headerActions.prepend(form);
  });
  row.style.display = "none";
}

function ensureLanguageSwitcher() {
  document.querySelectorAll("#lang-switch").forEach((el) => el.remove());
  document.querySelectorAll("#lang-label").forEach((el) => el.remove());
  const flagWrap = document.querySelector("#lang-flag");
  if (flagWrap?.parentElement) flagWrap.parentElement.remove();
}

function ensureHeaderTrackShortcut() {
  const actions = document.querySelector(".header .header-actions");
  if (!actions) return;
  let link = actions.querySelector("#header-track-shortcut");
  if (!link) {
    link = document.createElement("a");
    link.id = "header-track-shortcut";
    link.className = "header-track-shortcut";
    link.href = "track-order.html";
    link.setAttribute("aria-label", "Porosia Ime");
    link.innerHTML = `<span class="track-shortcut-icon">📦</span><span class="track-shortcut-text">Porosia Ime</span>`;
    actions.prepend(link);
  } else {
    link.setAttribute("href", "track-order.html");
    link.innerHTML = `<span class="track-shortcut-icon">📦</span><span class="track-shortcut-text">Porosia Ime</span>`;
  }
}

function ensureInstagramFloatingButton() {
  let a = document.querySelector(".insta-float-btn");
  if (!a) {
    a = document.createElement("a");
    a.className = "insta-float-btn";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", "Instagram Vlera Home");
    a.innerHTML = `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm8.58 2a1.17 1.17 0 1 0 0 2.33 1.17 1.17 0 0 0 0-2.33ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"/>
    </svg>
  `;
    document.body.appendChild(a);
  }
  a.href = state.settings.instagram_url || "https://www.instagram.com/vlerahomee?igsh=dDBudTY5dmwyM240";
}

function getWhatsAppUrl() {
  const rawPhone = String(state.settings.phone || "075465888");
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "https://wa.me/38975465888";
  const normalized = digits.startsWith("0") ? `389${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

function ensureWhatsAppFloatingButton() {
  let a = document.querySelector(".wa-float-btn");
  if (!a) {
    a = document.createElement("a");
    a.className = "wa-float-btn";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", "WhatsApp Vlera Home");
    a.innerHTML = `
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19.1 4.9A9.8 9.8 0 0 0 3.6 16.5L2 22l5.7-1.5a9.8 9.8 0 0 0 4.6 1.2h.1A9.9 9.9 0 0 0 19.1 4.9Zm-6.7 15.2h-.1a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3.4.9.9-3.3-.2-.3a8.2 8.2 0 1 1 7.3 4Zm4.5-6.1c-.2-.1-1.2-.6-1.4-.7-.2-.1-.3-.1-.5.1-.1.2-.5.7-.6.8-.1.1-.2.1-.4 0a6.7 6.7 0 0 1-2-1.2 7.3 7.3 0 0 1-1.4-1.8c-.1-.2 0-.3.1-.4l.3-.3.2-.3a.4.4 0 0 0 0-.4c0-.1-.5-1.3-.7-1.8-.2-.5-.4-.4-.5-.4h-.4a.8.8 0 0 0-.6.3c-.2.2-.8.8-.8 1.9s.8 2.1 1 2.3c.1.1 1.5 2.4 3.7 3.3.5.2.9.4 1.2.5.5.2.9.2 1.2.1.4-.1 1.2-.5 1.3-1 .2-.5.2-.9.1-1-.1-.1-.2-.1-.4-.2Z"/>
      </svg>
    `;
    document.body.appendChild(a);
  }
  a.href = getWhatsAppUrl();
}

function ensureGmailFloatingButton() {
  let a = document.querySelector(".gmail-float-btn");
  if (!a) {
    a = document.createElement("a");
    a.className = "gmail-float-btn";
    a.setAttribute("aria-label", "Gmail Vlera Home");
    a.innerHTML = gmailIconMarkup();
    document.body.appendChild(a);
  }
  a.href = getMailtoUrl();
}

function ensureInstagramDirectLinks() {
  const webUrl = state.settings.instagram_url || "https://www.instagram.com/vlerahomee?igsh=dDBudTY5dmwyM240";
  document.querySelectorAll(`a[href*="instagram.com"], .insta-link-only, .social-ig, #contact-instagram-link`).forEach((a) => {
    a.setAttribute("href", webUrl);
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
  });
}

function ensureTrustBar() {
  const header = document.querySelector(".header");
  if (!header || document.querySelector("#global-trust-bar")) return;
  const bar = document.createElement("div");
  bar.id = "global-trust-bar";
  bar.className = "trust-inline-bar";
  bar.innerHTML = `
    <div class="container trust-inline-inner">
      <span class="trust-pill" id="trust-cash-label">Vetem Cash ne Dorezim</span>
      <span class="trust-pill" id="trust-free-label">Poste falas mbi ${money(freeShippingThreshold())}</span>
    </div>
  `;
  header.insertAdjacentElement("afterend", bar);
}

function applyBusinessSettings() {
  const phone = state.settings.phone || "075465888";
  const email = state.settings.email || getBusinessEmail();
  const instagramUrl = state.settings.instagram_url || "https://www.instagram.com/vlerahomee?igsh=dDBudTY5dmwyM240";

  const phoneEl = document.querySelector("#contact-phone-text");
  if (phoneEl) phoneEl.textContent = `Tel: ${phone}`;
  const emailEl = document.querySelector("#contact-email-text");
  if (emailEl) emailEl.textContent = `Email: ${email}`;
  const igEl = document.querySelector("#contact-instagram-link");
  if (igEl) igEl.setAttribute("href", instagramUrl);
  const waEl = document.querySelector("#contact-whatsapp-link");
  if (waEl) waEl.setAttribute("href", getWhatsAppUrl());

  ensureInstagramFloatingButton();
  ensureWhatsAppFloatingButton();
  ensureGmailFloatingButton();
  ensureInstagramDirectLinks();
  ensureWhatsAppDirectLinks();
  bindWhatsAppCaptureLinks();
  ensureGmailDirectLinks();
  applyI18n();
}

function applyI18n() {
  ensureOffersNavLinks();
  ensureLanguageSwitcher();
  ensureHeaderTrackShortcut();
  ensureHeaderAccountButton();
  const mk = getLang() === "mk";
  const switchFlag = document.querySelector("#lang-flag img");
  if (switchFlag) {
    switchFlag.src = mk ? "./assets/flags/mk.svg" : "./assets/flags/al.svg";
    switchFlag.alt = mk ? "MK" : "AL";
  }
  setText("#lang-label", t("lang_label"));
  setText(".header .nav a[href='index.html']", t("nav_home"));
  setText(".header .nav a[href='shop.html']", t("nav_shop"));
  setText(".header .nav a[href='offers.html']", mk ? "Ponudi" : "Ofertat");
  setText(".header .nav a[href='categories.html']", t("nav_categories"));
  setText(".header .nav a[href='about.html']", t("nav_about"));
  setText(".header .nav a[href='contact.html']", t("nav_contact"));
  setText("#i18n-nav-track", mk ? "📦 Porosia Ime" : "📦 Porosia Ime");
  document.querySelectorAll("form[data-search-form] input[name='q']").forEach((el) => el.setAttribute("placeholder", t("search_placeholder")));
  setAttr(".header .cart-btn", "aria-label", t("nav_cart"));
  document.querySelectorAll(".lang-sq").forEach((el) => (el.style.display = getLang() === "sq" ? "" : "none"));
  document.querySelectorAll(".lang-mk").forEach((el) => (el.style.display = getLang() === "mk" ? "" : "none"));

  const page = currentPageFile();
  if (page === "shop.html") {
    setText(".topbar", mk ? "Prelistaj proizvodi" : "Shfleto produktet");
    setText(".page-head h1", mk ? "Prodavnica" : "Shop");
    setAttr("#shop-search", "placeholder", mk ? "Prebaraj proizvod..." : "Kerko produkt...");
    setText("#shop-category option[value='']", mk ? "Site proizvodi" : "Te gjitha produktet");
    setText("#shop-sort option[value='newest']", mk ? "Najnovi" : "Me te rejat");
    setText("#shop-sort option[value='price_asc']", mk ? "Cena rastecki" : "Cmimi ne rritje");
    setText("#shop-sort option[value='price_desc']", mk ? "Cena opagjacki" : "Cmimi ne ulje");
    setAttr("#shop-min-price", "placeholder", mk ? "Cena min" : "Cmimi min");
    setAttr("#shop-max-price", "placeholder", mk ? "Cena max" : "Cmimi max");
  }
  if (page === "categories.html") {
    setText(".topbar", mk ? "Kategorii na prodavnicata" : "Kategorite e dyqanit");
    setText(".page-head h1", mk ? "Site kategorii" : "Te gjitha kategorite");
  }
  if (page === "cart.html") {
    setText(".topbar", mk ? "Kosnicka na klientot" : "Shporta e klientit");
    setText(".page-head h1", mk ? "Kosnicka" : "Shporta");
  }
  if (page === "checkout.html") {
    setText(".page-head h1", mk ? "Naplata" : "Checkout");
    setText("#checkout-form h3", mk ? "Podatoci za naracka" : "Te dhenat e porosise");
    setAttr("#checkout-form [name='fullName']", "placeholder", mk ? "Ime i prezime" : "Emri dhe Mbiemri");
    setAttr("#checkout-form [name='phone']", "placeholder", mk ? "Telefonski broj" : "Numri i telefonit");
    setAttr("#checkout-form [name='city']", "placeholder", mk ? "Grad" : "Qyteti");
    setAttr("#checkout-form [name='address']", "placeholder", mk ? "Adresa" : "Adresa");
    setAttr("#checkout-form [name='social']", "placeholder", mk ? "Instagram/Facebook (opcionalno)" : "Instagram/Facebook (opsionale)");
    setAttr("#checkout-form [name='note']", "placeholder", mk ? "Dopolnitelna zabeleska" : "Shenim shtese");
    setText("#checkout-form [name='deliveryZone'] option[value='']", t("choose_zone"));
    setText("#checkout-form button[type='submit']", mk ? "Potvrdi naracka" : "Konfirmo porosine");
    setText("#checkout-trust-cash", mk ? "Samo kesh pri dostava" : "Vetem Cash ne Dorezim");
    setText("#checkout-trust-free", mk ? ("Besplatna posta nad " + money(freeShippingThreshold())) : ("Poste falas mbi " + money(freeShippingThreshold())));
  }
  if (page === "track-order.html") {
    setText(".topbar", mk ? "📦 Porosia Ime" : "📦 Porosia Ime");
    setText(".page-head h1", mk ? "📦 Porosia Ime" : "📦 Porosia Ime");
    setText("#track-order-lead", mk ? "Vnesi go kodot na narackata za status." : "Shkruaj kodin e porosise per te pare statusin.");
    setAttr("#track-order-form [name='trackingCode']", "placeholder", mk ? "Kod na tvojata naracka" : "Kodi i porosise tende");
    setText("#track-order-submit", mk ? "Prikazi status" : "Shiko Statusin");
  }
  if (page === "index.html") {
    setText("#i18n-hero-title", mk ? "Elegancija za sekoja trpeza" : "Elegance per cdo tryeze");
    setText("#i18n-hero-desc", mk ? "Otkrij ja nasata premium kolekcija za kujna i dekor." : "Zbulo koleksionin tone premium per kuzhine dhe dekor, me produkte elegante per cdo shtepi moderne.");
    setText("#i18n-hero-btn-products", mk ? "Vidi proizvodi" : "Shiko Produktet");
    setText("#i18n-hero-btn-offers", mk ? "Vidi ponudi" : "Shiko Ofertat");
    setText("#i18n-hero-btn-categories", mk ? "Vidi kategorii" : "Shiko Kategorite");
    setText("#i18n-home-categories-title", mk ? "Glavni kategorii" : "Kategorite Kryesore");
    setText("#i18n-shipping-title", mk ? "Trosoci za dostava" : "Tarifat e Dergeses");
  }
  setText("#trust-cash-label", mk ? "Samo cash pri dostava" : "Vetem Cash ne Dorezim");
  setText("#trust-free-label", mk ? ("Besplatna posta nad " + money(freeShippingThreshold())) : ("Poste falas mbi " + money(freeShippingThreshold())));
}


function currencyLabel() {
  const lang = uiLang();
  return lang === "mk" ? "\u0434\u0435\u043d" : lang === "en" ? "MKD" : "den";
}

// Whole denars with a thousands dot: "1.415 ден" (mk) / "1.415 den" (sq) / "1.415 MKD" (en).
function money(v) {
  return `${Math.round(Number(v || 0)).toLocaleString("de-DE")} ${currencyLabel()}`;
}

// Price-filter chips: "under X" limits in the shop currency.
function priceChipLimit(chip) {
  if (chip === "under25") return 1500;
  if (chip === "under50") return 3000;
  return null;
}

// Texts that contain amounts: free-shipping threshold, delivery fees on the home page, price chips.
function renderCurrencyTexts() {
  document.querySelectorAll("[data-free-shipping-amount]").forEach((el) => { el.textContent = money(freeShippingThreshold()); });
  document.querySelectorAll("[data-zone-fee]").forEach((el) => {
    const zone = (state.deliveryZones || []).find((z) => z.slug === el.dataset.zoneFee);
    if (zone) el.textContent = money(zone.fee);
  });
  document.querySelectorAll("[data-shop-chip='under25'], [data-shop-chip='under50']").forEach((btn) => {
    const lang = getLang();
    const prefix = lang === "mk" ? "\u041f\u043e\u0434" : lang === "en" ? "Under" : "N\u00ebn";
    btn.textContent = `${prefix} ${money(priceChipLimit(btn.dataset.shopChip))}`;
  });
}

function fmtSkopjeDate(value) {
  if (!value) return "-";
  let raw = String(value).trim();
  if (!raw) return "-";
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)) {
    raw = `${raw.replace(" ", "T")}Z`;
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "-";
  try {
    return new Intl.DateTimeFormat("sq-AL", {
      timeZone: "Europe/Skopje",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }).format(d);
  } catch {
    return d.toLocaleString("sq-AL");
  }
}

function toImageUrl(path) {
  if (!path) return "";
  const raw = String(path || "").trim();
  const lower = raw.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:text/html")) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    try {
      const parsed = new URL(raw);
      const pathname = String(parsed.pathname || "");
      const idx = pathname.toLowerCase().indexOf("/uploads/");
      if (idx >= 0) {
        const normalizedUploadsPath = pathname.slice(idx);
        return encodeURI(`${UPLOADS_ORIGIN}${normalizedUploadsPath}`);
      }
    } catch {
      // keep original absolute URL below
    }
    return encodeURI(raw);
  }
  if (raw.startsWith("/uploads/")) return encodeURI(`${UPLOADS_ORIGIN}${raw}`);
  if (raw.startsWith("/")) return encodeURI(`${API_ORIGIN}${raw}`);
  if (/^[a-zA-Z]+:/.test(raw)) return "";
  const normalized = raw.replace(/^\.?\//, "");
  if (normalized.toLowerCase().startsWith("uploads/")) {
    return encodeURI(`${UPLOADS_ORIGIN}/${normalized}`);
  }
  return encodeURI(`${API_ORIGIN}/${normalized}`);
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function showOrderSuccessNotice(orderData = null) {
  const mk = getLang() === "mk";
  const title = mk ? "Porosia u pranua" : "Porosia u pranua";
  const text = mk
    ? "Faleminderit! Porosia juaj u regjistrua me sukses. Do t'ju kontaktojme shpejt."
    : "Faleminderit! Porosia juaj u regjistrua me sukses. Do t'ju kontaktojme shpejt.";
  const orderNo = escapeHtml(orderData?.order_number || "");
  const trackingCode = escapeHtml(orderData?.tracking_code || "");

  const old = document.querySelector("#order-success-notice");
  if (old) old.remove();

  const wrap = document.createElement("div");
  wrap.id = "order-success-notice";
  wrap.className = "order-success-notice";
  wrap.innerHTML = `
    <div class="order-success-card">
      <div class="order-success-icon">&#10003;</div>
      <h3>${title}</h3>
      <p>${text}</p>
      ${orderNo && trackingCode ? `<p><strong>Nr:</strong> ${orderNo} | <strong>Kodi:</strong> ${trackingCode}</p>` : ""}
    </div>
  `;
  document.body.appendChild(wrap);
}
function showContactSuccessNotice() {
  const mk = getLang() === "mk";
  const title = mk ? "Mesazhi eshte derguar me sukses!" : "Mesazhi eshte derguar me sukses!";
  const text = mk
    ? "Faleminderit! Do t'ju kontaktojme sa me shpejt."
    : "Faleminderit! Do t'ju kontaktojme sa me shpejt.";

  const old = document.querySelector("#contact-success-notice");
  if (old) old.remove();

  const wrap = document.createElement("div");
  wrap.id = "contact-success-notice";
  wrap.className = "order-success-notice";
  wrap.innerHTML = `
    <div class="order-success-card">
      <div class="order-success-icon contact-success-icon">&#9993;</div>
      <h3>${title}</h3>
      <p>${text}</p>
    </div>
  `;
  wrap.addEventListener("click", () => wrap.remove());
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 2200);
}

function showWhatsAppSuccessNotice() {
  const old = document.querySelector("#wa-success-notice");
  if (old) old.remove();
  const wrap = document.createElement("div");
  wrap.id = "wa-success-notice";
  wrap.className = "order-success-notice";
  wrap.innerHTML = `
    <div class="order-success-card">
      <div class="order-success-icon contact-success-icon">&#10003;</div>
      <h3>Mesazhi u dergua me sukses!</h3>
      <p>Faleminderit. Mesazhi juaj u ruajt dhe do t'ju kontaktojme shpejt.</p>
    </div>
  `;
  wrap.addEventListener("click", () => wrap.remove());
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 2200);
}

function showInlineToast(message, type = "success") {
  const old = document.querySelector("#inline-toast");
  if (old) old.remove();
  const toast = document.createElement("div");
  toast.id = "inline-toast";
  toast.className = `inline-toast inline-toast--${type}`;
  toast.innerHTML = `
    <span class="inline-toast-icon">${type === "success" ? "&#10003;" : "!"}</span>
    <span class="inline-toast-text">${escapeHtml(message)}</span>
  `;
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 220);
  }, 1700);
}

function clearAdminToken() {
  // Cookie-based auth only.
}

function isAdminPage() {
  const page = currentPageFile();
  return page === "admin.html" || !!document.querySelector(".admin-shell");
}

function setAdminUiLocked(locked) {
  if (!isAdminPage()) return;
  const shell = document.querySelector("#admin-shell") || document.querySelector(".admin-shell");
  const auth = document.querySelector("#admin-auth-screen");
  if (shell) shell.classList.toggle("admin-shell--locked", !!locked);
  if (auth) auth.style.display = locked ? "grid" : "none";
}

async function adminLogin(email, password) {
  let response;
  try {
    response = await fetch(`${API_BASE}/admin/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
  } catch {
    throw new Error("Backend nuk u lidh. Nise backend-in ne portin 4000.");
  }
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok || !payload.success) {
    const fallback = response.status === 404
      ? "Backend nuk eshte redeploy me /api/admin/login."
      : `Admin login deshtoi (HTTP ${response.status}).`;
    throw new Error(payload?.message || fallback);
  }
  return payload.data || {};
}

async function checkAdminSession() {
  try {
    const response = await fetch(`${API_BASE}/admin/session`, {
      method: "GET",
      credentials: "include"
    });
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    return !!(response.ok && payload?.success);
  } catch {
    return false;
  }
}

async function ensureAdminSession() {
  if (!isAdminPage()) return true;
  const hasSession = await checkAdminSession();
  if (hasSession) {
    setAdminUiLocked(false);
    clearAdminToken();
    return true;
  }

  clearAdminToken();
  setAdminUiLocked(true);
  const form = document.querySelector("#admin-login-form");
  const emailInput = document.querySelector("#admin-login-email");
  const passInput = document.querySelector("#admin-login-password");
  const passToggle = document.querySelector("#admin-password-toggle");
  const submitBtn = document.querySelector("#admin-login-submit");
  const errorEl = document.querySelector("#admin-login-error");

  if (!form || !emailInput || !passInput) {
    throw new Error("Forma e login admin mungon.");
  }

  emailInput.value = "";
  passInput.value = "";
  if (passToggle && !passToggle.dataset.bound) {
    passToggle.dataset.bound = "1";
    passToggle.onclick = () => {
      const show = passInput.type === "password";
      passInput.type = show ? "text" : "password";
      passToggle.textContent = show ? String.fromCodePoint(0x1F648) : String.fromCodePoint(0x1F441);
      passToggle.setAttribute("aria-label", show ? "Fsheh password" : "Shfaq password");
    };
  }

  errorEl.textContent = "";
  return new Promise((resolve) => {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const email = String(emailInput.value || "").trim();
      const password = String(passInput.value || "").trim();
      if (!email || !password) {
        errorEl.textContent = "Shkruaj email dhe password.";
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = "Duke hyre...";
      errorEl.textContent = "";
      try {
        await adminLogin(email, password);
        const active = await checkAdminSession();
        if (!active) throw new Error("Session admin nuk u krijua.");
        clearAdminToken();
        setAdminUiLocked(false);
        passInput.value = "";
        resolve(true);
      } catch (error) {
        errorEl.textContent = error?.message || "Login deshtoi.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Hyr ne Admin";
      }
    };
  });
}

function ensureWhatsAppDirectLinks() {
  const waUrl = getWhatsAppUrl();
  document.querySelectorAll(`a[href*="wa.me"], a[href*="api.whatsapp.com"], .wa-link-only, .social-wa, #contact-whatsapp-link`).forEach((a) => {
    a.setAttribute("href", waUrl);
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
  });
}

function ensureGmailDirectLinks() {
  const email = state.settings.email || getBusinessEmail();
  const mailto = `mailto:${email}`;

  document.querySelectorAll(".social-pair-inline").forEach((wrap) => {
    let a = wrap.querySelector(".gmail-link-only");
    if (!a) {
      a = document.createElement("a");
      a.className = "gmail-link-only";
      a.setAttribute("aria-label", "Gmail Vlera Home");
      wrap.appendChild(a);
    }
    a.innerHTML = gmailIconMarkup();
    a.setAttribute("href", mailto);
  });

  const socialList = document.querySelector(".social-ig")?.closest("ul");
  if (socialList) {
    let item = socialList.querySelector(".social-gmail")?.closest("li");
    if (!item) {
      item = document.createElement("li");
      item.innerHTML = `<a class="social-gmail" href="${mailto}">${gmailIconMarkup()}<span>${email}</span></a>`;
      socialList.appendChild(item);
    }
    const a = item.querySelector(".social-gmail");
    if (a) {
      a.setAttribute("href", mailto);
      const span = a.querySelector("span");
      if (span) span.textContent = email;
      if (!a.querySelector(".gmail-icon")) {
        a.insertAdjacentHTML("afterbegin", gmailIconMarkup());
      }
    }
  }

  const contactAside = document.querySelector("#contact-email-text")?.parentElement;
  if (contactAside) {
    const contactEmail = contactAside.querySelector("#contact-email-text");
    if (contactEmail) {
      contactEmail.innerHTML = `Email: <a class="gmail-inline-link" href="${mailto}">${gmailIconMarkup()}<span>${email}</span></a>`;
    }

    let row = contactAside.querySelector("#contact-gmail-row");
    if (!row) {
      row = document.createElement("p");
      row.id = "contact-gmail-row";
      row.style.fontSize = "18px";
      row.style.lineHeight = "1.9";
      row.innerHTML = `Gmail: <a id="contact-gmail-link" class="gmail-inline-link" href="${mailto}">${gmailIconMarkup()}<span>${email}</span></a>`;
      contactAside.appendChild(row);
    }
    const link = row.querySelector("#contact-gmail-link");
    if (link) {
      link.setAttribute("href", mailto);
      link.innerHTML = `${gmailIconMarkup()}<span>${email}</span>`;
    }
  }

  document.querySelectorAll("a[href^='mailto:']").forEach((a) => {
    a.setAttribute("href", mailto);
    if (!a.querySelector(".gmail-icon")) {
      const text = (a.textContent || "").trim() || email;
      a.innerHTML = `${gmailIconMarkup()}<span>${text}</span>`;
      a.classList.add("gmail-inline-link");
    }
  });
}

// Page file of the current address: /p/<id>/<slug> is the product page; Vercel also serves /shop for shop.html.
function currentPageFile() {
  const path = window.location.pathname;
  if (/^\/p\/\d+/.test(path)) return "product.html";
  const last = (path.split("/").pop() || "index.html").toLowerCase();
  return last.endsWith(".html") ? last : `${last}.html`;
}

function getPageSourceName() {
  const file = currentPageFile();
  return file.replace(".html", "");
}

function ensureWhatsAppLeadModal() {
  let overlay = document.querySelector("#wa-lead-overlay");
  if (overlay) return overlay;
  overlay = document.createElement("div");
  overlay.id = "wa-lead-overlay";
  overlay.className = "wa-lead-overlay";
  overlay.innerHTML = `
    <div class="wa-lead-modal" role="dialog" aria-modal="true" aria-labelledby="wa-lead-title">
      <button class="wa-lead-close" type="button" aria-label="Mbyll">&times;</button>
      <h3 id="wa-lead-title">Kontakto Ne WhatsApp</h3>
      <p class="wa-lead-sub">Ju lutem plotesoni te dhenat. Mesazhi ruhet ne sistem dhe dergohet ne WhatsApp.</p>
      <form id="wa-lead-form" class="wa-lead-form">
        <label>
          Emri
          <input name="fullName" type="text" placeholder="Emri juaj">
        </label>
        <label>
          Telefoni
          <input name="phone" type="tel" inputmode="tel" pattern="\\+?[0-9]{6,15}" maxlength="16" placeholder="07X XXX XXX" required>
        </label>
        <label>
          Mesazhi
          <textarea name="message" rows="4" placeholder="Shkruani mesazhin tuaj..." required></textarea>
        </label>
        <div class="wa-lead-actions">
          <button type="button" class="btn wa-cancel-btn">Anulo</button>
          <button type="submit" class="btn btn-primary">Dergo Mesazhin</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);
  return overlay;
}

function openWhatsAppLeadModal(_defaultMessage = "", onSubmit) {
  const overlay = ensureWhatsAppLeadModal();
  const form = overlay.querySelector("#wa-lead-form");
  const closeBtn = overlay.querySelector(".wa-lead-close");
  const cancelBtn = overlay.querySelector(".wa-cancel-btn");
  const messageInput = form?.querySelector("[name='message']");
  const phoneInput = form?.querySelector("[name='phone']");
  if (!form || !messageInput) return;

  if (phoneInput) {
    phoneInput.addEventListener("input", () => {
      phoneInput.value = normalizePhoneInput(phoneInput.value);
    });
  }

  messageInput.value = "";
  overlay.classList.add("show");
  document.body.classList.add("wa-lead-open");
  setTimeout(() => form.querySelector("[name='fullName']")?.focus(), 30);

  const closeModal = () => {
    overlay.classList.remove("show");
    document.body.classList.remove("wa-lead-open");
  };

  const closeViaOverlay = (e) => {
    if (e.target === overlay) closeModal();
  };
  overlay.addEventListener("click", closeViaOverlay, { once: true });
  closeBtn.onclick = closeModal;
  cancelBtn.onclick = closeModal;

  form.onsubmit = async (e) => {
    e.preventDefault();
    const fullName = String(form.querySelector("[name='fullName']")?.value || "").trim();
    const phone = normalizePhoneInput(form.querySelector("[name='phone']")?.value || "");
    const message = String(form.querySelector("[name='message']")?.value || "").trim();
    if (!phone || !message) {
      showInlineToast("Shkruaj telefonin dhe mesazhin.", "warn");
      return;
    }
    if (!isValidPhoneDigits(phone)) {
      showInlineToast("Telefoni duhet te kete vetem numra (6-15).", "warn");
      return;
    }
    await onSubmit({ fullName, phone, message });
    closeModal();
  };
}

function bindWhatsAppCaptureLinks() {
  const selectors = [
    ".wa-link-only",
    ".social-wa",
    ".wa-float-btn",
    "#contact-whatsapp-link",
    `a[href*="wa.me"]`,
    `a[href*="api.whatsapp.com"]`
  ];
  document.querySelectorAll(selectors.join(",")).forEach((link) => {
    if (link.dataset.waCaptureBound === "1") return;
    link.dataset.waCaptureBound = "1";
    link.onclick = async (e) => {
      e.preventDefault();
      const defaultMessage = (link.getAttribute("data-whatsapp-text") || "").trim();
      openWhatsAppLeadModal(defaultMessage, async ({ fullName, phone, message }) => {
        try {
          await api("/whatsapp-messages", {
            method: "POST",
            body: JSON.stringify({
              full_name: fullName || "Klient Website",
              phone,
              message,
              source_page: getPageSourceName()
            })
          });
          showWhatsAppSuccessNotice();
        } catch (error) {
          console.error(error);
          showInlineToast("Mesazhi nuk u dergua.", "warn");
        }
      });
    };
  });
}

async function api(path, options = {}, retried = false) {
  const method = String(options.method || "GET").toUpperCase();
  const fresh = isAdminPage() && method === "GET" ? `${path.includes("?") ? "&" : "?"}_fresh=${Date.now()}` : "";
  const response = await fetch(`${API_BASE}${path}${fresh}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok || !payload.success) {
    if (response.status === 401 && isAdminPage()) {
      clearAdminToken();
      if (!retried) {
        const okSession = await ensureAdminSession();
        if (okSession) {
          return api(path, options, true);
        }
      }
    }
    const fallback = `Request failed: ${path} (HTTP ${response.status})`;
    throw new Error(payload?.message || fallback);
  }
  return payload.data;
}

function analyticsVisitorId() {
  try {
    let id = localStorage.getItem(ANALYTICS_VISITOR_KEY) || "";
    if (!/^[a-f0-9]{32}$/.test(id)) {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(ANALYTICS_VISITOR_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

function sendAnalyticsEvent(eventType, pagePath) {
  const body = JSON.stringify({
    event_type: eventType,
    page_path: pagePath,
    visitor_id: analyticsVisitorId()
  });
  const url = `${API_BASE}/site-analytics/events`;
  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) return;
  } catch {
    // Use fetch when sendBeacon is unavailable.
  }
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
}

/*
  Shop analytics (anonymous, first-party; nothing personal is sent). A visit starts when someone arrives and
  ends after 30 minutes without opening a page; its source (Instagram, Facebook, Google, TikTok, WhatsApp,
  other site, direct) and device are recorded once, and a later purchase carries that same source.
*/
const SHOP_VISIT_KEY = "vlera_shop_visit";
const SHOP_VISIT_GAP_MS = 30 * 60 * 1000;

function detectVisitSource() {
  const params = new URLSearchParams(window.location.search);
  const ua = navigator.userAgent || "";
  const utm = String(params.get("utm_source") || "").toLowerCase();
  if (utm) {
    if (/insta|^ig$/.test(utm)) return "instagram";
    if (/face|^fb$|meta/.test(utm)) return "facebook";
    if (/google|gads|adwords/.test(utm)) return "google";
    if (/tiktok/.test(utm)) return "tiktok";
    if (/whats|^wa$/.test(utm)) return "whatsapp";
    return "other";
  }
  if (/Instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook";
  if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return "tiktok";
  if (params.has("gclid") || params.has("gbraid") || params.has("wbraid")) return "google";
  if (params.has("ttclid")) return "tiktok";
  let host = "";
  try { host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ""; } catch { host = ""; }
  if (host && host !== window.location.hostname.toLowerCase()) {
    if (/instagram\./.test(host)) return "instagram";
    if (/facebook\.|fb\.com|fb\.me/.test(host)) return "facebook";
    if (/google\./.test(host)) return "google";
    if (/tiktok\./.test(host)) return "tiktok";
    if (/whatsapp\.|wa\.me/.test(host)) return "whatsapp";
    return "other";
  }
  if (params.has("fbclid")) return "facebook";
  return "direct";
}

function detectDevice() {
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  if (/Mobi|iPhone|Android/i.test(ua)) return "mobile";
  return "desktop";
}

function sendShopEvent(type, data = {}) {
  if (isAdminPage()) return;
  const body = JSON.stringify({
    event_type: type,
    page_path: `/${/^[a-z0-9-]+\.html$/.test(currentPageFile()) ? currentPageFile() : ""}`,
    visitor_id: analyticsVisitorId(),
    ...data
  });
  const url = `${API_BASE}/site-analytics/events`;
  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) return;
  } catch {
    // fetch below
  }
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
}

// the current visit; a new one starts (and is recorded) after 30 minutes away
function currentShopVisit() {
  let visit = null;
  try { visit = JSON.parse(localStorage.getItem(SHOP_VISIT_KEY) || "null"); } catch { visit = null; }
  const now = Date.now();
  if (!visit || now - Number(visit.at || 0) > SHOP_VISIT_GAP_MS) {
    visit = { source: detectVisitSource(), device: detectDevice(), at: now, fresh: true };
  }
  return visit;
}

function trackShopVisit() {
  const visit = currentShopVisit();
  if (visit.fresh) sendShopEvent("visit", { source: visit.source, device: visit.device });
  try { localStorage.setItem(SHOP_VISIT_KEY, JSON.stringify({ source: visit.source, device: visit.device, at: Date.now() })); } catch { /* storage blocked */ }
}

const trackedOnce = new Set();
function trackShopEventOnce(key, type, data) {
  if (trackedOnce.has(key)) return;
  trackedOnce.add(key);
  sendShopEvent(type, data);
}

// ================================================================ customer accounts (optional)
// Sign-in is a secure cookie set by the backend (httpOnly: page scripts cannot read it). The first name is
// remembered in localStorage only to draw the header icon without asking the server on every page.
const ACCOUNT_HINT_KEY = "vlera_account_hint";
const ACCOUNT_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>`;
const EYE_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>`;

const ACCOUNT_TEXTS = {
  mk: {
    signIn: "Најава", myAccount: "Мојата сметка", register: "Регистрација",
    loginTitle: "Добредојдовте назад", loginSub: "Најавете се за да ги видите вашите нарачки.",
    registerTitle: "Креирајте сметка", registerSub: "Бесплатно е и трае помалку од една минута.",
    name: "Име и презиме", email: "Е-пошта", password: "Лозинка", newPassword: "Нова лозинка", currentPassword: "Сегашна лозинка",
    passwordHint: "Најмалку 8 знаци.", show: "Прикажи ја лозинката", hide: "Сокриј ја лозинката",
    forgotLink: "Ја заборавивте лозинката?", loginBtn: "Најави се", registerBtn: "Креирај сметка",
    loggingIn: "Се најавувате…", creating: "Се креира сметката…", saving: "Се зачувува…", sending: "Се испраќа…",
    agree: "Со регистрацијата се согласувате со", privacy: "Политиката за приватност",
    perksTitle: "Зошто сметка?", perks: ["Сите ваши нарачки и нивниот статус на едно место", "Адресата и телефонот се пополнуваат сами при следната нарачка", "Безбедно: лозинката е шифрирана и никој не може да ја прочита"],
    perksNote: "Можете да нарачате и без сметка.",
    forgotTitle: "Заборавена лозинка", forgotSub: "Внесете ја е-поштата на сметката. Нашиот тим ќе ви испрати линк за нова лозинка.",
    forgotBtn: "Испрати барање", back: "Назад кон најава",
    forgotDone: "Барањето е испратено. Ако оваа е-пошта има сметка, нашиот тим ќе ви испрати линк за нова лозинка на е-поштата или на WhatsApp, обично во текот на денот.",
    forgotWa: "Пишете ни на WhatsApp",
    resetTitle: "Нова лозинка", resetFor: "За сметката", resetBtn: "Зачувај ја новата лозинка",
    resetInvalid: "Овој линк не важи или веќе е искористен. Побарајте нов линк.", resetAsk: "Побарај нов линк",
    hello: "Здраво", logout: "Одјави се", tabOrders: "Мои нарачки", tabProfile: "Мои податоци", tabSecurity: "Безбедност",
    noOrders: "Сè уште немате нарачки со оваа сметка.", noOrdersSub: "Нарачките што ќе ги направите додека сте најавени ќе се појават тука.",
    toShop: "Кон продавницата", order: "Нарачка", date: "Датум", track: "Следи ја нарачката", delivery: "Достава", total: "Вкупно", free: "Бесплатна",
    statuses: { "Porosia e Pranuar": "Примена", "Ne Transport": "Во транспорт", "E Dorezuar": "Доставена", "E Anuluar": "Откажана" },
    steps: ["Примена", "Во транспорт", "Доставена"],
    phone: "Телефон", city: "Град", address: "Адреса", emailFixed: "Е-поштата не може да се промени.",
    saveBtn: "Зачувај", saved: "Зачувано.", profileNote: "Овие податоци се пополнуваат сами при нарачка.",
    changePassTitle: "Промени ја лозинката", changePassBtn: "Промени ја лозинката", passChanged: "Лозинката е променета. Другите уреди се одјавени.",
    deleteTitle: "Избриши ја сметката", deleteText: "Сметката и најавите се бришат засекогаш. Нарачките остануваат во продавницата (законска евиденција), но повеќе не се поврзани со вас.",
    deleteConfirm: "Разбирам, избриши ја мојата сметка", deleteBtn: "Избриши ја сметката", deleted: "Сметката е избришана.",
    loggedOut: "Се одјавивте.", loading: "Се вчитува…",
    checkoutSigned: "Најавени сте како", checkoutSaved: "Нарачката ќе се зачува во „Мојата сметка“.",
    checkoutGuest: "Имате сметка?", checkoutGuestLink: "Најавете се", checkoutGuestRest: "за да ја зачувате нарачката. Можете да нарачате и без сметка.",
    errors: {
      wrong_credentials: "Погрешна е-пошта или лозинка.", locked: "Премногу обиди. Обидете се повторно за 15 минути.",
      email_taken: "Оваа е-пошта веќе има сметка. Најавете се.", invalid_email: "Внесете валидна е-пошта.",
      invalid_password: "Лозинката мора да има најмалку 8 знаци.", invalid_new_password: "Новата лозинка мора да има најмалку 8 знаци.",
      invalid_full_name: "Внесете име и презиме.", invalid_phone: "Внесете валиден телефонски број.",
      wrong_current_password: "Лозинката не е точна.", reset_invalid: "Овој линк не важи или веќе е искористен.",
      not_signed_in: "Сесијата истече. Најавете се повторно.", rate_limited: "Премногу обиди. Обидете се повторно малку подоцна.",
      network: "Нема врска. Проверете го интернетот и обидете се повторно.", server: "Нешто тргна наопаку. Обидете се повторно.",
      confirm: "Потврдете со штиклирање."
    }
  },
  sq: {
    signIn: "Hyr", myAccount: "Llogaria ime", register: "Regjistrohu",
    loginTitle: "Mirë se u kthyet", loginSub: "Hyni për të parë porositë tuaja.",
    registerTitle: "Krijoni llogari", registerSub: "Është falas dhe zgjat më pak se një minutë.",
    name: "Emri dhe mbiemri", email: "Email", password: "Fjalëkalimi", newPassword: "Fjalëkalimi i ri", currentPassword: "Fjalëkalimi aktual",
    passwordHint: "Të paktën 8 shenja.", show: "Shfaq fjalëkalimin", hide: "Fshih fjalëkalimin",
    forgotLink: "Keni harruar fjalëkalimin?", loginBtn: "Hyr", registerBtn: "Krijo llogarinë",
    loggingIn: "Duke hyrë…", creating: "Duke krijuar llogarinë…", saving: "Duke ruajtur…", sending: "Duke dërguar…",
    agree: "Duke u regjistruar pranoni", privacy: "Politikën e privatësisë",
    perksTitle: "Pse llogari?", perks: ["Të gjitha porositë tuaja dhe statusi i tyre në një vend", "Adresa dhe telefoni plotësohen vetë në porosinë e radhës", "E sigurt: fjalëkalimi është i shifruar dhe askush nuk mund ta lexojë"],
    perksNote: "Mund të porosisni edhe pa llogari.",
    forgotTitle: "Fjalëkalim i harruar", forgotSub: "Shkruani emailin e llogarisë. Ekipi ynë do t'ju dërgojë një link për fjalëkalim të ri.",
    forgotBtn: "Dërgo kërkesën", back: "Kthehu te hyrja",
    forgotDone: "Kërkesa u dërgua. Nëse ky email ka llogari, ekipi ynë do t'ju dërgojë linkun për fjalëkalim të ri në email ose në WhatsApp, zakonisht brenda ditës.",
    forgotWa: "Na shkruani në WhatsApp",
    resetTitle: "Fjalëkalim i ri", resetFor: "Për llogarinë", resetBtn: "Ruaj fjalëkalimin e ri",
    resetInvalid: "Ky link nuk vlen ose është përdorur tashmë. Kërkoni një link të ri.", resetAsk: "Kërko link të ri",
    hello: "Përshëndetje", logout: "Dil", tabOrders: "Porositë e mia", tabProfile: "Të dhënat e mia", tabSecurity: "Siguria",
    noOrders: "Ende nuk keni porosi me këtë llogari.", noOrdersSub: "Porositë që bëni ndërsa jeni të kyçur do të shfaqen këtu.",
    toShop: "Shko te dyqani", order: "Porosia", date: "Data", track: "Ndiq porosinë", delivery: "Posta", total: "Totali", free: "Falas",
    statuses: { "Porosia e Pranuar": "E pranuar", "Ne Transport": "Në transport", "E Dorezuar": "E dorëzuar", "E Anuluar": "E anuluar" },
    steps: ["E pranuar", "Në transport", "E dorëzuar"],
    phone: "Telefoni", city: "Qyteti", address: "Adresa", emailFixed: "Emaili nuk mund të ndryshohet.",
    saveBtn: "Ruaj", saved: "U ruajt.", profileNote: "Këto të dhëna plotësohen vetë kur porositni.",
    changePassTitle: "Ndrysho fjalëkalimin", changePassBtn: "Ndrysho fjalëkalimin", passChanged: "Fjalëkalimi u ndryshua. Pajisjet e tjera u çkyçën.",
    deleteTitle: "Fshi llogarinë", deleteText: "Llogaria dhe hyrjet fshihen përgjithmonë. Porositë mbeten në dyqan (evidencë ligjore), por nuk lidhen më me ju.",
    deleteConfirm: "E kuptoj, fshije llogarinë time", deleteBtn: "Fshi llogarinë", deleted: "Llogaria u fshi.",
    loggedOut: "Dolët nga llogaria.", loading: "Duke u ngarkuar…",
    checkoutSigned: "Jeni kyçur si", checkoutSaved: "Porosia do të ruhet te “Llogaria ime”.",
    checkoutGuest: "Keni llogari?", checkoutGuestLink: "Hyni", checkoutGuestRest: "për ta ruajtur porosinë. Mund të porosisni edhe pa llogari.",
    errors: {
      wrong_credentials: "Email ose fjalëkalim i gabuar.", locked: "Shumë tentativa. Provoni përsëri pas 15 minutash.",
      email_taken: "Ky email ka tashmë llogari. Hyni.", invalid_email: "Shkruani një email të vlefshëm.",
      invalid_password: "Fjalëkalimi duhet të ketë të paktën 8 shenja.", invalid_new_password: "Fjalëkalimi i ri duhet të ketë të paktën 8 shenja.",
      invalid_full_name: "Shkruani emrin dhe mbiemrin.", invalid_phone: "Shkruani një numër telefoni të vlefshëm.",
      wrong_current_password: "Fjalëkalimi nuk është i saktë.", reset_invalid: "Ky link nuk vlen ose është përdorur tashmë.",
      not_signed_in: "Sesioni skadoi. Hyni përsëri.", rate_limited: "Shumë tentativa. Provoni përsëri pak më vonë.",
      network: "Nuk ka lidhje. Kontrolloni internetin dhe provoni përsëri.", server: "Diçka shkoi keq. Provoni përsëri.",
      confirm: "Konfirmoni duke e shënuar kutinë."
    }
  },
  en: {
    signIn: "Sign in", myAccount: "My account", register: "Register",
    loginTitle: "Welcome back", loginSub: "Sign in to see your orders.",
    registerTitle: "Create an account", registerSub: "It's free and takes less than a minute.",
    name: "Full name", email: "Email", password: "Password", newPassword: "New password", currentPassword: "Current password",
    passwordHint: "At least 8 characters.", show: "Show password", hide: "Hide password",
    forgotLink: "Forgot your password?", loginBtn: "Sign in", registerBtn: "Create account",
    loggingIn: "Signing in…", creating: "Creating your account…", saving: "Saving…", sending: "Sending…",
    agree: "By registering you accept the", privacy: "Privacy Policy",
    perksTitle: "Why an account?", perks: ["All your orders and their status in one place", "Your address and phone are filled in at your next order", "Secure: your password is encrypted and nobody can read it"],
    perksNote: "You can also order without an account.",
    forgotTitle: "Forgot password", forgotSub: "Enter the email of your account. Our team will send you a link to set a new password.",
    forgotBtn: "Send request", back: "Back to sign in",
    forgotDone: "Request sent. If this email has an account, our team will send you a link for a new password by email or WhatsApp, usually the same day.",
    forgotWa: "Message us on WhatsApp",
    resetTitle: "New password", resetFor: "For the account", resetBtn: "Save new password",
    resetInvalid: "This link is not valid or has already been used. Ask for a new link.", resetAsk: "Ask for a new link",
    hello: "Hello", logout: "Sign out", tabOrders: "My orders", tabProfile: "My details", tabSecurity: "Security",
    noOrders: "No orders with this account yet.", noOrdersSub: "Orders you place while signed in will appear here.",
    toShop: "Go to the shop", order: "Order", date: "Date", track: "Track order", delivery: "Delivery", total: "Total", free: "Free",
    statuses: { "Porosia e Pranuar": "Received", "Ne Transport": "In transit", "E Dorezuar": "Delivered", "E Anuluar": "Cancelled" },
    steps: ["Received", "In transit", "Delivered"],
    phone: "Phone", city: "City", address: "Address", emailFixed: "The email cannot be changed.",
    saveBtn: "Save", saved: "Saved.", profileNote: "These details are filled in automatically when you order.",
    changePassTitle: "Change password", changePassBtn: "Change password", passChanged: "Password changed. Your other devices were signed out.",
    deleteTitle: "Delete account", deleteText: "Your account and sign-ins are deleted for good. Orders stay with the shop (legal records) but are no longer linked to you.",
    deleteConfirm: "I understand, delete my account", deleteBtn: "Delete account", deleted: "Your account was deleted.",
    loggedOut: "You signed out.", loading: "Loading…",
    checkoutSigned: "Signed in as", checkoutSaved: "This order will be saved in “My account”.",
    checkoutGuest: "Have an account?", checkoutGuestLink: "Sign in", checkoutGuestRest: "to save this order. You can also order without an account.",
    errors: {
      wrong_credentials: "Wrong email or password.", locked: "Too many attempts. Try again in 15 minutes.",
      email_taken: "This email already has an account. Please sign in.", invalid_email: "Enter a valid email.",
      invalid_password: "The password needs at least 8 characters.", invalid_new_password: "The new password needs at least 8 characters.",
      invalid_full_name: "Enter your full name.", invalid_phone: "Enter a valid phone number.",
      wrong_current_password: "The password is not correct.", reset_invalid: "This link is not valid or has already been used.",
      not_signed_in: "Your session expired. Please sign in again.", rate_limited: "Too many attempts. Please try again a little later.",
      network: "No connection. Check your internet and try again.", server: "Something went wrong. Please try again.",
      confirm: "Please tick the box to confirm."
    }
  }
};

function accountTexts() {
  return ACCOUNT_TEXTS[uiLang()] || ACCOUNT_TEXTS.mk;
}

function accountErrorText(error) {
  const T = accountTexts();
  return T.errors[error?.code] || T.errors.server;
}

function readAccountHint() {
  try {
    const value = JSON.parse(localStorage.getItem(ACCOUNT_HINT_KEY) || "null");
    return value && typeof value.name === "string" ? value : null;
  } catch {
    return null;
  }
}

function writeAccountHint(account) {
  try {
    if (account) localStorage.setItem(ACCOUNT_HINT_KEY, JSON.stringify({ name: String(account.full_name || "").split(/\s+/)[0].slice(0, 40) }));
    else localStorage.removeItem(ACCOUNT_HINT_KEY);
  } catch { /* storage blocked */ }
  updateHeaderAccountButton();
}

async function accountApi(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}/account${path}`, {
      method,
      credentials: "include",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw Object.assign(new Error("network"), { code: "network" });
  }
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok || !payload?.success) {
    const code = payload?.code || (response.status === 429 ? "rate_limited" : response.status === 401 ? "not_signed_in" : "server");
    throw Object.assign(new Error(payload?.message || `HTTP ${response.status}`), { code, status: response.status });
  }
  return payload.data;
}

function ensureHeaderAccountButton() {
  if (isAdminPage()) return;
  const actions = document.querySelector(".header .header-actions");
  if (!actions) return;
  let link = actions.querySelector("#header-account");
  if (!link) {
    link = document.createElement("a");
    link.id = "header-account";
    link.className = "icon-btn account-btn";
    link.href = "account.html";
    link.setAttribute("data-no-i18n", "");
    actions.insertBefore(link, actions.querySelector(".icon-btn, .cart-btn"));
  }
  updateHeaderAccountButton();
}

function updateHeaderAccountButton() {
  const link = document.querySelector("#header-account");
  if (!link) return;
  const T = accountTexts();
  const hint = readAccountHint();
  const label = hint ? `${T.myAccount} (${hint.name})` : `${T.signIn} / ${T.register}`;
  link.classList.toggle("is-signed-in", !!hint);
  link.setAttribute("aria-label", label);
  link.title = label;
  link.innerHTML = `${ACCOUNT_ICON}${hint ? '<span class="account-dot" aria-hidden="true"></span>' : ""}`;
}

function accountMoney(value) {
  return `${Math.round(Number(value || 0)).toLocaleString("de-DE")} ${currencyLabel()}`;
}

const ACCOUNT_MONTHS = {
  mk: ["јануари", "февруари", "март", "април", "мај", "јуни", "јули", "август", "септември", "октомври", "ноември", "декември"],
  sq: ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
};

// "3 декември 2026" on the shop's clock (month names written here: browsers differ in Albanian/Macedonian support)
function accountDate(utc) {
  const date = new Date(`${String(utc || "").replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Skopje", day: "numeric", month: "numeric", year: "numeric" })
      .formatToParts(date)
      .map((x) => [x.type, x.value])
  );
  const months = ACCOUNT_MONTHS[uiLang()] || ACCOUNT_MONTHS.mk;
  return `${Number(p.day)} ${months[Number(p.month) - 1]} ${p.year}`;
}

function passwordField(name, label, autocomplete, hint = "") {
  const T = accountTexts();
  return `<label class="acc-field">
      <span class="acc-label">${escapeHtml(label)}</span>
      <span class="acc-pass">
        <input type="password" name="${name}" autocomplete="${autocomplete}" required maxlength="128">
        <button type="button" class="acc-eye" aria-label="${escapeHtml(T.show)}" aria-pressed="false">${EYE_ICON}</button>
      </span>
      ${hint ? `<small class="acc-hint">${escapeHtml(hint)}</small>` : ""}
    </label>`;
}

function textField(name, label, { type = "text", autocomplete = "", required = true, max = 80, value = "", readonly = false, inputmode = "" } = {}) {
  return `<label class="acc-field">
      <span class="acc-label">${escapeHtml(label)}</span>
      <input type="${type}" name="${name}" ${autocomplete ? `autocomplete="${autocomplete}"` : ""} ${inputmode ? `inputmode="${inputmode}"` : ""} ${required ? "required" : ""} maxlength="${max}" value="${escapeHtml(value)}" ${readonly ? "readonly" : ""}>
    </label>`;
}

function bindPasswordEyes(root) {
  const T = accountTexts();
  root.querySelectorAll(".acc-eye").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = btn.parentElement.querySelector("input");
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      btn.innerHTML = showing ? EYE_ICON : EYE_OFF_ICON;
      btn.setAttribute("aria-label", showing ? T.show : T.hide);
      btn.setAttribute("aria-pressed", showing ? "false" : "true");
    });
  });
}

function setFormMessage(form, text, kind = "error") {
  const box = form.querySelector(".acc-msg");
  if (!box) return;
  box.textContent = text || "";
  box.className = `acc-msg is-${kind}`;
  box.hidden = !text;
}

// Runs one request for a form: busy state on the button, messages in the customer's language.
async function submitAccountForm(form, busyText, task) {
  const button = form.querySelector("button[type='submit']");
  const original = button?.textContent || "";
  setFormMessage(form, "");
  if (button) {
    button.disabled = true;
    button.textContent = busyText;
  }
  try {
    return await task();
  } catch (error) {
    setFormMessage(form, accountErrorText(error));
    if (error?.code === "not_signed_in") writeAccountHint(null);
    return null;
  } finally {
    if (button && button.isConnected) {
      button.disabled = false;
      button.textContent = original;
    }
  }
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || "").trim());
}

async function bootAccountPage() {
  const root = document.querySelector("#account-root");
  if (!root) return;
  const params = new URLSearchParams(window.location.search);
  const resetToken = params.get("reset") || "";
  if (resetToken) {
    // keep the one-time token out of the address bar, history and any later referrer
    history.replaceState(null, "", "account.html");
    return renderAccountReset(root, resetToken);
  }
  try {
    const { account } = await accountApi("/me");
    writeAccountHint(account);
    if (account) return renderAccountDashboard(root, account);
  } catch (error) {
    if (error?.code === "network") {
      root.innerHTML = `<div class="acc-card acc-center"><p class="acc-msg is-error">${escapeHtml(accountErrorText(error))}</p></div>`;
      return;
    }
  }
  renderAccountAuth(root, window.location.hash === "#register" ? "register" : "login");
}

function afterAccountSignIn(root, account) {
  writeAccountHint(account);
  const next = new URLSearchParams(window.location.search).get("next");
  if (next === "checkout") {
    window.location.href = "checkout.html";
    return;
  }
  renderAccountDashboard(root, account);
}

function renderAccountAuth(root, mode = "login", notice = "") {
  const T = accountTexts();
  const lang = uiLang();
  root.innerHTML = `
    <div class="acc-shell">
      <section class="acc-card">
        <div class="acc-tabs" role="tablist">
          <button type="button" role="tab" data-tab="login" aria-selected="${mode === "login"}">${escapeHtml(T.signIn)}</button>
          <button type="button" role="tab" data-tab="register" aria-selected="${mode === "register"}">${escapeHtml(T.register)}</button>
        </div>
        ${notice ? `<p class="acc-msg is-success">${escapeHtml(notice)}</p>` : ""}
        <form class="acc-form" data-form="login" novalidate ${mode === "login" ? "" : "hidden"}>
          <h1 class="acc-title">${escapeHtml(T.loginTitle)}</h1>
          <p class="acc-sub">${escapeHtml(T.loginSub)}</p>
          ${textField("email", T.email, { type: "email", autocomplete: "email", max: 160, inputmode: "email" })}
          ${passwordField("password", T.password, "current-password")}
          <div class="acc-row"><button type="button" class="acc-link" data-go="forgot">${escapeHtml(T.forgotLink)}</button></div>
          <p class="acc-msg" role="alert" hidden></p>
          <button class="btn btn-primary acc-submit" type="submit">${escapeHtml(T.loginBtn)}</button>
        </form>
        <form class="acc-form" data-form="register" novalidate ${mode === "register" ? "" : "hidden"}>
          <h1 class="acc-title">${escapeHtml(T.registerTitle)}</h1>
          <p class="acc-sub">${escapeHtml(T.registerSub)}</p>
          ${textField("full_name", T.name, { autocomplete: "name" })}
          ${textField("email", T.email, { type: "email", autocomplete: "email", max: 160, inputmode: "email" })}
          ${passwordField("password", T.password, "new-password", T.passwordHint)}
          <p class="acc-legal">${escapeHtml(T.agree)} <a href="privacy.html" target="_blank" rel="noopener">${escapeHtml(T.privacy)}</a>.</p>
          <p class="acc-msg" role="alert" hidden></p>
          <button class="btn btn-primary acc-submit" type="submit">${escapeHtml(T.registerBtn)}</button>
        </form>
        <form class="acc-form" data-form="forgot" novalidate hidden>
          <h1 class="acc-title">${escapeHtml(T.forgotTitle)}</h1>
          <p class="acc-sub">${escapeHtml(T.forgotSub)}</p>
          ${textField("email", T.email, { type: "email", autocomplete: "email", max: 160, inputmode: "email" })}
          <p class="acc-msg" role="alert" hidden></p>
          <button class="btn btn-primary acc-submit" type="submit">${escapeHtml(T.forgotBtn)}</button>
          <div class="acc-row acc-row-center"><button type="button" class="acc-link" data-go="login">${escapeHtml(T.back)}</button></div>
        </form>
      </section>
      <aside class="acc-perks">
        <h2>${escapeHtml(T.perksTitle)}</h2>
        <ul>${T.perks.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
        <p>${escapeHtml(T.perksNote)}</p>
      </aside>
    </div>`;
  bindPasswordEyes(root);
  const tabs = root.querySelector(".acc-tabs");
  const show = (name) => {
    root.querySelectorAll(".acc-form").forEach((f) => { f.hidden = f.dataset.form !== name; });
    tabs.hidden = name === "forgot";
    tabs.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
    root.querySelector(".acc-card > .acc-msg.is-success")?.remove();
    const target = root.querySelector(`.acc-form[data-form="${name}"]`);
    const email = root.querySelector(".acc-form:not([hidden]) [name='email']");
    const typed = Array.from(root.querySelectorAll("[name='email']")).map((i) => i.value).find(Boolean) || "";
    if (email && !email.value) email.value = typed;
    target?.querySelector("input")?.focus({ preventScroll: true });
    history.replaceState(null, "", name === "register" ? "#register" : window.location.pathname + window.location.search);
  };
  tabs.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));
  root.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => show(b.dataset.go)));

  const login = root.querySelector("[data-form='login']");
  login.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = login.email.value.trim();
    const password = login.password.value;
    if (!validEmail(email)) return setFormMessage(login, T.errors.invalid_email);
    if (!password) return setFormMessage(login, T.errors.wrong_credentials);
    const data = await submitAccountForm(login, T.loggingIn, () => accountApi("/login", { method: "POST", body: { email, password } }));
    if (data?.account) afterAccountSignIn(root, data.account);
  });

  const register = root.querySelector("[data-form='register']");
  register.addEventListener("submit", async (e) => {
    e.preventDefault();
    const full_name = register.full_name.value.trim();
    const email = register.email.value.trim();
    const password = register.password.value;
    if (full_name.length < 2) return setFormMessage(register, T.errors.invalid_full_name);
    if (!validEmail(email)) return setFormMessage(register, T.errors.invalid_email);
    if (password.length < 8) return setFormMessage(register, T.errors.invalid_password);
    const data = await submitAccountForm(register, T.creating, () =>
      accountApi("/register", { method: "POST", body: { full_name, email, password, lang } })
    );
    if (data?.account) afterAccountSignIn(root, data.account);
  });

  const forgot = root.querySelector("[data-form='forgot']");
  forgot.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = forgot.email.value.trim();
    if (!validEmail(email)) return setFormMessage(forgot, T.errors.invalid_email);
    const data = await submitAccountForm(forgot, T.sending, () => accountApi("/forgot", { method: "POST", body: { email } }));
    if (!data) return;
    forgot.innerHTML = `
      <h1 class="acc-title">${escapeHtml(T.forgotTitle)}</h1>
      <p class="acc-msg is-success">${escapeHtml(T.forgotDone)}</p>
      <a class="btn acc-wa" href="${escapeHtml(getWhatsAppUrl())}" target="_blank" rel="noopener noreferrer">${escapeHtml(T.forgotWa)}</a>
      <div class="acc-row acc-row-center"><button type="button" class="acc-link" data-go="login">${escapeHtml(T.back)}</button></div>`;
    forgot.querySelector("[data-go]").addEventListener("click", () => renderAccountAuth(root, "login"));
  });
}

async function renderAccountReset(root, token) {
  const T = accountTexts();
  root.innerHTML = `<div class="acc-card acc-narrow"><p class="acc-sub">${escapeHtml(T.loading)}</p></div>`;
  let email = "";
  try {
    ({ email } = await accountApi(`/reset?token=${encodeURIComponent(token)}`));
  } catch (error) {
    const network = error?.code === "network" || error?.code === "rate_limited";
    root.innerHTML = `<div class="acc-card acc-narrow">
        <h1 class="acc-title">${escapeHtml(T.resetTitle)}</h1>
        <p class="acc-msg is-error">${escapeHtml(network ? accountErrorText(error) : T.resetInvalid)}</p>
        <button type="button" class="btn btn-primary acc-submit" data-ask>${escapeHtml(T.resetAsk)}</button>
      </div>`;
    root.querySelector("[data-ask]").addEventListener("click", () => {
      renderAccountAuth(root, "login");
      root.querySelector("[data-go='forgot']")?.click();
    });
    return;
  }
  root.innerHTML = `<div class="acc-card acc-narrow">
      <form class="acc-form" novalidate>
        <h1 class="acc-title">${escapeHtml(T.resetTitle)}</h1>
        <p class="acc-sub">${escapeHtml(T.resetFor)}: <b>${escapeHtml(email)}</b></p>
        <input type="email" name="username" autocomplete="username" value="${escapeHtml(email)}" hidden>
        ${passwordField("password", T.newPassword, "new-password", T.passwordHint)}
        <p class="acc-msg" role="alert" hidden></p>
        <button class="btn btn-primary acc-submit" type="submit">${escapeHtml(T.resetBtn)}</button>
      </form>
    </div>`;
  bindPasswordEyes(root);
  const form = root.querySelector("form");
  form.password.focus({ preventScroll: true });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = form.password.value;
    if (password.length < 8) return setFormMessage(form, T.errors.invalid_password);
    const data = await submitAccountForm(form, T.saving, () => accountApi("/reset", { method: "POST", body: { token, password } }));
    if (data?.account) afterAccountSignIn(root, data.account);
  });
}

function accountOrderCard(order) {
  const T = accountTexts();
  const lang = uiLang();
  const status = String(order.status || "");
  const cancelled = status === "E Anuluar";
  const stepIndex = { "Porosia e Pranuar": 0, "Ne Transport": 1, "E Dorezuar": 2 }[status] ?? 0;
  const stateClass = cancelled ? "is-cancelled" : stepIndex === 2 ? "is-done" : stepIndex === 1 ? "is-transit" : "is-new";
  const items = (order.items || [])
    .map((item) => {
      const title = (lang === "mk" && item.product_title_mk) || (lang === "en" && item.product_title_en) || item.product_title || "";
      const image = productCardImage(item.product_image);
      const href = `product.html?id=${encodeURIComponent(item.product_id)}`;
      return `<li class="acc-item">
          <a class="acc-item-img" href="${href}"><img src="${escapeHtml(image.src)}" ${image.fallback ? `data-fallback="${escapeHtml(image.fallback)}"` : ""} alt="" width="64" height="64" loading="lazy" decoding="async"></a>
          <div class="acc-item-main">
            <a href="${href}">${escapeHtml(title)}</a>
            <small>${escapeHtml(String(item.quantity))} × ${escapeHtml(accountMoney(item.price))}</small>
          </div>
          <b>${escapeHtml(accountMoney(item.total))}</b>
        </li>`;
    })
    .join("");
  const steps = cancelled
    ? ""
    : `<ol class="acc-steps" aria-label="${escapeHtml(T.statuses[status] || status)}">${T.steps
        .map((label, i) => `<li class="${i <= stepIndex ? "is-reached" : ""}${i === stepIndex ? " is-current" : ""}"><span></span>${escapeHtml(label)}</li>`)
        .join("")}</ol>`;
  const fee = Number(order.delivery_fee || 0);
  return `<article class="acc-order">
      <header class="acc-order-head">
        <div><strong>${escapeHtml(T.order)} ${escapeHtml(order.order_number || "")}</strong><span>${escapeHtml(accountDate(order.created_at))}</span></div>
        <span class="acc-status ${stateClass}">${escapeHtml(T.statuses[status] || status)}</span>
      </header>
      ${steps}
      <ul class="acc-items">${items}</ul>
      <footer class="acc-order-foot">
        <div class="acc-sum"><span>${escapeHtml(T.delivery)}: ${escapeHtml(fee > 0 ? accountMoney(fee) : T.free)}</span><strong>${escapeHtml(T.total)}: ${escapeHtml(accountMoney(order.total))}</strong></div>
        <a class="btn" href="track-order.html?tracking_code=${encodeURIComponent(order.tracking_code || "")}">${escapeHtml(T.track)}</a>
      </footer>
    </article>`;
}

function renderAccountDashboard(root, account, pane = "orders") {
  const T = accountTexts();
  const first = String(account.full_name || "").split(/\s+/)[0];
  root.innerHTML = `
    <div class="acc-dash">
      <header class="acc-dash-head">
        <span class="acc-avatar" aria-hidden="true">${escapeHtml(first.charAt(0).toUpperCase() || "V")}</span>
        <div class="acc-dash-who"><h1>${escapeHtml(T.hello)}, ${escapeHtml(first)}</h1><p>${escapeHtml(account.email)}</p></div>
        <button type="button" class="btn acc-logout">${escapeHtml(T.logout)}</button>
      </header>
      <div class="acc-tabs acc-dash-tabs" role="tablist">
        <button type="button" role="tab" data-pane="orders">${escapeHtml(T.tabOrders)}</button>
        <button type="button" role="tab" data-pane="profile">${escapeHtml(T.tabProfile)}</button>
        <button type="button" role="tab" data-pane="security">${escapeHtml(T.tabSecurity)}</button>
      </div>
      <section class="acc-pane" data-pane-body="orders"><div class="acc-orders"><div class="acc-card acc-skeleton"></div><div class="acc-card acc-skeleton"></div></div></section>
      <section class="acc-pane" data-pane-body="profile" hidden>
        <form class="acc-card acc-form" data-form="profile" novalidate>
          <h2 class="acc-h2">${escapeHtml(T.tabProfile)}</h2>
          <p class="acc-sub">${escapeHtml(T.profileNote)}</p>
          <div class="acc-grid">
            ${textField("full_name", T.name, { autocomplete: "name", value: account.full_name })}
            <label class="acc-field"><span class="acc-label">${escapeHtml(T.email)}</span><input type="email" value="${escapeHtml(account.email)}" readonly aria-describedby="acc-email-fixed"><small class="acc-hint" id="acc-email-fixed">${escapeHtml(T.emailFixed)}</small></label>
            ${textField("phone", T.phone, { type: "tel", autocomplete: "tel", required: false, max: 20, value: account.phone, inputmode: "tel" })}
            ${textField("city", T.city, { autocomplete: "address-level2", required: false, value: account.city })}
            <div class="acc-span">${textField("address", T.address, { autocomplete: "street-address", required: false, max: 160, value: account.address })}</div>
          </div>
          <p class="acc-msg" role="status" hidden></p>
          <button class="btn btn-primary acc-submit" type="submit">${escapeHtml(T.saveBtn)}</button>
        </form>
      </section>
      <section class="acc-pane" data-pane-body="security" hidden>
        <form class="acc-card acc-form" data-form="password" novalidate>
          <h2 class="acc-h2">${escapeHtml(T.changePassTitle)}</h2>
          <input type="email" name="username" autocomplete="username" value="${escapeHtml(account.email)}" hidden>
          ${passwordField("current_password", T.currentPassword, "current-password")}
          ${passwordField("new_password", T.newPassword, "new-password", T.passwordHint)}
          <p class="acc-msg" role="status" hidden></p>
          <button class="btn btn-primary acc-submit" type="submit">${escapeHtml(T.changePassBtn)}</button>
        </form>
        <form class="acc-card acc-form acc-danger" data-form="delete" novalidate>
          <h2 class="acc-h2">${escapeHtml(T.deleteTitle)}</h2>
          <p class="acc-sub">${escapeHtml(T.deleteText)}</p>
          ${passwordField("password", T.password, "current-password")}
          <label class="acc-check"><input type="checkbox" name="confirm"> <span>${escapeHtml(T.deleteConfirm)}</span></label>
          <p class="acc-msg" role="alert" hidden></p>
          <button class="btn acc-submit acc-danger-btn" type="submit">${escapeHtml(T.deleteBtn)}</button>
        </form>
      </section>
    </div>`;
  bindPasswordEyes(root);

  const showPane = (name) => {
    root.querySelectorAll("[data-pane]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.pane === name)));
    root.querySelectorAll("[data-pane-body]").forEach((p) => { p.hidden = p.dataset.paneBody !== name; });
  };
  root.querySelectorAll("[data-pane]").forEach((b) => b.addEventListener("click", () => showPane(b.dataset.pane)));
  showPane(pane);

  root.querySelector(".acc-logout").addEventListener("click", async () => {
    try {
      await accountApi("/logout", { method: "POST" });
    } catch { /* the cookie is cleared by the server; locally we forget the hint either way */ }
    writeAccountHint(null);
    renderAccountAuth(root, "login", T.loggedOut);
  });

  const ordersBox = root.querySelector(".acc-orders");
  accountApi("/orders")
    .then(({ orders }) => {
      if (!orders.length) {
        ordersBox.innerHTML = `<div class="acc-card acc-empty"><h2 class="acc-h2">${escapeHtml(T.noOrders)}</h2><p class="acc-sub">${escapeHtml(T.noOrdersSub)}</p><a class="btn btn-primary" href="shop.html">${escapeHtml(T.toShop)}</a></div>`;
        return;
      }
      ordersBox.innerHTML = orders.map(accountOrderCard).join("");
      ordersBox.querySelectorAll("img").forEach((img) => img.addEventListener("error", () => productImageFallback(img)));
    })
    .catch((error) => {
      if (error?.code === "not_signed_in") {
        writeAccountHint(null);
        renderAccountAuth(root, "login", accountErrorText(error));
        return;
      }
      ordersBox.innerHTML = `<div class="acc-card"><p class="acc-msg is-error">${escapeHtml(accountErrorText(error))}</p></div>`;
    });

  const profile = root.querySelector("[data-form='profile']");
  profile.phone.addEventListener("input", () => { profile.phone.value = normalizePhoneInput(profile.phone.value); });
  profile.addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = {
      full_name: profile.full_name.value.trim(),
      phone: normalizePhoneInput(profile.phone.value || ""),
      city: profile.city.value.trim(),
      address: profile.address.value.trim()
    };
    if (body.full_name.length < 2) return setFormMessage(profile, T.errors.invalid_full_name);
    if (body.phone && !isValidPhoneDigits(body.phone)) return setFormMessage(profile, T.errors.invalid_phone);
    const data = await submitAccountForm(profile, T.saving, () => accountApi("/profile", { method: "PATCH", body }));
    if (!data?.account) return;
    writeAccountHint(data.account);
    Object.assign(account, data.account);
    const name = String(data.account.full_name || "").split(/\s+/)[0];
    root.querySelector(".acc-dash-who h1").textContent = `${T.hello}, ${name}`;
    root.querySelector(".acc-avatar").textContent = name.charAt(0).toUpperCase() || "V";
    setFormMessage(profile, T.saved, "success");
  });

  const passForm = root.querySelector("[data-form='password']");
  passForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const current_password = passForm.current_password.value;
    const new_password = passForm.new_password.value;
    if (!current_password) return setFormMessage(passForm, T.errors.wrong_current_password);
    if (new_password.length < 8) return setFormMessage(passForm, T.errors.invalid_new_password);
    const data = await submitAccountForm(passForm, T.saving, () =>
      accountApi("/password", { method: "POST", body: { current_password, new_password } })
    );
    if (!data) return;
    passForm.reset();
    setFormMessage(passForm, T.passChanged, "success");
  });

  const del = root.querySelector("[data-form='delete']");
  del.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!del.password.value) return setFormMessage(del, T.errors.wrong_current_password);
    if (!del.confirm.checked) return setFormMessage(del, T.errors.confirm);
    const data = await submitAccountForm(del, T.saving, () => accountApi("/delete", { method: "POST", body: { password: del.password.value } }));
    if (!data) return;
    writeAccountHint(null);
    renderAccountAuth(root, "login", T.deleted);
  });
}

// Checkout: a signed-in customer gets name, phone, city and address filled in; a guest sees a short sign-in hint.
async function bootCheckoutAccount(form) {
  const T = accountTexts();
  const note = document.createElement("p");
  note.className = "checkout-account-note";
  note.setAttribute("data-no-i18n", "");
  const guestNote = () => {
    note.innerHTML = `${escapeHtml(T.checkoutGuest)} <a href="account.html?next=checkout">${escapeHtml(T.checkoutGuestLink)}</a> ${escapeHtml(T.checkoutGuestRest)}`;
  };
  guestNote();
  form.querySelector("h3")?.insertAdjacentElement("afterend", note);
  if (!readAccountHint()) return;
  try {
    const { account } = await accountApi("/me");
    writeAccountHint(account);
    if (!account) return;
    note.classList.add("is-signed-in");
    note.innerHTML = `${ACCOUNT_ICON}<span>${escapeHtml(T.checkoutSigned)} <b>${escapeHtml(account.full_name)}</b>. ${escapeHtml(T.checkoutSaved)}</span>`;
    const fill = (name, value) => {
      const input = form.querySelector(`[name='${name}']`);
      if (input && !input.value.trim() && value) input.value = value;
    };
    fill("fullName", account.full_name);
    fill("phone", account.phone);
    fill("city", account.city);
    fill("address", account.address);
  } catch {
    /* offline or server busy: the guest form works as before */
  }
}

// ================================================================ admin: registered customers
const adminAccountsState = { page: 1, q: "", timer: 0 };

function adminDateTime(utc) {
  if (!utc) return "—";
  const date = new Date(`${String(utc).replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return "—";
  // 03.12.2026 22:45 on the shop's clock
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Skopje",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    })
      .formatToParts(date)
      .map((x) => [x.type, x.value])
  );
  return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
}

async function loadAdminAccounts() {
  const root = document.querySelector("#admin-accounts");
  if (!root) return;
  const params = new URLSearchParams({ page: String(adminAccountsState.page), limit: "25" });
  if (adminAccountsState.q) params.set("q", adminAccountsState.q);
  let data;
  try {
    data = await api(`/admin/accounts?${params}`);
  } catch (error) {
    root.querySelector("#admin-accounts-body").innerHTML = `<tr><td colspan="9">${escapeHtml(error?.message || "Gabim")}</td></tr>`;
    return;
  }
  const t = data.totals || {};
  const kpis = [
    ["Gjithsej të regjistruar", t.total],
    ["Këtë muaj", t.this_month],
    ["7 ditët e fundit", t.last_7_days],
    ["Kanë porositur", t.with_orders],
    ["Aktivë (30 ditë)", t.active_30_days]
  ];
  root.querySelector("#admin-accounts-kpis").innerHTML = kpis
    .map(([label, value]) => `<article class="card"><div>${escapeHtml(label)}</div><h3>${escapeHtml(String(Number(value || 0)))}</h3></article>`)
    .join("");

  const requests = data.reset_requests || [];
  const reqBox = root.querySelector("#admin-accounts-requests");
  reqBox.hidden = !requests.length;
  reqBox.innerHTML = requests.length
    ? `<h3 style="margin-top:0">Kërkesa për fjalëkalim të ri (${requests.length})</h3>
       <p class="acc-admin-note">Klienti ka shtypur “Kam harruar fjalëkalimin”. Krijo linkun dhe dërgoja <b>vetëm në emailin ose telefonin e kësaj llogarie</b>.</p>
       <div class="admin-table-scroll"><table class="table"><thead><tr><th>Emri</th><th>Email</th><th>Telefoni</th><th>Kërkuar më</th><th></th></tr></thead><tbody>
       ${requests
         .map(
           (r) => `<tr><td>${escapeHtml(r.full_name)}</td><td>${escapeHtml(r.email)}</td><td>${escapeHtml(r.phone || "—")}</td><td>${escapeHtml(adminDateTime(r.reset_requested_at))}</td>
             <td><button type="button" class="btn btn-primary" data-reset-link="${r.id}">Krijo linkun</button></td></tr>`
         )
         .join("")}
       </tbody></table></div>`
    : "";

  const items = data.items || [];
  root.querySelector("#admin-accounts-body").innerHTML = items.length
    ? items
        .map(
          (a) => `<tr>
            <td><b>${escapeHtml(a.full_name)}</b>${a.reset_requested_at ? '<br><span class="badge acc-admin-flag">Kërkon fjalëkalim</span>' : ""}</td>
            <td>${escapeHtml(a.email)}</td>
            <td>${escapeHtml(a.phone || "—")}</td>
            <td>${escapeHtml(a.city || "—")}</td>
            <td>${escapeHtml(adminDateTime(a.created_at))}</td>
            <td>${escapeHtml(adminDateTime(a.last_login_at))}</td>
            <td>${escapeHtml(String(a.orders_count || 0))}</td>
            <td>${escapeHtml(money(a.spent))}</td>
            <td class="acc-admin-actions">
              <button type="button" class="btn" data-reset-link="${a.id}">Link fjalëkalimi</button>
              <button type="button" class="btn btn-danger" data-delete-account="${a.id}" data-email="${escapeHtml(a.email)}">Fshi</button>
            </td>
          </tr>`
        )
        .join("")
    : `<tr><td colspan="9">${adminAccountsState.q ? "Asnjë llogari nuk u gjet." : "Ende nuk është regjistruar asnjë klient."}</td></tr>`;

  root.querySelector("#admin-accounts-page").textContent = `Faqe ${data.page} / ${data.pages} · ${data.filtered} llogari`;
  root.querySelector("#admin-accounts-prev").disabled = data.page <= 1;
  root.querySelector("#admin-accounts-next").disabled = data.page >= data.pages;
}

async function createAdminResetLink(id) {
  let data;
  try {
    data = await api(`/admin/accounts/${encodeURIComponent(id)}/reset-link`, { method: "POST" });
  } catch (error) {
    alert(error?.message || "Linku nuk u krijua.");
    return;
  }
  const text = `Përshëndetje ${data.full_name}, ky është linku për fjalëkalimin e ri në VLERA Home (vlen ${data.hours} orë, vetëm një herë): ${data.url}`;
  const phoneDigits = String(data.phone || "").replace(/\D/g, "");
  const waNumber = phoneDigits.startsWith("0") ? `389${phoneDigits.slice(1)}` : phoneDigits;
  let overlay = document.querySelector("#acc-reset-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "acc-reset-overlay";
    overlay.className = "acc-reset-overlay";
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = `
    <div class="acc-reset-modal" role="dialog" aria-modal="true" aria-labelledby="acc-reset-title">
      <h3 id="acc-reset-title">Linku për fjalëkalim të ri</h3>
      <p>Për <b>${escapeHtml(data.full_name)}</b> · ${escapeHtml(data.email)}${data.phone ? ` · ${escapeHtml(data.phone)}` : ""}</p>
      <div class="acc-reset-url"><input type="text" readonly value="${escapeHtml(data.url)}"><button type="button" class="btn" data-copy>Kopjo</button></div>
      <p class="acc-admin-note">Vlen ${escapeHtml(String(data.hours))} orë dhe punon vetëm një herë. Linqet e vjetra për këtë llogari nuk vlejnë më. Dërgojeni <b>vetëm</b> në emailin ose telefonin e kësaj llogarie.</p>
      <div class="acc-reset-actions">
        <a class="btn btn-primary" href="mailto:${encodeURIComponent(data.email)}?subject=${encodeURIComponent("VLERA Home - fjalëkalimi i ri")}&body=${encodeURIComponent(text)}">Dërgo me email</a>
        ${waNumber.length >= 8 ? `<a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="https://wa.me/${waNumber}?text=${encodeURIComponent(text)}">Dërgo në WhatsApp</a>` : ""}
        <button type="button" class="btn" data-close>Mbyll</button>
      </div>
    </div>`;
  overlay.hidden = false;
  const close = () => {
    overlay.hidden = true;
    overlay.innerHTML = "";
    loadAdminAccounts();
  };
  overlay.querySelector("[data-close]").addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); }, { once: true });
  overlay.querySelector("[data-copy]").addEventListener("click", async (e) => {
    const input = overlay.querySelector(".acc-reset-url input");
    try {
      await navigator.clipboard.writeText(input.value);
    } catch {
      input.select();
      document.execCommand("copy");
    }
    e.currentTarget.textContent = "U kopjua ✓";
  });
}

function bootAdminAccounts() {
  const root = document.querySelector("#admin-accounts");
  if (!root) return;
  root.addEventListener("click", async (e) => {
    const resetBtn = e.target.closest("[data-reset-link]");
    if (resetBtn) return createAdminResetLink(resetBtn.dataset.resetLink);
    const delBtn = e.target.closest("[data-delete-account]");
    if (delBtn) {
      if (!confirm(`Ta fshij llogarinë ${delBtn.dataset.email}? Porositë e klientit mbeten, vetëm llogaria fshihet.`)) return;
      try {
        await api(`/admin/accounts/${encodeURIComponent(delBtn.dataset.deleteAccount)}`, { method: "DELETE" });
      } catch (error) {
        alert(error?.message || "Llogaria nuk u fshi.");
      }
      loadAdminAccounts();
    }
  });
  root.querySelector("#admin-accounts-search")?.addEventListener("input", (e) => {
    clearTimeout(adminAccountsState.timer);
    adminAccountsState.timer = setTimeout(() => {
      adminAccountsState.q = e.target.value.trim();
      adminAccountsState.page = 1;
      loadAdminAccounts();
    }, 300);
  });
  root.querySelector("#admin-accounts-prev")?.addEventListener("click", () => {
    adminAccountsState.page = Math.max(1, adminAccountsState.page - 1);
    loadAdminAccounts();
  });
  root.querySelector("#admin-accounts-next")?.addEventListener("click", () => {
    adminAccountsState.page += 1;
    loadAdminAccounts();
  });
  document.querySelector("#admin-accounts-refresh")?.addEventListener("click", loadAdminAccounts);
  document.querySelector('[data-admin-nav="accounts"]')?.addEventListener("click", loadAdminAccounts);
}

function bootPrivacyPage() {
  const docs = document.querySelectorAll("[data-privacy-lang]");
  if (!docs.length) return;
  const lang = ["mk", "sq", "en"].includes(uiLang()) ? uiLang() : "mk";
  docs.forEach((el) => { el.hidden = el.dataset.privacyLang !== lang; });
  const title = { mk: "Политика за приватност", sq: "Politika e privatësisë", en: "Privacy Policy" }[lang];
  document.title = `${title} | VLERA`;
}

// Google Maps sets Google's own cookies: the map loads only after the visitor asks for it
function bootClickToLoadMap() {
  document.querySelectorAll("[data-map-src]").forEach((box) => {
    const btn = box.querySelector("[data-map-load]");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const frame = document.createElement("iframe");
      frame.title = box.dataset.mapTitle || "Map";
      frame.src = box.dataset.mapSrc;
      frame.loading = "lazy";
      frame.referrerPolicy = "no-referrer-when-downgrade";
      box.replaceChildren(frame);
    }, { once: true });
  });
}

function bootSiteAnalytics() {
  if (isAdminPage()) return;
  const page = currentPageFile();
  if (page === "404.html" || !/^[a-z0-9-]+\.html$/.test(page)) return;
  const pagePath = `/${page}`;
  trackShopVisit();
  sendAnalyticsEvent("page_view", pagePath);
  if (pagePath === "/contact.html") {
    document.querySelector("#contact-instagram-cta")?.addEventListener("click", () => {
      sendAnalyticsEvent("instagram_click", pagePath);
    });
  }
}

async function apiUploadImage(file) {
  if (!file) return "";
  const optimizeToWebp = async (sourceFile) => {
    if (!sourceFile || !sourceFile.type || !sourceFile.type.startsWith("image/")) return sourceFile;
    const type = sourceFile.type.toLowerCase();
    if (type === "image/webp" || type === "image/svg+xml" || type === "image/gif") return sourceFile;

    const objectUrl = URL.createObjectURL(sourceFile);
    try {
      const image = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = objectUrl;
      });

      const sourceW = Math.max(1, Number(image.naturalWidth || image.width || 1));
      const sourceH = Math.max(1, Number(image.naturalHeight || image.height || 1));
      const maxSide = 1800;
      const scale = Math.min(1, maxSide / Math.max(sourceW, sourceH));
      const targetW = Math.max(1, Math.round(sourceW * scale));
      const targetH = Math.max(1, Math.round(sourceH * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return sourceFile;
      ctx.drawImage(image, 0, 0, targetW, targetH);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
      if (!blob) return sourceFile;

      const baseName = (sourceFile.name || "image").replace(/\.[^.]+$/, "");
      return new File([blob], `${baseName}.webp`, { type: "image/webp", lastModified: Date.now() });
    } catch {
      return sourceFile;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const optimizedFile = await optimizeToWebp(file);
  const form = new FormData();
  form.append("image", optimizedFile);
  const response = await fetch(`${API_BASE}/uploads/image`, {
    method: "POST",
    credentials: "include",
    body: form
  });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok || !payload?.success) throw new Error(payload?.message || `Image upload failed (HTTP ${response.status})`);
  return payload.data.path || "";
}

async function fetchProductsPage(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      query.set(key, String(value));
    }
  });
  return api(`/products?${query.toString()}`);
}

function getCart() {
  const read = (key) => {
    const raw = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x) => x && Number.isFinite(Number(x.id)))
      .map((x) => {
        const item = { ...x, qty: Math.max(1, Number(x.qty || 1)), selected: x.selected !== false };
        if (item.cur !== "MKD") {
          item.price = Math.round(Number(item.price || 0) * EUR_TO_MKD);
          item.cur = "MKD";
        }
        return item;
      });
  };
  try {
    const primary = read(CART_KEY);
    if (primary.length) return primary;
    const backup = read(CART_BACKUP_KEY);
    if (backup.length) {
      localStorage.setItem(CART_KEY, JSON.stringify(backup));
      return backup;
    }
    return [];
  } catch {
    return [];
  }
}

function getSelectedCart() {
  return getCart().filter((x) => x.selected !== false);
}

function getWishlist() {
  try {
    const raw = JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function setWishlist(items) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
}

function isWish(productId) {
  return getWishlist().includes(productId);
}

async function toggleWishlist(productId) {
  const list = getWishlist();
  const idx = list.indexOf(productId);
  const isRemoving = idx >= 0;
  if (isRemoving) list.splice(idx, 1);
  else list.push(productId);
  setWishlist(list);
  try {
    await api(`/products/${productId}/${isRemoving ? "unlike" : "like"}`, { method: "POST" });
  } catch (error) {
    console.error(error);
  }
  if (document.querySelector("#wishlist-grid")) {
    await loadWishlistProducts();
  }
  rerenderAll();
}

function setCart(items) {
  const safeItems = Array.isArray(items) ? items : [];
  const payload = JSON.stringify(safeItems);
  localStorage.setItem(CART_KEY, payload);
  localStorage.setItem(CART_BACKUP_KEY, payload);
  syncCartCount();
  if (document.querySelector("#vlera-cart-drawer")?.classList.contains("is-open")) renderCartDrawer();
}

function syncCartCount() {
  const total = getCart().reduce((sum, x) => sum + (x.qty || 1), 0);
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = String(total);
  });
}

function animateCartIcon() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".cart-btn").forEach((button) => {
    button.classList.remove("cart-btn-added");
    void button.offsetWidth;
    button.classList.add("cart-btn-added");
    window.setTimeout(() => button.classList.remove("cart-btn-added"), 650);
  });
}

let cartDrawerReturnFocus = null;

function bootCartDrawer() {
  if (isAdminPage() || document.querySelector("#vlera-cart-drawer")) return;
  document.body.insertAdjacentHTML("beforeend", `
    <div id="vlera-cart-drawer" class="cart-drawer-root" hidden>
      <button type="button" class="cart-drawer-backdrop" data-cart-drawer-close aria-label="Mbyll shportën"></button>
      <aside class="cart-drawer-panel" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title">
        <div class="cart-drawer-head">
          <div><span class="cart-drawer-eyebrow">VLERA LUXURY HOME</span><h2 id="cart-drawer-title">Shporta ime</h2><p id="cart-drawer-count">0 produkte</p></div>
          <button type="button" class="cart-drawer-close" data-cart-drawer-close aria-label="Mbyll shportën">&times;</button>
        </div>
        <div id="cart-drawer-items" class="cart-drawer-items"></div>
        <div id="cart-drawer-footer" class="cart-drawer-footer"></div>
      </aside>
    </div>`);
  const root = document.querySelector("#vlera-cart-drawer");
  document.querySelectorAll(".cart-btn[href='cart.html']").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openCartDrawer(link);
    });
  });
  root.addEventListener("click", (event) => {
    if (event.target.closest("[data-cart-drawer-close]")) {
      closeCartDrawer();
      return;
    }
    const action = event.target.closest("button[data-cart-drawer-action]");
    if (!action) return;
    const id = Number(action.dataset.id);
    if (!Number.isFinite(id)) return;
    if (action.dataset.cartDrawerAction === "minus") changeQty(id, -1);
    if (action.dataset.cartDrawerAction === "plus") changeQty(id, 1);
    if (action.dataset.cartDrawerAction === "remove") removeFromCart(id);
  });
  root.addEventListener("change", (event) => {
    const checkbox = event.target.closest("input[data-cart-drawer-select]");
    if (checkbox) toggleCartSelect(Number(checkbox.dataset.id));
  });
  document.addEventListener("keydown", (event) => {
    if (!root.classList.contains("is-open")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeCartDrawer();
    }
    if (event.key !== "Tab") return;
    const focusable = [...root.querySelectorAll(".cart-drawer-panel button:not([disabled]), .cart-drawer-panel a[href], .cart-drawer-panel input:not([disabled])")];
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
}

function openCartDrawer(trigger = document.activeElement) {
  const root = document.querySelector("#vlera-cart-drawer");
  if (!root) return;
  if (!root.classList.contains("is-open")) cartDrawerReturnFocus = trigger;
  renderCartDrawer();
  root.hidden = false;
  document.body.classList.add("cart-drawer-open");
  requestAnimationFrame(() => root.classList.add("is-open"));
  root.querySelector(".cart-drawer-close")?.focus();
}

function closeCartDrawer() {
  const root = document.querySelector("#vlera-cart-drawer");
  if (!root || root.hidden) return;
  root.classList.remove("is-open");
  document.body.classList.remove("cart-drawer-open");
  const returnFocus = cartDrawerReturnFocus;
  cartDrawerReturnFocus = null;
  window.setTimeout(() => {
    if (root.classList.contains("is-open")) return;
    root.hidden = true;
    returnFocus?.focus?.();
  }, 260);
}

function renderCartDrawer() {
  const root = document.querySelector("#vlera-cart-drawer");
  if (!root) return;
  const cart = getCart();
  const selected = cart.filter((item) => item.selected !== false);
  const subtotal = selected.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1), 0);
  root.querySelector("#cart-drawer-count").textContent = `${cart.length} ${cart.length === 1 ? "produkt" : "produkte"}`;
  root.querySelector("#cart-drawer-items").innerHTML = cart.length
    ? cart.map((item) => {
        const id = Number(item.id) || 0;
        const title = escapeHtml(productTitle(item) || "Produkt");
        const image = escapeHtml(toImageUrl(item.image) || PLACEHOLDER_PRODUCT);
        const qty = Math.max(1, Number(item.qty || 1));
        const stock = Number(item.stock_qty);
        const maxed = Number.isFinite(stock) && stock >= 0 && qty >= stock;
        return `<article class="cart-drawer-item">
          <img src="${image}" alt="${title}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${PLACEHOLDER_PRODUCT}'">
          <div class="cart-drawer-item-main">
            <div class="cart-drawer-item-title"><h3>${title}</h3><button type="button" class="cart-drawer-remove" data-cart-drawer-action="remove" data-id="${id}" aria-label="Hiq ${title} nga shporta">&times;</button></div>
            <strong class="cart-drawer-price">${money(item.price)}</strong>
            <div class="cart-drawer-item-bottom">
              <div class="cart-drawer-qty" aria-label="Sasia për ${title}">
                <button type="button" data-cart-drawer-action="minus" data-id="${id}" aria-label="Ule sasinë e ${title}" ${qty <= 1 ? "disabled" : ""}>&minus;</button>
                <span>${qty}</span>
                <button type="button" data-cart-drawer-action="plus" data-id="${id}" aria-label="Rrite sasinë e ${title}" ${maxed ? "disabled" : ""}>+</button>
              </div>
              <span class="cart-drawer-line-total">${money(Number(item.price || 0) * qty)}</span>
            </div>
            <label class="cart-drawer-select"><input type="checkbox" data-cart-drawer-select data-id="${id}" ${item.selected !== false ? "checked" : ""}> Përfshi në porosi</label>
          </div>
        </article>`;
      }).join("")
    : `<div class="cart-drawer-empty"><span aria-hidden="true">🛒</span><h3>Shporta është bosh</h3><p>Zgjidh produktet që të pëlqejnë dhe ato do të shfaqen këtu.</p><a class="cart-drawer-shop-link" href="shop.html">Shiko produktet</a></div>`;
  root.querySelector("#cart-drawer-footer").innerHTML = cart.length
    ? `<div class="cart-drawer-subtotal"><span>Nëntotali</span><strong>${money(subtotal)}</strong></div>
       <p>Dërgesa llogaritet gjatë plotësimit të porosisë.</p>
       <a class="cart-drawer-checkout ${selected.length ? "" : "is-disabled"}" href="checkout.html" ${selected.length ? "" : 'aria-disabled="true" tabindex="-1"'}>Vazhdo me porosinë</a>
       <button type="button" class="cart-drawer-continue" data-cart-drawer-close>Vazhdo blerjen</button>`
    : `<button type="button" class="cart-drawer-continue" data-cart-drawer-close>Vazhdo blerjen</button>`;
}

function addToCart(product) {
  const stockQty = Number(product.stock_qty ?? 0);
  if (stockQty <= 0) {
    showInlineToast("Produkti nuk ka stok.", "warn");
    return;
  }
  const cart = getCart();
  const found = cart.find((x) => x.id === product.id);
  if (found) {
    if (found.qty >= stockQty) {
      showInlineToast(`Nuk mund te shtosh me shume se stoku (${stockQty} cope).`, "warn");
      return;
    }
    found.qty += 1;
    found.stock_qty = stockQty;
    found.selected = true;
  }
  else cart.push({ ...product, qty: 1, selected: true, cur: "MKD" });
  setCart(cart);
  sendShopEvent("add_to_cart", { product_id: Number(product.id) });
  animateCartIcon();
  showInlineToast(t("added_to_cart"), "success");
}

function removeFromCart(id) {
  const cart = getCart().filter((x) => x.id !== id);
  setCart(cart);
  renderCartBlocks();
}

function changeQty(id, delta) {
  const cart = getCart();
  const item = cart.find((x) => x.id === id);
  if (!item) return;
  const stockQty = Number(item.stock_qty ?? 999);
  if (delta > 0 && Number.isFinite(stockQty) && stockQty >= 0 && item.qty >= stockQty) {
    showInlineToast(`Maksimumi ne stok: ${stockQty} cope.`, "warn");
    return;
  }
  item.qty = Math.max(1, item.qty + delta);
  setCart(cart);
  renderCartBlocks();
}

function toggleCartSelect(id) {
  const cart = getCart();
  const item = cart.find((x) => Number(x.id) === Number(id));
  if (!item) return;
  item.selected = !(item.selected !== false);
  setCart(cart);
  renderCartBlocks();
}

function categoryCard(category) {
  const safeName = escapeHtml(categoryLabel(category));
  const safeDesc = escapeHtml(category?.description || t("click_category_products"));
  const safeImage = escapeHtml(toImageUrl(category?.image_path) || PLACEHOLDER_CATEGORY);
  const safeCategoryFallback = escapeHtml(PLACEHOLDER_CATEGORY);
  return `
    <a class="category-card" href="shop.html?category=${encodeURIComponent(category?.name || "")}">
      <img src="${safeImage}" alt="${safeName}" loading="lazy" decoding="async" width="800" height="800" onerror="this.onerror=null;this.src='${safeCategoryFallback}'">
      <div class="info">
        <h3>${safeName}</h3>
        <p>${safeDesc}</p>
      </div>
    </a>
  `;
}

// Card photo: resized WebP (360/720 px) from the backend instead of the full upload; falls back to the original, then the placeholder.
function productCardImage(path) {
  const original = toImageUrl(path);
  if (!original) return { src: PLACEHOLDER_PRODUCT, srcset: "", fallback: "" };
  const prefix = `${UPLOADS_ORIGIN}/uploads/`;
  const file = original.startsWith(prefix) ? original.slice(prefix.length) : "";
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,180}\.(webp|jpe?g|png)$/i.test(file)) return { src: original, srcset: "", fallback: "" };
  const small = `${UPLOADS_ORIGIN}/media/360/${file}`;
  return { src: small, srcset: `${small} 360w, ${UPLOADS_ORIGIN}/media/720/${file} 720w`, fallback: original };
}

function productImageFallback(img) {
  const original = img.getAttribute("data-fallback");
  if (original) {
    img.removeAttribute("data-fallback");
    img.removeAttribute("srcset");
    img.src = original;
    return;
  }
  img.onerror = null;
  img.src = PLACEHOLDER_PRODUCT;
}

// Product grids: when more products load while scrolling, only the new cards are added.
// Rebuilding the whole grid each time re-created every card and re-downloaded/re-decoded every photo (the scroll lag).
function renderProductGrid(wrap, items, emptyHtml) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) {
    wrap.innerHTML = emptyHtml;
    delete wrap.dataset.gridIds;
    return;
  }
  const ids = list.map((p) => String(Number(p?.id) || 0));
  const previous = wrap.dataset.gridIds ? wrap.dataset.gridIds.split(",") : null;
  const lang = getLang();
  const canAppend = previous
    && wrap.dataset.gridLang === lang
    && previous.length < ids.length
    && wrap.querySelectorAll(":scope > .product-card").length === previous.length
    && previous.every((id, i) => id === ids[i]);
  if (canAppend) wrap.insertAdjacentHTML("beforeend", list.slice(previous.length).map(productCard).join(""));
  else wrap.innerHTML = list.map(productCard).join("");
  wrap.dataset.gridIds = ids.join(",");
  wrap.dataset.gridLang = lang;
}

function productCard(product) {
  const productId = Number(product?.id) || 0;
  const isMk = getLang() === "mk";
  const hasDiscount = Number(product.discount_price || 0) > 0 && Number(product.discount_price) < Number(product.price);
  const price = hasDiscount ? Number(product.discount_price) : Number(product.price);
  const percent = hasDiscount ? Math.round(((Number(product.price) - Number(product.discount_price)) / Number(product.price)) * 100) : 0;
  const old = hasDiscount ? `<span class="old">${money(product.price)}</span>` : "";
  const badge = hasDiscount ? `<span class="discount-pill">-${percent}%</span>` : "";
  const sold = Number(product.sold_count || 0);
  const isBestSeller = Number(product.is_best_seller || 0) === 1 || sold >= 3;
  const isNewArrival = Number(product.is_new_arrival || 0) === 1;
  const stockQty = Number(product.stock_qty ?? 999);
  const isInStock = stockQty > 0;
  const setPersons = Number(product.set_persons ?? product.seti_persona ?? 0);
  const manualRatingRaw = Number(product.rating_value ?? 0);
  const manualRating = Number.isFinite(manualRatingRaw) && manualRatingRaw > 0 ? Math.max(0, Math.min(5, manualRatingRaw)) : 0;
  const ratingValue = manualRating > 0 ? manualRating : (sold >= 30 ? 5.0 : sold >= 15 ? 4.9 : sold >= 6 ? 4.8 : 4.7);
  const ratingLabel = escapeHtml(String(ratingValue.toFixed(1)));
  const benefitText = setPersons > 0
    ? (isMk ? `Set za ${setPersons} lica` : `Set per ${setPersons} persona`)
    : (hasDiscount ? (isMk ? "Ogranichena ponuda" : "Oferte e limituar") : (isMk ? "Premium izbor" : "Zgjedhje Premium"));
  const safeBenefit = escapeHtml(benefitText);
  const disabledAttr = isInStock ? "" : "disabled";
  const safeTitle = escapeHtml(productTitle(product));
  const cardImage = productCardImage(product?.image_path);
  // Supplier-catalogue pictures are shown whole (object-fit: contain), never cropped.
  const mediaClass = product?.source ? "product-media product-media--contain" : "product-media";
  const safeImage = escapeHtml(cardImage.src);
  const imageExtra = cardImage.srcset
    ? ` srcset="${escapeHtml(cardImage.srcset)}" sizes="(max-width: 760px) 50vw, (max-width: 1200px) 33vw, 300px" data-fallback="${escapeHtml(cardImage.fallback)}"`
    : "";
  const safePrice = escapeHtml(String(price));
  const safeStockQty = escapeHtml(String(stockQty));
  const trustPremium = isMk ? "Premium kvalitet" : "Premium Quality";
  const trustCod = isMk ? "Plakjanje pri dostava" : "Cash on Delivery";
  const trustDelivery = isMk ? "Potvrda od tim" : "Konfirmim nga stafi";
  const trustCheck = isMk ? "Proverka pred plakjanje" : "Kontroll para pageses";
  const statusBadges = [];
  if (isBestSeller) statusBadges.push(`<span class="badge-pill best">${isMk ? "Najprodavano" : "Best Seller"}</span>`);
  if (isNewArrival) statusBadges.push(`<span class="badge-pill new">${isMk ? "Novo" : "New"}</span>`);
  statusBadges.push(`<span class="badge-pill stock ${isInStock ? "in" : "out"}">${isInStock ? (isMk ? "Na zaliha" : "In Stock") : (isMk ? "Nema zaliha" : "Out of Stock")}</span>`);
  const mediaBadges = statusBadges.length ? `<div class="product-badges">${statusBadges.join("")}</div>` : "";
  return `
    <article class="product-card">
      <div class="${mediaClass}">
        <a class="product-media-link" href="${productHref(product)}">
          <img src="${safeImage}"${imageExtra} alt="${safeTitle}" loading="lazy" decoding="async" width="900" height="900" onerror="productImageFallback(this)">
        </a>
        ${mediaBadges}
      </div>
      <div class="meta">
        <h3 class="product-title"><a class="product-title-link" href="${productHref(product)}">${safeTitle}</a></h3>
        <div class="product-rating" aria-label="rating">${ratingStarsMarkup(ratingValue)}<span class="rating-value">${ratingLabel}</span></div>
        <div class="product-benefit">${safeBenefit}</div>
        <div class="product-trust-badges">
          <span class="trust-pill">${escapeHtml(trustPremium)}</span>
          <span class="trust-pill">${escapeHtml(trustCod)}</span>
        </div>
        <div class="product-trust-note">${escapeHtml(`${trustDelivery} • ${trustCheck}`)}</div>
        <div class="price product-price"><span class="price-current">${money(price)}</span>${old}${badge}</div>
        <div class="product-actions">
          <button class="wish-btn ${isWish(productId) ? "active" : ""}" data-wish data-id="${productId}" aria-label="Wishlist">${isWish(productId) ? "&#9829;" : "&#9825;"}</button>
          <button class="small-btn primary" data-add-cart ${disabledAttr}
            data-id="${productId}"
            data-title="${escapeHtml(product.title || "")}"
            data-title-mk="${escapeHtml(product.title_mk || "")}"
            data-title-en="${escapeHtml(product.title_en || "")}"
            data-price="${safePrice}"
            data-image="${safeImage}"
            data-stock-qty="${safeStockQty}">
            <span class="add-cart-icon" aria-hidden="true">&#128722;</span>
            <span>${t("add_short")}</span>
          </button>
          <button class="small-btn buy-now-btn" data-buy-now ${disabledAttr}
            data-id="${productId}"
            data-title="${escapeHtml(product.title || "")}"
            data-title-mk="${escapeHtml(product.title_mk || "")}"
            data-title-en="${escapeHtml(product.title_en || "")}"
            data-price="${safePrice}"
            data-image="${safeImage}"
            data-stock-qty="${safeStockQty}">
            ${t("buy_now_short")}
          </button>
        </div>
      </div>
    </article>
  `;
}

function skeletonCards(count = 8) {
  return Array.from({ length: count })
    .map(
      () => `
      <article class="skeleton-card" aria-hidden="true">
        <div class="skeleton-media"></div>
        <div class="skeleton-body">
          <div class="skeleton-line w80"></div>
          <div class="skeleton-line w52"></div>
          <div class="skeleton-actions">
            <div class="skeleton-btn"></div>
            <div class="skeleton-btn"></div>
            <div class="skeleton-btn"></div>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

function showInitialSkeletons() {
  const maps = [
    { selector: "#home-products", count: 8 },
    { selector: "#shop-products", count: 8 },
    { selector: "#search-grid", count: 8 }
  ];
  maps.forEach(({ selector, count }) => {
    const wrap = document.querySelector(selector);
    if (!wrap) return;
    if ((wrap.innerHTML || "").trim()) return;
    wrap.innerHTML = skeletonCards(count);
  });
}

function bindAddButtons() {
  document.querySelectorAll("[data-add-cart]").forEach((btn) => {
    btn.onclick = () => {
      if (btn.disabled) return;
      addToCart({
        id: Number(btn.dataset.id),
        title: btn.dataset.title,
        title_mk: btn.dataset.titleMk || "",
        title_en: btn.dataset.titleEn || "",
        price: Number(btn.dataset.price),
        image: btn.dataset.image || PLACEHOLDER_PRODUCT,
        stock_qty: Number(btn.dataset.stockQty || 0)
      });
    };
  });
  document.querySelectorAll("[data-buy-now]").forEach((btn) => {
    btn.onclick = () => {
      if (btn.disabled) return;
      if (Number(btn.dataset.stockQty || 0) <= 0) {
        alert("Produkti nuk ka stok.");
        return;
      }
      const product = {
        id: Number(btn.dataset.id),
        title: btn.dataset.title,
        title_mk: btn.dataset.titleMk || "",
        title_en: btn.dataset.titleEn || "",
        price: Number(btn.dataset.price),
        image: btn.dataset.image || PLACEHOLDER_PRODUCT,
        stock_qty: Number(btn.dataset.stockQty || 0)
      };
      const cart = getCart();
      const found = cart.find((x) => x.id === product.id);
      if (found) {
        if (found.qty >= Number(product.stock_qty || 0)) {
          alert(`Nuk mund te shtosh me shume se stoku (${Number(product.stock_qty || 0)} cope).`);
          return;
        }
        found.qty += 1;
        found.stock_qty = Number(product.stock_qty || 0);
      }
      else cart.push({ ...product, qty: 1, cur: "MKD" });
      setCart(cart);
      window.location.href = "checkout.html";
    };
  });
}

function bindWishButtons() {
  document.querySelectorAll("[data-wish]").forEach((btn) => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.id);
      await toggleWishlist(id);
    };
  });
}

function mergeUniqueProducts(existing = [], incoming = []) {
  const seen = new Set(existing.map((item) => Number(item?.id || 0)).filter((id) => id > 0));
  const extra = incoming.filter((item) => {
    const id = Number(item?.id || 0);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  return [...existing, ...extra];
}

async function loadHomeProducts({ append = false } = {}) {
  if (!document.querySelector("#home-products")) return;
  const nextPage = append ? state.homePagination.page + 1 : 1;
  const data = await fetchProductsPage({ page: nextPage, limit: state.homePagination.limit, sort: "newest" });
  const items = data.items || [];
  state.homeProducts = append ? mergeUniqueProducts(state.homeProducts, items) : items;
  state.homePagination = data.pagination || { page: 1, totalPages: 1, total: state.homeProducts.length, limit: state.homePagination.limit };
}

async function loadHomeBestSellers({ append = false } = {}) {
  if (!document.querySelector("#home-bestsellers")) return;
  const nextPage = append ? state.bestPagination.page + 1 : 1;
  let mode = append ? state.bestMode : "flagged";
  let data = null;

  if (mode === "flagged") {
    data = await fetchProductsPage({
      page: nextPage,
      limit: state.bestPagination.limit,
      is_best_seller: 1,
      sort: "newest"
    });
    if (!append && !(data.items || []).length) {
      mode = "fallback";
      data = await fetchProductsPage({ page: 1, limit: state.bestPagination.limit, sort: "sold_desc" });
    }
  } else {
    data = await fetchProductsPage({ page: nextPage, limit: state.bestPagination.limit, sort: "sold_desc" });
  }

  const items = data.items || [];
  state.bestProducts = append ? mergeUniqueProducts(state.bestProducts, items) : items;
  state.bestPagination = data.pagination || { page: 1, totalPages: 1, total: state.bestProducts.length, limit: state.bestPagination.limit };
  state.bestMode = mode;
}

async function loadHomeNewArrivals({ append = false } = {}) {
  if (!document.querySelector("#home-newarrivals")) return;
  const nextPage = append ? state.newPagination.page + 1 : 1;
  let mode = append ? state.newMode : "flagged";
  let data = null;

  if (mode === "flagged") {
    data = await fetchProductsPage({
      page: nextPage,
      limit: state.newPagination.limit,
      is_new_arrival: 1,
      sort: "newest"
    });
    if (!append && !(data.items || []).length) {
      mode = "fallback";
      data = await fetchProductsPage({ page: 1, limit: state.newPagination.limit, sort: "newest" });
    }
  } else {
    data = await fetchProductsPage({ page: nextPage, limit: state.newPagination.limit, sort: "newest" });
  }

  const items = data.items || [];
  state.newProducts = append ? mergeUniqueProducts(state.newProducts, items) : items;
  state.newPagination = data.pagination || { page: 1, totalPages: 1, total: state.newProducts.length, limit: state.newPagination.limit };
  state.newMode = mode;
}

async function loadShopProducts({ append = false } = {}) {
  if (!document.querySelector("#shop-products")) return;
  const search = document.querySelector("#shop-search");
  const category = document.querySelector("#shop-category");
  const sort = document.querySelector("#shop-sort");
  const minPrice = document.querySelector("#shop-min-price");
  const maxPrice = document.querySelector("#shop-max-price");
  const topSoldOnly = document.querySelector("#shop-top-sold");
  const newOnly = document.querySelector("#shop-new-only");
  if (search) state.shopFilters.q = (search.value || "").trim();
  if (category) state.shopFilters.category = (category.value || "").trim();
  if (sort) state.shopFilters.sort = sort.value || "newest";
  if (minPrice) state.shopFilters.minPrice = (minPrice.value || "").trim();
  if (maxPrice) state.shopFilters.maxPrice = (maxPrice.value || "").trim();
  if (topSoldOnly) state.shopFilters.topSoldOnly = !!topSoldOnly.checked;
  if (newOnly) state.shopFilters.newOnly = !!newOnly.checked;
  const nextPage = append ? state.shopPagination.page + 1 : 1;
  const data = await fetchProductsPage({
    page: nextPage,
    limit: state.shopFilters.limit,
    q: state.shopFilters.q,
    category: state.shopFilters.category,
    sort: state.shopFilters.sort,
    min_price: state.shopFilters.minPrice,
    max_price: state.shopFilters.maxPrice,
    min_sold: state.shopFilters.topSoldOnly ? 3 : "",
    is_new_arrival: state.shopFilters.newOnly ? 1 : "",
    has_discount: state.shopFilters.discountOnly ? 1 : ""
  });
  const items = data.items || [];
  const shopQuery = String(state.shopFilters.q || "").toLowerCase().trim();
  if (!append && shopQuery.length >= 2) {
    clearTimeout(window.__vlShopSearchTimer);
    window.__vlShopSearchTimer = setTimeout(() => {
      if (String(state.shopFilters.q || "").toLowerCase().trim() === shopQuery) {
        trackShopEventOnce(`search:${shopQuery}`, "search", { query: shopQuery, results: Number(data.pagination?.total ?? items.length) });
      }
    }, 1500);
  }
  state.shopProducts = append ? mergeUniqueProducts(state.shopProducts, items) : items;
  state.shopPagination = data.pagination || { page: 1, totalPages: 1, total: state.shopProducts.length, limit: state.shopFilters.limit };
  state.productTotal = Math.max(state.productTotal, Number(state.shopPagination.total || 0));
}

async function loadOffersProducts({ append = false } = {}) {
  if (!document.querySelector("#offers-products")) return;
  const nextPage = append ? state.offersPagination.page + 1 : 1;
  const data = await fetchProductsPage({
    page: nextPage,
    limit: state.offersPagination.limit,
    sort: "newest",
    has_discount: 1
  });
  const items = data.items || [];
  state.offersProducts = append ? mergeUniqueProducts(state.offersProducts, items) : items;
  state.offersPagination = data.pagination || { page: 1, totalPages: 1, total: state.offersProducts.length, limit: state.offersPagination.limit };
}

async function loadProductDetailsData() {
  const titleEl = document.querySelector("#product-title");
  if (!titleEl) return;
  const id = Number(window.__VLERA_PRODUCT_ID__ || (window.location.pathname.match(/\/p\/(\d+)/) || [])[1] || new URLSearchParams(window.location.search).get("id"));
  if (id > 0) trackShopEventOnce(`pv:${id}`, "product_view", { product_id: id });
  if (!id) {
    state.productDetails = null;
    return;
  }
  state.productDetails = await api(`/products/${id}`);
}

async function loadRelatedProductsData() {
  const wrap = document.querySelector("#product-related");
  if (!wrap) return;
  const current = state.productDetails;
  if (!current) {
    state.relatedProducts = [];
    return;
  }

  const categoryData = await fetchProductsPage({
    page: 1,
    limit: 12,
    category: current.category_name || "",
    sort: "sold_desc"
  });
  let related = (categoryData.items || []).filter((x) => Number(x.id) !== Number(current.id));

  if (related.length < 4) {
    const fallbackData = await fetchProductsPage({ page: 1, limit: 12, sort: "newest" });
    const seen = new Set([Number(current.id), ...related.map((x) => Number(x.id))]);
    const extra = (fallbackData.items || []).filter((x) => !seen.has(Number(x.id)));
    related = [...related, ...extra];
  }

  state.relatedProducts = related.slice(0, 4);
}

async function loadSearchResultsData() {
  const grid = document.querySelector("#search-grid");
  if (!grid) return;
  const q = (new URLSearchParams(window.location.search).get("q") || "").toLowerCase().trim();
  if (!q) {
    state.searchProducts = [];
    return;
  }
  const data = await fetchProductsPage({ page: 1, limit: 48, q, sort: "newest" });
  state.searchProducts = data.items || [];
  trackShopEventOnce(`search:${q}`, "search", { query: q, results: Number(data.pagination?.total ?? state.searchProducts.length) });
}

async function loadWishlistProducts() {
  const wrap = document.querySelector("#wishlist-grid");
  if (!wrap) return;
  const ids = getWishlist();
  if (!ids.length) {
    state.wishlistProducts = [];
    return;
  }
  const rows = await Promise.all(ids.map((id) => api(`/products/${id}`).catch(() => null)));
  state.wishlistProducts = rows.filter(Boolean);
}

async function loadAdminProducts({ append = false } = {}) {
  const body = document.querySelector("#admin-products-body");
  if (!body) return;
  const currentPage = Math.max(1, Number(state.adminProductFilters.page || 1));
  const nextPage = append ? Math.max(1, Number(state.adminProductPagination.page || 1)) + 1 : currentPage;
  let data = await fetchProductsPage({
    page: nextPage,
    limit: state.adminProductFilters.limit,
    sort: "newest",
    include_inactive: 1
  });
  if (data?.pagination?.totalPages && nextPage > data.pagination.totalPages) {
    state.adminProductFilters.page = data.pagination.totalPages;
    data = await fetchProductsPage({
      page: state.adminProductFilters.page,
      limit: state.adminProductFilters.limit,
      sort: "newest",
      include_inactive: 1
    });
  }
  state.adminProducts = append ? [...state.adminProducts, ...(data.items || [])] : (data.items || []);
  state.adminProductPagination = data.pagination || { page: 1, totalPages: 1, total: state.adminProducts.length, limit: state.adminProductFilters.limit };
  state.adminProductFilters.page = Math.max(1, Number(state.adminProductPagination.page || nextPage || 1));
  state.productTotal = Number(state.adminProductPagination.total || state.productTotal || 0);
}

function renderHomeCategories() {
  const wrap = document.querySelector("#home-categories");
  if (!wrap) return;
  const list = [...state.categories];
  wrap.classList.add("home-categories-host");
  if (list.length) {
    wrap.innerHTML = `
      <div class="home-categories-carousel" data-home-cat-carousel>
        <button class="home-cat-nav home-cat-prev" type="button" aria-label="Kategorite majtas">&#10094;</button>
        <div class="home-categories-viewport" data-home-cat-track>
          ${list.map(categoryCard).join("")}
        </div>
        <button class="home-cat-nav home-cat-next" type="button" aria-label="Kategorite djathtas">&#10095;</button>
      </div>
    `;
    setupHomeCategoriesCarousel(wrap);
  } else {
    wrap.innerHTML = `<div class="panel"><p class="lead" style="text-align:left;margin:0">${t("empty_categories")}</p></div>`;
  }
}

function setupHomeCategoriesCarousel(scope) {
  const root = scope?.querySelector("[data-home-cat-carousel]");
  const track = scope?.querySelector("[data-home-cat-track]");
  const prev = scope?.querySelector(".home-cat-prev");
  const next = scope?.querySelector(".home-cat-next");
  if (!root || !track || !prev || !next) return;

  const updateNavState = () => {
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    prev.disabled = track.scrollLeft <= 4;
    next.disabled = track.scrollLeft >= maxScroll - 4;
  };

  const step = () => Math.max(260, Math.round(track.clientWidth * 0.82));

  prev.addEventListener("click", () => {
    track.scrollBy({ left: -step(), behavior: "smooth" });
  });
  next.addEventListener("click", () => {
    track.scrollBy({ left: step(), behavior: "smooth" });
  });
  track.addEventListener("scroll", updateNavState, { passive: true });
  window.addEventListener("resize", updateNavState, { passive: true });
  requestAnimationFrame(updateNavState);
}

function renderCategoriesPage() {
  const wrap = document.querySelector("#categories-grid");
  if (!wrap) return;
  const list = [...state.categories];
  wrap.innerHTML = list.length ? list.map(categoryCard).join("") : `<div class="panel"><p class="lead" style="text-align:left;margin:0">${t("empty_categories")}</p></div>`;
}

function renderHomeProducts() {
  const wrap = document.querySelector("#home-products");
  if (!wrap) return;
  const list = [...state.homeProducts];
  const visible = list.length;
  renderProductGrid(wrap, list, `<div class="panel"><p class="lead" style="text-align:left;margin:0">${t("empty_products_admin")}</p></div>`);
  syncAutoProductPagination("home-products");
  bindAddButtons();
  bindWishButtons();
}

function renderHomeBestSellers() {
  const wrap = document.querySelector("#home-bestsellers");
  if (!wrap) return;
  const list = [...state.bestProducts];
  const visible = list.length;
  renderProductGrid(wrap, list, `<div class="panel"><p class="lead" style="text-align:left;margin:0">${t("empty_products")}</p></div>`);
  const btn = document.querySelector("#home-bestsellers-more");
  if (btn) {
    const remain = Math.max(0, Number(state.bestPagination.total || 0) - visible);
    if (state.bestPagination.page < state.bestPagination.totalPages && remain > 0) {
      btn.textContent = getLang() === "mk" ? `Prikazhi poveke (${remain})` : `Me shume produkte (${remain})`;
      btn.classList.remove("hidden");
      btn.disabled = false;
    } else {
      btn.classList.add("hidden");
      btn.disabled = true;
    }
  }
  bindAddButtons();
  bindWishButtons();
}

function renderHomeNewArrivals() {
  const wrap = document.querySelector("#home-newarrivals");
  if (!wrap) return;
  const list = [...state.newProducts];
  const visible = list.length;
  renderProductGrid(wrap, list, `<div class="panel"><p class="lead" style="text-align:left;margin:0">${t("empty_products")}</p></div>`);
  const btn = document.querySelector("#home-newarrivals-more");
  if (btn) {
    const remain = Math.max(0, Number(state.newPagination.total || 0) - visible);
    if (state.newPagination.page < state.newPagination.totalPages && remain > 0) {
      btn.textContent = getLang() === "mk" ? `Prikazhi poveke (${remain})` : `Me shume produkte (${remain})`;
      btn.classList.remove("hidden");
      btn.disabled = false;
    } else {
      btn.classList.add("hidden");
      btn.disabled = true;
    }
  }
  bindAddButtons();
  bindWishButtons();
}

function populateSelects() {
  const shopSelect = document.querySelector("#shop-category");
  const adminProductSelect = document.querySelector("#admin-product-category");
  const adminCategoryProfile = document.querySelector("#admin-category-profile-select");

  if (shopSelect) {
    const current = shopSelect.value;
    shopSelect.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = getLang() === "mk" ? "Site proizvodi" : "Te gjitha produktet";
    shopSelect.appendChild(placeholder);
    state.categories.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = String(c.name || "");
      opt.textContent = categoryLabel(c);
      shopSelect.appendChild(opt);
    });
    if (state.categories.some((c) => c.name === current)) {
      shopSelect.value = current;
    } else {
      const fromUrl = new URLSearchParams(window.location.search).get("category");
      if (fromUrl && state.categories.some((c) => c.name === fromUrl)) {
        shopSelect.value = fromUrl;
      } else if (state.shopFilters.category && state.categories.some((c) => c.name === state.shopFilters.category)) {
        shopSelect.value = state.shopFilters.category;
      }
    }
  }

  if (adminProductSelect) {
    const current = adminProductSelect.value;
    adminProductSelect.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Zgjedh kategorine";
    adminProductSelect.appendChild(placeholder);
    state.categories.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = String(c.id ?? "");
      opt.textContent = categoryLabel(c);
      adminProductSelect.appendChild(opt);
    });
    if (state.categories.some((c) => String(c.id) === String(current))) adminProductSelect.value = current;
  }

  if (adminCategoryProfile) {
    const current = adminCategoryProfile.value;
    adminCategoryProfile.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Zgjedh kategorine";
    adminCategoryProfile.appendChild(placeholder);
    state.categories.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = String(c.id ?? "");
      opt.textContent = categoryLabel(c);
      adminCategoryProfile.appendChild(opt);
    });
    if (state.categories.some((c) => String(c.id) === String(current))) adminCategoryProfile.value = current;
  }
}

function renderShopProducts() {
  const wrap = document.querySelector("#shop-products");
  if (!wrap) return;
  const items = [...state.shopProducts];
  renderProductGrid(wrap, items, `<div class="panel"><p class="lead" style="text-align:left;margin:0">${getLang() === "mk" ? "Ne e pronajden nitu eden proizvod." : "Nuk u gjet asnje produkt."}</p></div>`);
  syncAutoProductPagination("shop-products");
  bindAddButtons();
  bindWishButtons();
}

function renderOffersProducts() {
  const wrap = document.querySelector("#offers-products");
  if (!wrap) return;
  const items = [...state.offersProducts];
  renderProductGrid(wrap, items, `<div class="panel"><p class="lead" style="text-align:left;margin:0">${getLang() === "mk" ? "Nema aktivni popusti." : "Nuk ka oferta aktive momentalisht."}</p></div>`);
  syncAutoProductPagination("offers-products");
  bindAddButtons();
  bindWishButtons();
}

function renderProductDetails() {
  const titleEl = document.querySelector("#product-title");
  if (!titleEl) return;
  const product = state.productDetails;
  if (!product) return;
  // old product.html?id= addresses: tell search engines the permanent /p/<id>/<slug> address
  if (!document.querySelector('link[rel="canonical"]')) {
    const link = document.createElement("link");
    link.rel = "canonical";
    link.href = `${window.location.origin}${productHref(product)}`;
    document.head.appendChild(link);
  }

  const hasDiscount = Number(product.discount_price || 0) > 0 && Number(product.discount_price) < Number(product.price);
  const price = hasDiscount ? Number(product.discount_price) : Number(product.price);
  const percent = hasDiscount ? Math.round(((Number(product.price) - Number(product.discount_price)) / Number(product.price)) * 100) : 0;
  titleEl.textContent = productTitle(product);
  const img = document.querySelector("#product-image");
  const gallery = document.querySelector("#product-gallery");
  const allImages = [toImageUrl(product.image_path) || PLACEHOLDER_PRODUCT, ...((product.gallery_paths || []).map((x) => toImageUrl(x)).filter(Boolean))]
    .filter(Boolean)
    .filter((src, index, arr) => arr.indexOf(src) === index);
  if (img) {
    const done = () => img.classList.remove("is-pending");
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", () => { img.src = PLACEHOLDER_PRODUCT; done(); }, { once: true });
    img.alt = productTitle(product);
    if (img.getAttribute("src") !== (allImages[0] || PLACEHOLDER_PRODUCT)) {
      if (!img.classList.contains("is-pending") && !img.complete) img.classList.add("is-pending");
      img.src = allImages[0] || PLACEHOLDER_PRODUCT;
    } else if (img.complete) {
      done();
    }
  }
  const view = document.querySelector("#product-view");
  if (view) { view.classList.remove("product-loading"); view.removeAttribute("aria-busy"); }
  if (gallery) {
    const safeProductTitle = escapeHtml(productTitle(product));
    gallery.innerHTML = allImages
      .map(
        (src, index) => {
          const safeSrc = escapeHtml(src);
          return `
        <button type="button" class="${index === 0 ? "active" : ""}" data-product-thumb="${safeSrc}">
          <img src="${safeSrc}" alt="${safeProductTitle}" loading="lazy" decoding="async" width="96" height="96" onerror="this.onerror=null;this.src='${PLACEHOLDER_PRODUCT}'">
        </button>
      `;
        }
      )
      .join("");
    gallery.querySelectorAll("[data-product-thumb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (img) img.src = btn.dataset.productThumb || PLACEHOLDER_PRODUCT;
        gallery.querySelectorAll("button").forEach((x) => x.classList.remove("active"));
        btn.classList.add("active");
      });
    });
  }
  const priceEl = document.querySelector("#product-price");
  if (priceEl) {
    priceEl.innerHTML = hasDiscount
      ? `<span class="price-current">${money(price)}</span> <span class="old">${money(product.price)}</span> <span class="discount-pill">-${percent}%</span>`
      : `<span class="price-current">${money(price)}</span>`;
  }
  const catEl = document.querySelector("#product-category");
  if (catEl) catEl.textContent = productCategoryLabel(product) || (getLang() === "mk" ? "Bez kategorija" : "Pa kategori");
  const descEl = document.querySelector("#product-description");
  if (descEl) descEl.textContent = productDescription(product) || (getLang() === "mk" ? "Produkt premium per kuzhine dhe dekor." : "Produkt premium per kuzhine dhe dekor.");
  const setPersonsEl = document.querySelector("#product-set-persons");
  if (setPersonsEl) {
    const setPersons = Number(product.set_persons ?? product.seti_persona ?? 0);
    if ([6, 12, 18].includes(setPersons)) {
      setPersonsEl.style.display = "";
      setPersonsEl.textContent = getLang() === "mk" ? `Set za ${setPersons} lica.` : `Seti eshte per ${setPersons} persona.`;
    } else {
      setPersonsEl.style.display = "none";
      setPersonsEl.textContent = "";
    }
  }

  const addBtn = document.querySelector("#product-add-btn");
  if (addBtn) {
    const stockQty = Number(product.stock_qty ?? 999);
    addBtn.dataset.id = String(product.id);
    addBtn.dataset.title = product.title;
    addBtn.dataset.titleMk = product.title_mk || "";
    addBtn.dataset.titleEn = product.title_en || "";
    addBtn.dataset.price = String(price);
    addBtn.dataset.image = allImages[0] || PLACEHOLDER_PRODUCT;
    addBtn.dataset.stockQty = String(stockQty);
    addBtn.disabled = stockQty <= 0;
    bindAddButtons();
  }
}

function renderCartBlocks() {
  const wrap = document.querySelector("#cart-items");
  const subtotalEl = document.querySelector("#cart-subtotal");
  const totalEl = document.querySelector("#cart-total");
  if (!wrap || !subtotalEl || !totalEl) return;
  const onCheckoutPage = window.location.pathname.endsWith("/checkout.html") || window.location.pathname.endsWith("checkout.html");

  const cart = getCart();
  const selectedCart = cart.filter((x) => x.selected !== false);
  if (!cart.length) {
    wrap.innerHTML = `<p class="lead" style="text-align:left;margin:0">${t("empty_cart")}</p>`;
    subtotalEl.textContent = money(0);
    const shippingEl = document.querySelector("#cart-shipping");
    if (shippingEl) shippingEl.textContent = money(0);
    totalEl.textContent = money(0);
    const mobileTotal = document.querySelector("#mobile-cart-total");
    if (mobileTotal) mobileTotal.textContent = money(0);
    const mobileSubmit = document.querySelector("#mobile-checkout-submit");
    if (mobileSubmit) mobileSubmit.disabled = true;
    return;
  }

  wrap.innerHTML = cart
    .map((item) => {
      const stockQty = Number(item.stock_qty);
      const reachedStock = Number.isFinite(stockQty) && stockQty >= 0 && Number(item.qty || 0) >= stockQty;
      const stockHtml = onCheckoutPage
        ? `<div class="badge" style="margin-top:6px">Stoku: ${Number.isFinite(stockQty) ? Math.max(0, stockQty) : "-"} cope</div>`
        : "";
      const safeImage = escapeHtml(toImageUrl(item.image) || PLACEHOLDER_PRODUCT);
      const safeTitle = escapeHtml(productTitle(item));
      const safeId = Number(item.id) || 0;
      const safeQty = Math.max(1, Number(item.qty || 1));
      const isSelected = item.selected !== false;
      const selectLabel = getLang() === "mk" ? "Naracaj sega" : "Porosite tani";
      const laterLabel = getLang() === "mk" ? "Zacuvano za podocna" : "Ruajtur per me vone";
      return `
      <div class="cart-item">
        <label class="cart-select-toggle cart-select-toggle--inline">
          <input type="checkbox" ${isSelected ? "checked" : ""} onchange="toggleCartSelect(${safeId})">
        </label>
        <img src="${safeImage}" alt="${safeTitle}" loading="lazy" decoding="async" width="90" height="90" onerror="this.onerror=null;this.src='${PLACEHOLDER_PRODUCT}'">
        <div>
          <div class="cart-select-label">${selectLabel}</div>
          <h3 style="margin:0 0 6px">${safeTitle}</h3>
          <div class="price">${money(item.price)}</div>
          ${!isSelected ? `<div class="badge" style="margin-top:6px">${laterLabel}</div>` : ""}
          ${onCheckoutPage ? `<div class="badge" style="margin-top:6px">Sasia: x${safeQty}</div>` : ""}
          ${stockHtml}
          <div class="cart-item-controls">
            <button class="small-btn cart-qty-btn" onclick="changeQty(${safeId},-1)">-</button>
            <button class="small-btn cart-qty-value" type="button" disabled>${safeQty}</button>
            <button class="small-btn cart-qty-btn" onclick="changeQty(${safeId},1)" ${reachedStock ? "disabled" : ""}>+</button>
            <button class="small-btn cart-remove-btn" onclick="removeFromCart(${safeId})">Hiqe</button>
          </div>
        </div>
        <strong>${money(item.price * safeQty)}</strong>
      </div>
    `;
    })
    .join("");

  const subtotal = selectedCart.reduce((sum, x) => sum + x.price * x.qty, 0);
  const zoneId = Number(document.querySelector("#checkout-form [name='deliveryZone']")?.value || 0);
  const zone = state.deliveryZones.find((x) => Number(x.id) === zoneId);
  const shippingFee = resolveShippingFee(subtotal, zone ? Number(zone.fee || 0) : 0);
  subtotalEl.textContent = money(subtotal);
  const shippingEl = document.querySelector("#cart-shipping");
  if (shippingEl) shippingEl.textContent = money(shippingFee);
  const freeShippingHint = document.querySelector("#free-shipping-hint");
  if (freeShippingHint) {
    const remain = Math.max(0, freeShippingThreshold() - subtotal);
    freeShippingHint.textContent =
      remain <= 0
        ? (getLang() === "mk" ? "Postata e besplatna za ovaa naracka." : `Posta falas per porosi mbi ${money(freeShippingThreshold())}.`)
        : (getLang() === "mk"
            ? `Uste ${money(remain)} do besplatna posta.`
            : `Edhe ${money(remain)} per poste falas.`);
  }
  const deliveryTimeHint = document.querySelector("#delivery-time-hint");
  if (deliveryTimeHint) {
    const mk = getLang() === "mk";
    if (!zone) {
      deliveryTimeHint.textContent = mk
        ? "Izberi zona za procenet rok na dostava."
        : "Zgjidh zonen per afatin e dergeses.";
    } else {
      const days = deliveryDaysByZoneName(zone.name);
      deliveryTimeHint.textContent = days
        ? (mk ? `Dergesa per ${zone.name}: ${days} dite.` : `Dergesa per ${zone.name}: ${days} dite.`)
        : (mk ? `Dergesa per ${zone.name}.` : `Dergesa per ${zone.name}.`);
    }
  }
  const grandTotal = subtotal + shippingFee;
  totalEl.textContent = money(grandTotal);
  const mobileTotal = document.querySelector("#mobile-cart-total");
  if (mobileTotal) mobileTotal.textContent = money(grandTotal);
  const mobileSubmit = document.querySelector("#mobile-checkout-submit");
  if (mobileSubmit) mobileSubmit.disabled = selectedCart.length === 0;
  const checkoutCta = document.querySelector("#i18n-cart-cta");
  if (checkoutCta) checkoutCta.classList.toggle("disabled", selectedCart.length === 0);
}

function renderSearchResults() {
  const label = document.querySelector("#search-label");
  const grid = document.querySelector("#search-grid");
  if (!label || !grid) return;
  const q = (new URLSearchParams(window.location.search).get("q") || "").toLowerCase().trim();
  label.textContent = q ? `${t("search_results_for")}: "${q}"` : t("search_prompt");
  const items = [...state.searchProducts];
  renderProductGrid(grid, items, `<div class="panel"><p class="lead" style="text-align:left;margin:0">${t("no_search_results")}</p></div>`);
  bindAddButtons();
  bindWishButtons();
}

function renderWishlistPage() {
  const wrap = document.querySelector("#wishlist-grid");
  if (!wrap) return;
  const items = [...state.wishlistProducts];
  renderProductGrid(wrap, items, `<div class="panel"><p class="lead" style="text-align:left;margin:0">${t("empty_wishlist")}</p></div>`);
  bindAddButtons();
  bindWishButtons();
}

function renderAdminProducts() {
  const body = document.querySelector("#admin-products-body");
  if (!body) return;
  body.innerHTML = state.adminProducts.length
    ? state.adminProducts
        .map((p) => {
          const safeId = Number(p.id || 0);
          const safeTitle = escapeHtml(p.title || "-");
          const safeCategory = escapeHtml(p.category_name || "-");
          const safeImage = escapeHtml(toImageUrl(p.image_path) || PLACEHOLDER_PRODUCT);
          return `
      <tr>
        <td>${safeId}</td>
        <td><img src="${safeImage}" alt="${safeTitle}" style="width:40px;height:40px;border-radius:6px;object-fit:cover"></td>
        <td>${safeTitle}</td>
        <td>${safeCategory}</td>
        <td>${money(Number(p.discount_price || 0) > 0 ? p.discount_price : p.price)}</td>
        <td>${Number(p.stock_qty || 0)}</td>
        <td>
          ${Number(p.likes_count || 0) > 0 ? `<span class="badge">Liked</span>` : ""}
          ${Number(p.is_new_arrival) === 1 ? `<span class="badge">New</span>` : ""}
          ${Number(p.is_best_seller) === 1 ? `<span class="badge">Best</span>` : ""}
          ${Number(p.sold_count || 0) > 0 ? `<span class="badge">${Number(p.sold_count)} sold</span>` : ""}
          ${Number(p.rating_value || 0) > 0 ? `<span class="badge">${Number(p.rating_value).toFixed(1)} ★</span>` : ""}
          ${Number(p.is_active || 0) === 1 ? `<span class="badge">Active</span>` : `<span class="badge" style="background:#fce7e7;color:#8a1221">Hidden</span>`}
        </td>
        <td class="admin-row-actions">
          <button class="small-btn" type="button" onclick="editProduct(${safeId})">Edit</button>
          <button class="small-btn" type="button" onclick="deleteProduct(${safeId})">Fshi</button>
        </td>
      </tr>`;
        })
        .join("")
    : `<tr><td colspan="8">Nuk ka produkte ende.</td></tr>`;
}

function renderAdminProductPagination() {
  const info = document.querySelector("#products-page-info");
  const more = document.querySelector("#products-more");
  if (!info) return;
  const { page, totalPages, total } = state.adminProductPagination;
  const visible = state.adminProducts.length;
  const remain = Math.max(0, Number(total || 0) - visible);
  info.textContent = `${visible}/${total} produkte`;
  if (more) {
    if (page < totalPages && remain > 0) {
      more.textContent = `Shfaq me shume (${remain})`;
      more.classList.remove("hidden");
      more.disabled = false;
    } else {
      more.classList.add("hidden");
      more.disabled = true;
    }
  }
}

function renderAdminCategories() {
  const body = document.querySelector("#admin-categories-body");
  if (!body) return;
  const visible = Math.min(state.adminVisible.categories, state.categories.length);
  body.innerHTML = visible
    ? state.categories
        .slice(0, visible)
        .map((c, index) => {
          const safeId = Number(c.id || 0);
          const rowNo = index + 1;
          const safeName = escapeHtml(c.name || "-");
          const safeDesc = escapeHtml(c.description || "-");
          const safeImage = escapeHtml(toImageUrl(c.image_path) || PLACEHOLDER_CATEGORY);
          return `
      <tr>
        <td>${rowNo}</td>
        <td><img src="${safeImage}" alt="${safeName}" style="width:40px;height:40px;border-radius:6px;object-fit:cover"></td>
        <td>${safeName}</td>
        <td>${safeDesc}</td>
        <td><button class="small-btn" onclick="deleteCategory(${safeId})">Fshi</button></td>
      </tr>`;
        })
        .join("")
    : `<tr><td colspan="5">Nuk ka kategori ende.</td></tr>`;
  const more = document.querySelector("#categories-more-admin");
  if (more) {
    const remain = Math.max(0, state.categories.length - visible);
    if (remain > 0) {
      more.textContent = `Shfaq me shume (${remain})`;
      more.classList.remove("hidden");
      more.disabled = false;
    } else {
      more.classList.add("hidden");
      more.disabled = true;
    }
  }
}

function renderAdminDeliveryZones() {
  const body = document.querySelector("#admin-zones-body");
  if (!body) return;
  const visible = Math.min(state.adminVisible.zones, state.deliveryZones.length);
  body.innerHTML = visible
    ? state.deliveryZones
        .slice(0, visible)
        .map(
          (zone) => `
      <tr>
        <td>${Number(zone.id || 0)}</td>
        <td>${escapeHtml(zone.name || "-")}</td>
        <td>${money(zone.fee)}</td>
      </tr>`
        )
        .join("")
    : `<tr><td colspan="3">Nuk ka zona dergese ende.</td></tr>`;
  const more = document.querySelector("#zones-more-admin");
  if (more) {
    const remain = Math.max(0, state.deliveryZones.length - visible);
    if (remain > 0) {
      more.textContent = `Shfaq me shume (${remain})`;
      more.classList.remove("hidden");
      more.disabled = false;
    } else {
      more.classList.add("hidden");
      more.disabled = true;
    }
  }
}

function renderAdminOrders() {
  const body = document.querySelector("#admin-orders-body");
  if (!body) return;
  body.innerHTML = state.orders.length
    ? state.orders
        .map((order) => {
          const safeOrderId = Number(order.id || 0);
          const safeOrderNumber = escapeHtml(order.order_number || "-");
          const safeFullName = escapeHtml(order.full_name || "-");
          const safePhone = escapeHtml(order.phone || "-");
          const safeCity = escapeHtml(order.city || "-");
          const safeDeliveryZone = escapeHtml(order.delivery_zone || "-");
          const normalizedStatus = normalizeOrderStatus(order.status);
          const items = Array.isArray(order.items) ? order.items : [];
          const totalPieces = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
          const productsText = items.length
            ? `<div class="order-products-list">${items
                .map((item) => `<div>${escapeHtml(item.product_title || "Produkt")} x${Number(item.quantity) || 1}${Number(item.price) > 0 ? ` <b class="order-item-price">· ${money(Number(item.price))}</b>` : ""}</div>`)
                .join("")}</div>`
            : "-";
          const photosHtml = items.length
            ? `<div><div class="badge" style="margin-bottom:6px">${items.length} foto / ${totalPieces} cope</div><div class="order-photos-grid">${items
                .map((item) => {
                  const img = escapeHtml(item?.product_image ? toImageUrl(item.product_image) : PLACEHOLDER_PRODUCT);
                  const title = escapeHtml(item?.product_title || "Produkt");
                  return `<a href="${img}" target="_blank" rel="noopener noreferrer"><img src="${img}" alt="${title}" title="${title}" class="order-photo-thumb"></a>`;
                })
                .join("")}</div></div>`
            : "-";
          const createdAt = escapeHtml(fmtSkopjeDate(order.created_at));
          return `
            <tr>
            <td>${safeOrderNumber}</td>
            <td>${createdAt}</td>
            <td>${safeFullName}</td>
            <td>${safePhone}</td>
            <td>${productsText}</td>
            <td>${photosHtml}</td>
            <td>${safeCity}</td>
            <td>${safeDeliveryZone}</td>
            <td>${money(order.delivery_fee || 0)}</td>
            <td>${money(order.total)}</td>
            <td>
              <div class="admin-status-actions">
                <select class="small-btn" data-order-status-id="${safeOrderId}">
                  ${ORDER_STATUSES
                    .map((status) => `<option value="${status}" ${normalizedStatus === status ? "selected" : ""}>${status}</option>`)
                    .join("")}
                </select>
                <button class="small-btn" type="button" data-order-status-save="${safeOrderId}">Ruaj</button>
                <button class="small-btn" type="button" data-order-delete="${safeOrderId}" style="border-color:#d69aa4;color:#92263a">Fshi</button>
              </div>
            </td>
          </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="11">Nuk ka porosi ende.</td></tr>`;
}

function renderAdminCustomers() {
  const body = document.querySelector("#admin-customers-body");
  if (!body) return;
  const visible = state.customers.length;
  body.innerHTML = visible
    ? state.customers
        .map(
          (customer) => `
        <tr>
          <td>${Number(customer.id || 0)}</td>
          <td>${escapeHtml(customer.full_name || "-")}</td>
          <td>${escapeHtml(customer.phone || "-")}</td>
          <td>${escapeHtml(customer.city || "-")}</td>
          <td>${escapeHtml(customer.address || "-")}</td>
          <td>${Number(customer.total_orders || 0)}</td>
          <td><button class="small-btn" type="button" data-customer-delete="${Number(customer.id || 0)}" style="border-color:#d69aa4;color:#92263a">Fshi</button></td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="7">Nuk ka kliente ende.</td></tr>`;
  const more = document.querySelector("#customers-more-admin");
  if (more) {
    const remain = Math.max(0, Number(state.customerPagination.total || 0) - visible);
    if (state.customerPagination.page < state.customerPagination.totalPages && remain > 0) {
      more.textContent = `Shfaq me shume (${remain})`;
      more.classList.remove("hidden");
      more.disabled = false;
    } else {
      more.classList.add("hidden");
      more.disabled = true;
    }
  }
}

function renderAdminContactMessages() {
  const body = document.querySelector("#admin-contacts-body");
  if (!body) return;
  const visible = state.contactMessages.length;
  body.innerHTML = visible
    ? state.contactMessages
        .map(
          (msg) => `
        <tr>
          <td>${Number(msg.id || 0)}</td>
          <td>${escapeHtml(msg.full_name || "-")}</td>
          <td>${escapeHtml(msg.phone || "-")}</td>
          <td>${escapeHtml(msg.email || "-")}</td>
          <td>${escapeHtml(msg.message || "-")}</td>
          <td>${escapeHtml(fmtSkopjeDate(msg.created_at))}</td>
          <td><button class="small-btn" type="button" data-contact-delete="${Number(msg.id || 0)}" style="border-color:#d69aa4;color:#92263a">Fshi</button></td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="7">Nuk ka mesazhe ende.</td></tr>`;
  const more = document.querySelector("#contacts-more-admin");
  if (more) {
    const remain = Math.max(0, Number(state.contactPagination.total || 0) - visible);
    if (state.contactPagination.page < state.contactPagination.totalPages && remain > 0) {
      more.textContent = `Shfaq me shume (${remain})`;
      more.classList.remove("hidden");
      more.disabled = false;
    } else {
      more.classList.add("hidden");
      more.disabled = true;
    }
  }
}

function renderAdminSettings() {
  const form = document.querySelector("#admin-settings-form");
  if (!form) return;
  form.querySelector("[name='storeName']").value = state.settings.store_name || "";
  form.querySelector("[name='phone']").value = state.settings.phone || "";
  form.querySelector("[name='email']").value = state.settings.email || "";
  form.querySelector("[name='instagramUrl']").value = state.settings.instagram_url || "";
  form.querySelector("[name='freeShippingThreshold']").value = Number(state.settings.free_shipping_threshold || FREE_SHIPPING_THRESHOLD_FALLBACK);
}

function renderAdminOrderPagination() {
  const info = document.querySelector("#orders-page-info");
  const more = document.querySelector("#orders-more");
  if (!info) return;
  const { page, totalPages, total } = state.orderPagination;
  const visible = state.orders.length;
  const remain = Math.max(0, Number(total || 0) - visible);
  info.textContent = `${visible}/${total} porosi`;
  if (more) {
    if (page < totalPages && remain > 0) {
      more.textContent = `Shfaq me shume (${remain})`;
      more.classList.remove("hidden");
      more.disabled = false;
    } else {
      more.classList.add("hidden");
      more.disabled = true;
    }
  }
}

function renderAdminStats() {
  const numericMap = {
    "#kpi-products": state.productTotal,
    "#kpi-categories": state.categories.length,
    "#kpi-orders": state.orderStats.total_orders,
    "#kpi-pending": state.orderStats.pending_orders,
    "#kpi-customers": state.orderStats.total_customers
  };
  Object.entries(numericMap).forEach(([selector, value]) => {
    const el = document.querySelector(selector);
    if (el) el.textContent = String(value);
  });
  const moneyMap = {
    "#kpi-turnover-today": Number(state.orderStats.turnover_today_net || 0),
    "#kpi-turnover-total": Number(state.orderStats.turnover_total_net || 0)
  };
  Object.entries(moneyMap).forEach(([selector, value]) => {
    const el = document.querySelector(selector);
    if (el) el.textContent = money(value);
  });
}

async function loadAdminOrders({ append = false } = {}) {
  const hasOrdersUI = document.querySelector("#admin-orders-body") || document.querySelector("#kpi-orders");
  if (!hasOrdersUI) return;
  const nextPage = append ? state.orderPagination.page + 1 : 1;
  const params = new URLSearchParams();
  params.set("page", String(nextPage));
  params.set("limit", String(state.orderFilters.limit));
  if (state.orderFilters.q) params.set("q", state.orderFilters.q);
  if (state.orderFilters.status) params.set("status", state.orderFilters.status);
  const data = await api(`/orders?${params.toString()}`);
  const mapped = (data.items || []).map((x) => ({ ...x, status: normalizeOrderStatus(x.status) }));
  state.orders = append ? [...state.orders, ...mapped] : mapped;
  state.orderPagination = data.pagination || { page: 1, totalPages: 1, total: state.orders.length, limit: state.orderFilters.limit };
  const fallbackStats = {
    total_orders: state.orders.length,
    pending_orders: state.orders.filter((x) => x.status === "Porosia e Pranuar").length,
    total_customers: new Set(state.orders.map((x) => `${x.full_name}_${x.phone}`)).size,
    turnover_total_net: state.orders
      .filter((x) => normalizeOrderStatus(x.status) !== "E Anuluar")
      .reduce((sum, x) => sum + (Number(x.total || 0) - Number(x.delivery_fee || 0)), 0),
    turnover_today_net: state.orders
      .filter((x) => normalizeOrderStatus(x.status) !== "E Anuluar")
      .filter((x) => {
        const d = new Date(String(x.created_at || "").replace(" ", "T") + "Z");
        if (Number.isNaN(d.getTime())) return false;
        const now = new Date();
        return d.getUTCFullYear() === now.getUTCFullYear()
          && d.getUTCMonth() === now.getUTCMonth()
          && d.getUTCDate() === now.getUTCDate();
      })
      .reduce((sum, x) => sum + (Number(x.total || 0) - Number(x.delivery_fee || 0)), 0)
  };
  const statsRaw = data.stats || {};
  state.orderStats = {
    total_orders: Number(statsRaw.total_orders ?? fallbackStats.total_orders),
    pending_orders: Number(statsRaw.pending_orders ?? fallbackStats.pending_orders),
    total_customers: Number(statsRaw.total_customers ?? fallbackStats.total_customers),
    turnover_total_net: Number(
      statsRaw.turnover_total_net ??
      statsRaw.total_revenue_net ??
      fallbackStats.turnover_total_net
    ),
    turnover_today_net: Number(
      statsRaw.turnover_today_net ??
      statsRaw.today_revenue_net ??
      fallbackStats.turnover_today_net
    )
  };
}

async function loadAdminCustomers({ append = false } = {}) {
  const hasCustomersUI = document.querySelector("#admin-customers-body");
  if (!hasCustomersUI) return;
  const nextPage = append ? state.customerPagination.page + 1 : 1;
  const params = new URLSearchParams();
  params.set("page", String(nextPage));
  params.set("limit", String(state.customerPagination.limit));
  const data = await api(`/customers?${params.toString()}`);
  const items = Array.isArray(data) ? data : (data.items || []);
  const pagination = Array.isArray(data)
    ? { page: 1, totalPages: 1, total: items.length, limit: state.customerPagination.limit }
    : (data.pagination || { page: 1, totalPages: 1, total: items.length, limit: state.customerPagination.limit });
  state.customers = append ? [...state.customers, ...items] : items;
  state.customerPagination = pagination;
}

async function loadAdminContactMessages({ append = false } = {}) {
  const hasContactsUI = document.querySelector("#admin-contacts-body");
  if (!hasContactsUI) return;
  const nextPage = append ? state.contactPagination.page + 1 : 1;
  const params = new URLSearchParams();
  params.set("page", String(nextPage));
  params.set("limit", String(state.contactPagination.limit));
  const data = await api(`/contacts?${params.toString()}`);
  const items = Array.isArray(data) ? data : (data.items || []);
  const pagination = Array.isArray(data)
    ? { page: 1, totalPages: 1, total: items.length, limit: state.contactPagination.limit }
    : (data.pagination || { page: 1, totalPages: 1, total: items.length, limit: state.contactPagination.limit });
  state.contactMessages = append ? [...state.contactMessages, ...items] : items;
  state.contactPagination = pagination;
}

async function loadAdminAnalytics() {
  const root = document.querySelector("#an-root");
  if (!root) return;
  const period = document.querySelector("#analytics-period")?.value || "30d";
  root.setAttribute("aria-busy", "true");
  root.classList.add("an-loading");
  try {
    const data = await api(`/site-analytics/insights?period=${encodeURIComponent(period)}`);
    root.innerHTML = renderAnalyticsPage(data);
    bindAnalyticsTooltips(root);
  } catch (error) {
    root.innerHTML = `<div class="panel an-empty">Statistikat nuk u ngarkuan: ${escapeHtml(error.message || "gabim")}. Provo përsëri.</div>`;
  } finally {
    root.removeAttribute("aria-busy");
    root.classList.remove("an-loading");
  }
}

const AN_SOURCES = { instagram: "Instagram", facebook: "Facebook", google: "Google", tiktok: "TikTok", whatsapp: "WhatsApp", other: "Faqe të tjera", direct: "Direkt (shkruan adresën / link i ruajtur)" };
const AN_DEVICES = { mobile: "Telefon", tablet: "Tablet", desktop: "Kompjuter" };
const AN_WEEKDAYS = ["E diel", "E hënë", "E martë", "E mërkurë", "E enjte", "E premte", "E shtunë"];

function anNum(v) {
  return Math.round(Number(v || 0)).toLocaleString("de-DE");
}

function anDate(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : "";
}

// "▲ 12% krahasuar me periudhën para" - arrow and words, never color alone
function anDelta(cur, prev, { suffix = "%", points = false } = {}) {
  if (prev === null || prev === undefined || cur === null || cur === undefined) return "";
  const a = Number(cur), b = Number(prev);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return "";
  if (b === 0) return a > 0 ? `<span class="an-delta up">▲ e re krahasuar me periudhën para</span>` : "";
  const diff = points ? Math.round((a - b) * 10) / 10 : Math.round(((a - b) / b) * 100);
  if (diff === 0) return `<span class="an-delta">= njësoj si periudha para</span>`;
  const up = diff > 0;
  return `<span class="an-delta ${up ? "up" : "down"}">${up ? "▲" : "▼"} ${String(Math.abs(diff)).replace(".", ",")}${points ? " pikë" : suffix} ${up ? "më shumë" : "më pak"} se periudha para</span>`;
}

function anKpi(label, value, help, delta = "") {
  return `<article class="an-kpi"><div class="an-kpi-label">${label}</div><div class="an-kpi-value">${value}</div>${delta}<p class="an-kpi-help">${help}</p></article>`;
}

// one-series bar chart from div bars (thin, 2px gap, rounded data end, hover tooltip)
function anBars(rows, { height = 150, labels = [], unit = "", money: isMoney = false, ariaLabel = "" } = {}) {
  const max = Math.max(1, ...rows.map((r) => Number(r.value) || 0));
  const fmt = (v) => (isMoney ? money(v) : `${anNum(v)}${unit}`);
  const bars = rows
    .map((r) => {
      const v = Number(r.value) || 0;
      const h = v > 0 ? Math.max(2, Math.round((v / max) * 100)) : 0;
      return `<div class="an-bar" data-tip="${escapeHtml(`${r.label}: ${fmt(v)}`)}" tabindex="0" aria-label="${escapeHtml(`${r.label}: ${fmt(v)}`)}"><span style="height:${h}%"></span></div>`;
    })
    .join("");
  const axis = labels.length ? `<div class="an-axis">${labels.map((l) => `<span>${escapeHtml(l)}</span>`).join("")}</div>` : "";
  return `<div class="an-chart" role="img" aria-label="${escapeHtml(ariaLabel)}">
    <div class="an-chart-max">${fmt(max)}</div>
    <div class="an-bars" style="height:${height}px">${bars}</div>
    ${axis}
  </div>`;
}

// every day of the period, also days with zero
function anDaySeries(rows, key, days) {
  const map = new Map(rows.map((r) => [r.d, Number(r[key]) || 0]));
  const list = [];
  const sk = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Skopje", year: "numeric", month: "2-digit", day: "2-digit" });
  let count = days;
  if (!count) {
    const first = [...map.keys()].sort()[0];
    count = first ? Math.min(400, Math.ceil((Date.now() - new Date(`${first}T12:00:00Z`).getTime()) / 86400000) + 1) : 30;
  }
  for (let i = count - 1; i >= 0; i--) {
    const d = sk.format(new Date(Date.now() - i * 86400000));
    list.push({ d, label: anDate(d), value: map.get(d) || 0 });
  }
  return list;
}

function anHBar(label, value, max, right, extra = "") {
  const w = max > 0 ? Math.max(value > 0 ? 1.5 : 0, (value / max) * 100) : 0;
  return `<div class="an-hrow"><div class="an-hlabel">${label}</div><div class="an-htrack"><span style="width:${w}%"></span></div><div class="an-hval">${right}</div>${extra}</div>`;
}

function anProductRows(list, cols) {
  if (!list.length) return "";
  return list
    .map((p) => {
      const img = productCardImage(p.image_path);
      const cells = cols.map((c) => `<td class="num">${c(p)}</td>`).join("");
      const stock = Number(p.stock_qty) <= 0 ? `<span class="an-tag warn">Pa stok</span>` : "";
      const hidden = Number(p.is_active) === 0 ? `<span class="an-tag">Fshehur</span>` : "";
      return `<tr>
        <td><a class="an-prod" href="${escapeHtml(productHref(p))}" target="_blank" rel="noopener">
          <img src="${escapeHtml(img.src)}" alt="" loading="lazy" width="44" height="44" onerror="this.onerror=null;this.src='${PLACEHOLDER_PRODUCT}'">
          <span><b>${escapeHtml(p.title || "Produkt")}</b><small>${escapeHtml(p.category || "")} · ${money(Number(p.discount_price) > 0 ? p.discount_price : p.price)} ${stock}${hidden}</small></span>
        </a></td>${cells}</tr>`;
    })
    .join("");
}

function anTable(title, help, head, rowsHtml, emptyText) {
  return `<section class="panel an-card">
    <h3>${title}</h3>${help ? `<p class="an-help">${help}</p>` : ""}
    ${rowsHtml
      ? `<div class="admin-table-scroll"><table class="table an-table"><thead><tr>${head.map((h, i) => `<th${i ? ' class="num"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${rowsHtml}</tbody></table></div>`
      : `<p class="an-empty">${emptyText}</p>`}
  </section>`;
}

// plain-language advice from the numbers
function anAdvice(d) {
  const out = [];
  const nr = d.searches?.no_result || [];
  if (nr.length) out.push(`Klientët kanë kërkuar <b>"${escapeHtml(nr[0].query)}"</b> ${anNum(nr[0].times)} herë dhe nuk kanë gjetur asgjë. Nëse e keni, shtojeni me këtë emër; nëse jo, mendoni ta sillni.`);
  const oos = d.products?.wanted_out_of_stock || [];
  if (oos.length) out.push(`<b>${escapeHtml(oos[0].title)}</b> nuk ka stok, por u shikua ${anNum(oos[0].views)} herë. Furnizojeni sa më shpejt.`);
  const nb = d.products?.viewed_not_bought || [];
  if (nb.length) out.push(`<b>${escapeHtml(nb[0].title)}</b> u shikua ${anNum(nb[0].views)} herë pa asnjë porosi. Kontrolloni çmimin, fotot dhe përshkrimin.`);
  const hours = [...(d.by_hour || [])].sort((a, b) => b.orders - a.orders);
  if (hours.length && hours[0].orders > 1) out.push(`Porositë vijnë më shumë rreth orës <b>${String(hours[0].h).padStart(2, "0")}:00</b>. Postoni në Instagram/Facebook rreth një orë më herët.`);
  const wd = [...(d.by_weekday || [])].sort((a, b) => b.orders - a.orders);
  if (wd.length && wd[0].orders > 1) out.push(`Dita më e mirë e shitjes: <b>${AN_WEEKDAYS[wd[0].wd]}</b>. Ofertat nisini një ditë më parë.`);
  const f = d.funnel || {};
  if (f.reached_checkout > 0 && f.ordered >= 0) {
    const lost = Math.max(0, f.reached_checkout - f.ordered);
    if (lost > 0) out.push(`${anNum(lost)} vizitorë arritën te forma e porosisë dhe nuk porositën. Mbajeni formën sa më të shkurtër dhe tregoni qartë pagesën në dorëzim dhe afatin e dërgesës.`);
  }
  if (d.kpis?.all_time_repeaters >= 0 && d.kpis?.all_time_customers > 0) {
    const share = Math.round((d.kpis.all_time_repeaters / d.kpis.all_time_customers) * 100);
    out.push(`${anNum(d.kpis.all_time_repeaters)} nga ${anNum(d.kpis.all_time_customers)} klientë (${share}%) kanë blerë më shumë se një herë. Një mesazh falënderimi me ofertë për blerjen e radhës i rrit këta klientë.`);
  }
  return out;
}

function renderAnalyticsPage(d) {
  const k = d.kpis || {};
  const p = d.previous;
  const since = d.tracking?.shop_events_since;
  const newDataNote = since
    ? `Burimet, pajisjet, shikimet e produkteve, shporta dhe kërkimet numërohen nga <b>${anDate(since)}</b>.`
    : "Burimet, pajisjet, shikimet e produkteve, shporta dhe kërkimet fillojnë të numërohen nga sot.";
  const periodName = { "7d": "7 ditët e fundit", "30d": "30 ditët e fundit", "90d": "90 ditët e fundit", all: "gjithë kohën" }[d.period] || "";

  const kpis = `<section class="an-kpis" aria-label="Treguesit kryesorë">
    ${anKpi("Vizitorë", anNum(k.visitors), "Njerëz (shfletues) të ndryshëm që hynë në faqe.", p?.visits_complete ? anDelta(k.visitors, p.visitors) : "")}
    ${anKpi("Porosi", anNum(k.orders), `Pa të anuluarat${k.cancelled ? ` (${anNum(k.cancelled)} të anuluara)` : ""}.`, p ? anDelta(k.orders, p.orders) : "")}
    ${anKpi("Qarkullimi", money(k.revenue), "Vlera e produkteve, pa postën.", p ? anDelta(k.revenue, p.revenue) : "")}
    ${anKpi("Vlera mesatare e porosisë", money(k.average_order), "Sa shpenzon mesatarisht një klient.", p ? anDelta(k.average_order, p.average_order) : "")}
    ${anKpi("Sa vizitorë porositën", k.conversion === null || k.conversion === undefined ? "—" : `${String(k.conversion).replace(".", ",")}%`, "Porosi / vizitorë. Në dyqanet online 1–3% është normale.", p?.visits_complete ? anDelta(k.conversion, p.conversion, { points: true }) : "")}
    ${anKpi("Klientë që kthehen", `${anNum(k.returning_customers)} <small>nga ${anNum(k.customers)}</small>`, "Klientë të kësaj periudhe që kishin blerë edhe më parë (njihen nga numri i telefonit).")}
  </section>`;

  const visitsDaily = anDaySeries(d.daily?.visits || [], "visitors", d.days);
  const ordersDaily = anDaySeries(d.daily?.orders || [], "orders", d.days);
  const revenueDaily = anDaySeries(d.daily?.orders || [], "revenue", d.days);
  const edgeLabels = (s) => (s.length ? [s[0].label, s[Math.floor(s.length / 2)].label, s[s.length - 1].label] : []);
  const charts = `<div class="an-grid">
    <section class="panel an-card"><h3>Vizitorët çdo ditë</h3>${anBars(visitsDaily, { labels: edgeLabels(visitsDaily), ariaLabel: "Vizitorët çdo ditë" })}</section>
    <section class="panel an-card"><h3>Porositë çdo ditë</h3>${anBars(ordersDaily, { labels: edgeLabels(ordersDaily), ariaLabel: "Porositë çdo ditë" })}</section>
    <section class="panel an-card an-span-2"><h3>Qarkullimi çdo ditë</h3>${anBars(revenueDaily, { labels: edgeLabels(revenueDaily), money: true, height: 120, ariaLabel: "Qarkullimi çdo ditë" })}</section>
  </div>`;

  const f = d.funnel || {};
  const steps = [
    ["Hynë në faqe", f.visitors],
    ["Shikuan një produkt", f.viewed_product],
    ["Shtuan në shportë", f.added_to_cart, !since],
    ["Hapën formën e porosisë", f.reached_checkout],
    ["Porositën", f.ordered]
  ];
  const funnel = `<section class="panel an-card">
    <h3>Rruga e klientit deri te porosia</h3>
    <p class="an-help">Sa nga vizitorët arrijnë në çdo hap. Ku bie shumë, aty humbni klientë.</p>
    ${steps.map(([label, n, pending], i) => {
      const share = f.visitors ? Math.round((Number(n) / Number(f.visitors)) * 1000) / 10 : 0;
      const right = pending ? `<span class="an-muted">nga sot</span>` : `<b>${anNum(n)}</b>${i ? ` <small>${String(share).replace(".", ",")}% e vizitorëve</small>` : ""}`;
      return anHBar(label, pending ? 0 : Number(n) || 0, Number(f.visitors) || 1, right);
    }).join("")}
  </section>`;

  const advice = anAdvice(d);
  const adviceHtml = `<section class="panel an-card an-advice">
    <h3>Çfarë tregojnë numrat</h3>
    ${advice.length ? `<ul>${advice.map((a) => `<li>${a}</li>`).join("")}</ul>` : `<p class="an-empty">Ende pa mjaftueshëm të dhëna për këshilla.</p>`}
  </section>`;

  const pr = d.products || {};
  const mostViewed = anTable("Produktet më të kërkuara", "Sa herë u hap produkti, sa herë u shtua në shportë dhe sa u shit.",
    ["Produkti", "Shikime", "Në shportë", "Shitur", "Porositën"],
    anProductRows(pr.most_viewed || [], [(x) => anNum(x.views), (x) => anNum(x.carts), (x) => anNum(x.sold), (x) => `${String(x.view_to_order).replace(".", ",")}%`]),
    since ? "Ende pa shikime në këtë periudhë." : "Shikimet e produkteve numërohen nga sot. Kthehuni pas disa ditësh.");
  const best = anTable("Më të shiturat", "Sipas copëve të shitura (pa porositë e anuluara).",
    ["Produkti", "Copë", "Porosi", "Qarkullimi"],
    anProductRows(pr.best_sellers || [], [(x) => anNum(x.sold), (x) => anNum(x.orders), (x) => money(x.revenue)]),
    "Nuk ka shitje në këtë periudhë.");
  const notBought = anTable("Shikohen shumë, por nuk blihen", "Kontrolloni çmimin, fotot, përshkrimin dhe stokun e tyre.",
    ["Produkti", "Shikime", "Në shportë"],
    anProductRows(pr.viewed_not_bought || [], [(x) => anNum(x.views), (x) => anNum(x.carts)]),
    since ? "Asnjë produkt i shikuar shumë pa shitje. Shumë mirë." : "Numërohet nga sot.");
  const oos = anTable("Kërkohen, por nuk kanë stok", "Klientët i duan, por nuk mund t'i blejnë: furnizojini të parat.",
    ["Produkti", "Shikime", "Në shportë"],
    anProductRows(pr.wanted_out_of_stock || [], [(x) => anNum(x.views), (x) => anNum(x.carts)]),
    since ? "Asnjë produkt pa stok nuk u kërkua." : "Numërohet nga sot.");

  const cats = d.categories || [];
  const catMax = Math.max(1, ...cats.map((c) => c.revenue));
  const catHtml = `<section class="panel an-card"><h3>Kategoritë</h3><p class="an-help">Qarkullimi për çdo kategori, me shikimet dhe shportat.</p>
    ${cats.length ? cats.map((c) => anHBar(escapeHtml(c.category), c.revenue, catMax, `<b>${money(c.revenue)}</b> <small>${anNum(c.sold)} copë · ${anNum(c.views)} shikime</small>`)).join("") : `<p class="an-empty">Nuk ka të dhëna.</p>`}
  </section>`;

  const s = d.searches || {};
  const st = s.totals || {};
  const searchTop = anTable("Çfarë kërkojnë klientët",
    st.searches ? `${anNum(st.searches)} kërkime, ${anNum(st.no_result)} pa asnjë rezultat.` : "",
    ["Fjala e kërkuar", "Herë", "Njerëz", "Rezultate"],
    (s.top || []).map((r) => `<tr><td>${escapeHtml(r.query)}</td><td class="num">${anNum(r.times)}</td><td class="num">${anNum(r.people)}</td><td class="num">${Number(r.results) === 0 ? '<span class="an-tag warn">0</span>' : anNum(r.results)}</td></tr>`).join(""),
    since ? "Ende pa kërkime në këtë periudhë." : "Kërkimet numërohen nga sot.");
  const searchNone = anTable("Kërkime pa rezultat: produkte që ju mungojnë",
    "Këto i kërkuan klientët dhe nuk gjetën asgjë. Janë idetë më të mira për produkte të reja, ose emra që duhen shtuar te produktet ekzistuese.",
    ["Fjala e kërkuar", "Herë", "Njerëz"],
    (s.no_result || []).map((r) => `<tr><td><b>${escapeHtml(r.query)}</b></td><td class="num">${anNum(r.times)}</td><td class="num">${anNum(r.people)}</td></tr>`).join(""),
    since ? "Çdo kërkim gjeti produkte. Shumë mirë." : "Numërohet nga sot.");

  const src = d.sources || [];
  const srcMax = Math.max(1, ...src.map((x) => x.visits));
  const sourcesHtml = `<section class="panel an-card"><h3>Nga vijnë klientët</h3><p class="an-help">Vizita sipas burimit, dhe sa porosi solli secili.</p>
    ${src.length ? src.map((x) => anHBar(AN_SOURCES[x.source] || escapeHtml(x.source), x.visits, srcMax, `<b>${anNum(x.visits)}</b> vizita <small>${anNum(x.orders)} porosi${x.orders ? ` · ${money(x.revenue)}` : ""}</small>`)).join("") : `<p class="an-empty">${since ? "Ende pa vizita të reja." : "Burimet numërohen nga sot."}</p>`}
  </section>`;
  const dev = d.devices || [];
  const devTotal = dev.reduce((a, x) => a + x.visits, 0);
  const devicesHtml = `<section class="panel an-card"><h3>Pajisjet</h3>
    ${dev.length ? dev.map((x) => anHBar(AN_DEVICES[x.device] || escapeHtml(x.device), x.visits, devTotal, `<b>${Math.round((x.visits / Math.max(1, devTotal)) * 100)}%</b> <small>${anNum(x.visits)} vizita · ${anNum(x.orders)} porosi</small>`)).join("") : `<p class="an-empty">${since ? "Ende pa vizita të reja." : "Numërohet nga sot."}</p>`}
  </section>`;

  const cities = d.cities || [];
  const cityMax = Math.max(1, ...cities.map((c) => c.orders));
  const citiesHtml = `<section class="panel an-card"><h3>Qytetet që porositin më shumë</h3>
    ${cities.length ? cities.map((c) => anHBar(escapeHtml(c.city), c.orders, cityMax, `<b>${anNum(c.orders)}</b> porosi <small>${money(c.revenue)}</small>`)).join("") : `<p class="an-empty">Nuk ka porosi në këtë periudhë.</p>`}
  </section>`;

  const hourMap = new Map((d.by_hour || []).map((h) => [Number(h.h), h.orders]));
  const hours = Array.from({ length: 24 }, (_, h) => ({ label: `${String(h).padStart(2, "0")}:00`, value: hourMap.get(h) || 0 }));
  const wdMap = new Map((d.by_weekday || []).map((w) => [Number(w.wd), w.orders]));
  const week = [1, 2, 3, 4, 5, 6, 0].map((wd) => ({ label: AN_WEEKDAYS[wd], value: wdMap.get(wd) || 0 }));
  const timeHtml = `<div class="an-grid">
    <section class="panel an-card"><h3>Në cilën orë porositin</h3><p class="an-help">Ora e Shkupit.</p>${anBars(hours, { height: 110, labels: ["00:00", "06:00", "12:00", "18:00", "23:00"], unit: " porosi", ariaLabel: "Porositë sipas orës" })}</section>
    <section class="panel an-card"><h3>Në cilën ditë porositin</h3><p class="an-help">&nbsp;</p>${anBars(week, { height: 110, labels: ["Hën", "Mar", "Mër", "Enj", "Pre", "Sht", "Die"], unit: " porosi", ariaLabel: "Porositë sipas ditës së javës" })}</section>
  </div>`;

  return `
    <p class="an-period-note">Periudha: <b>${periodName}</b>. Krahasimi bëhet me të njëjtën periudhë para saj. Klientët dallohen nga numri i telefonit.</p>
    ${kpis}
    ${adviceHtml}
    ${charts}
    <div class="an-grid">${funnel}${sourcesHtml}</div>
    <h2 class="an-section-title">Çfarë kërkojnë klientët</h2>
    ${mostViewed}
    <div class="an-grid">${searchNone}${searchTop}</div>
    ${oos}
    ${notBought}
    <h2 class="an-section-title">Çfarë shitet</h2>
    ${best}
    ${catHtml}
    <h2 class="an-section-title">Kush dhe kur blen</h2>
    <div class="an-grid">${citiesHtml}${devicesHtml}</div>
    ${timeHtml}
    <p class="an-footnote">${newDataNote} Vizitat numërohen nga ${anDate(d.tracking?.visits_since) || "dita e aktivizimit"}; porositë, qytetet, orët dhe klientët që kthehen llogariten nga të gjitha porositë. Nuk ruhet asnjë e dhënë personale e vizitorëve.</p>`;
}

function bindAnalyticsTooltips(root) {
  let tip = document.querySelector("#an-tip");
  if (!tip) {
    tip = document.createElement("div");
    tip.id = "an-tip";
    tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);
  }
  const show = (el, x, y) => {
    tip.textContent = el.dataset.tip || "";
    tip.classList.add("show");
    const r = tip.getBoundingClientRect();
    tip.style.left = `${Math.min(window.innerWidth - r.width - 8, Math.max(8, x - r.width / 2))}px`;
    tip.style.top = `${Math.max(8, y - r.height - 12)}px`;
  };
  const hide = () => tip.classList.remove("show");
  root.querySelectorAll("[data-tip]").forEach((el) => {
    el.addEventListener("pointerenter", (e) => show(el, e.clientX, el.getBoundingClientRect().top));
    el.addEventListener("pointermove", (e) => show(el, e.clientX, el.getBoundingClientRect().top));
    el.addEventListener("pointerleave", hide);
    el.addEventListener("focus", () => { const b = el.getBoundingClientRect(); show(el, b.left + b.width / 2, b.top); });
    el.addEventListener("blur", hide);
  });
}

async function loadAdminWhatsAppMessages({ append = false } = {}) {
  const hasWhatsAppUI = document.querySelector("#admin-whatsapp-body");
  if (!hasWhatsAppUI) return;
  try {
    const nextPage = append ? state.whatsappPagination.page + 1 : 1;
    const params = new URLSearchParams();
    params.set("page", String(nextPage));
    params.set("limit", String(state.whatsappPagination.limit));
    const data = await api(`/whatsapp-messages?${params.toString()}`);
    const items = Array.isArray(data) ? data : (data.items || []);
    const pagination = Array.isArray(data)
      ? { page: 1, totalPages: 1, total: items.length, limit: state.whatsappPagination.limit }
      : (data.pagination || { page: 1, totalPages: 1, total: items.length, limit: state.whatsappPagination.limit });
    state.whatsappMessages = append ? [...state.whatsappMessages, ...items] : items;
    state.whatsappPagination = pagination;
  } catch (error) {
    const msg = String(error?.message || "").toLowerCase();
    if (msg.includes("route not found") || msg.includes("http 404")) {
      state.whatsappMessages = [];
      state.whatsappPagination = { page: 1, totalPages: 1, total: 0, limit: state.whatsappPagination.limit };
      return;
    }
    throw error;
  }
}

async function loadSettingsData() {
  try {
    const data = await api("/settings");
    state.settings = { ...state.settings, ...(data || {}) };
  } catch {
    // keep defaults if settings endpoint is not available yet
  }
}

async function loadCoreData() {
  try {
    const page = getPageSourceName();
    const adminMode = isAdminPage();
    if (adminMode) {
      const okSession = await ensureAdminSession();
      if (!okSession) return;
    }

    const needsCategories = adminMode || page === "index" || page === "categories" || page === "shop";
    const needsSlides = adminMode || page === "index";
    const needsDeliveryZones = adminMode || page === "checkout" || page === "index";

    const baseTasks = [loadSettingsData()];
    if (needsCategories) {
      baseTasks.push(
        api("/categories").then((data) => {
          state.categories = Array.isArray(data) ? data : [];
        })
      );
    }
    if (needsSlides) {
      baseTasks.push(
        api("/slides").then((data) => {
          state.slides = Array.isArray(data) ? data : [];
        })
      );
    }
    if (needsDeliveryZones) {
      baseTasks.push(
        api("/delivery-zones").then((data) => {
          state.deliveryZones = Array.isArray(data) ? data : [];
        })
      );
    }
    await Promise.all(baseTasks);

    if (needsCategories) populateSelects();

    const tasks = [];
    if (page === "index") {
      tasks.push(loadHomeProducts({ append: false }));
    }
    if (page === "shop") {
      tasks.push(loadShopProducts({ append: false }));
    }
    if (page === "offers") {
      tasks.push(loadOffersProducts({ append: false }));
    }
    if (page === "product") {
      tasks.push(loadProductDetailsData());
    }
    if (page === "search") {
      tasks.push(loadSearchResultsData());
    }
    if (page === "wishlist") {
      tasks.push(loadWishlistProducts());
    }
    if (adminMode) {
      tasks.push(loadAdminProducts(), loadAdminOrders(), loadAdminCustomers(), loadAdminAnalytics(), loadAdminWhatsAppMessages(), loadAdminAccounts());
    }
    await Promise.all(tasks);

    if (page === "product") {
      await loadRelatedProductsData();
    }
    applyBusinessSettings();
  } catch (error) {
    console.error(error);
    const message = error?.message || "";
    if (message.includes("autorizuar") || message.includes("login")) {
      alert("Admin session skadoi. Rihyr ne admin.");
      window.location.href = "admin.html";
      return;
    }
    alert(`Admin error: ${message || "Backend nuk u lidh. Nise backend-in ne portin 4000."}`);
  }
}

function renderAdminWhatsAppMessages() {
  const body = document.querySelector("#admin-whatsapp-body");
  if (!body) return;
  const visible = state.whatsappMessages.length;
  body.innerHTML = visible
    ? state.whatsappMessages
        .map(
          (msg) => `
        <tr>
          <td>${Number(msg.id || 0)}</td>
          <td>${escapeHtml(msg.full_name || "-")}</td>
          <td>${escapeHtml(msg.phone || "-")}</td>
          <td>${escapeHtml(msg.message || "-")}</td>
          <td>${escapeHtml(msg.source_page || "-")}</td>
          <td>${escapeHtml(fmtSkopjeDate(msg.created_at))}</td>
          <td><button class="small-btn" type="button" data-whatsapp-delete="${Number(msg.id || 0)}" style="border-color:#d69aa4;color:#92263a">Fshi</button></td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="7">Nuk ka WhatsApp mesazhe ende.</td></tr>`;
  const more = document.querySelector("#whatsapp-more-admin");
  if (more) {
    const remain = Math.max(0, Number(state.whatsappPagination.total || 0) - visible);
    if (state.whatsappPagination.page < state.whatsappPagination.totalPages && remain > 0) {
      more.textContent = `Shfaq me shume (${remain})`;
      more.classList.remove("hidden");
      more.disabled = false;
    } else {
      more.classList.add("hidden");
      more.disabled = true;
    }
  }
}

function renderProductRelated() {
  const wrap = document.querySelector("#product-related");
  if (!wrap) return;
  const list = [...state.relatedProducts];
  renderProductGrid(wrap, list, `<div class="panel"><p class="lead" style="text-align:left;margin:0">${t("empty_products")}</p></div>`);
  bindAddButtons();
  bindWishButtons();
}

function populateDeliveryZones() {
  const select = document.querySelector("#checkout-form [name='deliveryZone']");
  if (!select) return;
  const current = select.value;
  select.innerHTML = `
    <option value="">${t("choose_zone")}</option>
    ${state.deliveryZones
      .map((zone) => `<option value="${zone.id}">${zone.name} (${money(zone.fee)})</option>`)
      .join("")}
  `;
  if (state.deliveryZones.some((zone) => String(zone.id) === String(current))) {
    select.value = current;
  }
}

function bootSearchForms() {
  document.querySelectorAll("[data-search-form]").forEach((form) => {
    if (form.dataset.smartReady === "1") return;
    form.dataset.smartReady = "1";
    const input = form.querySelector("input[name='q']");
    if (!input) return;

    const submitSearch = () => {
      const q = (input.value || "").trim();
      if (!q) return;
      window.location.href = `search.html?q=${encodeURIComponent(q)}`;
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      submitSearch();
    });

    let suggest = form.querySelector(".search-suggest");
    if (!suggest) {
      suggest = document.createElement("div");
      suggest.className = "search-suggest hidden";
      form.appendChild(suggest);
    }

    let timer = null;
    let requestId = 0;
    const closeSuggest = () => suggest.classList.add("hidden");
    const openSuggest = () => suggest.classList.remove("hidden");

    const renderSuggest = (q, products, categories) => {
      const mk = getLang() === "mk";
      const productItems = products
        .slice(0, 6)
        .map((p) => {
          const hasDiscount = Number(p.discount_price || 0) > 0 && Number(p.discount_price) < Number(p.price);
          const price = hasDiscount ? Number(p.discount_price) : Number(p.price);
          return `
            <div class="search-suggest-item" data-search-go="${productHref(p)}">
              <img src="${toImageUrl(p.image_path) || PLACEHOLDER_PRODUCT}" alt="${escapeHtml(productTitle(p))}" loading="lazy" decoding="async" width="56" height="56">
              <div class="search-suggest-text">
                <span class="search-suggest-title">${escapeHtml(productTitle(p))}</span>
                <span class="search-suggest-sub">${escapeHtml(productCategoryLabel(p) || (mk ? "Kategorija" : "Kategori"))}</span>
              </div>
              <span class="search-suggest-price">${money(price)}</span>
            </div>
          `;
        })
        .join("");

      const categoryItems = categories
        .slice(0, 3)
        .map((c) => `<div class="search-suggest-cat" data-search-go="shop.html?category=${encodeURIComponent(c.name)}">${mk ? "Kategori" : "Kategori"}: <strong>${escapeHtml(categoryLabel(c))}</strong></div>`)
        .join("");

      const hasData = productItems || categoryItems;
      suggest.innerHTML = hasData
        ? `${productItems}${categoryItems}<div class="search-suggest-foot" data-search-go="search.html?q=${encodeURIComponent(q)}">${mk ? "Shiko te gjitha rezultatet" : "Shiko te gjitha rezultatet"}</div>`
        : `<div class="search-suggest-foot" data-search-go="search.html?q=${encodeURIComponent(q)}">${mk ? "Nuk ka rezultate. Kliko per kerkimin e plote." : "Nuk ka rezultate. Kliko per kerkimin e plote."}</div>`;
    };

    const loadSuggest = async () => {
      const q = (input.value || "").trim();
      if (q.length < 2) {
        closeSuggest();
        return;
      }
      const currentRequest = ++requestId;
      try {
        const data = await fetchProductsPage({ page: 1, limit: 6, q, sort: "newest" });
        if (currentRequest !== requestId) return;
        const products = data.items || [];
        const lower = q.toLowerCase();
        const categories = state.categories.filter((c) => [c.name, c.name_mk, c.name_en].some((n) => String(n || "").toLowerCase().includes(lower)));
        renderSuggest(q, products, categories);
        openSuggest();
      } catch {
        closeSuggest();
      }
    };

    input.addEventListener("input", () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(loadSuggest, 180);
    });
    input.addEventListener("focus", () => {
      if ((input.value || "").trim().length >= 2) loadSuggest();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeSuggest();
    });

    suggest.addEventListener("click", (e) => {
      const row = e.target.closest("[data-search-go]");
      if (!row) return;
      window.location.href = row.dataset.searchGo;
    });

    document.addEventListener("click", (e) => {
      if (!form.contains(e.target)) closeSuggest();
    });
  });
}

function bootHeaderShrink() {
  const header = document.querySelector(".header");
  if (!header) return;
  const mobileMedia = window.matchMedia("(max-width: 760px)");
  const onScroll = () => {
    if (mobileMedia.matches) {
      header.classList.remove("shrink");
      return;
    }
    header.classList.toggle("shrink", window.scrollY > 18);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  mobileMedia.addEventListener?.("change", onScroll);
}

function initMobileHamburgerMenu() {
  if (isAdminPage()) return;
  const header = document.querySelector(".header");
  const headerInner = document.querySelector(".header .header-inner");
  const nav = document.querySelector(".header .nav");
  if (!header || !headerInner || !nav) return;
  if (document.querySelector(".mobile-menu-toggle")) return;

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "mobile-menu-toggle";
  toggle.setAttribute("aria-label", "Hap menune");
  toggle.setAttribute("aria-expanded", "false");
  toggle.innerHTML = "<span></span><span></span><span></span>";

  const overlay = document.createElement("div");
  overlay.className = "mobile-nav-overlay";

  const drawer = document.createElement("nav");
  drawer.className = "mobile-nav-drawer";
  drawer.setAttribute("aria-label", "Mobile navigation");

  const closeMenu = () => {
    document.body.classList.remove("mobile-nav-open");
    toggle.setAttribute("aria-expanded", "false");
  };

  const renderDrawerLinks = () => {
    const mk = getLang() === "mk";
    const links = Array.from(nav.querySelectorAll("a"))
      .map((a) => {
        const href = a.getAttribute("href") || "#";
        const isTrack = href.toLowerCase().includes("track-order.html");
        const label = isTrack ? "📦 Porosia Ime" : (a.textContent || "");
        return `<a class="mobile-nav-link" href="${href}">${label}</a>`;
      })
      .join("");
    drawer.innerHTML = `
      <div class="mobile-nav-head">
        <div class="mobile-nav-brand"><strong>VLERA</strong><span>Luxury Home</span></div>
        <button type="button" class="mobile-nav-close" aria-label="Mbyll menune">&times;</button>
      </div>
      ${links}
      <a class="mobile-nav-link mobile-nav-account" href="account.html">${ACCOUNT_ICON}<span>${readAccountHint() ? "Llogaria ime" : "Hyr / Regjistrohu"}</span></a>
      <div class="mobile-nav-section-label">${mk ? "Informacii" : "Informacione"}</div>
      <a class="mobile-nav-link mobile-nav-link-feature" href="index.html#shipping-rates">
        <span class="mobile-nav-feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></svg></span>
        <span>${mk ? "Ceni za dostava" : "Tarifat e dërgesës"}</span><span class="mobile-nav-link-arrow" aria-hidden="true">&rsaquo;</span>
      </a>
      <a class="mobile-nav-link mobile-nav-link-feature" href="index.html#store-location">
        <span class="mobile-nav-feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span>
        <span>${mk ? "Navigacija do prodavnicata" : "Navigimi te dyqani"}</span><span class="mobile-nav-link-arrow" aria-hidden="true">&rsaquo;</span>
      </a>
    `;
    window.VleraI18n?.mountMobile?.(drawer.querySelector(".mobile-nav-head"));
    drawer.querySelector(".mobile-nav-close")?.addEventListener("click", closeMenu);
    drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
  };

  const openMenu = () => {
    renderDrawerLinks();
    document.body.classList.add("mobile-nav-open");
    toggle.setAttribute("aria-expanded", "true");
  };

  toggle.addEventListener("click", () => {
    if (document.body.classList.contains("mobile-nav-open")) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  overlay.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) closeMenu();
  });

  headerInner.insertBefore(toggle, headerInner.firstChild);
  document.body.append(overlay, drawer);
}

function bootRevealAnimations() {
  const targets = document.querySelectorAll(
    "main > .section, .page-head, .hero-copy, .brand-box, .shipping-box, .insta-box, .why-card"
  );
  if (!targets.length) return;
  targets.forEach((el) => el.classList.add("reveal-on-scroll"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-inview");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );

  targets.forEach((el) => observer.observe(el));
}

function bootProductReveal() {
  const main = document.querySelector("main");
  if (!main || !window.IntersectionObserver || !window.MutationObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
  const observeCards = (root) => {
    const cards = root.matches?.(".product-card") ? [root] : root.querySelectorAll?.(".product-card") || [];
    cards.forEach((card) => {
      card.classList.add("product-reveal");
      observer.observe(card);
    });
  };
  new MutationObserver((mutations) => {
    mutations.forEach(({ addedNodes }) => addedNodes.forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) observeCards(node);
    }));
  }).observe(main, { childList: true, subtree: true });
  observeCards(main);
}

const autoProductPages = [
  { id: "home-products", pagination: "homePagination", load: loadHomeProducts, render: renderHomeProducts },
  { id: "shop-products", pagination: "shopPagination", load: loadShopProducts, render: renderShopProducts },
  { id: "offers-products", pagination: "offersPagination", load: loadOffersProducts, render: renderOffersProducts }
];
let autoProductObserver = null;
const autoProductLoading = new Set();

function homeInfoAnchorIsVisible() {
  if (!["#shipping-rates", "#store-location"].includes(window.location.hash)) return false;
  const target = document.querySelector(window.location.hash);
  return !!target && target.getBoundingClientRect().top < window.innerHeight;
}

function syncAutoProductPagination(id) {
  if (!autoProductObserver) return;
  const config = autoProductPages.find((entry) => entry.id === id);
  const sentinel = document.querySelector(`#${id}-sentinel`);
  if (!config || !sentinel) return;
  const pagination = state[config.pagination];
  if (id === "home-products" && homeInfoAnchorIsVisible()) autoProductObserver.unobserve(sentinel);
  else if (pagination.page < pagination.totalPages && !autoProductLoading.has(id)) autoProductObserver.observe(sentinel);
  else autoProductObserver.unobserve(sentinel);
}

function bootAutoProductPagination() {
  if (!window.IntersectionObserver) return;
  autoProductObserver = new IntersectionObserver(async (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const config = autoProductPages.find(({ id }) => `${id}-sentinel` === entry.target.id);
      if (!config || autoProductLoading.has(config.id)) continue;
      if (config.id === "home-products" && homeInfoAnchorIsVisible()) {
        autoProductObserver.unobserve(entry.target);
        continue;
      }
      const pagination = state[config.pagination];
      if (pagination.page >= pagination.totalPages) continue;
      autoProductLoading.add(config.id);
      autoProductObserver.unobserve(entry.target);
      entry.target.classList.add("is-loading");
      let loaded = false;
      try {
        await config.load({ append: true });
        config.render();
        loaded = true;
      } catch (error) {
        console.error("Nuk u ngarkuan produktet e tjera:", error);
      } finally {
        entry.target.classList.remove("is-loading");
        autoProductLoading.delete(config.id);
        if (loaded) syncAutoProductPagination(config.id);
      }
    }
  }, { rootMargin: "0px 0px 320px 0px", threshold: 0 });
  autoProductPages.forEach(({ id }) => syncAutoProductPagination(id));
  if (document.querySelector("#home-products-sentinel")) {
    window.addEventListener("scroll", () => syncAutoProductPagination("home-products"), { passive: true });
    window.addEventListener("hashchange", () => requestAnimationFrame(() => syncAutoProductPagination("home-products")));
  }
}

function bootSlider() {
  const slider = document.querySelector("#hero-slider");
  const slides = Array.from(document.querySelectorAll("#hero-slider-track img"));
  const dots = Array.from(document.querySelectorAll("#hero-slider-dots span"));
  const prev = document.querySelector("#hero-prev");
  const next = document.querySelector("#hero-next");
  if (!slides.length) return;
  if (sliderTimer) {
    clearInterval(sliderTimer);
    sliderTimer = null;
  }
  let idx = 0;
  const restartAuto = () => {
    if (sliderTimer) clearInterval(sliderTimer);
    if (slides.length <= 1) return;
    sliderTimer = setInterval(() => {
      idx = (idx + 1) % slides.length;
      paint();
    }, 4200);
  };
  const paint = () => {
    slides.forEach((x, i) => x.classList.toggle("active", i === idx));
    dots.forEach((x, i) => x.classList.toggle("active", i === idx));
  };
  const go = (step) => {
    idx = (idx + step + slides.length) % slides.length;
    paint();
    restartAuto();
  };
  paint();
  dots.forEach((dot, i) => {
    dot.onclick = () => {
      idx = i;
      paint();
      restartAuto();
    };
  });
  if (prev) prev.onclick = () => go(-1);
  if (next) next.onclick = () => go(1);
  if (slider) {
    slider.onmouseenter = () => {
      if (sliderTimer) {
        clearInterval(sliderTimer);
        sliderTimer = null;
      }
    };
    slider.onmouseleave = () => restartAuto();
  }
  restartAuto();
}

function renderHeroSlides() {
  const track = document.querySelector("#hero-slider-track");
  const dots = document.querySelector("#hero-slider-dots");
  if (!track || !dots) return;

  const slides = state.slides.length
    ? state.slides
    : [
        { image_path: "./assets/placeholders/hero.svg", caption: "" },
        { image_path: "./assets/placeholders/promo.svg", caption: "" }
      ];

  slides.forEach((slide) => {
    const src = toImageUrl(slide.image_path) || PLACEHOLDER_PRODUCT;
    const preload = new Image();
    preload.decoding = "async";
    preload.src = src;
  });

  track.innerHTML = slides
    .map(
      (slide, index) => {
        const safeSrc = escapeHtml(toImageUrl(slide.image_path) || PLACEHOLDER_PRODUCT);
        const safeAlt = escapeHtml(slide.caption || "Slider");
        return `
        <img class="${index === 0 ? "active" : ""}" src="${safeSrc}" alt="${safeAlt}" loading="${index === 0 ? "eager" : "lazy"}" decoding="async" fetchpriority="${index === 0 ? "high" : "auto"}" width="1600" height="900">
      `;
      }
    )
    .join("");

  dots.innerHTML = slides.map((_, index) => `<span class="${index === 0 ? "active" : ""}"></span>`).join("");
  bootSlider();
}

function bootAdminNavigation() {
  const links = Array.from(document.querySelectorAll("[data-admin-nav]"));
  const pages = Array.from(document.querySelectorAll("[data-admin-page]"));
  if (!links.length || !pages.length) return;

  const showPage = (pageId) => {
    pages.forEach((page) => page.classList.toggle("active", page.dataset.adminPage === pageId));
    links.forEach((link) => link.classList.toggle("active", link.dataset.adminNav === pageId));
  };

  const fromHash = (window.location.hash || "").replace("#", "").trim();
  const initial = links.some((link) => link.dataset.adminNav === fromHash) ? fromHash : links[0].dataset.adminNav;
  showPage(initial);

  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const target = link.dataset.adminNav;
      if (!target) return;
      showPage(target);
      history.replaceState(null, "", `#${target}`);
    });
  });
}

function bootContactForm() {
  const form = document.querySelector("#contact-form");
  if (!form) return;
  const phoneInput = form.querySelector("[name='phone']");
  if (phoneInput) {
    phoneInput.addEventListener("input", () => {
      phoneInput.value = normalizePhoneInput(phoneInput.value);
    });
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fullName = form.querySelector("[name='fullName']")?.value.trim() || "";
    const email = form.querySelector("[name='email']")?.value.trim() || "";
    const phone = normalizePhoneInput(form.querySelector("[name='phone']")?.value || "");
    const message = form.querySelector("[name='message']")?.value.trim() || "";
    if (!fullName || !message) {
      alert("Ploteso emrin dhe mesazhin.");
      return;
    }
    if (phone && !isValidPhoneDigits(phone)) {
      alert("Telefoni duhet te kete vetem numra (6-15).");
      return;
    }
    try {
      await api("/contacts", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          message
        })
      });
      form.reset();
      showContactSuccessNotice();
    } catch (error) {
      alert(error.message || "Mesazhi nuk u dergua.");
    }
  });
}

function bootShopFilters() {
  const search = document.querySelector("#shop-search");
  const category = document.querySelector("#shop-category");
  const sort = document.querySelector("#shop-sort");
  const minPrice = document.querySelector("#shop-min-price");
  const maxPrice = document.querySelector("#shop-max-price");
  const topSoldOnly = document.querySelector("#shop-top-sold");
  const newOnly = document.querySelector("#shop-new-only");
  const resetBtn = document.querySelector("#shop-reset-filters");
  const chipButtons = Array.from(document.querySelectorAll("[data-shop-chip]"));
  if (!search || !category || !sort) return;
  const urlCategory = new URLSearchParams(window.location.search).get("category");
  if (urlCategory) category.value = urlCategory;

  const syncChipState = () => {
    chipButtons.forEach((btn) => {
      const chip = btn.dataset.shopChip;
      let active = false;
      if (chip === "top") active = !!state.shopFilters.topSoldOnly;
      if (chip === "new") active = !!state.shopFilters.newOnly;
      if (chip === "under25") active = String(state.shopFilters.maxPrice) === String(priceChipLimit("under25")) && String(state.shopFilters.minPrice || "") === "";
      if (chip === "under50") active = String(state.shopFilters.maxPrice) === String(priceChipLimit("under50")) && String(state.shopFilters.minPrice || "") === "";
      if (chip === "discount") active = !!state.shopFilters.discountOnly;
      btn.classList.toggle("active", active);
    });
  };

  const applyFiltersAndReload = async () => {
    state.shopFilters.q = (search.value || "").trim();
    state.shopFilters.category = (category.value || "").trim();
    state.shopFilters.sort = sort.value || "newest";
    state.shopFilters.minPrice = (minPrice?.value || "").trim();
    state.shopFilters.maxPrice = (maxPrice?.value || "").trim();
    state.shopFilters.topSoldOnly = !!topSoldOnly?.checked;
    state.shopFilters.newOnly = !!newOnly?.checked;
    state.shopFilters.page = 1;
    syncChipState();
    await loadShopProducts({ append: false });
    renderShopProducts();
  };

  const applyChip = async (chip) => {
    if (chip === "top" && topSoldOnly) topSoldOnly.checked = !topSoldOnly.checked;
    if (chip === "new" && newOnly) newOnly.checked = !newOnly.checked;
    if (chip === "under25" && maxPrice) {
      const limit = String(priceChipLimit("under25"));
      if (String(maxPrice.value || "") === limit && String(minPrice?.value || "") === "") {
        maxPrice.value = "";
      } else {
        if (minPrice) minPrice.value = "";
        maxPrice.value = limit;
      }
    }
    if (chip === "under50" && maxPrice) {
      const limit = String(priceChipLimit("under50"));
      if (String(maxPrice.value || "") === limit && String(minPrice?.value || "") === "") {
        maxPrice.value = "";
      } else {
        if (minPrice) minPrice.value = "";
        maxPrice.value = limit;
      }
    }
    if (chip === "discount") {
      state.shopFilters.discountOnly = !state.shopFilters.discountOnly;
    }
    if (chip === "clear") {
      search.value = "";
      category.value = "";
      sort.value = "newest";
      if (minPrice) minPrice.value = "";
      if (maxPrice) maxPrice.value = "";
      if (topSoldOnly) topSoldOnly.checked = false;
      if (newOnly) newOnly.checked = false;
      state.shopFilters.discountOnly = false;
    }
    await applyFiltersAndReload();
  };

  [search, category, sort, minPrice, maxPrice, topSoldOnly, newOnly].filter(Boolean).forEach((el) => {
    el.addEventListener("input", applyFiltersAndReload);
    el.addEventListener("change", applyFiltersAndReload);
  });
  chipButtons.forEach((btn) => {
    btn.addEventListener("click", async () => applyChip(btn.dataset.shopChip));
  });
  if (resetBtn) {
    resetBtn.addEventListener("click", async () => {
      search.value = "";
      category.value = "";
      sort.value = "newest";
      if (minPrice) minPrice.value = "";
      if (maxPrice) maxPrice.value = "";
      if (topSoldOnly) topSoldOnly.checked = false;
      if (newOnly) newOnly.checked = false;
      state.shopFilters.discountOnly = false;
      await applyFiltersAndReload();
    });
  }
  syncChipState();
}

async function bootCheckout() {
  const form = document.querySelector("#checkout-form");
  if (!form) return;
  const fullNameInput = form.querySelector("[name='fullName']");
  const phoneInput = form.querySelector("[name='phone']");
  const deliveryZoneInput = form.querySelector("[name='deliveryZone']");
  const cityInput = form.querySelector("[name='city']");
  const addressInput = form.querySelector("[name='address']");

  const clearFieldErrors = () => {
    [fullNameInput, phoneInput, deliveryZoneInput, cityInput, addressInput].forEach((el) => {
      if (el) el.setCustomValidity("");
    });
  };

  const failField = (el, message) => {
    if (!el) return false;
    el.setCustomValidity(message);
    el.reportValidity();
    return false;
  };

  const validateCheckoutFields = () => {
    clearFieldErrors();
    const fullName = String(fullNameInput?.value || "").trim();
    const phone = normalizePhoneInput(phoneInput?.value || "");
    const zone = String(deliveryZoneInput?.value || "").trim();
    const city = String(cityInput?.value || "").trim();
    const address = String(addressInput?.value || "").trim();

    if (!fullName) return failField(fullNameInput, "Shkruaj emrin dhe mbiemrin.");
    if (!phone) return failField(phoneInput, "Shkruaj numrin e telefonit.");
    if (!isValidPhoneDigits(phone)) {
      return failField(phoneInput, "Numri i telefonit duhet te kete 6 deri ne 15 karaktere.");
    }
    if (!zone) return failField(deliveryZoneInput, "Zgjedh shtetin / zonen e dergeses.");
    if (!city) return failField(cityInput, "Shkruaj qytetin.");
    if (city.length < 4) return failField(cityInput, "Qyteti duhet te kete minimumi 4 karaktere.");
    if (!address) return failField(addressInput, "Shkruaj adresen.");
    if (address.length < 4) return failField(addressInput, "Adresa duhet te kete minimumi 4 karaktere.");
    return true;
  };

  [fullNameInput, phoneInput, deliveryZoneInput, cityInput, addressInput].forEach((el) => {
    if (!el) return;
    el.addEventListener("input", () => el.setCustomValidity(""));
    el.addEventListener("change", () => el.setCustomValidity(""));
  });

  if (phoneInput) {
    phoneInput.addEventListener("input", () => {
      phoneInput.value = normalizePhoneInput(phoneInput.value);
      phoneInput.setCustomValidity("");
    });
  }

  document.body.classList.add("checkout-has-sticky");
  const mobileSubmit = document.querySelector("#mobile-checkout-submit");
  if (mobileSubmit) {
    mobileSubmit.addEventListener("click", () => form.requestSubmit());
  }
  form.querySelector("[name='deliveryZone']")?.addEventListener("change", renderCartBlocks);
  bootCheckoutAccount(form);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cart = getCart();
    if (!cart.length) return alert(t("empty_cart"));
    const selectedCart = getSelectedCart();
    if (!selectedCart.length) {
      return alert(getLang() === "mk"
        ? "Izberi barem eden proizvod za naracka."
        : "Zgjedh te pakten nje produkt per porosi.");
    }

    if (!validateCheckoutFields()) return;

    const fullName = fullNameInput.value.trim();
    const phone = normalizePhoneInput(phoneInput.value || "");
    const deliveryZoneId = Number(deliveryZoneInput.value || 0);
    const city = cityInput.value.trim();
    const address = addressInput.value.trim();
    const social = form.querySelector("[name='social']").value.trim();
    const note = form.querySelector("[name='note']").value.trim();
    const payload = {
      customer: {
        full_name: fullName,
        phone,
        city,
        address,
        social_name: social,
        note
      },
      items: selectedCart.map((x) => ({
        product_id: x.id,
        quantity: x.qty
      })),
      delivery_zone_id: deliveryZoneId
    };

    try {
      const createdOrder = await api("/orders", { method: "POST", body: JSON.stringify(payload) });
      const visit = currentShopVisit();
      sendShopEvent("purchase", { value: Math.max(0, Number(createdOrder?.subtotal ?? createdOrder?.total ?? 0)), source: visit.source, device: visit.device });
      const remaining = cart.filter((x) => x.selected === false);
      setCart(remaining);
      const trackingCode = encodeURIComponent(String(createdOrder?.tracking_code || ""));
      window.location.href = `order-success.html?tracking_code=${trackingCode}`;
    } catch (error) {
      alert(error.message);
    }
  });
}

async function bootOrderTracking() {
  const form = document.querySelector("#track-order-form");
  if (!form) return;
  const result = document.querySelector("#track-order-result");
  const trackingCodeInput = form.querySelector("[name='trackingCode']");

  const renderResult = (data) => {
    if (!result) return;
    if (!data?.order_number) {
      result.innerHTML = `
        <article class="panel track-order-card track-order-card--error">
          <h3>Nuk ka porosi</h3>
          <p>Nuk u gjet porosia per keto te dhena.</p>
        </article>
      `;
      return;
    }
    const statusMeta = getOrderStatusMeta(data?.status || "");
    const statusNote = getOrderStatusNote(data?.status || "");
    const createdAt = fmtSkopjeDate(data?.created_at);
    const items = Array.isArray(data?.items) ? data.items : [];
    const products = items.length
      ? `
            <div class="track-order-products">
              ${items
                .map((item) => {
                  const img = escapeHtml(item?.product_image ? toImageUrl(item.product_image) : PLACEHOLDER_PRODUCT);
                  const title = escapeHtml(item?.product_title || "Produkt");
                  const qty = Number(item?.quantity || 1);
                  const productId = Number(item?.product_id || 0);
                  const productLink = productId > 0 ? productHref({ id: productId, title: item?.product_title }) : "#";
                  return `
                    <a class="track-order-product-item" href="${productLink}">
                      <img src="${img}" alt="${title}" loading="lazy" decoding="async" width="72" height="72">
                      <div class="track-order-product-info">
                        <strong>${title}</strong>
                        <span>Sasia: x${qty}</span>
                      </div>
                    </a>
                  `;
                })
                .join("")}
            </div>
          `
      : "";
    result.innerHTML = `
      <article class="panel track-order-card">
        <div class="track-order-head">
          <h3>Porosia ${escapeHtml(data?.order_number || "")}</h3>
          <span class="track-status-badge ${statusMeta.cls}">${escapeHtml(statusMeta.text)}</span>
        </div>
        <p class="track-status-note">${escapeHtml(statusNote)}</p>
        <div class="track-order-meta-grid">
          <div class="track-order-meta-chip"><span class="label">Data</span><strong>${escapeHtml(createdAt)}</strong></div>
          <div class="track-order-meta-chip"><span class="label">Totali</span><strong>${money(data?.total || 0)}</strong></div>
          <div class="track-order-meta-chip"><span class="label">Zona</span><strong>${escapeHtml(data?.delivery_zone || "-")}</strong></div>
          <div class="track-order-meta-chip"><span class="label">Kodi</span><strong>${escapeHtml(data?.tracking_code || "-")}</strong></div>
        </div>
        ${products}
      </article>
    `;
  };

  const renderError = (message) => {
    if (!result) return;
    const safeMessage = String(message || "");
    const normalized = safeMessage.toLowerCase().includes("validation failed")
      ? "Shkruaj kodin e porosise ne format te sakte."
      : safeMessage;
    result.innerHTML = `
      <article class="panel track-order-card track-order-card--error">
        <h3>Porosia nuk u gjet</h3>
        <p>${escapeHtml(normalized || "Kontrollo kodin e porosise.")}</p>
      </article>
    `;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const trackingCode = String(trackingCodeInput?.value || "").trim().toUpperCase();
    if (!trackingCode) {
      renderError("Shkruaj kodin e porosise.");
      return;
    }
    const query = new URLSearchParams({ tracking_code: trackingCode });
    try {
      const data = await api(`/order-tracking?${query.toString()}`);
      renderResult(data);
    } catch (error) {
      renderError(error?.message || "Porosia nuk u gjet.");
    }
  });

  const q = new URLSearchParams(window.location.search);
  const qTrackingCode = String(q.get("tracking_code") || "").trim().toUpperCase();
  if (qTrackingCode && trackingCodeInput) trackingCodeInput.value = qTrackingCode;
  if (qTrackingCode) form.requestSubmit();
}

async function bootOrderSuccessPage() {
  const codeEl = document.querySelector("#order-success-code");
  if (!codeEl) return;
  const params = new URLSearchParams(window.location.search);
  const trackingCode = String(params.get("tracking_code") || "").trim().toUpperCase();
  codeEl.textContent = trackingCode || "-";

  const copyBtn = document.querySelector("#order-success-copy");
  if (copyBtn) {
    const copyText = async (value) => {
      const text = String(value || "").trim();
      if (!text) return false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {
        // Fallback below
      }
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "true");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        ta.style.left = "-9999px";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        const ok = document.execCommand("copy");
        ta.remove();
        return !!ok;
      } catch {
        return false;
      }
    };

    copyBtn.addEventListener("click", async () => {
      if (!trackingCode) return;
      const copied = await copyText(trackingCode);
      if (copied) {
        showInlineToast(getLang() === "mk" ? "Kodot e kopiran." : "Kodi u kopjua.", "success");
      } else {
        showInlineToast(getLang() === "mk" ? "Ne uspea kopiranje." : "Kopjimi deshtoi.", "warn");
      }
    });
  }

  const trackLink = document.querySelector("#order-success-track-link");
  if (trackLink) {
    trackLink.setAttribute("href", trackingCode ? `track-order.html?tracking_code=${encodeURIComponent(trackingCode)}` : "track-order.html");
  }
}

async function bootAdmin() {
  if (!isAdminPage()) return;
  const okSession = await ensureAdminSession();
  if (!okSession) return;
  const logoutLink = document.querySelector("#admin-logout-link");
  if (logoutLink) {
    logoutLink.onclick = async (e) => {
      e.preventDefault();
      try {
        await api("/admin/logout", { method: "POST" });
      } catch {
        // Ignore logout API errors and force local lock anyway.
      }
      clearAdminToken();
      setAdminUiLocked(true);
      window.location.href = "admin.html";
    };
  }
  bootAdminNavigation();
  bootAdminAccounts();
  document.querySelector("#analytics-period")?.addEventListener("change", loadAdminAnalytics);
  document.querySelector("#analytics-refresh")?.addEventListener("click", loadAdminAnalytics);
  const ordersSearch = document.querySelector("#admin-orders-search");
  const ordersStatus = document.querySelector("#admin-orders-status");
  const ordersMore = document.querySelector("#orders-more");
  const ordersBody = document.querySelector("#admin-orders-body");
  const customersBody = document.querySelector("#admin-customers-body");
  const contactsBody = document.querySelector("#admin-contacts-body");
  const whatsappBody = document.querySelector("#admin-whatsapp-body");
  const productsMore = document.querySelector("#products-more");
  const settingsForm = document.querySelector("#admin-settings-form");
  const slidesMore = document.querySelector("#slides-more-admin");
  const categoriesMore = document.querySelector("#categories-more-admin");
  const zonesMore = document.querySelector("#zones-more-admin");
  const customersMore = document.querySelector("#customers-more-admin");
  const contactsMore = document.querySelector("#contacts-more-admin");
  const whatsappMore = document.querySelector("#whatsapp-more-admin");

  const refreshOrders = async () => {
    await loadAdminOrders();
    renderAdminOrders();
    renderAdminOrderPagination();
    renderAdminStats();
  };
  const refreshProducts = async () => {
    await loadAdminProducts();
    renderAdminProducts();
    renderAdminProductPagination();
    renderAdminStats();
  };
  const refreshCustomers = async () => {
    await loadAdminCustomers({ append: false });
    renderAdminCustomers();
  };
  const refreshContacts = async () => {
    await loadAdminContactMessages({ append: false });
    renderAdminContactMessages();
  };
  const refreshWhatsApp = async () => {
    await loadAdminWhatsAppMessages({ append: false });
    renderAdminWhatsAppMessages();
  };
  const refreshSettings = async () => {
    await loadSettingsData();
    renderAdminSettings();
    applyBusinessSettings();
  };

  if (ordersSearch) {
    ordersSearch.addEventListener("input", async () => {
      state.orderFilters.q = ordersSearch.value.trim();
      state.orderFilters.page = 1;
      state.orders = [];
      await refreshOrders();
    });
  }

  if (ordersStatus) {
    ordersStatus.addEventListener("change", async () => {
      state.orderFilters.status = ordersStatus.value;
      state.orderFilters.page = 1;
      state.orders = [];
      await refreshOrders();
    });
  }

  if (ordersMore) {
    ordersMore.addEventListener("click", async () => {
      if (state.orderPagination.page >= state.orderPagination.totalPages) return;
      await loadAdminOrders({ append: true });
      renderAdminOrders();
      renderAdminOrderPagination();
      renderAdminStats();
    });
  }

  if (ordersBody) {
    ordersBody.addEventListener("click", async (e) => {
      const deleteBtn = e.target.closest("[data-order-delete]");
      if (deleteBtn) {
        const id = Number(deleteBtn.getAttribute("data-order-delete"));
        if (!id) return;
        const okDelete = window.confirm("A je i sigurt qe don me fshi kete porosi? Stoku do te rikthehet.");
        if (!okDelete) return;
        try {
          await api(`/orders/${id}`, { method: "DELETE" });
          await refreshOrders();
        } catch (error) {
          alert(error.message || "Porosia nuk u fshi.");
        }
        return;
      }

      const saveBtn = e.target.closest("[data-order-status-save]");
      if (!saveBtn) return;
      const id = Number(saveBtn.getAttribute("data-order-status-save"));
      if (!id) return;
      const select = ordersBody.querySelector(`[data-order-status-id="${id}"]`);
      const status = select?.value || "";
      if (!status) return;
      try {
        await api(`/orders/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status })
        });
        await refreshOrders();
      } catch (error) {
        alert(error.message || "Statusi nuk u ruajt.");
      }
    });
  }

  if (customersBody) {
    customersBody.addEventListener("click", async (e) => {
      const deleteBtn = e.target.closest("[data-customer-delete]");
      if (!deleteBtn) return;
      const id = Number(deleteBtn.getAttribute("data-customer-delete"));
      if (!id) return;
      const okDelete = window.confirm("A je i sigurt qe don me fshi kete klient?");
      if (!okDelete) return;
      try {
        await api(`/customers/${id}`, { method: "DELETE" });
        await refreshCustomers();
      } catch (error) {
        alert(error.message || "Klienti nuk u fshi.");
      }
    });
  }

  if (contactsBody) {
    const deleteContactMessage = async (id) => {
      try {
        await api("/contacts/delete", {
          method: "POST",
          body: JSON.stringify({ id })
        });
        return;
      } catch (_) {
      }
      try {
        await api(`/contacts/${id}`, { method: "DELETE" });
        return;
      } catch (_) {
      }
      await api(`/contacts?id=${id}`, { method: "DELETE" });
    };

    contactsBody.addEventListener("click", async (e) => {
      const deleteBtn = e.target.closest("[data-contact-delete]");
      if (!deleteBtn) return;
      const id = Number(deleteBtn.getAttribute("data-contact-delete"));
      if (!id) return;
      const okDelete = window.confirm("A je i sigurt qe don me fshi kete mesazh?");
      if (!okDelete) return;
      try {
        await deleteContactMessage(id);
        await refreshContacts();
      } catch (error) {
        alert(error.message || "Mesazhi nuk u fshi.");
      }
    });
  }

  if (whatsappBody) {
    whatsappBody.addEventListener("click", async (e) => {
      const deleteBtn = e.target.closest("[data-whatsapp-delete]");
      if (!deleteBtn) return;
      const id = Number(deleteBtn.getAttribute("data-whatsapp-delete"));
      if (!id) return;
      const okDelete = window.confirm("A je i sigurt qe don me fshi kete WhatsApp mesazh?");
      if (!okDelete) return;
      try {
        await api(`/whatsapp-messages/${id}`, { method: "DELETE" });
        await refreshWhatsApp();
      } catch (error) {
        alert(error.message || "WhatsApp mesazhi nuk u fshi.");
      }
    });
  }

  if (productsMore) {
    productsMore.addEventListener("click", async () => {
      if (state.adminProductPagination.page >= state.adminProductPagination.totalPages) return;
      await loadAdminProducts({ append: true });
      renderAdminProducts();
      renderAdminProductPagination();
      renderAdminStats();
    });
  }

  if (slidesMore) {
    slidesMore.addEventListener("click", () => {
      state.adminVisible.slides += ADMIN_STEP;
      renderAdminSlides();
    });
  }
  if (categoriesMore) {
    categoriesMore.addEventListener("click", () => {
      state.adminVisible.categories += ADMIN_STEP;
      renderAdminCategories();
    });
  }
  if (zonesMore) {
    zonesMore.addEventListener("click", () => {
      state.adminVisible.zones += ADMIN_STEP;
      renderAdminDeliveryZones();
    });
  }
  if (customersMore) {
    customersMore.addEventListener("click", async () => {
      if (state.customerPagination.page >= state.customerPagination.totalPages) return;
      await loadAdminCustomers({ append: true });
      renderAdminCustomers();
    });
  }
  if (contactsMore) {
    contactsMore.addEventListener("click", async () => {
      if (state.contactPagination.page >= state.contactPagination.totalPages) return;
      await loadAdminContactMessages({ append: true });
      renderAdminContactMessages();
    });
  }
  if (whatsappMore) {
    whatsappMore.addEventListener("click", async () => {
      if (state.whatsappPagination.page >= state.whatsappPagination.totalPages) return;
      await loadAdminWhatsAppMessages({ append: true });
      renderAdminWhatsAppMessages();
    });
  }

  if (settingsForm) {
    settingsForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const payload = {
          store_name: settingsForm.querySelector("[name='storeName']").value.trim(),
          phone: settingsForm.querySelector("[name='phone']").value.trim(),
          email: settingsForm.querySelector("[name='email']").value.trim(),
          instagram_url: settingsForm.querySelector("[name='instagramUrl']").value.trim(),
          free_shipping_threshold: Number(settingsForm.querySelector("[name='freeShippingThreshold']").value || 0)
        };
        state.settings = await api("/settings", {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        await refreshSettings();
        alert("Business settings u ruajten.");
      } catch (error) {
        alert(error.message || "Business settings nuk u ruajten.");
      }
    });
  }

  bootAdminWelcomeBanner();
  bootAdminDiscounts();

  const slideForm = document.querySelector("#admin-slide-form");
  if (slideForm) {
    slideForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const caption = slideForm.querySelector("[name='caption']").value.trim();
        const file = slideForm.querySelector("[name='image']").files?.[0];
        if (!file) return alert("Zgjedh nje foto per slide.");
        const imagePath = await apiUploadImage(file);
        await api("/slides", {
          method: "POST",
          body: JSON.stringify({ image_path: imagePath, caption })
        });
        slideForm.reset();
        await loadCoreData();
        rerenderAll();
      } catch (error) {
        alert(error.message);
      }
    });
  }

  const categoryForm = document.querySelector("#admin-category-form");
  if (categoryForm) {
    categoryForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const name = categoryForm.querySelector("[name='name']").value.trim();
        const description = categoryForm.querySelector("[name='description']").value.trim();
        const file = categoryForm.querySelector("[name='image']").files?.[0];
        const imagePath = await apiUploadImage(file);
        await api("/categories", {
          method: "POST",
          body: JSON.stringify({ name, description, image_path: imagePath })
        });
        categoryForm.reset();
        await loadCoreData();
        // Show full category list immediately after add so the new item is visible.
        state.adminVisible.categories = Math.max(state.adminVisible.categories, state.categories.length);
        rerenderAll();
      } catch (error) {
        alert(error.message);
      }
    });
  }

  const categoryProfileForm = document.querySelector("#admin-category-profile-form");
  if (categoryProfileForm) {
    categoryProfileForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const id = Number(categoryProfileForm.querySelector("[name='categoryId']").value);
        const category = state.categories.find((x) => x.id === id);
        if (!category) return alert("Zgjedh nje kategori.");
        const description = categoryProfileForm.querySelector("[name='description']").value.trim();
        const file = categoryProfileForm.querySelector("[name='image']").files?.[0];
        const uploaded = file ? await apiUploadImage(file) : category.image_path;
        await api(`/categories/${id}`, {
          method: "PUT",
          body: JSON.stringify({
            name: category.name,
            description,
            image_path: uploaded || ""
          })
        });
        categoryProfileForm.reset();
        await loadCoreData();
        rerenderAll();
      } catch (error) {
        alert(error.message);
      }
    });
  }

  const productForm = document.querySelector("#admin-product-form");
  if (productForm) {
    resetProductFormMode(productForm);
    productForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const productId = Number(productForm.querySelector("[name='productId']").value || 0);
        const title = productForm.querySelector("[name='title']").value.trim();
        const categoryId = Number(productForm.querySelector("[name='category']").value);
        const price = Number(productForm.querySelector("[name='price']").value || 0);
        const discountPrice = Number(productForm.querySelector("[name='discountPrice']").value || 0);
        const description = productForm.querySelector("[name='description']").value.trim();
        const isNewArrival = productForm.querySelector("[name='isNewArrival']").checked ? 1 : 0;
        const isBestSeller = productForm.querySelector("[name='isBestSeller']").checked ? 1 : 0;
        const stockQty = Number(productForm.querySelector("[name='stockQty']").value || 0);
        const ratingRaw = productForm.querySelector("[name='ratingValue']").value;
        const existingRatingRaw = Number(productForm.dataset.editingRatingValue || 0);
        const existingRating = Number.isFinite(existingRatingRaw) && existingRatingRaw > 0
          ? Math.max(0, Math.min(5, existingRatingRaw))
          : null;
        const ratingValue = ratingRaw === ""
          ? (productId ? existingRating : null)
          : Math.max(0, Math.min(5, Number(ratingRaw)));
        const setPersonsRaw = productForm.querySelector("[name='setPersons']").value;
        const setPersons = setPersonsRaw ? Number(setPersonsRaw) : null;
        const isActive = productForm.querySelector("[name='isActive']").checked ? 1 : 0;
        const file = productForm.querySelector("[name='image']").files?.[0];
        const galleryFiles = Array.from(productForm.querySelector("[name='galleryImages']").files || []);
        const uploadedImage = file ? await apiUploadImage(file) : "";
        const uploadedGallery = galleryFiles.length ? await Promise.all(galleryFiles.map((x) => apiUploadImage(x))) : [];
        const imagePath = uploadedImage || productForm.dataset.editingImagePath || "";
        const soldCount = productId ? Number(productForm.dataset.editingSoldCount || 0) : 0;
        const existingGallery = (() => {
          try {
            return JSON.parse(productForm.dataset.editingGalleryPaths || "[]");
          } catch {
            return [];
          }
        })();
        const galleryPaths = (uploadedGallery.length ? uploadedGallery : existingGallery).filter(Boolean);
        const payload = {
          category_id: categoryId,
          title,
          price,
          discount_price: discountPrice,
          description,
          image_path: imagePath,
          gallery_paths: galleryPaths,
          is_new_arrival: isNewArrival,
          is_best_seller: isBestSeller,
          sold_count: soldCount,
          stock_qty: stockQty,
          rating_value: Number.isFinite(ratingValue) ? Number(ratingValue.toFixed(1)) : null,
          set_persons: setPersons,
          is_active: isActive
        };

        if (productId) {
          await api(`/products/${productId}`, {
            method: "PUT",
            body: JSON.stringify(payload)
          });
        } else {
          await api("/products", {
            method: "POST",
            body: JSON.stringify(payload)
          });
        }
        productForm.reset();
        resetProductFormMode(productForm);
        await loadAdminProducts({ append: false });
        renderAdminProducts();
        renderAdminProductPagination();
      } catch (error) {
        alert(error.message);
      }
    });
    document.querySelector("#admin-product-cancel-edit")?.addEventListener("click", () => {
      productForm.reset();
      resetProductFormMode(productForm);
    });
  }

  document.querySelector("#btn-clear-orders")?.addEventListener("click", async () => {
    const okDelete = window.confirm("A je i sigurt? Do te fshihen te gjitha porosite dhe do rikthehet stoku.");
    if (!okDelete) return;
    try {
      await api("/orders", { method: "DELETE" });
      await refreshOrders();
      await refreshCustomers();
      await refreshProducts();
      alert("Te gjitha porosite u fshine me sukses.");
    } catch (error) {
      alert(error.message || "Nuk u arrit te fshihen porosite.");
    }
  });

  document.querySelector("#btn-reset-storage")?.addEventListener("click", () => {
    localStorage.removeItem(CART_KEY);
    localStorage.removeItem(CART_BACKUP_KEY);
    syncCartCount();
    alert("Shporta lokale u pastrua.");
  });

  await refreshCustomers();
  await refreshContacts();
  await refreshSettings();
}

function resetProductFormMode(form) {
  if (!form) return;
  const productIdInput = form.querySelector("[name='productId']");
  if (productIdInput) productIdInput.value = "";
  const stockInput = form.querySelector("[name='stockQty']");
  if (stockInput) stockInput.value = "999";
  const ratingInput = form.querySelector("[name='ratingValue']");
  if (ratingInput) ratingInput.value = "";
  const setPersonsInput = form.querySelector("[name='setPersons']");
  if (setPersonsInput) setPersonsInput.value = "";
  const activeInput = form.querySelector("[name='isActive']");
  if (activeInput) activeInput.checked = true;
  form.dataset.editingImagePath = "";
  form.dataset.editingSoldCount = "0";
  form.dataset.editingRatingValue = "";
  form.dataset.editingGalleryPaths = "[]";
  const submitBtn = form.querySelector(".admin-product-submit");
  if (submitBtn) submitBtn.textContent = "Ruaj Produktin";
}

function editProduct(id) {
  const form = document.querySelector("#admin-product-form");
  const product = state.adminProducts.find((x) => Number(x.id) === Number(id));
  if (!form || !product) return;
  form.querySelector("[name='productId']").value = String(product.id);
  form.querySelector("[name='title']").value = product.title || "";
  form.querySelector("[name='category']").value = String(product.category_id || "");
  form.querySelector("[name='price']").value = String(Number(product.price || 0));
  form.querySelector("[name='discountPrice']").value = String(Number(product.discount_price || 0));
  form.querySelector("[name='description']").value = product.description || "";
  form.querySelector("[name='isNewArrival']").checked = Number(product.is_new_arrival || 0) === 1;
  form.querySelector("[name='isBestSeller']").checked = Number(product.is_best_seller || 0) === 1;
  form.querySelector("[name='stockQty']").value = String(Number(product.stock_qty || 0));
  form.querySelector("[name='ratingValue']").value = Number(product.rating_value || 0) > 0 ? String(Number(product.rating_value).toFixed(1)) : "";
  form.dataset.editingRatingValue = Number(product.rating_value || 0) > 0 ? String(Number(product.rating_value)) : "";
  const setPersonsValue = Number(product.set_persons ?? product.seti_persona ?? 0);
  form.querySelector("[name='setPersons']").value = [6, 12, 18].includes(setPersonsValue) ? String(setPersonsValue) : "";
  form.querySelector("[name='isActive']").checked = Number(product.is_active || 0) === 1;
  form.dataset.editingImagePath = product.image_path || "";
  form.dataset.editingSoldCount = String(Number(product.sold_count || 0));
  form.dataset.editingGalleryPaths = JSON.stringify(Array.isArray(product.gallery_paths) ? product.gallery_paths : []);
  const submitBtn = form.querySelector(".admin-product-submit");
  if (submitBtn) submitBtn.textContent = "Perditeso Produktin";
  document.querySelector('[data-admin-nav="products"]')?.click();
  window.location.hash = "#products";
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteProduct(id) {
  const productId = Number(id);
  const target = state.adminProducts.find((p) => Number(p.id) === productId);
  if (!window.confirm(`Ta fshish produktin “${target?.title || productId}”?`)) return;
  const prevScrollY = window.scrollY || window.pageYOffset || 0;
  try {
    await api(`/products/${productId}`, { method: "DELETE" });
    await loadAdminProducts({ append: false });
    renderAdminProducts();
    renderAdminProductPagination();
    window.requestAnimationFrame(() => {
      window.scrollTo(0, prevScrollY);
    });
  } catch (error) {
    const msg = String(error?.message || "");
    const linkedToOrders = msg.toLowerCase().includes("i lidhur me porosi");
    if (linkedToOrders) {
      try {
        const existing = state.adminProducts.find((p) => Number(p.id) === productId);
        if (!existing) throw new Error("Produkti nuk u gjet ne listen e Admin.");
        await api(`/products/${productId}`, {
          method: "PUT",
          body: JSON.stringify({
            category_id: Number(existing.category_id || 0),
            title: existing.title || "",
            price: Number(existing.price || 0),
            discount_price: Number(existing.discount_price || 0),
            description: existing.description || "",
            image_path: existing.image_path || "",
            gallery_paths: Array.isArray(existing.gallery_paths) ? existing.gallery_paths : [],
            is_new_arrival: Number(existing.is_new_arrival || 0),
            is_best_seller: Number(existing.is_best_seller || 0),
            sold_count: Number(existing.sold_count || 0),
            stock_qty: Number(existing.stock_qty || 0),
            set_persons: [6, 12, 18].includes(Number(existing.set_persons)) ? Number(existing.set_persons) : null,
            rating_value: Number(existing.rating_value || 0) > 0 ? Number(existing.rating_value) : null,
            is_active: 0
          })
        });
        state.adminProducts = state.adminProducts.filter((p) => Number(p.id) !== productId);
        if (!state.adminProducts.length && Number(state.adminProductFilters.page || 1) > 1) {
          state.adminProductFilters.page = Math.max(1, Number(state.adminProductFilters.page || 1) - 1);
          await loadAdminProducts({ append: false });
        }
        renderAdminProducts();
        renderAdminProductPagination();
        window.requestAnimationFrame(() => {
          window.scrollTo(0, prevScrollY);
        });
        return;
      } catch (fallbackError) {
        alert(fallbackError.message || msg);
        return;
      }
    }
    alert(msg);
  }
}

async function deleteCategory(id) {
  const target = (state.categories || []).find((c) => Number(c.id) === Number(id));
  if (!window.confirm(`Ta fshish kategorine “${target?.name || id}”?`)) return;
  try {
    await api(`/categories/${id}`, { method: "DELETE" });
    await loadCoreData();
    rerenderAll();
  } catch (error) {
    alert(error.message);
  }
}

async function deleteSlide(id) {
  if (!window.confirm("Ta fshish kete slide?")) return;
  try {
    await api(`/slides/${id}`, { method: "DELETE" });
    await loadCoreData();
    rerenderAll();
  } catch (error) {
    alert(error.message);
  }
}

function renderAdminSlides() {
  const body = document.querySelector("#admin-slides-body");
  if (!body) return;
  const visible = Math.min(state.adminVisible.slides, state.slides.length);
  body.innerHTML = visible
    ? state.slides
        .slice(0, visible)
        .map(
          (slide) => `
        <tr>
          <td>${Number(slide.id || 0)}</td>
          <td><img src="${escapeHtml(toImageUrl(slide.image_path) || PLACEHOLDER_PRODUCT)}" alt="slide" style="width:56px;height:40px;border-radius:6px;object-fit:cover"></td>
          <td>${escapeHtml(slide.caption || "-")}</td>
          <td><button class="small-btn" onclick="deleteSlide(${Number(slide.id || 0)})">Fshi</button></td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="4">Nuk ka slide ende.</td></tr>`;
  const more = document.querySelector("#slides-more-admin");
  if (more) {
    const remain = Math.max(0, state.slides.length - visible);
    if (remain > 0) {
      more.textContent = `Shfaq me shume (${remain})`;
      more.classList.remove("hidden");
      more.disabled = false;
    } else {
      more.classList.add("hidden");
      more.disabled = true;
    }
  }
}

function prepareAdminTablesForMobile() {
  if (!isAdminPage()) return;
  document.querySelectorAll(".admin-main .table").forEach((table) => {
    const headers = Array.from(table.querySelectorAll("thead th")).map((th) => (th.textContent || "").trim());
    table.classList.add("admin-table-mobile");
    table.querySelectorAll("tbody tr").forEach((row) => {
      Array.from(row.children).forEach((cell, index) => {
        if (!cell.getAttribute("data-label")) {
          cell.setAttribute("data-label", headers[index] || "");
        }
      });
    });
  });
}

function rerenderAll() {
  renderCurrencyTexts();
  renderHeroSlides();
  populateSelects();
  populateDeliveryZones();
  renderHomeCategories();
  renderCategoriesPage();
  renderHomeProducts();
  renderHomeBestSellers();
  renderHomeNewArrivals();
  renderShopProducts();
  renderOffersProducts();
  renderProductDetails();
  renderProductRelated();
  renderCartBlocks();
  renderSearchResults();
  renderWishlistPage();
  renderAdminCategories();
  renderAdminDeliveryZones();
  renderAdminSlides();
  renderAdminProducts();
  renderAdminProductPagination();
  renderAdminOrders();
  renderAdminOrderPagination();
  renderAdminCustomers();
  renderAdminContactMessages();
  renderAdminWhatsAppMessages();
  renderAdminSettings();
  renderAdminStats();
  prepareAdminTablesForMobile();
  applyI18n();
}

const REFRESH_POSITION_KEY = "vlera_refresh_position_v1";

function readRefreshPosition() {
  if (isAdminPage()) return null;
  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation?.type !== "reload" && performance.navigation?.type !== 1) return null;
  try {
    const saved = JSON.parse(sessionStorage.getItem(REFRESH_POSITION_KEY) || "null");
    return saved?.url === location.pathname + location.search + location.hash ? saved : null;
  } catch {
    return null;
  }
}

const refreshPosition = readRefreshPosition();
if (refreshPosition) history.scrollRestoration = "manual";
if (!isAdminPage()) window.addEventListener("pagehide", () => {
  try {
    sessionStorage.setItem(REFRESH_POSITION_KEY, JSON.stringify({
      url: location.pathname + location.search + location.hash,
      y: window.scrollY,
      homePage: state.homePagination.page,
      shopPage: state.shopPagination.page,
      offersPage: state.offersPagination.page,
      shopFilters: state.shopFilters
    }));
  } catch { /* The browser can still use its own scroll restoration. */ }
});

function applyRefreshShopFilters(saved) {
  if (!saved?.shopFilters || !document.querySelector("#shop-products")) return;
  const filters = saved.shopFilters;
  state.shopFilters = { ...state.shopFilters, ...filters };
  const values = {
    "#shop-search": filters.q,
    "#shop-sort": filters.sort,
    "#shop-min-price": filters.minPrice,
    "#shop-max-price": filters.maxPrice
  };
  Object.entries(values).forEach(([selector, value]) => {
    const input = document.querySelector(selector);
    if (input && value != null) input.value = String(value);
  });
  const topSold = document.querySelector("#shop-top-sold");
  const newOnly = document.querySelector("#shop-new-only");
  if (topSold) topSold.checked = !!filters.topSoldOnly;
  if (newOnly) newOnly.checked = !!filters.newOnly;
  document.querySelector('[data-shop-chip="discount"]')?.classList.toggle("active", !!filters.discountOnly);
}

async function restoreProductPages(saved) {
  if (!saved) return;
  const pages = [
    ["#home-products", "homePagination", "homePage", loadHomeProducts],
    ["#shop-products", "shopPagination", "shopPage", loadShopProducts],
    ["#offers-products", "offersPagination", "offersPage", loadOffersProducts]
  ];
  for (const [selector, paginationKey, savedKey, loadPage] of pages) {
    if (!document.querySelector(selector)) continue;
    const targetPage = Math.max(1, Number(saved[savedKey] || 1));
    try {
      while (state[paginationKey].page < targetPage && state[paginationKey].page < state[paginationKey].totalPages) {
        const previousPage = state[paginationKey].page;
        await loadPage({ append: true });
        if (state[paginationKey].page <= previousPage) break;
      }
    } catch (error) {
      console.error("Nuk u rikthyen të gjitha produktet pas rifreskimit:", error);
    }
  }
}

/* ===================================================================
   Welcome banner: centred announcement shown for a few seconds on landing.
   Configured in Admin > Settings > "Baneri i mirëseardhjes" (app_settings welcome_banner_*).
   =================================================================== */
const WELCOME_BANNER_SEEN_KEY = "vlera_welcome_banner_seen";
const WELCOME_BANNER_SKIP_PAGES = new Set(["admin", "checkout", "order-success", "404"]);

function welcomeBannerConfig(settings = state.settings) {
  const s = settings || {};
  const seconds = Math.min(30, Math.max(3, Number(s.welcome_banner_seconds) || 8));
  return {
    enabled: String(s.welcome_banner_enabled || "0") === "1",
    image: String(s.welcome_banner_image || "").trim(),
    eyebrow: String(s.welcome_banner_eyebrow || "").trim(),
    title: String(s.welcome_banner_title || "").trim(),
    text: String(s.welcome_banner_text || "").trim(),
    ctaLabel: String(s.welcome_banner_cta_label || "").trim(),
    ctaUrl: String(s.welcome_banner_cta_url || "").trim(),
    seconds,
    frequency: ["session", "day", "always"].includes(s.welcome_banner_frequency) ? s.welcome_banner_frequency : "session",
    startsAt: String(s.welcome_banner_starts_at || ""),
    endsAt: String(s.welcome_banner_ends_at || ""),
    version: String(s.welcome_banner_version || "0")
  };
}

function safeBannerLink(url) {
  const value = String(url || "").trim();
  if (/^https:\/\/[^\s]+$/i.test(value)) return { href: value, external: true };
  if (/^\/?[a-z0-9][a-z0-9\-./?=&%#_]*$/i.test(value)) return { href: value, external: false };
  return null;
}

function localIsoDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function welcomeBannerAlreadySeen(cfg) {
  try {
    if (cfg.frequency === "always") return false;
    const store = cfg.frequency === "session" ? sessionStorage : localStorage;
    const seen = JSON.parse(store.getItem(WELCOME_BANNER_SEEN_KEY) || "null");
    if (!seen || seen.version !== cfg.version) return false;
    if (cfg.frequency === "day") return Date.now() - Number(seen.at || 0) < 24 * 60 * 60 * 1000;
    return true;
  } catch {
    return false;
  }
}

function markWelcomeBannerSeen(cfg) {
  try {
    if (cfg.frequency === "always") return;
    const store = cfg.frequency === "session" ? sessionStorage : localStorage;
    store.setItem(WELCOME_BANNER_SEEN_KEY, JSON.stringify({ version: cfg.version, at: Date.now() }));
  } catch {
    // storage blocked (private mode): banner may show again, which is acceptable
  }
}

function showWelcomeBanner(cfg, { preview = false } = {}) {
  if (!cfg.title) return null;
  document.querySelector("#welcome-banner")?.remove();

  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // blob: = a photo just picked in the admin form (preview before upload)
  const imageUrl = !cfg.image ? "" : cfg.image.startsWith("blob:") ? cfg.image : toImageUrl(cfg.image);
  const link = cfg.ctaLabel ? safeBannerLink(cfg.ctaUrl) : null;
  const pagePath = `/${getPageSourceName() || "index"}.html`;
  const previousFocus = document.activeElement;

  const root = document.createElement("div");
  root.id = "welcome-banner";
  root.className = `wb-overlay${imageUrl ? " wb-has-image" : ""}`;
  root.innerHTML = `
    <div class="wb-card" role="dialog" aria-modal="true" aria-labelledby="wb-title" aria-describedby="wb-text">
      <button type="button" class="wb-close" aria-label="Mbyll">&times;</button>
      <div class="wb-media" hidden><img alt=""></div>
      <div class="wb-body">
        <span class="wb-eyebrow" hidden></span>
        <h2 class="wb-title" id="wb-title"></h2>
        <p class="wb-text" id="wb-text" hidden></p>
        <div class="wb-actions">
          <a class="wb-cta" hidden></a>
          <button type="button" class="wb-later">Më vonë</button>
        </div>
      </div>
      <div class="wb-progress" aria-hidden="true"><span></span></div>
    </div>`;

  // all admin-provided text goes through textContent (never innerHTML)
  const q = (sel) => root.querySelector(sel);
  q(".wb-title").textContent = cfg.title;
  if (cfg.eyebrow) { q(".wb-eyebrow").textContent = cfg.eyebrow; q(".wb-eyebrow").hidden = false; }
  if (cfg.text) { q(".wb-text").textContent = cfg.text; q(".wb-text").hidden = false; }
  if (imageUrl) {
    q(".wb-media").hidden = false;
    const img = q(".wb-media img");
    img.src = imageUrl;
    img.decoding = "async";
    img.addEventListener("error", () => { q(".wb-media").hidden = true; root.classList.remove("wb-has-image"); });
  }
  if (link) {
    const cta = q(".wb-cta");
    cta.textContent = cfg.ctaLabel;
    cta.href = link.href;
    cta.hidden = false;
    if (link.external) { cta.target = "_blank"; cta.rel = "noopener noreferrer"; }
    cta.addEventListener("click", () => {
      if (!preview) sendAnalyticsEvent("banner_click", pagePath);
      close();
    });
  }

  // countdown that pauses on hover/focus and while the tab is hidden
  const total = cfg.seconds * 1000;
  let remaining = total;
  let last = performance.now();
  let paused = false;
  let raf = 0;
  let closed = false;
  const bar = q(".wb-progress span");
  const tick = (now, fromRaf = true) => {
    if (closed) return;
    if (!paused && !document.hidden) remaining -= Math.max(0, now - last);
    last = now;
    bar.style.transform = `scaleX(${Math.max(0, remaining / total)})`;
    if (remaining <= 0) return close();
    if (fromRaf) raf = requestAnimationFrame((t) => tick(t, true));
  };
  const card = q(".wb-card");
  card.addEventListener("pointerenter", () => { paused = true; root.classList.add("wb-paused"); });
  card.addEventListener("pointerleave", () => { if (keyboardHold) return; paused = false; root.classList.remove("wb-paused"); });
  // Keyboard users get unlimited time (WCAG 2.2.1): the first Tab inside the banner stops the countdown.
  // (Not on focusin: the close button is focused automatically on open, which must not pause it.)
  let keyboardHold = false;

  const onKey = (e) => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    if (!keyboardHold) { keyboardHold = true; paused = true; root.classList.add("wb-paused"); }
    const focusables = [...card.querySelectorAll("a:not([hidden]), button")].filter((el) => !el.hidden);
    const first = focusables[0];
    const lastEl = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  };

  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    document.removeEventListener("keydown", onKey, true);
    document.documentElement.classList.remove("wb-lock");
    const done = () => {
      root.remove();
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus({ preventScroll: true });
    };
    if (reduceMotion) return done();
    root.classList.remove("wb-open");
    root.classList.add("wb-closing");
    setTimeout(done, 320);
  }

  q(".wb-close").addEventListener("click", close);
  q(".wb-later").addEventListener("click", close);
  root.addEventListener("click", (e) => { if (e.target === root) close(); });
  document.addEventListener("keydown", onKey, true);

  document.body.appendChild(root);
  document.documentElement.classList.add("wb-lock");
  // Open with a reflow + plain timer, NOT requestAnimationFrame: rAF is paused in background
  // tabs / throttled iframes, which would leave an invisible overlay over a locked page.
  void root.offsetWidth;
  root.classList.add("wb-open");
  q(".wb-close").focus({ preventScroll: true });
  last = performance.now();
  raf = requestAnimationFrame((t) => tick(t, true));
  // backup clock for when rAF is throttled: the banner still closes on time
  const backup = setInterval(() => {
    if (closed) return clearInterval(backup);
    if (performance.now() - last > 250) tick(performance.now(), false);
  }, 250);
  if (!preview) {
    markWelcomeBannerSeen(cfg); // counted as seen once shown, so a reload mid-countdown doesn't repeat it
    sendAnalyticsEvent("banner_view", pagePath);
  }
  return { close };
}

function bootWelcomeBanner() {
  if (isAdminPage() || WELCOME_BANNER_SKIP_PAGES.has(getPageSourceName())) return;
  const cfg = welcomeBannerConfig();
  if (!cfg.enabled || !cfg.title) return;
  const today = localIsoDate();
  if (cfg.startsAt && today < cfg.startsAt) return;
  if (cfg.endsAt && today > cfg.endsAt) return;
  if (welcomeBannerAlreadySeen(cfg)) return;

  const open = () => {
    // never cover the cart drawer or the WhatsApp form if the customer already opened one
    if (document.querySelector("#vlera-cart-drawer.is-open, #wa-lead-overlay.show, #wa-lead-overlay.open, #welcome-banner")) return;
    showWelcomeBanner(cfg);
  };
  // let the page paint first, then show the banner
  const delay = 900;
  if (cfg.image) {
    const pre = new Image();
    let fired = false;
    const go = () => { if (!fired) { fired = true; setTimeout(open, delay); } };
    pre.onload = go;
    pre.onerror = go;
    pre.src = toImageUrl(cfg.image);
    setTimeout(go, 2500); // slow image: show anyway
  } else {
    setTimeout(open, delay);
  }
}

/* ---- Admin: Settings > Baneri i mirëseardhjes ---- */
function readWelcomeBannerForm(form) {
  const v = (name) => form.querySelector(`[name='${name}']`);
  return {
    welcome_banner_enabled: v("enabled").checked ? "1" : "0",
    welcome_banner_eyebrow: v("eyebrow").value.trim(),
    welcome_banner_title: v("title").value.trim(),
    welcome_banner_text: v("text").value.trim(),
    welcome_banner_cta_label: v("ctaLabel").value.trim(),
    welcome_banner_cta_url: v("ctaUrl").value.trim(),
    welcome_banner_seconds: Math.min(30, Math.max(3, Number(v("seconds").value) || 8)),
    welcome_banner_frequency: v("frequency").value,
    welcome_banner_starts_at: v("startsAt").value,
    welcome_banner_ends_at: v("endsAt").value
  };
}

function renderAdminWelcomeBanner() {
  const form = document.querySelector("#admin-welcome-banner-form");
  if (!form) return;
  const cfg = welcomeBannerConfig();
  const v = (name) => form.querySelector(`[name='${name}']`);
  v("enabled").checked = cfg.enabled;
  v("eyebrow").value = cfg.eyebrow;
  v("title").value = cfg.title;
  v("text").value = cfg.text;
  v("ctaLabel").value = cfg.ctaLabel;
  v("ctaUrl").value = cfg.ctaUrl;
  v("seconds").value = String(cfg.seconds);
  v("frequency").value = cfg.frequency;
  v("startsAt").value = cfg.startsAt;
  v("endsAt").value = cfg.endsAt;
  v("image").value = "";
  v("removeImage").checked = false;
  const preview = document.querySelector("#wb-admin-image-preview");
  preview.hidden = !cfg.image;
  if (cfg.image) preview.src = toImageUrl(cfg.image);
  form.querySelector(".wb-remove-image").hidden = !cfg.image;
}

async function renderWelcomeBannerStats() {
  const box = document.querySelector("#wb-admin-stats");
  if (!box) return;
  try {
    const data = await api("/site-analytics/summary?period=30d");
    const views = Number(data?.totals?.banner_views || 0);
    const clicks = Number(data?.totals?.banner_clicks || 0);
    const ctr = views ? ((clicks / views) * 100).toFixed(1) : "0.0";
    box.innerHTML = `
      <div><strong>${views}</strong><span>shfaqje</span></div>
      <div><strong>${clicks}</strong><span>klikime</span></div>
      <div><strong>${ctr}%</strong><span>CTR</span></div>
      <small>30 ditët e fundit</small>`;
  } catch {
    box.textContent = "";
  }
}

function bootAdminWelcomeBanner() {
  const form = document.querySelector("#admin-welcome-banner-form");
  if (!form) return;
  renderAdminWelcomeBanner();
  renderWelcomeBannerStats();

  const fileInput = form.querySelector("[name='image']");
  const previewImg = document.querySelector("#wb-admin-image-preview");
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    previewImg.src = URL.createObjectURL(file);
    previewImg.hidden = false;
  });

  document.querySelector("#wb-admin-preview")?.addEventListener("click", () => {
    const draft = readWelcomeBannerForm(form);
    const file = fileInput.files?.[0];
    const removeImage = form.querySelector("[name='removeImage']").checked;
    const cfg = welcomeBannerConfig({ ...draft, welcome_banner_image: removeImage ? "" : state.settings.welcome_banner_image });
    if (!cfg.title) return alert("Shkruaj një titull për banerin.");
    if (file) cfg.image = URL.createObjectURL(file);
    showWelcomeBanner(cfg, { preview: true });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = readWelcomeBannerForm(form);
    if (payload.welcome_banner_enabled === "1" && !payload.welcome_banner_title) return alert("Baneri aktiv ka nevojë për titull.");
    if (payload.welcome_banner_cta_label && !safeBannerLink(payload.welcome_banner_cta_url)) {
      return alert("Linku i butonit duhet të jetë p.sh. offers.html ose https://...");
    }
    const button = form.querySelector("button[type='submit']");
    button.disabled = true;
    try {
      const file = fileInput.files?.[0];
      if (file) payload.welcome_banner_image = await apiUploadImage(file);
      else if (form.querySelector("[name='removeImage']").checked) payload.welcome_banner_image = "";
      state.settings = { ...state.settings, ...(await api("/settings", { method: "PUT", body: JSON.stringify(payload) })) };
      renderAdminWelcomeBanner();
      alert(payload.welcome_banner_enabled === "1" ? "Baneri u ruajt dhe është aktiv." : "Baneri u ruajt (joaktiv).");
    } catch (error) {
      alert(error.message || "Baneri nuk u ruajt.");
    } finally {
      button.disabled = false;
    }
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  if (isAdminPage()) setAdminUiLocked(true);
  bootSiteAnalytics();
  bootCartDrawer();
  relocateHeaderSearchForms();
  window.addEventListener("resize", relocateHeaderSearchForms);
  setLang(getLang());
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = String(new Date().getFullYear())));
  syncCartCount();
  bootSearchForms();
  bootHeaderShrink();
  initMobileHamburgerMenu();
  bootRevealAnimations();
  bootProductReveal();
  bootSlider();
  ensureInstagramFloatingButton();
  ensureInstagramDirectLinks();
  ensureTrustBar();
  showInitialSkeletons();
  bootContactForm();
  applyRefreshShopFilters(refreshPosition);
  bootShopFilters();
  document.querySelector("#home-bestsellers-more")?.addEventListener("click", async () => {
    await loadHomeBestSellers({ append: true });
    renderHomeBestSellers();
  });
  document.querySelector("#home-newarrivals-more")?.addEventListener("click", async () => {
    await loadHomeNewArrivals({ append: true });
    renderHomeNewArrivals();
  });
  await loadCoreData();
  await bootCheckout();
  await bootOrderTracking();
  await bootOrderSuccessPage();
  await bootAdmin();
  await restoreProductPages(refreshPosition);
  rerenderAll();
  if (refreshPosition) {
    const restoreScroll = () => window.scrollTo(0, Number(refreshPosition.y) || 0);
    restoreScroll();
    requestAnimationFrame(() => {
      restoreScroll();
      history.scrollRestoration = "auto";
    });
  } else if (["#shipping-rates", "#store-location"].includes(window.location.hash)) {
    document.querySelector(window.location.hash)?.scrollIntoView();
  }
  bootAutoProductPagination();
  bootWelcomeBanner();
  bootPromoPopup();
  bootPrivacyPage();
  bootClickToLoadMap();
  bootAccountPage();
});

window.deleteProduct = deleteProduct;
window.editProduct = editProduct;
window.deleteCategory = deleteCategory;
window.deleteSlide = deleteSlide;
window.changeQty = changeQty;
window.removeFromCart = removeFromCart;
window.toggleCartSelect = toggleCartSelect;

/* ==================================================================================================
   Discounts – admin module "Zbritjet" (search an article → set the discount → optional pop-up)
   and the offers pop-up on the shop. API: /api/admin/discounts (admin), /api/promotions (public).
   ================================================================================================== */
const DSC_PERCENT_CHIPS = [10, 15, 20, 25, 30, 40, 50];

function dscDaysLeft(endsAt) {
  if (!endsAt) return null;
  const today = new Date(`${localIsoDate()}T00:00:00`);
  const end = new Date(`${endsAt}T00:00:00`);
  return Math.round((end - today) / 86400000);
}

function dscAddDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return localIsoDate(d);
}

function dscFmtDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function dscEndsLabelSq(endsAt) {
  const left = dscDaysLeft(endsAt);
  if (left === null) return "Pa afat";
  if (left <= 0) return "Mbaron sot";
  if (left === 1) return "Mbaron nesër";
  return `Mbaron më ${dscFmtDate(endsAt)} (${left} ditë)`;
}

function bootAdminDiscounts() {
  const page = document.querySelector('[data-admin-page="discounts"]');
  if (!page) return;
  const $ = (s) => page.querySelector(s);
  const input = $("#dsc-search-input");
  const catFilter = $("#dsc-search-category");
  const results = $("#dsc-results");
  const resultsBar = $("#dsc-results-bar");
  const spinner = $("#dsc-search-spinner");
  const activeWrap = $("#dsc-active");
  const popupForm = $("#dsc-popup-form");
  const bar = $("#dsc-bulkbar");
  const HINT = `<p class="dsc-hint">Shkruaj emrin ose zgjedh një kategori. Shëno artikujt me ✓ (ose “Zgjidh të gjitha”) dhe vendos zbritjen për të gjithë njëherësh – ose kliko “Zbritje” për një artikull.</p>`;
  let active = [];
  let filter = "all";
  let lastResults = [];
  let searchSeq = 0;
  let showingSelection = false;
  const selected = new Map(); // id -> product: one selection shared by search results and active discounts

  const thumb = (p) => escapeHtml(productCardImage(p.image_path).src || PLACEHOLDER_PRODUCT);
  const priceHtml = (p) => p.discount_price > 0
    ? `<span class="dsc-new">${money(p.discount_price)}</span><s>${money(p.price)}</s><span class="dsc-pct">-${p.percent}%</span>`
    : `<span class="dsc-new">${money(p.price)}</span>`;
  const checkbox = (p) => `<label class="dsc-check dsc-row-check" title="Zgjidh"><input type="checkbox" data-dsc-select="${p.id}" ${selected.has(p.id) ? "checked" : ""}><span></span></label>`;
  const visibleActive = () => active.filter((p) => filter === "all" || (filter === "popup" ? p.promo_featured : !!p.discount_ends_at));

  // ---------- selection + bulk bar ----------
  const syncChecks = () => {
    page.querySelectorAll("[data-dsc-select]").forEach((box) => {
      const on = selected.has(Number(box.dataset.dscSelect));
      box.checked = on;
      box.closest(".dsc-result, .dsc-row")?.classList.toggle("is-selected", on);
    });
    const setAll = (box, list) => {
      if (!box) return;
      const n = list.filter((p) => selected.has(p.id)).length;
      box.checked = list.length > 0 && n === list.length;
      box.indeterminate = n > 0 && n < list.length;
    };
    setAll($("#dsc-select-all-results"), lastResults);
    setAll($("#dsc-select-all-active"), visibleActive());
    const allLabel = $("#dsc-select-all-label");
    if (allLabel) allLabel.textContent = lastResults.length ? `Zgjidh të gjitha (${lastResults.length})` : "Zgjidh të gjitha";
    renderBar();
  };
  const toggle = (p, on) => { if (on) selected.set(p.id, p); else selected.delete(p.id); };

  const pctChips = bar.querySelector(".dsc-bb-pcts");
  pctChips.innerHTML = DSC_PERCENT_CHIPS.map((n) => `<button type="button" class="dsc-chip" data-bb-pct="${n}">-${n}%</button>`).join("");
  const pctInput = $("#dsc-bb-pct");
  const endSel = $("#dsc-bb-end");
  const endDate = $("#dsc-bb-date");
  endDate.min = localIsoDate();
  const bbEnds = () => (endSel.value === "date" ? endDate.value || null : endSel.value === "" ? null : dscAddDays(Number(endSel.value)));

  function renderBar() {
    const n = selected.size;
    bar.hidden = n === 0;
    document.body.classList.toggle("dsc-bar-open", n > 0);
    $("#dsc-bb-n").textContent = n;
    const pct = Number(pctInput.value);
    pctChips.querySelectorAll("[data-bb-pct]").forEach((b) => b.classList.toggle("is-active", Number(b.dataset.bbPct) === pct));
    const prev = $("#dsc-bb-preview");
    if (!n) return;
    if (pct >= 1 && pct <= 90) {
      const items = [...selected.values()];
      const before = items.reduce((s, p) => s + Number(p.price || 0), 0);
      const after = items.reduce((s, p) => s + Math.max(1, Math.round(Number(p.price || 0) * (100 - pct) / 100)), 0);
      const ends = bbEnds();
      prev.innerHTML = `${n} artikuj me <b>-${pct}%</b> · çmimet e reja nga <b>${money(Math.min(...items.map((p) => Math.max(1, Math.round(p.price * (100 - pct) / 100)))))}</b> deri <b>${money(Math.max(...items.map((p) => Math.round(p.price * (100 - pct) / 100))))}</b> · klienti kursen gjithsej ${money(before - after)} (1 copë secili)${ends ? ` · deri më ${dscFmtDate(ends)}` : " · pa afat"}`;
    } else {
      prev.textContent = "Zgjedh përqindjen (p.sh. -20%) dhe kliko “Apliko zbritjen”.";
    }
  }
  pctChips.addEventListener("click", (e) => { const b = e.target.closest("[data-bb-pct]"); if (b) { pctInput.value = b.dataset.bbPct; renderBar(); } });
  pctInput.addEventListener("input", renderBar);
  endSel.addEventListener("change", () => { endDate.hidden = endSel.value !== "date"; if (!endDate.hidden) endDate.focus(); renderBar(); });
  endDate.addEventListener("change", renderBar);
  $("#dsc-bb-none").addEventListener("click", () => { selected.clear(); if (showingSelection) { showingSelection = false; renderResults([], ""); } syncChecks(); });
  $("#dsc-bb-show").addEventListener("click", () => {
    showingSelection = true;
    input.value = "";
    catFilter.value = "";
    renderResults([...selected.values()], "", "Të zgjedhurat");
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  const moreBtn = $("#dsc-bb-more");
  const menu = bar.querySelector(".dsc-bb-menu");
  moreBtn.addEventListener("click", () => { menu.hidden = !menu.hidden; moreBtn.setAttribute("aria-expanded", String(!menu.hidden)); });
  document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest(".dsc-bb-more")) { menu.hidden = true; moreBtn.setAttribute("aria-expanded", "false"); } });

  const runBulk = async (action, extra = {}, label) => {
    const ids = [...selected.keys()];
    if (!ids.length) return;
    const buttons = bar.querySelectorAll("button");
    buttons.forEach((b) => { b.disabled = true; });
    try {
      const r = await api("/admin/discounts/bulk", { method: "POST", body: JSON.stringify({ ids, action, ...extra }) });
      const skipped = Number(r.skipped || 0);
      showInlineToast(`${label}: ${r.updated} artikuj${skipped ? ` (${skipped} u anashkaluan)` : ""}.`);
      selected.clear();
      await loadActive();
      if (showingSelection) { showingSelection = false; renderResults([], ""); }
      else await runSearch();
    } catch (error) {
      alert(error.message || "Veprimi dështoi.");
    } finally {
      buttons.forEach((b) => { b.disabled = false; });
      menu.hidden = true;
      syncChecks();
    }
  };
  $("#dsc-bb-apply").addEventListener("click", () => {
    const pct = Number(pctInput.value);
    if (!(pct >= 1 && pct <= 90)) { pctInput.focus(); alert("Zgjedh përqindjen e zbritjes (1–90%)."); return; }
    if (endSel.value === "date" && !endDate.value) { endDate.focus(); return; }
    const n = selected.size;
    if (n > 20 && !window.confirm(`Të vendoset -${pct}% për ${n} artikuj?`)) return;
    runBulk("discount", { percent: pct, ends_at: bbEnds(), featured: $("#dsc-bb-featured").checked ? 1 : 0 }, `-${pct}% u vendos`);
  });
  menu.addEventListener("click", (e) => {
    const b = e.target.closest("[data-bb]");
    if (!b) return;
    const action = b.dataset.bb;
    if (action === "clear" && !window.confirm(`Ta heqësh zbritjen për ${selected.size} artikuj? Kthehen në çmimin e rregullt.`)) return;
    runBulk(action, {}, { feature: "U shtuan në pop-up", unfeature: "U hoqën nga pop-up", clear: "Zbritja u hoq" }[action]);
  });

  // ---------- KPIs + active discounts ----------
  const renderKpis = () => {
    paintStatus();
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set("#dsc-kpi-active", active.length);
    set("#dsc-kpi-popup", active.filter((p) => p.promo_featured).length);
    set("#dsc-kpi-ending", active.filter((p) => { const d = dscDaysLeft(p.discount_ends_at); return d !== null && d <= 3; }).length);
    const avg = active.length ? Math.round(active.reduce((s, p) => s + p.percent, 0) / active.length) : 0;
    set("#dsc-kpi-avg", `${avg}%`);
  };

  const renderActive = () => {
    renderKpis();
    const list = visibleActive();
    if (!list.length) {
      activeWrap.innerHTML = `<div class="dsc-empty"><strong>${active.length ? "Asnjë zbritje në këtë filtër." : "Ende nuk ka zbritje."}</strong><span>Kërko artikujt më lart, shënoji dhe vendos zbritjen.</span></div>`;
      syncChecks();
      return;
    }
    activeWrap.innerHTML = list.map((p) => {
      const left = dscDaysLeft(p.discount_ends_at);
      const urgent = left !== null && left <= 2;
      return `
      <article class="dsc-row${p.is_active ? "" : " is-hidden"}" data-id="${p.id}">
        ${checkbox(p)}
        <img src="${thumb(p)}" alt="" loading="lazy">
        <div class="dsc-row-main">
          <strong>${escapeHtml(p.title)}</strong>
          <span class="dsc-meta">${escapeHtml(p.category_name || "")}${p.source_sku ? ` · Kodi ${escapeHtml(p.source_sku)}` : ""} · ID ${p.id}${p.is_active ? "" : ` · <b class="dsc-warn">i fshehur</b>`}${Number(p.stock_qty) <= 0 ? ` · <b class="dsc-warn">pa stok</b>` : ""}</span>
          <span class="dsc-price">${priceHtml(p)}</span>
        </div>
        <span class="dsc-ends${urgent ? " is-urgent" : ""}">${escapeHtml(dscEndsLabelSq(p.discount_ends_at))}</span>
        <label class="dsc-toggle" title="Shfaqe në pop-up"><input type="checkbox" data-dsc-feature="${p.id}" ${p.promo_featured ? "checked" : ""}><span></span><em>Pop-up</em></label>
        <div class="dsc-row-actions">
          <button type="button" class="small-btn" data-dsc-edit="${p.id}">Ndrysho</button>
          <button type="button" class="small-btn dsc-danger" data-dsc-clear="${p.id}">Hiq</button>
        </div>
      </article>`;
    }).join("");
    syncChecks();
  };

  async function loadActive() {
    try {
      active = await api("/admin/discounts");
      // keep selected products up to date (new prices)
      for (const p of active) if (selected.has(p.id)) selected.set(p.id, p);
      renderActive();
    } catch (error) {
      activeWrap.innerHTML = `<p class="dsc-hint">${escapeHtml(error.message || "Zbritjet nuk u ngarkuan.")}</p>`;
    }
  }

  // ---------- search / browse ----------
  function renderResults(items, q, heading = "") {
    lastResults = items;
    resultsBar.hidden = !items.length;
    $("#dsc-results-count").textContent = items.length
      ? `${heading ? `${heading} · ` : ""}${items.length} artikuj${items.length >= 500 ? " (shfaqen 500 të parët – ngushto kërkimin)" : ""}`
      : "";
    if (!items.length) {
      results.innerHTML = q || catFilter.value ? `<p class="dsc-hint">Asnjë artikull${q ? ` për “${escapeHtml(q)}”` : ""}. Provo një fjalë tjetër ose kodin e artikullit.</p>` : HINT;
      syncChecks();
      return;
    }
    results.innerHTML = items.map((p) => `
      <div class="dsc-result${p.is_active ? "" : " is-hidden"}" data-dsc-card="${p.id}">
        ${checkbox(p)}
        <img src="${thumb(p)}" alt="" loading="lazy">
        <span class="dsc-result-body">
          <strong>${escapeHtml(p.title)}</strong>
          <span class="dsc-meta">${escapeHtml(p.category_name || "")}${p.source_sku ? ` · ${escapeHtml(p.source_sku)}` : ""}${p.is_active ? "" : " · i fshehur"}</span>
          <span class="dsc-price">${priceHtml(p)}</span>
        </span>
        <button type="button" class="dsc-result-cta" data-dsc-pick="${p.id}">${p.discount_price > 0 ? "Ndrysho" : "Zbritje"}</button>
      </div>`).join("");
    syncChecks();
  }

  let timer = null;
  async function runSearch() {
    const q = input.value.trim();
    const cat = catFilter.value;
    const seq = ++searchSeq;
    if (q.length < 2 && !cat) {
      spinner.hidden = true;
      if (showingSelection) return;
      renderResults([], "");
      if (q.length === 1) results.innerHTML = `<p class="dsc-hint">Shkruaj të paktën 2 shkronja…</p>`;
      return;
    }
    showingSelection = false;
    spinner.hidden = false;
    try {
      const params = new URLSearchParams({ q: q.length >= 2 ? q : "", limit: cat ? "500" : "120" });
      if (cat) params.set("category_id", cat);
      const items = await api(`/admin/discounts/search?${params}`);
      if (seq !== searchSeq) return;
      renderResults(items, q, cat ? catFilter.options[catFilter.selectedIndex].text : "");
    } catch (error) {
      if (seq === searchSeq) results.innerHTML = `<p class="dsc-hint">${escapeHtml(error.message || "Kërkimi dështoi.")}</p>`;
    } finally {
      if (seq === searchSeq) spinner.hidden = true;
    }
  }
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(runSearch, 220); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); clearTimeout(timer); runSearch(); }
    if (e.key === "Escape") { input.value = ""; runSearch(); }
  });
  const fillCats = () => {
    if (catFilter.options.length > 1) return;
    (state.categories || []).forEach((c) => catFilter.add(new Option(c.name, c.id)));
  };
  fillCats();
  catFilter.addEventListener("focus", fillCats);
  catFilter.addEventListener("change", runSearch);

  $("#dsc-select-all-results").addEventListener("change", (e) => { lastResults.forEach((p) => toggle(p, e.target.checked)); syncChecks(); });
  $("#dsc-select-all-active").addEventListener("change", (e) => { visibleActive().forEach((p) => toggle(p, e.target.checked)); syncChecks(); });

  results.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-dsc-pick]");
    if (pick) {
      const p = lastResults.find((x) => x.id === Number(pick.dataset.dscPick));
      if (p) openEditor(p);
      return;
    }
    if (e.target.closest(".dsc-check")) return;
    // clicking anywhere else on the card selects / unselects it
    const card = e.target.closest("[data-dsc-card]");
    if (!card) return;
    const p = lastResults.find((x) => x.id === Number(card.dataset.dscCard));
    if (p) { toggle(p, !selected.has(p.id)); syncChecks(); }
  });
  page.addEventListener("change", (e) => {
    const box = e.target.closest("[data-dsc-select]");
    if (!box) return;
    const id = Number(box.dataset.dscSelect);
    const p = lastResults.find((x) => x.id === id) || active.find((x) => x.id === id) || selected.get(id);
    if (p) { toggle(p, box.checked); syncChecks(); }
  });

  // ---------- one article: editor (modal) ----------
  function openEditor(p) {
    document.querySelector("#dsc-editor")?.remove();
    const price = Number(p.price || 0);
    const startNew = p.discount_price > 0 ? p.discount_price : Math.round(price * 0.8);
    const root = document.createElement("div");
    root.id = "dsc-editor";
    root.className = "dsc-modal";
    root.innerHTML = `
      <div class="dsc-modal-card" role="dialog" aria-modal="true" aria-labelledby="dsc-ed-title">
        <button type="button" class="dsc-x" aria-label="Mbyll">&times;</button>
        <div class="dsc-ed-product">
          <img src="${thumb(p)}" alt="">
          <div>
            <span class="admin-eyebrow">${p.discount_price > 0 ? "NDRYSHO ZBRITJEN" : "ZBRITJE E RE"}</span>
            <h3 id="dsc-ed-title">${escapeHtml(p.title)}</h3>
            <span class="dsc-meta">${escapeHtml(p.category_name || "")} · ID ${p.id}${p.source_sku ? ` · Kodi ${escapeHtml(p.source_sku)}` : ""}</span>
            <span class="dsc-meta">Çmimi i rregullt: <b>${money(price)}</b></span>
          </div>
        </div>
        <div class="dsc-ed-block">
          <span class="dsc-ed-label">Sa zbritje?</span>
          <div class="dsc-chips">${DSC_PERCENT_CHIPS.map((n) => `<button type="button" class="dsc-chip" data-pct="${n}">-${n}%</button>`).join("")}</div>
          <div class="dsc-ed-inputs">
            <label>Përqindja<span class="dsc-affix"><input type="number" name="pct" min="1" max="90" step="1"><i>%</i></span></label>
            <span class="dsc-or">ose</span>
            <label>Çmimi i ri<span class="dsc-affix"><input type="number" name="newPrice" min="1" step="1"><i>den</i></span></label>
          </div>
        </div>
        <div class="dsc-preview" aria-live="polite"></div>
        <div class="dsc-ed-block">
          <span class="dsc-ed-label">Deri kur?</span>
          <div class="dsc-chips">
            <button type="button" class="dsc-chip" data-end="">Pa afat</button>
            <button type="button" class="dsc-chip" data-end="2">3 ditë</button>
            <button type="button" class="dsc-chip" data-end="6">1 javë</button>
            <button type="button" class="dsc-chip" data-end="13">2 javë</button>
            <button type="button" class="dsc-chip" data-end="29">30 ditë</button>
          </div>
          <label class="dsc-date">ose zgjedh datën e fundit<input type="date" name="endsAt" min="${localIsoDate()}"></label>
        </div>
        <label class="dsc-feature-line"><input type="checkbox" name="featured" ${p.discount_price > 0 ? (p.promo_featured ? "checked" : "") : "checked"}>
          <span><b>Shfaqe në pop-up të ofertave</b><small>Artikulli del në dritaren e ofertave që u shfaqet klientëve.</small></span></label>
        <p class="dsc-ed-error" role="alert"></p>
        <div class="dsc-ed-actions">
          ${p.discount_price > 0 ? `<button type="button" class="btn dsc-danger" data-act="clear">Hiq zbritjen</button>` : "<span></span>"}
          <div><button type="button" class="btn" data-act="cancel">Anulo</button>
          <button type="button" class="btn btn-primary" data-act="save">Ruaj zbritjen</button></div>
        </div>
      </div>`;
    document.body.appendChild(root);
    requestAnimationFrame(() => root.classList.add("is-open"));
    const q = (s) => root.querySelector(s);
    const pctIn = q("[name=pct]");
    const newIn = q("[name=newPrice]");
    const endIn = q("[name=endsAt]");
    const preview = q(".dsc-preview");
    const err = q(".dsc-ed-error");

    const markChips = () => {
      root.querySelectorAll("[data-pct]").forEach((b) => b.classList.toggle("is-active", Number(b.dataset.pct) === Number(pctIn.value)));
      root.querySelectorAll("[data-end]").forEach((b) => {
        const v = b.dataset.end === "" ? "" : dscAddDays(Number(b.dataset.end));
        b.classList.toggle("is-active", v === endIn.value);
      });
    };
    const paint = () => {
      const np = Math.round(Number(newIn.value));
      const ok = np > 0 && np < price;
      const pct = ok ? Math.round((1 - np / price) * 100) : 0;
      preview.innerHTML = ok
        ? `<span class="dsc-pv-old">${money(price)}</span><span class="dsc-pv-arrow">→</span><span class="dsc-pv-new">${money(np)}</span><span class="dsc-pv-pct">-${pct}%</span><span class="dsc-pv-save">Klienti kursen ${money(price - np)}</span>`
        : `<span class="dsc-pv-bad">Çmimi i ri duhet të jetë më i ulët se ${money(price)}.</span>`;
      markChips();
    };
    const fromPct = (v) => { pctIn.value = v; newIn.value = Math.max(1, Math.round(price * (100 - Number(v)) / 100)); paint(); };
    pctIn.addEventListener("input", () => { if (Number(pctIn.value) > 0) fromPct(pctIn.value); });
    newIn.addEventListener("input", () => {
      const np = Number(newIn.value);
      pctIn.value = np > 0 && np < price ? Math.round((1 - np / price) * 100) : "";
      paint();
    });
    endIn.addEventListener("change", markChips);
    root.querySelectorAll("[data-pct]").forEach((b) => b.addEventListener("click", () => fromPct(b.dataset.pct)));
    root.querySelectorAll("[data-end]").forEach((b) => b.addEventListener("click", () => { endIn.value = b.dataset.end === "" ? "" : dscAddDays(Number(b.dataset.end)); markChips(); }));

    newIn.value = startNew;
    pctIn.value = Math.round((1 - startNew / price) * 100);
    endIn.value = p.discount_ends_at || "";
    paint();

    const close = () => { root.classList.remove("is-open"); document.removeEventListener("keydown", onKey); setTimeout(() => root.remove(), 200); };
    const onKey = (e) => { if (e.key === "Escape") close(); if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox") q('[data-act="save"]').click(); };
    document.addEventListener("keydown", onKey);
    q(".dsc-x").addEventListener("click", close);
    q('[data-act="cancel"]').addEventListener("click", close);
    root.addEventListener("click", (e) => { if (e.target === root) close(); });

    q('[data-act="save"]').addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      err.textContent = "";
      const np = Math.round(Number(newIn.value));
      if (!(np > 0 && np < price)) { err.textContent = `Çmimi i ri duhet të jetë mes 1 dhe ${money(price - 1)}.`; newIn.focus(); return; }
      btn.disabled = true; btn.textContent = "Duke ruajtur…";
      try {
        await api(`/admin/discounts/${p.id}`, {
          method: "PUT",
          body: JSON.stringify({ discount_price: np, ends_at: endIn.value || null, featured: q("[name=featured]").checked ? 1 : 0 })
        });
        close();
        showInlineToast(`Zbritja u ruajt: ${p.title}`);
        await loadActive();
        if (!showingSelection) await runSearch();
      } catch (error) {
        err.textContent = error.message || "Ruajtja dështoi.";
      } finally {
        btn.disabled = false; btn.textContent = "Ruaj zbritjen";
      }
    });
    q('[data-act="clear"]')?.addEventListener("click", async () => {
      if (!window.confirm(`Ta heqësh zbritjen për “${p.title}”? Artikulli kthehet në ${money(price)}.`)) return;
      try {
        await api(`/admin/discounts/${p.id}`, { method: "DELETE" });
        close();
        showInlineToast("Zbritja u hoq.");
        await loadActive();
        if (!showingSelection) await runSearch();
      } catch (error) {
        err.textContent = error.message || "Nuk u hoq.";
      }
    });
    setTimeout(() => pctIn.focus({ preventScroll: true }), 60);
  }

  activeWrap.addEventListener("click", async (e) => {
    const edit = e.target.closest("[data-dsc-edit]");
    const clear = e.target.closest("[data-dsc-clear]");
    if (edit) {
      const p = active.find((x) => x.id === Number(edit.dataset.dscEdit));
      if (p) openEditor(p);
    }
    if (clear) {
      const p = active.find((x) => x.id === Number(clear.dataset.dscClear));
      if (!p || !window.confirm(`Ta heqësh zbritjen për “${p.title}”?`)) return;
      try {
        await api(`/admin/discounts/${p.id}`, { method: "DELETE" });
        selected.delete(p.id);
        showInlineToast("Zbritja u hoq.");
        await loadActive();
      } catch (error) {
        alert(error.message);
      }
    }
  });
  activeWrap.addEventListener("change", async (e) => {
    const box = e.target.closest("[data-dsc-feature]");
    if (!box) return;
    const id = Number(box.dataset.dscFeature);
    try {
      await api(`/admin/discounts/${id}/featured`, { method: "PATCH", body: JSON.stringify({ featured: box.checked ? 1 : 0 }) });
      const p = active.find((x) => x.id === id);
      if (p) p.promo_featured = box.checked ? 1 : 0;
      renderKpis();
      showInlineToast(box.checked ? "U shtua në pop-up." : "U hoq nga pop-up.");
    } catch (error) {
      box.checked = !box.checked;
      alert(error.message);
    }
  });
  page.querySelectorAll("[data-dsc-filter]").forEach((chip) => chip.addEventListener("click", () => {
    filter = chip.dataset.dscFilter;
    page.querySelectorAll("[data-dsc-filter]").forEach((c) => c.classList.toggle("is-active", c === chip));
    renderActive();
  }));

  // ---------- pop-up settings ----------
  const fillPopupForm = (cfg) => {
    for (const el of popupForm.elements) {
      if (!el.name || !(el.name in cfg)) continue;
      if (el.type === "checkbox") el.checked = String(cfg[el.name]) === "1";
      else el.value = cfg[el.name] ?? "";
    }
  };
  const readPopupForm = () => {
    const out = {};
    for (const el of popupForm.elements) {
      if (!el.name) continue;
      out[el.name] = el.type === "checkbox" ? (el.checked ? "1" : "0") : el.value.trim();
    }
    return out;
  };
  const enabledBox = popupForm.querySelector("[name=promo_popup_enabled]");
  const status = document.createElement("p");
  status.className = "dsc-popup-status";
  enabledBox.closest("label").after(status);
  function paintStatus() {
    const on = enabledBox.checked;
    const n = active.filter((p) => p.promo_featured && p.is_active && Number(p.stock_qty) > 0).length;
    status.classList.toggle("is-on", on && n > 0);
    status.innerHTML = !on
      ? "Pop-up është <b>JOAKTIV</b> – klientët nuk e shohin."
      : n
        ? `Pop-up është <b>AKTIV</b> në website me <b>${Math.min(n, 12)}</b> artikuj${n > 12 ? ` (shfaqen 12 me zbritjen më të madhe nga ${n})` : ""}. Shfaqet pas ${popupForm.querySelector("[name=promo_popup_delay]").value || 6} sekondash në Ballinë, Dyqan, Oferta, Kategori, Produkt dhe faqet e tjera (jo në Shportë/Checkout).`
        : "Pop-up është aktiv, por <b>asnjë artikull</b> nuk është shënuar “Pop-up” – shëno të paktën një te Zbritjet aktive.";
  }
  api("/admin/discounts/popup").then((cfg) => { fillPopupForm(cfg); paintStatus(); }).catch(() => {});
  enabledBox.addEventListener("change", () => popupForm.requestSubmit());
  popupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = popupForm.querySelector("[type=submit]");
    btn.disabled = true;
    try {
      fillPopupForm(await api("/admin/discounts/popup", { method: "PUT", body: JSON.stringify(readPopupForm()) }));
      paintStatus();
      const featured = active.filter((p) => p.promo_featured && p.is_active && Number(p.stock_qty) > 0).length;
      const on = readPopupForm().promo_popup_enabled === "1";
      showInlineToast(on
        ? (featured ? `Pop-up u ruajt – ${featured} artikuj do shfaqen.` : "Pop-up u ruajt, por asnjë artikull nuk është “Në pop-up”.")
        : "Pop-up u ruajt (joaktiv).", on && !featured ? "error" : "success");
    } catch (error) {
      alert(error.message);
    } finally {
      btn.disabled = false;
    }
  });
  $("#dsc-popup-preview")?.addEventListener("click", () => {
    const items = active.filter((p) => p.promo_featured && p.is_active && Number(p.stock_qty) > 0);
    if (!items.length) { alert("Shëno të paktën një artikull “Pop-up” te Zbritjet aktive për ta parë pop-up-in."); return; }
    showPromoPopup({ popup: readPopupForm(), items }, { preview: true, lang: "sq" });
  });

  renderBar();
  loadActive();
}

/* ---------------------------------- Offers pop-up on the shop ---------------------------------- */
const PROMO_TEXT = {
  mk: { eyebrow: "Ограничена понуда", cta: "Види ги сите понуди", later: "Подоцна", upTo: "до", today: "Завршува денес", tomorrow: "Завршува утре", left: (n) => `Уште ${n} дена`, close: "Затвори", prev: "Претходно", next: "Следно" },
  sq: { eyebrow: "Ofertë e kufizuar", cta: "Shiko të gjitha ofertat", later: "Më vonë", upTo: "deri", today: "Mbaron sot", tomorrow: "Mbaron nesër", left: (n) => `Edhe ${n} ditë`, close: "Mbyll", prev: "Para", next: "Pas" },
  en: { eyebrow: "Limited-time offer", cta: "See all offers", later: "Later", upTo: "up to", today: "Ends today", tomorrow: "Ends tomorrow", left: (n) => `${n} days left`, close: "Close", prev: "Previous", next: "Next" }
};
const PROMO_SKIP_PAGES = new Set(["admin", "checkout", "order-success", "404", "cart"]);

function promoSeenKey(popup) {
  return `vlera_promo_seen_v${popup.promo_popup_version || 1}`;
}

/*
  The pop-up opens once per visit: when a customer opens the site. After it has been shown it stays away on
  every page and every tab of that visit. A visit ends after 30 minutes without opening any page; the next
  visit shows it again. ("day": at most once per calendar day.) A new pop-up version (every admin save)
  counts as not seen yet.
*/
const PROMO_VISIT_GAP_MS = 30 * 60 * 1000;

function readPromoSeen(key) {
  try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
}

function promoAlreadySeen(popup) {
  const key = promoSeenKey(popup);
  try {
    if (popup.promo_popup_frequency === "day") return localStorage.getItem(key) === localIsoDate();
    const seen = readPromoSeen(key);
    return Boolean(seen && Date.now() - Number(seen.at || 0) < PROMO_VISIT_GAP_MS);
  } catch {
    return sessionStorage.getItem(key) === "1";
  }
}

function markPromoSeen(popup) {
  const key = promoSeenKey(popup);
  try {
    if (popup.promo_popup_frequency === "day") localStorage.setItem(key, localIsoDate());
    else localStorage.setItem(key, JSON.stringify({ at: Date.now() }));
  } catch {
    try { sessionStorage.setItem(key, "1"); } catch { /* storage blocked: nothing else breaks */ }
  }
}

// every page opened keeps the current visit alive (so the pop-up does not return while the customer shops)
function touchPromoVisit() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith("vlera_promo_seen_v")) continue;
      const seen = readPromoSeen(key);
      if (seen && typeof seen === "object" && Date.now() - Number(seen.at || 0) < PROMO_VISIT_GAP_MS) {
        localStorage.setItem(key, JSON.stringify({ at: Date.now() }));
      }
    }
  } catch {
    // storage blocked
  }
}

function showPromoPopup(data, { preview = false, lang } = {}) {
  const items = (data?.items || []).filter((p) => Number(p.discount_price) > 0);
  if (!items.length) return null;
  document.querySelector("#promo-popup")?.remove();
  const L = lang || uiLang();
  const T = PROMO_TEXT[L] || PROMO_TEXT.sq;
  const popup = data.popup || {};
  const pick = (field) => String(popup[`${field}_${L}`] || popup[`${field}_sq`] || "").trim();
  const title = pick("promo_popup_title") || ({ mk: "Специјални попусти", en: "Special offers" }[L] || "Oferta speciale");
  const text = pick("promo_popup_text");
  const maxPct = Math.max(...items.map((p) => Number(p.percent) || Math.round((1 - p.discount_price / p.price) * 100)));
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const previousFocus = document.activeElement;
  const endsText = (iso) => {
    const left = dscDaysLeft(iso);
    if (left === null) return "";
    return left <= 0 ? T.today : left === 1 ? T.tomorrow : T.left(left);
  };

  const root = document.createElement("div");
  root.id = "promo-popup";
  root.className = "pp-overlay";
  root.setAttribute("lang", L);
  root.innerHTML = `
    <div class="pp-card" role="dialog" aria-modal="true" aria-labelledby="pp-title">
      <div class="pp-glow" aria-hidden="true"></div>
      <button type="button" class="pp-close" aria-label="${escapeHtml(T.close)}">&times;</button>
      <header class="pp-head">
        <span class="pp-eyebrow"><i aria-hidden="true">✦</i>${escapeHtml(T.eyebrow)}</span>
        <h2 id="pp-title">${escapeHtml(title)}</h2>
        ${text ? `<p>${escapeHtml(text)}</p>` : ""}
        <span class="pp-max" aria-hidden="true"><small>${escapeHtml(T.upTo)}</small>-${maxPct}%</span>
      </header>
      <div class="pp-rail-wrap">
        <button type="button" class="pp-nav pp-prev" aria-label="${escapeHtml(T.prev)}">‹</button>
        <div class="pp-rail" tabindex="0">
          ${items.map((p, i) => {
            const img = productCardImage(p.image_path);
            const pct = Number(p.percent) || Math.round((1 - p.discount_price / p.price) * 100);
            const ends = endsText(p.discount_ends_at);
            const name = productTitle(p);
            return `
            <a class="pp-item" href="${productHref(p)}" style="--i:${i}">
              <span class="pp-img"><img src="${escapeHtml(img.src)}" ${img.srcset ? `srcset="${escapeHtml(img.srcset)}" sizes="200px"` : ""} alt="${escapeHtml(name)}" loading="${i < 3 ? "eager" : "lazy"}"></span>
              <span class="pp-badge">-${pct}%</span>
              <span class="pp-name">${escapeHtml(name)}</span>
              <span class="pp-prices"><b>${money(p.discount_price)}</b><s>${money(p.price)}</s></span>
              ${ends ? `<span class="pp-ends">${escapeHtml(ends)}</span>` : ""}
            </a>`;
          }).join("")}
        </div>
        <button type="button" class="pp-nav pp-next" aria-label="${escapeHtml(T.next)}">›</button>
      </div>
      <footer class="pp-foot">
        <a class="pp-cta" href="offers.html">${escapeHtml(T.cta)}<span aria-hidden="true">→</span></a>
        <button type="button" class="pp-later">${escapeHtml(T.later)}</button>
      </footer>
    </div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add("pp-lock");
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("is-open")));

  const rail = root.querySelector(".pp-rail");
  const step = () => (rail.querySelector(".pp-item")?.getBoundingClientRect().width || 200) + 14;
  const atEnd = () => rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
  const updateNav = () => {
    root.querySelector(".pp-prev").disabled = rail.scrollLeft <= 4;
    root.querySelector(".pp-next").disabled = atEnd();
    root.classList.toggle("pp-scrollable", rail.scrollWidth > rail.clientWidth + 4);
  };
  root.querySelector(".pp-prev").addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: "smooth" }));
  root.querySelector(".pp-next").addEventListener("click", () => rail.scrollBy({ left: step(), behavior: "smooth" }));
  rail.addEventListener("scroll", updateNav, { passive: true });
  setTimeout(updateNav, 50);

  // gentle auto-advance; stops as soon as the customer touches, hovers or focuses the rail
  let auto = null;
  const stopAuto = () => { clearInterval(auto); auto = null; };
  if (!reduceMotion && items.length > 2) {
    auto = setInterval(() => {
      if (atEnd()) rail.scrollTo({ left: 0, behavior: "smooth" });
      else rail.scrollBy({ left: step(), behavior: "smooth" });
    }, 3200);
    ["pointerenter", "touchstart", "focusin", "wheel"].forEach((ev) => rail.addEventListener(ev, stopAuto, { passive: true }));
  }

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    stopAuto();
    document.removeEventListener("keydown", onKey);
    root.classList.remove("is-open");
    root.classList.add("is-closing");
    document.documentElement.classList.remove("pp-lock");
    setTimeout(() => root.remove(), reduceMotion ? 0 : 320);
    if (previousFocus && previousFocus.focus) previousFocus.focus({ preventScroll: true });
  };
  const onKey = (e) => {
    if (e.key === "Escape") close();
    if (e.key === "Tab") {
      const f = Array.from(root.querySelectorAll("a[href], button:not([disabled])"));
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  };
  document.addEventListener("keydown", onKey);
  root.querySelector(".pp-close").addEventListener("click", close);
  root.querySelector(".pp-later").addEventListener("click", close);
  root.addEventListener("click", (e) => { if (e.target === root) close(); });
  root.querySelector(".pp-close").focus({ preventScroll: true });
  if (!preview) markPromoSeen(popup);
  return { close };
}

async function bootPromoPopup() {
  if (isAdminPage()) return;
  touchPromoVisit();
  if (PROMO_SKIP_PAGES.has(getPageSourceName())) return;
  let data;
  try {
    const res = await fetch(`${API_BASE}/promotions`, { credentials: "omit", cache: "no-store" });
    const payload = await res.json();
    if (!res.ok || !payload?.success) return;
    data = payload.data;
  } catch {
    return;
  }
  const popup = data?.popup || {};
  if (String(popup.promo_popup_enabled) !== "1" || !(data.items || []).length) return;
  if (promoAlreadySeen(popup)) return;
  const delay = Math.min(60, Math.max(1, Number(popup.promo_popup_delay) || 6)) * 1000;
  // preload the first pictures so the pop-up opens complete
  (data.items || []).slice(0, 3).forEach((p) => { const im = new Image(); im.src = productCardImage(p.image_path).src; });
  const busy = () => document.querySelector("#welcome-banner, #promo-popup, #vlera-cart-drawer.is-open, #wa-lead-overlay.show, #wa-lead-overlay.open, #dsc-editor");
  const startedAt = Date.now();
  setTimeout(function tryOpen() {
    if (document.hidden || busy()) {
      if (Date.now() - startedAt < 120000) setTimeout(tryOpen, 1500); // wait for the welcome banner / cart to close
      return;
    }
    showPromoPopup(data);
  }, delay);
}
