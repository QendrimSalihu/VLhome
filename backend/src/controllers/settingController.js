import { z } from "zod";
import { settingService } from "../services/settingService.js";
import { ok } from "../utils/apiResponse.js";

// Only same-site paths (e.g. "offers.html", "/shop.html?category=gota") or https:// links.
const safeLink = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v) || /^\/?[a-z0-9][a-z0-9\-./?=&%#_]*$/i.test(v), {
    message: "Linku duhet te jete faqe e dyqanit (p.sh. offers.html) ose https://..."
  });
const isoDate = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data duhet te jete YYYY-MM-DD")]);

const updateSchema = z
  .object({
    store_name: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    instagram_url: z.string().optional(),
    free_shipping_threshold: z.coerce.number().nonnegative().optional(),

    welcome_banner_enabled: z.enum(["0", "1"]).optional(),
    welcome_banner_image: z.string().trim().max(300).optional(),
    welcome_banner_eyebrow: z.string().trim().max(40).optional(),
    welcome_banner_title: z.string().trim().max(90).optional(),
    welcome_banner_text: z.string().trim().max(240).optional(),
    welcome_banner_cta_label: z.string().trim().max(40).optional(),
    welcome_banner_cta_url: safeLink.optional(),
    welcome_banner_seconds: z.coerce.number().int().min(3).max(30).optional(),
    welcome_banner_frequency: z.enum(["session", "day", "always"]).optional(),
    welcome_banner_starts_at: isoDate.optional(),
    welcome_banner_ends_at: isoDate.optional()
  })
  .refine(
    (v) => !v.welcome_banner_starts_at || !v.welcome_banner_ends_at || v.welcome_banner_starts_at <= v.welcome_banner_ends_at,
    { message: "Data e fillimit duhet te jete para dates se mbarimit", path: ["welcome_banner_ends_at"] }
  );

export const settingController = {
  async get(_req, res) {
    return ok(res, await settingService.getAll());
  },
  async update(req, res) {
    const payload = updateSchema.parse(req.body);
    // Any change to the banner gets a new version so visitors who closed the old one see the new one.
    if (Object.keys(payload).some((k) => k.startsWith("welcome_banner_"))) {
      payload.welcome_banner_version = String(Date.now());
    }
    return ok(res, await settingService.update(payload));
  }
};
