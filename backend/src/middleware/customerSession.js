import { env } from "../config/env.js";
import { accountRepository, SESSION_DAYS } from "../repositories/accountRepository.js";
import { hashToken } from "../utils/password.js";
import { isHttpsRequest, parseCookies } from "../utils/cookies.js";

export const CUSTOMER_COOKIE = "vlera_account";

export function customerCookieOptions(req) {
  const secure = env.isProduction ? isHttpsRequest(req) : false;
  // Lax: the browser never sends it with requests started by another site (no cross-site forgery)
  return { httpOnly: true, sameSite: "lax", secure, path: "/" };
}

export function setCustomerCookie(req, res, token) {
  res.cookie(CUSTOMER_COOKIE, token, { ...customerCookieOptions(req), maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 });
}

export function clearCustomerCookie(req, res) {
  res.clearCookie(CUSTOMER_COOKIE, customerCookieOptions(req));
}

export function customerSessionToken(req) {
  const token = parseCookies(req.headers.cookie || "").get(CUSTOMER_COOKIE) || "";
  return /^[A-Za-z0-9_-]{40,60}$/.test(token) ? token : "";
}

/** The signed-in customer of this request, or null (never throws for a missing/expired session). */
export async function currentAccount(req) {
  if (req.account !== undefined) return req.account;
  const token = customerSessionToken(req);
  req.account = token ? (await accountRepository.accountForSession(hashToken(token))) || null : null;
  return req.account;
}

/*
  Requests that change something must come from the shop itself. Browsers always send Origin on
  cross-site POST/PATCH/DELETE; together with the SameSite cookie this blocks forged requests.
*/
// The shop's own domains are always allowed (FRONTEND_ORIGIN may list only other addresses).
export const SHOP_ORIGINS = ["https://www.vlerahome.com", "https://vlerahome.com"];

function allowedOrigins() {
  const configured = String(env.frontendOrigin || "")
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x && x !== "*");
  return [...SHOP_ORIGINS, ...configured];
}

function isLocalOrigin(origin) {
  try {
    const host = new URL(origin).hostname;
    return host === "localhost" || host === "127.0.0.1" || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host);
  } catch {
    return false;
  }
}

export function requireSameOrigin(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = String(req.headers.origin || "");
  if (!origin) return next(); // non-browser clients (no cookie of a victim to abuse)
  if (allowedOrigins().includes(origin) || (!env.isProduction && isLocalOrigin(origin))) return next();
  return res.status(403).json({ success: false, message: "Forbidden origin", code: "forbidden_origin" });
}

export function noStore(_req, res, next) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
  next();
}
