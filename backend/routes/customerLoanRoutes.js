// backend/routes/customerLoanRoutes.js
import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getMyLoans,
  getLoanPayments,
} from "../controllers/customerLoansController.js";

const router = express.Router();

router.use(requireAuth);

router.get("/loans", getMyLoans);
router.get("/loans/:loanId/payments", getLoanPayments);

export default router;
