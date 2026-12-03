import { setAdminSessionsValidAfter } from "./utils/adminToken.js";
import { getDb as getDbForSessions } from "./database/connection.js";
import { discountRepository } from "./repositories/discountRepository.js";
import { invalidateCacheByPrefix } from "./middleware/responseCache.js";
import app from "./app.js";
import { env } from "./config/env.js";
import { initDatabase } from "./database/init.js";
import { getResolvedDbPath, resolveAppPath } from "./database/connection.js";
import { getResolvedUploadsPath } from "./storage/uploadsPath.js";
import { optimizeExistingUploads } from "./utils/optimizeExistingUploads.js";
import { migrateLegacyUploadsToWebp } from "./utils/migrateLegacyUploadsToWebp.js";
import { repairMissingImagePaths } from "./utils/repairMissingImagePaths.js";
import { restoreMissingUploadsFromBundled } from "./utils/restoreMissingUploadsFromBundled.js";
import { startDailyBackupScheduler } from "./utils/autoBackup.js";

async function start() {
  await initDatabase();

  try {
    const migration = await migrateLegacyUploadsToWebp({ uploadsPath: env.uploadsPath });
    if (migration?.skipped) {
      console.log(`Legacy WEBP migration skipped (${migration.reason}).`);
    } else {
      console.log(
        `Legacy WEBP migration done: files=${migration.filesCreated}, categories=${migration.categoriesUpdated}, slides=${migration.slidersUpdated}, products=${migration.productsUpdated}, galleries=${migration.galleriesUpdated}`
      );
    }
  } catch (error) {
    console.warn("Legacy WEBP migration skipped due to error:", error?.message || error);
  }

  try {
    const stats = await optimizeExistingUploads({ uploadsPath: env.uploadsPath });
    if (stats?.skipped) {
      console.log(`Upload optimization skipped (${stats.reason}).`);
    } else {
      const savedKB = Math.max(0, (Number(stats.beforeBytes || 0) - Number(stats.afterBytes || 0)) / 1024);
      console.log(
        `Upload optimization done: scanned=${stats.scanned}, optimized=${stats.optimized}, saved=${savedKB.toFixed(1)}KB`
      );
    }
  } catch (error) {
    console.warn("Upload optimization skipped due to error:", error?.message || error);
  }

  try {
    const restored = await restoreMissingUploadsFromBundled();
    if (restored?.skipped) {
      console.log(`Bundled upload restore skipped (${restored.reason}).`);
    } else {
      console.log(`Bundled upload restore done: checked=${restored.checked}, restored=${restored.restored}`);
    }
  } catch (error) {
    console.warn("Bundled upload restore skipped due to error:", error?.message || error);
  }

  try {
    const repaired = await repairMissingImagePaths();
    if (repaired?.skipped) {
      console.log(`Image-path repair skipped (${repaired.reason}).`);
    } else {
      console.log(
        `Image-path repair done: categories=${repaired.categoriesUpdated}, products=${repaired.productsUpdated}, galleries=${repaired.galleriesUpdated}, slides=${repaired.slidersUpdated}`
      );
    }
  } catch (error) {
    console.warn("Image-path repair skipped due to error:", error?.message || error);
  }

  try {
    const db = await getDbForSessions();
    const row = await db.get("SELECT value FROM app_settings WHERE key = 'admin_sessions_valid_after'");
    setAdminSessionsValidAfter(Number(row?.value || 0));
  } catch (error) {
    console.warn("Admin session check skipped:", error?.message || error);
  }

  startDailyBackupScheduler({ keepDays: 30 });

  // Discounts with an end date are removed the day after their last day (checked at start and every 10 minutes).
  const expireDiscounts = async () => {
    try {
      const changed = await discountRepository.expire();
      if (changed) {
        invalidateCacheByPrefix(["/api/products", "/api/categories", "/api/promotions"]);
        console.log(`Discounts expired: ${changed} products back to full price.`);
      }
    } catch (error) {
      console.warn("Discount expiry check failed:", error?.message || error);
    }
  };
  await expireDiscounts();
  setInterval(expireDiscounts, 10 * 60 * 1000).unref();

  // Privacy policy: anonymous statistics are kept for 25 months, then deleted (checked daily)
  const pruneAnalytics = async () => {
    try {
      const db = await getDbForSessions();
      const a1 = await db.run("DELETE FROM shop_events WHERE created_at < datetime('now', '-25 months')");
      const a2 = await db.run("DELETE FROM site_analytics_events WHERE created_at < datetime('now', '-25 months')");
      const n = Number(a1?.changes || 0) + Number(a2?.changes || 0);
      // expired customer sign-ins and used/expired password links
      await db.run("DELETE FROM account_sessions WHERE expires_at <= datetime('now')");
      await db.run("DELETE FROM account_password_resets WHERE used_at IS NOT NULL OR expires_at <= datetime('now', '-7 days')");
      if (n) console.log(`Analytics retention: removed ${n} events older than 25 months.`);
    } catch (error) {
      console.warn(`Analytics retention skipped: ${error.message}`);
    }
  };
  await pruneAnalytics();
  setInterval(pruneAnalytics, 24 * 60 * 60 * 1000).unref();

  app.listen(env.port, () => {
    const resolvedDbPath = getResolvedDbPath();
    const configuredDbPath = resolveAppPath(env.dbPath);
    const fallbackActive = resolvedDbPath !== configuredDbPath;
    console.log(`Backend running on http://localhost:${env.port}`);
    console.log(`Storage: DB=${resolvedDbPath} | uploads=${getResolvedUploadsPath()}`);
    if (fallbackActive) {
      console.warn(`Storage fallback active. Configured DB path=${configuredDbPath} but using ${resolvedDbPath}`);
    } else {
      console.log("Storage mount check: using configured DB path.");
    }
    console.log("Daily full backup scheduler active (DB + uploads every 24h, with automatic retention pruning).");
  });
}

start().catch((error) => {
  console.error("Failed to start backend:", error);
  process.exit(1);
});
