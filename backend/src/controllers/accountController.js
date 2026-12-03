import { z } from "zod";
import { env } from "../config/env.js";
import { accountRepository } from "../repositories/accountRepository.js";
import { burnPasswordCheck, hashPassword, hashToken, newToken, verifyPassword } from "../utils/password.js";
import { ok, created } from "../utils/apiResponse.js";
import { HttpError } from "../utils/httpError.js";
import {
  SHOP_ORIGINS,
  clearCustomerCookie,
  currentAccount,
  customerSessionToken,
  setCustomerCookie
} from "../middleware/customerSession.js";

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
const LANGS = ["mk", "sq", "en"];

const fail = (status, code, message) => new HttpError(status, message, code);

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(160)
  .email();
const password = z.string().min(8).max(128);
const name = z.string().trim().min(2).max(80);
const lang = z.enum(LANGS).catch("mk");
const phone = z
  .string()
  .trim()
  .max(20)
  .regex(/^\+?[0-9 ]{0,19}$/)
  .transform((v) => v.replace(/\s+/g, ""));
const shortText = (max) => z.string().trim().max(max);

function parse(schema, body) {
  const result = schema.safeParse(body || {});
  if (result.success) return result.data;
  const field = String(result.error.issues[0]?.path?.[0] || "");
  throw fail(400, `invalid_${field || "input"}`, "Te dhena te pavlefshme.");
}

async function requireAccount(req) {
  const account = await currentAccount(req);
  if (!account) throw fail(401, "not_signed_in", "Nuk jeni te kyqur.");
  return account;
}

async function startSession(req, res, accountId) {
  const { token, hash } = newToken();
  await accountRepository.createSession(accountId, hash);
  await accountRepository.recordLogin(accountId);
  setCustomerCookie(req, res, token);
  return accountRepository.publicById(accountId);
}

// Address of the shop in reset links: always the public domain in production.
function shopOrigin() {
  if (env.isProduction) return SHOP_ORIGINS[0];
  const first = String(env.frontendOrigin || "")
    .split(",")
    .map((x) => x.trim())
    .find((x) => x && x !== "*");
  return first || SHOP_ORIGINS[0];
}

