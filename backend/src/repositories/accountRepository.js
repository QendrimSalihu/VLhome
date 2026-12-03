import { getDb } from "../database/connection.js";
import { skopjeSql, skopjeToday } from "../utils/skopjeTime.js";

export const SESSION_DAYS = 90;
const RESET_HOURS = 48;
const PUBLIC_FIELDS = "id, email, full_name, phone, city, address, lang, created_at, last_login_at";

export const accountRepository = {
  async findByEmail(email) {
    const db = await getDb();
    return db.get("SELECT * FROM accounts WHERE email = ?", [email]);
  },

  async findById(id) {
    const db = await getDb();
    return db.get("SELECT * FROM accounts WHERE id = ?", [id]);
  },

  async publicById(id) {
    const db = await getDb();
    return db.get(`SELECT ${PUBLIC_FIELDS} FROM accounts WHERE id = ?`, [id]);
  },

  async create({ email, full_name, password_hash, lang }) {
    const db = await getDb();
    const result = await db.run(
      "INSERT INTO accounts (email, full_name, password_hash, lang) VALUES (?, ?, ?, ?)",
      [email, full_name, password_hash, lang]
    );
    return result.lastID;
  },

  async recordFailedLogin(id, { maxAttempts, lockMinutes }) {
    const db = await getDb();
    await db.run(
      `UPDATE accounts
       SET failed_logins = failed_logins + 1,
           locked_until = CASE WHEN failed_logins + 1 >= ? THEN datetime('now', ?) ELSE locked_until END
       WHERE id = ?`,
      [maxAttempts, `+${lockMinutes} minutes`, id]
    );
  },

  async isLocked(account) {
    if (!account?.locked_until) return false;
    const db = await getDb();
    const row = await db.get("SELECT datetime('now') < ? AS locked", [account.locked_until]);
    return Boolean(row?.locked);
  },

  async recordLogin(id) {
    const db = await getDb();
    await db.run(
      "UPDATE accounts SET failed_logins = 0, locked_until = NULL, last_login_at = CURRENT_TIMESTAMP WHERE id = ?",
      [id]
    );
  },

  // ------------------------------------------------------------ sessions
  async createSession(accountId, tokenHash) {
    const db = await getDb();
    await db.run(
      "INSERT INTO account_sessions (token_hash, account_id, expires_at) VALUES (?, ?, datetime('now', ?))",
      [tokenHash, accountId, `+${SESSION_DAYS} days`]
    );
  },

  async accountForSession(tokenHash) {
    const db = await getDb();
    return db.get(
      `SELECT ${PUBLIC_FIELDS.split(", ").map((f) => `a.${f}`).join(", ")}
       FROM account_sessions s
       JOIN accounts a ON a.id = s.account_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`,
      [tokenHash]
    );
  },

  async deleteSession(tokenHash) {
    const db = await getDb();
    await db.run("DELETE FROM account_sessions WHERE token_hash = ?", [tokenHash]);
  },

  async deleteSessions(accountId, { except = "" } = {}) {
    const db = await getDb();
    await db.run("DELETE FROM account_sessions WHERE account_id = ? AND token_hash <> ?", [accountId, except]);
  },

  // ------------------------------------------------------------ profile and password
  async updateProfile(id, { full_name, phone, city, address }) {
    const db = await getDb();
    await db.run("UPDATE accounts SET full_name = ?, phone = ?, city = ?, address = ? WHERE id = ?", [
      full_name,
      phone,
      city,
      address,
      id
    ]);
    return this.publicById(id);
  },

  async setPassword(id, passwordHash) {
    const db = await getDb();
    await db.run(
      "UPDATE accounts SET password_hash = ?, failed_logins = 0, locked_until = NULL, reset_requested_at = NULL WHERE id = ?",
      [passwordHash, id]
    );
  },

  async requestReset(id) {
    const db = await getDb();
    await db.run("UPDATE accounts SET reset_requested_at = CURRENT_TIMESTAMP WHERE id = ?", [id]);
  },

  async createResetLink(accountId, tokenHash) {
    const db = await getDb();
    await db.exec("BEGIN IMMEDIATE");
    try {
      // one valid link at a time: older ones stop working
      await db.run("DELETE FROM account_password_resets WHERE account_id = ?", [accountId]);
      await db.run(
        "INSERT INTO account_password_resets (token_hash, account_id, expires_at) VALUES (?, ?, datetime('now', ?))",
        [tokenHash, accountId, `+${RESET_HOURS} hours`]
      );
      await db.run("UPDATE accounts SET reset_requested_at = NULL WHERE id = ?", [accountId]);
      await db.exec("COMMIT");
    } catch (error) {
      await db.exec("ROLLBACK");
      throw error;
    }
    return { hours: RESET_HOURS };
  },

  async resetLinkAccount(tokenHash) {
    const db = await getDb();
    return db.get(
      `SELECT r.account_id, a.email, a.full_name
       FROM account_password_resets r
       JOIN accounts a ON a.id = r.account_id
       WHERE r.token_hash = ? AND r.used_at IS NULL AND r.expires_at > datetime('now')`,
      [tokenHash]
    );
  },

  async useResetLink(tokenHash) {
    const db = await getDb();
    const result = await db.run(
      "UPDATE account_password_resets SET used_at = CURRENT_TIMESTAMP WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')",
      [tokenHash]
    );
    return Number(result?.changes || 0) === 1;
  },

  async deleteAccount(id) {
    const db = await getDb();
    await db.exec("BEGIN IMMEDIATE");
    try {
      // orders stay (accounting); they are only detached from the deleted account
      await db.run("UPDATE orders SET account_id = NULL WHERE account_id = ?", [id]);
      await db.run("DELETE FROM account_sessions WHERE account_id = ?", [id]);
      await db.run("DELETE FROM account_password_resets WHERE account_id = ?", [id]);
      const result = await db.run("DELETE FROM accounts WHERE id = ?", [id]);
      await db.exec("COMMIT");
      return Number(result?.changes || 0) === 1;
    } catch (error) {
      await db.exec("ROLLBACK");
      throw error;
    }
  },

  // ------------------------------------------------------------ orders of an account
  async orders(accountId) {
    const db = await getDb();
    const orders = await db.all(
      `SELECT id, order_number, tracking_code, status, created_at, total, delivery_zone, delivery_fee
       FROM orders
       WHERE account_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 200`,
      [accountId]
    );
    if (!orders.length) return [];
    const ids = orders.map((o) => o.id);
    const items = await db.all(
      `SELECT oi.order_id, oi.product_id, oi.quantity, oi.price, oi.total,
              p.title AS product_title, p.title_mk AS product_title_mk, p.title_en AS product_title_en,
              p.image_path AS product_image, COALESCE(p.is_active, 1) AS product_active
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id IN (${ids.map(() => "?").join(",")})
       ORDER BY oi.id ASC`,
      ids
    );
    const byOrder = new Map(ids.map((id) => [id, []]));
    for (const item of items) byOrder.get(item.order_id)?.push(item);
    return orders.map(({ id, ...order }) => ({
      ...order,
      items: (byOrder.get(id) || []).map(({ order_id, ...item }) => item)
    }));
  },

  // ------------------------------------------------------------ admin
  async adminOverview({ q = "", page = 1, limit = 25 } = {}) {
    const db = await getDb();
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));
    const safePage = Math.max(1, Number(page) || 1);
    const where = [];
    const params = [];
    const term = String(q || "").trim().slice(0, 80);
    if (term) {
      where.push("(a.email LIKE ? OR a.full_name LIKE ? OR a.phone LIKE ?)");
      const like = `%${term.replace(/[%_]/g, "")}%`;
      params.push(like, like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const local = skopjeSql("a.created_at");
    const today = skopjeToday();
    const totals = await db.get(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN substr(${local}, 1, 7) = substr(?, 1, 7) THEN 1 ELSE 0 END) AS this_month,
              SUM(CASE WHEN date(${local}) > date(?, '-7 days') THEN 1 ELSE 0 END) AS last_7_days,
              SUM(CASE WHEN EXISTS (SELECT 1 FROM orders o WHERE o.account_id = a.id) THEN 1 ELSE 0 END) AS with_orders,
              SUM(CASE WHEN a.last_login_at IS NOT NULL AND a.last_login_at > datetime('now', '-30 days') THEN 1 ELSE 0 END) AS active_30_days
       FROM accounts a`,
      [today, today]
    );
    const filtered = await db.get(`SELECT COUNT(*) AS n FROM accounts a ${whereSql}`, params);
    const items = await db.all(
      `SELECT a.id, a.email, a.full_name, a.phone, a.city, a.created_at, a.last_login_at, a.reset_requested_at,
              (SELECT COUNT(*) FROM orders o WHERE o.account_id = a.id) AS orders_count,
              (SELECT COALESCE(SUM(o.total), 0) FROM orders o WHERE o.account_id = a.id AND o.status <> 'E Anuluar') AS spent,
              (SELECT MAX(o.created_at) FROM orders o WHERE o.account_id = a.id) AS last_order_at
       FROM accounts a
       ${whereSql}
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT ? OFFSET ?`,
      [...params, safeLimit, (safePage - 1) * safeLimit]
    );
    const resetRequests = await db.all(
      `SELECT id, email, full_name, phone, reset_requested_at
       FROM accounts
       WHERE reset_requested_at IS NOT NULL
       ORDER BY reset_requested_at DESC
       LIMIT 50`
    );
    return {
      totals: {
        total: Number(totals?.total || 0),
        this_month: Number(totals?.this_month || 0),
        last_7_days: Number(totals?.last_7_days || 0),
        with_orders: Number(totals?.with_orders || 0),
        active_30_days: Number(totals?.active_30_days || 0)
      },
      reset_requests: resetRequests,
      items,
      page: safePage,
      pages: Math.max(1, Math.ceil(Number(filtered?.n || 0) / safeLimit)),
      filtered: Number(filtered?.n || 0)
    };
  }
};
