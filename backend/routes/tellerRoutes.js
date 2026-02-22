// backend/routes/tellerRoutes.js
import express from "express";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { tellerDeposit, tellerWithdraw } from "../controllers/tellerController.js";

const router = express.Router();

// teller / manager / admin can do cash operations
router.post("/deposit", requireAuth, requireRole("teller", "manager", "admin"), tellerDeposit);
router.post("/withdraw", requireAuth, requireRole("teller", "manager", "admin"), tellerWithdraw);

export default router;
