const buckets = new Map();

function now() {
  return Date.now();
}

const MAX_BUCKETS = 50_000; // memory stays bounded even if someone invents a new address per request

/*
  Visitor address: Vercel replaces X-Forwarded-For with the real visitor address, so through
  www.vlerahome.com the first entry is trustworthy. A caller that goes to the backend directly can write
  anything there, therefore sensitive limits also count per connecting address (hopIp, set by Render's
  proxy and impossible to fake): see hopMax.
*/
function getClientIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim().slice(0, 64);
  return forwarded || req.ip || req.socket?.remoteAddress || "unknown";
}

function getHopIp(req) {
  return String(req.ip || req.socket?.remoteAddress || "unknown").slice(0, 64);
}

function getBucket(key, windowMs) {
  const current = buckets.get(key);
  const ts = now();
  if (!current || current.resetAt <= ts) {
    const fresh = { count: 0, resetAt: ts + windowMs };
    if (current) buckets.delete(key);
    buckets.set(key, fresh);
    while (buckets.size > MAX_BUCKETS) buckets.delete(buckets.keys().next().value);
    return fresh;
  }
  return current;
}

function pruneBuckets() {
  const ts = now();
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= ts) buckets.delete(key);
  }
}

setInterval(pruneBuckets, 60_000).unref();

export function createRateLimiter({
  keyPrefix = "global",
  windowMs = 10 * 60 * 1000,
  max = 30,
  hopMax = 0,
  message = "Shume kerkesa per momentin. Provo perseri pas pak."
} = {}) {
  return function rateLimitMiddleware(req, res, next) {
    const ip = getClientIp(req);
    const key = `${keyPrefix}:${ip}`;
    const bucket = getBucket(key, windowMs);
    bucket.count += 1;
    let hopBlocked = false;
    if (hopMax > 0) {
      const hop = getBucket(`${keyPrefix}:hop:${getHopIp(req)}`, windowMs);
      hop.count += 1;
      hopBlocked = hop.count > hopMax;
    }

    const remaining = Math.max(0, max - bucket.count);
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now()) / 1000));

    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > max || hopBlocked) {
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message
      });
    }

    return next();
  };
}

