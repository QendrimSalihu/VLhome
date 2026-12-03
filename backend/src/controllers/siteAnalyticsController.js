import { z } from "zod";
import { siteAnalyticsRepository } from "../repositories/siteAnalyticsRepository.js";
import { ok } from "../utils/apiResponse.js";

const PAGE_EVENTS = ["page_view", "instagram_click", "banner_view", "banner_click"];
const SHOP_EVENTS = ["visit", "product_view", "add_to_cart", "search", "purchase"];
const SOURCES = ["instagram", "facebook", "google", "tiktok", "whatsapp", "other", "direct"];
const DEVICES = ["mobile", "tablet", "desktop"];

const eventSchema = z.object({
  event_type: z.enum([...PAGE_EVENTS, ...SHOP_EVENTS]),
  page_path: z.string().max(64).regex(/^\/(?:[a-z0-9-]+\.html)?$/),
  visitor_id: z.union([z.string().regex(/^[a-f0-9]{32}$/), z.literal("")]).optional().default(""),
  product_id: z.coerce.number().int().positive().max(1e9).optional(),
  query: z.string().max(200).optional(),
  results: z.coerce.number().int().min(0).max(100000).optional(),
  source: z.enum(SOURCES).optional(),
  device: z.enum(DEVICES).optional(),
  value: z.coerce.number().min(0).max(10_000_000).optional()
});
const periodSchema = z.object({ period: z.enum(["7d", "30d", "90d", "all"]).default("30d") });

// what customers type: lower case, single spaces, no control characters, at most 80 characters
function normalizeQuery(text) {
  return String(text || "")
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export const siteAnalyticsController = {
  async record(req, res) {
    const event = eventSchema.parse(req.body);
    if (PAGE_EVENTS.includes(event.event_type)) {
      await siteAnalyticsRepository.record({
        eventType: event.event_type,
        pagePath: event.page_path === "/" ? "/index.html" : event.page_path,
        visitorId: event.visitor_id
      });
      return res.status(204).end();
    }
    const query = event.event_type === "search" ? normalizeQuery(event.query) : null;
    if (event.event_type === "search" && query.length < 2) return res.status(204).end();
    if (["product_view", "add_to_cart"].includes(event.event_type) && !event.product_id) return res.status(204).end();
    await siteAnalyticsRepository.recordShopEvent({
      type: event.event_type,
      visitorId: event.visitor_id,
      productId: ["product_view", "add_to_cart"].includes(event.event_type) ? event.product_id : null,
      query,
      results: event.event_type === "search" ? event.results ?? null : null,
      source: ["visit", "purchase"].includes(event.event_type) ? event.source || "direct" : null,
      device: ["visit", "purchase"].includes(event.event_type) ? event.device || null : null,
      value: event.event_type === "purchase" ? Math.round(event.value || 0) : null
    });
    return res.status(204).end();
  },
  async summary(req, res) {
    const { period } = periodSchema.parse(req.query);
    return ok(res, await siteAnalyticsRepository.summary(period));
  },
  async insights(req, res) {
    const { period } = periodSchema.parse(req.query);
    res.setHeader("Cache-Control", "private, no-store");
    return ok(res, await siteAnalyticsRepository.insights(period));
  }
};
