import { z } from "zod";
import { catalogImportRepository } from "../repositories/catalogImportRepository.js";
import { createDatabaseBackupNow } from "../utils/autoBackup.js";
import { invalidateCacheByPrefix } from "../middleware/responseCache.js";
import { ok } from "../utils/apiResponse.js";
import { badRequest } from "../utils/httpError.js";

const MAX_BATCH = 250;
const source = z.string().regex(/^[a-z0-9_-]{2,40}$/);
const uploadPath = z.string().regex(/^\/uploads\/[A-Za-z0-9._-]{1,200}$/);

const importSchema = z.object({
  source,
  dry_run: z.boolean().optional().default(false),
  // One import run sends several batches; the importer asks for the snapshot only before the first one.
  backup: z.boolean().optional().default(true),
  categories: z
    .array(z.object({
        name: z.string().trim().min(1).max(80),
        name_mk: z.string().trim().max(80).optional().default(""),
        name_en: z.string().trim().max(80).optional().default("")
      }))
    .max(100)
    .optional()
    .default([]),
  products: z
    .array(
      z
        .object({
          sku: z.string().regex(/^[A-Za-z0-9._-]{1,40}$/), // text: leading zeros matter
          category: z.string().trim().min(1).max(80),
          title: z.string().trim().min(1).max(200),
          title_mk: z.string().trim().max(200).optional().default(""),
          title_en: z.string().trim().max(200).optional().default(""),
          description: z.string().max(4000).optional().default(""),
          description_mk: z.string().max(4000).optional().default(""),
          description_en: z.string().max(4000).optional().default(""),
          price: z.number().positive().max(10000000), // shop currency (MKD)
          rating_value: z.number().min(0).max(5).nullable().optional().default(null),
          stock_qty: z.number().int().min(0).max(100000),
          is_active: z.union([z.literal(0), z.literal(1)]).optional().default(1),
          is_new_arrival: z.union([z.literal(0), z.literal(1)]).optional().default(0),
          // Pictures are optional on re-import: left out = keep the ones already stored.
          image_path: uploadPath.optional(),
          gallery_paths: z.array(uploadPath).max(20).optional(),
          image_sig: z.string().max(128).optional()
        })
        .refine((p) => (p.image_path === undefined) === (p.gallery_paths === undefined), {
          message: "image_path and gallery_paths must be sent together"
        })
    )
    .min(1)
    .max(MAX_BATCH)
});

export const catalogImportController = {
  async state(req, res) {
    return ok(res, { items: await catalogImportRepository.state(source.parse(req.query.source)) });
  },
  async apply(req, res) {
    const payload = importSchema.parse(req.body || {});
    const skus = new Set();
    for (const p of payload.products) {
      if (skus.has(p.sku)) throw badRequest(`Duplicate sku ${p.sku} in batch`);
      skus.add(p.sku);
    }
    // A real run is preceded by a consistent DB snapshot; the import only starts once it exists.
    const backup = payload.dry_run || !payload.backup ? null : await createDatabaseBackupNow(`para_importit_${payload.source}`);
    const report = await catalogImportRepository.apply({
      source: payload.source,
      categories: payload.categories,
      products: payload.products,
      dryRun: payload.dry_run
    });
    if (!payload.dry_run) invalidateCacheByPrefix(["/api/products", "/api/categories"]);
    return ok(res, { dry_run: payload.dry_run, backup, ...report });
  }
};
