import { z } from "zod";
import { currentAccount } from "../middleware/customerSession.js";
import { orderService } from "../services/orderService.js";
import { created, ok } from "../utils/apiResponse.js";

const createSchema = z.object({
  customer: z.object({
    full_name: z.string().min(1),
    phone: z.string().min(1),
    city: z.string().min(1),
    address: z.string().min(1),
    social_name: z.string().optional().default(""),
    note: z.string().optional().default("")
  }),
  items: z
    .array(
      z.object({
        product_id: z.number().int().positive(),
        quantity: z.number().int().positive()
      })
    )
    .min(1),
  delivery_zone_id: z.coerce.number().int().positive()
});

const statusSchema = z.object({
  status: z.enum([
    "Porosia e Pranuar",
    "Ne Transport",
    "E Dorezuar",
    "E Anuluar",
    "Pending",
    "Confirmed",
    "Shipped",
    "Delivered",
    "Cancelled"
  ])
});

const trackSchema = z.object({
  tracking_code: z.string().min(1, "Shkruaj kodin e porosise.")
});

export const orderController = {
  async trackPublic(req, res) {
    const payload = trackSchema.parse({
      tracking_code: String(req.query.tracking_code || "").trim()
    });
    return ok(res, await orderService.trackPublic(payload));
  },
  async list(req, res) {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const status = String(req.query.status || "").trim();
    const q = String(req.query.q || "").trim();
    return ok(
      res,
      await orderService.list({
        page,
        limit,
        status,
        q
      })
    );
  },
  async get(req, res) {
    return ok(res, await orderService.get(Number(req.params.id)));
  },
  async create(req, res) {
    const payload = createSchema.parse(req.body);
    const account = await currentAccount(req);
    return created(res, await orderService.create({ ...payload, account_id: account?.id || null }));
  },
  async bulkStatus(req, res) {
    const body = z.object({ ids: z.array(z.coerce.number().int().positive()).min(1).max(500) }).merge(statusSchema).parse(req.body || {});
    let updated = 0;
    const failed = [];
    for (const id of [...new Set(body.ids)]) {
      try {
        await orderService.updateStatus(id, body.status);
        updated += 1;
      } catch (error) {
        failed.push({ id, message: error?.message || "Gabim" });
      }
    }
    return ok(res, { updated, failed }, "Statuset u perditesuan");
  },
  async updateStatus(req, res) {
    const payload = statusSchema.parse(req.body);
    return ok(res, await orderService.updateStatus(Number(req.params.id), payload.status));
  },
  async remove(req, res) {
    return ok(res, await orderService.remove(Number(req.params.id)));
  },
  async removeAll(_req, res) {
    return ok(res, await orderService.removeAll(), "Deleted all orders");
  }
};
