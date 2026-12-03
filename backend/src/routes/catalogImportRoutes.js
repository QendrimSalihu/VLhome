import { Router } from "express";
import { catalogImportController } from "../controllers/catalogImportController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAdminAuth } from "../middleware/requireAdminAuth.js";

// Admin only: supplier-catalogue import (see repositories/catalogImportRepository.js).
const router = Router();
router.get("/state", requireAdminAuth, asyncHandler(catalogImportController.state));
router.post("/import", requireAdminAuth, asyncHandler(catalogImportController.apply));

export default router;
