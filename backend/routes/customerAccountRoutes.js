

// backend/routes/customerAccountRoutes.js
import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getMyAccounts,
  getMyAccountById,
} from "../controllers/customerAccountsController.js";
import { getAccountTransactions } from "../controllers/customerTransactionsController.js";

const router = express.Router();

// all routes below require logged-in customer
router.use(requireAuth);

// List all customer's accounts
router.get("/accounts", getMyAccounts);

// Single account details
router.get("/accounts/:accountId", getMyAccountById);

// Account transactions
router.get("/accounts/:accountId/transactions", getAccountTransactions);

export default router;
