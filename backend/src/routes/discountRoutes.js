import { Router } from "express";
import { discountController } from "../controllers/discountController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAdminAuth } from "../middleware/requireAdminAuth.js";
import { cacheGet, withCacheInvalidation } from "../middleware/responseCache.js";

// Prices change → product lists, categories and the public promotions must be refreshed.
const PRICE_CACHES = ["/api/products", "/api/categories", "/api/promotions"];
const write = (handler) => asyncHandler(withCacheInvalidation(handler, PRICE_CACHES));

// Admin: /api/admin/discounts
export const adminDiscountRoutes = Router();
adminDiscountRoutes.use(requireAdminAuth);
adminDiscountRoutes.get("/", asyncHandler(discountController.list));
adminDiscountRoutes.get("/search", asyncHandler(discountController.search));
adminDiscountRoutes.get("/popup", asyncHandler(discountController.popup));
adminDiscountRoutes.put("/popup", write(discountController.savePopup));
adminDiscountRoutes.post("/bulk", write(discountController.bulk));
adminDiscountRoutes.put("/:id", write(discountController.set));
adminDiscountRoutes.patch("/:id/featured", write(discountController.feature));
adminDiscountRoutes.delete("/:id", write(discountController.clear));

// Public: /api/promotions (pop-up on the shop)
export const promotionRoutes = Router();
// the browser must ask every time (cacheControl no-cache): switching the pop-up off takes effect at once
promotionRoutes.get("/", cacheGet({ ttlSeconds: 120, cacheControl: "no-cache, max-age=0", cdnSeconds: 15, cdnStaleSeconds: 15 }), asyncHandler(discountController.publicPromotions));
