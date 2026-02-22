import express from "express";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { customerDeposit, customerWithdraw } from "../controllers/customerCashController.js";

const router = express.Router();

router.post("/deposit", requireAuth, requireRole("customer"), customerDeposit);
router.post("/withdraw", requireAuth, requireRole("customer"), customerWithdraw);

export default router;