export const accountController = {
  async me(req, res) {
    return ok(res, { account: await currentAccount(req) });
  },

  async register(req, res) {
    const body = parse(z.object({ full_name: name, email, password, lang }), req.body);
    if (await accountRepository.findByEmail(body.email)) {
      throw fail(409, "email_taken", "Ky email eshte i regjistruar.");
    }
    let id;
    try {
      id = await accountRepository.create({
        email: body.email,
        full_name: body.full_name,
        password_hash: await hashPassword(body.password),
        lang: body.lang
      });
    } catch (error) {
      if (String(error?.message || "").includes("UNIQUE")) throw fail(409, "email_taken", "Ky email eshte i regjistruar.");
      throw error;
    }
    return created(res, { account: await startSession(req, res, id) });
  },

  async login(req, res) {
    const body = parse(z.object({ email, password: z.string().min(1).max(128) }), req.body);
    const account = await accountRepository.findByEmail(body.email);
    if (!account) {
      await burnPasswordCheck(body.password);
      throw fail(401, "wrong_credentials", "Email ose fjalekalim i gabuar.");
    }
    if (await accountRepository.isLocked(account)) {
      throw fail(429, "locked", "Shume tentativa. Provo perseri pas 15 minutash.");
    }
    if (!(await verifyPassword(body.password, account.password_hash))) {
      await accountRepository.recordFailedLogin(account.id, { maxAttempts: MAX_FAILED_LOGINS, lockMinutes: LOCK_MINUTES });
      throw fail(401, "wrong_credentials", "Email ose fjalekalim i gabuar.");
    }
    return ok(res, { account: await startSession(req, res, account.id) });
  },

  async logout(req, res) {
    const token = customerSessionToken(req);
    if (token) await accountRepository.deleteSession(hashToken(token));
    clearCustomerCookie(req, res);
    return ok(res, { signed_out: true });
  },

  async updateProfile(req, res) {
    const account = await requireAccount(req);
    const body = parse(
      z.object({ full_name: name, phone: phone.catch(""), city: shortText(80), address: shortText(160) }),
      req.body
    );
    return ok(res, { account: await accountRepository.updateProfile(account.id, body) });
  },

  async changePassword(req, res) {
    const account = await requireAccount(req);
    const body = parse(z.object({ current_password: z.string().min(1).max(128), new_password: password }), req.body);
    const full = await accountRepository.findById(account.id);
    if (!(await verifyPassword(body.current_password, full.password_hash))) {
      throw fail(400, "wrong_current_password", "Fjalekalimi aktual eshte gabim.");
    }
    await accountRepository.setPassword(account.id, await hashPassword(body.new_password));
    // every other device is signed out
    await accountRepository.deleteSessions(account.id, { except: hashToken(customerSessionToken(req)) });
    return ok(res, { changed: true });
  },

  async orders(req, res) {
    const account = await requireAccount(req);
    return ok(res, { orders: await accountRepository.orders(account.id) });
  },

  /** "Forgot password": the shop staff see the request in the admin panel and send a reset link. */
  async forgot(req, res) {
    const body = parse(z.object({ email }), req.body);
    const account = await accountRepository.findByEmail(body.email);
    if (account) await accountRepository.requestReset(account.id);
    // same answer whether the email exists or not
    return ok(res, { requested: true });
  },

  async resetInfo(req, res) {
    const token = String(req.query.token || "");
    const row = /^[A-Za-z0-9_-]{40,60}$/.test(token) ? await accountRepository.resetLinkAccount(hashToken(token)) : null;
    if (!row) throw fail(400, "reset_invalid", "Linku nuk vlen ose ka skaduar.");
    return ok(res, { email: row.email });
  },

  async reset(req, res) {
    const body = parse(z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{40,60}$/), password }), req.body);
    const hash = hashToken(body.token);
    const row = await accountRepository.resetLinkAccount(hash);
    if (!row || !(await accountRepository.useResetLink(hash))) {
      throw fail(400, "reset_invalid", "Linku nuk vlen ose ka skaduar.");
    }
    await accountRepository.setPassword(row.account_id, await hashPassword(body.password));
    await accountRepository.deleteSessions(row.account_id);
    return ok(res, { account: await startSession(req, res, row.account_id) });
  },

  async remove(req, res) {
    const account = await requireAccount(req);
    const body = parse(z.object({ password: z.string().min(1).max(128) }), req.body);
    const full = await accountRepository.findById(account.id);
    if (!(await verifyPassword(body.password, full.password_hash))) {
      throw fail(400, "wrong_current_password", "Fjalekalimi eshte gabim.");
    }
    await accountRepository.deleteAccount(account.id);
    clearCustomerCookie(req, res);
    return ok(res, { deleted: true });
  },

  // ------------------------------------------------------------ admin
  async adminList(req, res) {
    return ok(
      res,
      await accountRepository.adminOverview({
        q: String(req.query.q || ""),
        page: Number(req.query.page || 1),
        limit: Number(req.query.limit || 25)
      })
    );
  },

  async adminResetLink(req, res) {
    const id = Number(req.params.id);
    const account = Number.isInteger(id) && id > 0 ? await accountRepository.publicById(id) : null;
    if (!account) throw fail(404, "not_found", "Llogaria nuk u gjet.");
    const { token, hash } = newToken();
    const { hours } = await accountRepository.createResetLink(id, hash);
    return ok(res, {
      url: `${shopOrigin()}/account.html?reset=${token}`,
      hours,
      email: account.email,
      phone: account.phone,
      full_name: account.full_name
    });
  },

  async adminRemove(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw fail(404, "not_found", "Llogaria nuk u gjet.");
    const deleted = await accountRepository.deleteAccount(id);
    if (!deleted) throw fail(404, "not_found", "Llogaria nuk u gjet.");
    return ok(res, { deleted: true });
  }
};
