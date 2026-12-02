import { Router } from "express";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { getResolvedUploadsPath } from "../storage/uploadsPath.js";

/*
  GET /media/:width/:file  - resized WebP copy of an upload, for product cards and grids.
  Originals stay untouched in /uploads. Resized copies are made once, on first request, and kept in
  a sibling "media-cache" folder (outside uploads/, so backups and startup upload scans never see them).
  Any problem -> 302 to the original /uploads/<file>, so an image can never go missing because of this.
*/
const ALLOWED_WIDTHS = new Set([360, 720]);
const SAFE_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,180}\.(webp|jpe?g|png)$/i;
const MAX_PARALLEL = 2; // single small instance: keep resizing from starving API requests
const IMMUTABLE = "public, max-age=31536000, immutable";

const router = Router();
const inFlight = new Map();
let running = 0;
const queue = [];

function cacheRoot() {
  return path.resolve(getResolvedUploadsPath(), "..", "media-cache");
}

function findSource(file) {
  for (const dir of [getResolvedUploadsPath(), path.resolve(process.cwd(), "./uploads")]) {
    const candidate = path.join(dir, file);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function withSlot(task) {
  return new Promise((resolve, reject) => {
    const run = async () => {
      running++;
      try { resolve(await task()); } catch (error) { reject(error); } finally {
        running--;
        queue.shift()?.();
      }
    };
    if (running < MAX_PARALLEL) run(); else queue.push(run);
  });
}

async function buildVariant(source, target, width) {
  await fs.promises.mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await sharp(source, { failOn: "none" })
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 78, effort: 4 })
    .toFile(tmp);
  await fs.promises.rename(tmp, target);
}

router.get("/:width/:file", async (req, res) => {
  const width = Number(req.params.width);
  const file = String(req.params.file || "");
  const original = `/uploads/${encodeURIComponent(file)}`;
  if (!ALLOWED_WIDTHS.has(width) || !SAFE_FILE.test(file) || file.includes("..")) {
    return res.status(404).end();
  }
  const source = findSource(file);
  if (!source) return res.status(404).end();

  const target = path.join(cacheRoot(), String(width), file.replace(/\.(webp|jpe?g|png)$/i, ".webp"));
  try {
    const [srcStat, outStat] = await Promise.all([
      fs.promises.stat(source),
      fs.promises.stat(target).catch(() => null)
    ]);
    if (!outStat || outStat.mtimeMs < srcStat.mtimeMs) {
      if (!inFlight.has(target)) {
        inFlight.set(target, withSlot(() => buildVariant(source, target, width)).finally(() => inFlight.delete(target)));
      }
      await inFlight.get(target);
    }
    res.setHeader("Cache-Control", IMMUTABLE);
    res.type("image/webp");
    return res.sendFile(target, (error) => {
      if (error && !res.headersSent) res.redirect(302, original);
    });
  } catch (error) {
    console.warn(`media: falling back to original for ${file}: ${error.message}`);
    return res.redirect(302, original);
  }
});

export default router;
