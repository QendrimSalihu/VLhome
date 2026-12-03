import { isAdminRequest } from "./requireAdminAuth.js";
const cacheStore = new Map();

function nowMs() {
  return Date.now();
}

export function pruneExpired() {
  const now = nowMs();
  for (const [key, value] of cacheStore.entries()) {
    if (!value || value.expiresAt <= now) cacheStore.delete(key);
  }
}

function defaultCacheControl(ttlSeconds) {
  const maxAge = Math.max(1, Number(ttlSeconds) || 60);
  const swr = Math.max(30, maxAge * 2);
  return `public, max-age=${maxAge}, stale-while-revalidate=${swr}`;
}

const MAX_ENTRIES = 2000; // bounded: unique search terms can never grow memory without limit
const pending = new Map(); // single-flight: concurrent misses on one key share one database query

function store(key, entry) {
  if (cacheStore.has(key)) cacheStore.delete(key);
  cacheStore.set(key, entry);
  while (cacheStore.size > MAX_ENTRIES) cacheStore.delete(cacheStore.keys().next().value);
}

/*
  Public GET cache, in two layers:
  - this process (ttlSeconds), with request coalescing;
  - Vercel's CDN edge in Europe (cdnSeconds, via Vercel-CDN-Cache-Control), so most visitors never
    reach this server at all. Browsers get cacheControl (default: short max-age).
  Admin sessions and admin-only queries are never cached anywhere (private, no-store).
*/
export function cacheGet({ ttlSeconds = 60, cacheControl, cdnSeconds = 0, cdnStaleSeconds } = {}) {
  const ttlMs = Math.max(1, Number(ttlSeconds) || 60) * 1000;
  const headerValue = cacheControl || defaultCacheControl(ttlSeconds);
  const cdnValue = cdnSeconds > 0
    ? `max-age=${cdnSeconds}, stale-while-revalidate=${cdnStaleSeconds ?? Math.max(60, cdnSeconds * 5)}`
    : "";

  return (req, res, next) => {
    if (req.method !== "GET") return next();
    if ("include_inactive" in (req.query || {}) || isAdminRequest(req)) {
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("Vercel-CDN-Cache-Control", "no-store");
      return next();
    }
    const setHeaders = (state) => {
      res.setHeader("X-Cache", state);
      res.setHeader("Cache-Control", headerValue);
      if (cdnValue) res.setHeader("Vercel-CDN-Cache-Control", cdnValue);
    };
    const key = req.originalUrl || req.url;
    const bypass = req.headers["cache-control"] && String(req.headers["cache-control"]).includes("no-cache");

    const hit = bypass ? null : cacheStore.get(key);
    if (hit && hit.expiresAt > nowMs()) {
      setHeaders("HIT");
      return res.status(hit.statusCode).json(hit.payload);
    }
    if (hit) cacheStore.delete(key);

    if (!bypass && pending.has(key)) {
      return pending.get(key).then((entry) => {
        if (!entry) return next();
        setHeaders("SHARED");
        return res.status(entry.statusCode).json(entry.payload);
      });
    }

    let settle;
    pending.set(key, new Promise((resolve) => { settle = resolve; }));
    const finish = (entry) => {
      if (!settle) return;
      settle(entry);
      settle = null;
      pending.delete(key);
    };
    res.on("close", () => finish(null));

    setHeaders("MISS");
    const originalJson = res.json.bind(res);
    res.json = (payload) => {
      const statusCode = Number(res.statusCode || 200);
      if (statusCode >= 200 && statusCode < 300) {
        const entry = { statusCode, payload, expiresAt: nowMs() + ttlMs };
        store(key, entry);
        finish(entry);
      } else {
        res.setHeader("Cache-Control", "no-store");
        res.removeHeader("Vercel-CDN-Cache-Control");
        finish(null);
      }
      return originalJson(payload);
    };
    return next();
  };
}

export function invalidateCacheByPrefix(prefixes = []) {
  if (!Array.isArray(prefixes) || prefixes.length === 0) return 0;
  let removed = 0;
  for (const key of Array.from(cacheStore.keys())) {
    if (prefixes.some((prefix) => key.startsWith(prefix))) {
      cacheStore.delete(key);
      removed += 1;
    }
  }
  return removed;
}

export function withCacheInvalidation(handler, prefixes = []) {
  return async (req, res, next) => {
    await handler(req, res, next);
    invalidateCacheByPrefix(prefixes);
  };
}


setInterval(pruneExpired, 60_000).unref();
