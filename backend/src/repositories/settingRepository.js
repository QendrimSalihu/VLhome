import { getDb } from "../database/connection.js";

export const WELCOME_BANNER_KEYS = [
  "welcome_banner_enabled",
  "welcome_banner_image",
  "welcome_banner_eyebrow",
  "welcome_banner_title",
  "welcome_banner_text",
  "welcome_banner_cta_label",
  "welcome_banner_cta_url",
  "welcome_banner_seconds",
  "welcome_banner_frequency",
  "welcome_banner_starts_at",
  "welcome_banner_ends_at",
  "welcome_banner_version"
];

// Readable by everyone, never writable through the API (set by startup migrations).
const READ_ONLY_KEYS = ["currency"];

const ALLOWED_KEYS = ["store_name", "phone", "email", "instagram_url", "free_shipping_threshold", ...WELCOME_BANNER_KEYS];

export const settingRepository = {
  async getAll() {
    const db = await getDb();
    const keys = [...ALLOWED_KEYS, ...READ_ONLY_KEYS];
    const placeholders = keys.map(() => "?").join(", ");
    const rows = await db.all(`SELECT key, value FROM app_settings WHERE key IN (${placeholders})`, keys);
    return rows.reduce((acc, row) => {
      acc[row.key] = row.value;
      return acc;
    }, {});
  },
  async upsertMany(payload) {
    const db = await getDb();
    const entries = Object.entries(payload).filter(([key]) => ALLOWED_KEYS.includes(key));
    for (const [key, value] of entries) {
      await db.run(
        `INSERT INTO app_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [key, String(value ?? "")]
      );
    }
    return this.getAll();
  }
};
