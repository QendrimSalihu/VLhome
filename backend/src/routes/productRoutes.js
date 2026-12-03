import { Router } from "express";
import { productController } from "../controllers/productController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAdminAuth } from "../middleware/requireAdminAuth.js";
import { cacheGet, withCacheInvalidation } from "../middleware/responseCache.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = Router();

const productCachePrefixes = ["/api/products", "/api/categories"];

const likeLimit = createRateLimiter({ keyPrefix: "like", windowMs: 10 * 60 * 1000, max: 60 });
const productCache = cacheGet({ ttlSeconds: 60, cacheControl: "public, max-age=30", cdnSeconds: 60 });

router.get("/", productCache, asyncHandler(productController.list));
router.get("/:id", productCache, asyncHandler(productController.get));
router.post("/", requireAdminAuth, asyncHandler(withCacheInvalidation(productController.create, productCachePrefixes)));
router.put("/:id", requireAdminAuth, asyncHandler(withCacheInvalidation(productController.update, productCachePrefixes)));
router.delete("/:id", requireAdminAuth, asyncHandler(withCacheInvalidation(productController.remove, productCachePrefixes)));
// like counts may be up to a minute old in listings; a like must not empty the catalogue cache
router.post("/:id/like", likeLimit, asyncHandler(productController.like));
router.post("/:id/unlike", likeLimit, asyncHandler(productController.unlike));

export default router;
