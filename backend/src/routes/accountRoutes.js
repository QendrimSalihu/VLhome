import { Router } from "express";
import { accountController } from "../controllers/accountController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { createRateLimiter } from "../middleware/rateLimit.js";
import { requireAdminAuth } from "../middleware/requireAdminAuth.js";
import { noStore, requireSameOrigin } from "../middleware/customerSession.js";

// Customer accounts: /api/account/...
const router = Router();
router.use(noStore, requireSameOrigin);

const limiter = (keyPrefix, windowMinutes, max, hopMax) =>
  createRateLimiter({
    keyPrefix,
    windowMs: windowMinutes * 60 * 1000,
    max,
    hopMax,
    message: "Shume tentativa. Provo perseri pas pak."
  });

// Per network address. Many phones share one address (mobile operators), so these are generous;
// guessing one account's password is stopped by the account lock (5 wrong tries → 15 minutes).
const loginLimit = limiter("account-login", 15, 30, 120);
const registerLimit = limiter("account-register", 60, 20, 60);
const forgotLimit = limiter("account-forgot", 60, 10, 40);
const sensitiveLimit = limiter("account-sensitive", 15, 20, 80);
const resetLimit = limiter("account-reset", 15, 10, 60);
const writeLimit = limiter("account-write", 10, 30, 120);

router.get("/me", asyncHandler(accountController.me));
router.post("/register", registerLimit, asyncHandler(accountController.register));
router.post("/login", loginLimit, asyncHandler(accountController.login));
router.post("/logout", asyncHandler(accountController.logout));
router.patch("/profile", writeLimit, asyncHandler(accountController.updateProfile));
router.post("/password", sensitiveLimit, asyncHandler(accountController.changePassword));
router.get("/orders", asyncHandler(accountController.orders));
router.post("/forgot", forgotLimit, asyncHandler(accountController.forgot));
router.get("/reset", resetLimit, asyncHandler(accountController.resetInfo));
router.post("/reset", resetLimit, asyncHandler(accountController.reset));
router.post("/delete", sensitiveLimit, asyncHandler(accountController.remove));

export default router;

// Admin: registered customers (/api/admin/accounts/...)
export const adminAccountRoutes = Router();
adminAccountRoutes.use(noStore);
adminAccountRoutes.get("/", requireAdminAuth, asyncHandler(accountController.adminList));
adminAccountRoutes.post("/:id/reset-link", requireAdminAuth, asyncHandler(accountController.adminResetLink));
adminAccountRoutes.delete("/:id", requireAdminAuth, asyncHandler(accountController.adminRemove));
