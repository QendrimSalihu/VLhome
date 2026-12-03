import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "node:path";
import { env } from "./config/env.js";
import { getResolvedUploadsPath } from "./storage/uploadsPath.js";
import healthRoutes from "./routes/healthRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import sliderRoutes from "./routes/sliderRoutes.js";
import deliveryZoneRoutes from "./routes/deliveryZoneRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import siteAnalyticsRoutes from "./routes/siteAnalyticsRoutes.js";
import whatsappMessageRoutes from "./routes/whatsappMessageRoutes.js";
import settingRoutes from "./routes/settingRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import mediaRoutes from "./routes/mediaRoutes.js";
import catalogImportRoutes from "./routes/catalogImportRoutes.js";
import { orderController } from "./controllers/orderController.js";
import { asyncHandler } from "./middleware/asyncHandler.js";
import { createRateLimiter } from "./middleware/rateLimit.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { adminDiscountRoutes, promotionRoutes } from "./routes/discountRoutes.js";
import seoRoutes from "./seo/seoRoutes.js";
import accountRoutes, { adminAccountRoutes } from "./routes/accountRoutes.js";

const app = express();
app.set("trust proxy", 1);
const configuredOrigins = String(env.frontendOrigin || "")
  .split(",")
  .map((x) => x.trim())
  .filter((x) => x && x !== "*");
const allowedOrigins = configuredOrigins.length
  ? configuredOrigins
  : ["http://localhost:5500", "http://127.0.0.1:5500"];

function isPrivateDevOrigin(origin) {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    const host = String(url.hostname || "").toLowerCase();
    if (host === "localhost" || host === "127.0.0.1") return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    return false;
  } catch {
    return false;
  }
}

const corsOrigin = (origin, callback) => {
  if (!origin) return callback(null, true);
  if (allowedOrigins.includes(origin)) {
    return callback(null, true);
  }
  if (!env.isProduction && isPrivateDevOrigin(origin)) {
    return callback(null, true);
  }
  return callback(null, false);
};

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(morgan("dev"));
app.use(express.json({ limit: "5mb" }));

const trackingRateLimit = createRateLimiter({
  keyPrefix: "tracking",
  windowMs: 10 * 60 * 1000,
  max: 40,
  message: "Shume kerkesa per gjurmim porosie. Provo perseri pas pak."
});

app.use(
  "/uploads",
  express.static(getResolvedUploadsPath(), {
    etag: true,
    lastModified: true,
    maxAge: "365d",
    immutable: true,
    setHeaders: (res, filePath) => {
      if (/\.(webp|jpg|jpeg|png|gif|svg)$/i.test(filePath)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    }
  })
);

// Fallback for legacy bundled uploads that may exist in repository but not yet in persistent storage.
app.use(
  "/uploads",
  express.static(path.resolve(process.cwd(), "./uploads"), {
    etag: true,
    lastModified: true,
    maxAge: "365d",
    immutable: true,
    setHeaders: (res, filePath) => {
      if (/\.(webp|jpg|jpeg|png|gif|svg)$/i.test(filePath)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    }
  })
);

// Resized WebP variants of uploads for product grids (falls back to /uploads/<file>).
app.use("/media", mediaRoutes);

// search engines + ad platforms (reached through www.vlerahome.com rewrites, see /vercel.json)
app.use("/seo", seoRoutes);
app.use("/api/health", healthRoutes);
app.get("/api/order-tracking", trackingRateLimit, asyncHandler(orderController.trackPublic));
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/slides", sliderRoutes);
app.use("/api/delivery-zones", deliveryZoneRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/site-analytics", siteAnalyticsRoutes);
app.use("/api/whatsapp-messages", whatsappMessageRoutes);
app.use("/api/settings", settingRoutes);
app.use("/api/admin/catalog", catalogImportRoutes);
app.use("/api/admin/discounts", adminDiscountRoutes);
app.use("/api/promotions", promotionRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/admin/accounts", adminAccountRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
