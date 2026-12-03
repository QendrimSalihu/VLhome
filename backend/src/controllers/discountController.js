import { z } from "zod";
import { discountRepository } from "../repositories/discountRepository.js";
import { ok } from "../utils/apiResponse.js";
import { badRequest } from "../utils/httpError.js";

const isoDate = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));

const discountSchema = z
  .object({
    discount_price: z.coerce.number().positive().optional(),
    percent: z.coerce.number().min(1).max(90).optional(),
    ends_at: isoDate,
    featured: z.coerce.number().int().min(0).max(1).optional().default(1)
  })
  .refine((v) => v.discount_price !== undefined || v.percent !== undefined, { message: "Vendos çmimin me zbritje ose përqindjen." });

const bulkSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1).max(2000),
  action: z.enum(["discount", "clear", "feature", "unfeature"]),
  percent: z.coerce.number().min(1).max(90).optional(),
  ends_at: isoDate,
  featured: z.coerce.number().int().min(0).max(1).optional().default(0)
});

const text = (max) => z.string().trim().max(max);
const popupSchema = z.object({
  promo_popup_enabled: z.enum(["0", "1"]),
  promo_popup_title_mk: text(80),
  promo_popup_title_sq: text(80),
  promo_popup_title_en: text(80),
  promo_popup_text_mk: text(200),
  promo_popup_text_sq: text(200),
  promo_popup_text_en: text(200),
  // "always" (on every page) is retired: it is saved as once per visit
  promo_popup_frequency: z.enum(["session", "day", "always"]).transform((v) => (v === "always" ? "session" : v)),
  promo_popup_delay: z.coerce.number().int().min(1).max(60).transform(String)
});

function productId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw badRequest("Produkt i pavlefshem.");
  return id;
}

export const discountController = {
  async list(_req, res) {
    return ok(res, await discountRepository.listActive());
  },
  async search(req, res) {
    return ok(res, await discountRepository.search(String(req.query.q || "").slice(0, 80), {
      categoryId: Number(req.query.category_id) || 0,
      limit: Number(req.query.limit) || 60
    }));
  },
  async set(req, res) {
    const id = productId(req);
    const body = discountSchema.parse(req.body || {});
    let price = body.discount_price;
    if (price === undefined) {
      const row = (await discountRepository.search(String(id), { limit: 5 })).find((x) => x.id === id);
      if (!row) throw badRequest("Produkti nuk u gjet.");
      price = Math.round(row.price * (100 - body.percent) / 100);
    }
    return ok(res, await discountRepository.setDiscount(id, { discount_price: price, ends_at: body.ends_at, featured: body.featured }), "Zbritja u ruajt");
  },
  async feature(req, res) {
    const featured = Number(req.body?.featured) === 1;
    return ok(res, await discountRepository.setFeatured(productId(req), featured));
  },
  async clear(req, res) {
    return ok(res, await discountRepository.clearDiscount(productId(req)), "Zbritja u hoq");
  },
  async bulk(req, res) {
    const body = bulkSchema.parse(req.body || {});
    return ok(res, await discountRepository.bulk(body.ids, body), "U aplikua");
  },
  async popup(_req, res) {
    return ok(res, await discountRepository.getPopupSettings());
  },
  async savePopup(req, res) {
    return ok(res, await discountRepository.savePopupSettings(popupSchema.parse(req.body || {})), "Pop-up u ruajt");
  },
  async publicPromotions(_req, res) {
    return ok(res, await discountRepository.publicPromotions());
  }
};
