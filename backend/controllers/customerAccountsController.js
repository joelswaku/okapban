// backend/controllers/customerAccountsController.js
import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

// GET /api/customer/accounts
export async function getMyAccounts(req, res) {
  const { customerId, userId } = req.user;

  try {
    const [rows] = await pool.query(
      `SELECT id, accountNumber, accountType, accountStatus, currency,
              currentBalance, openedAt
       FROM Accounts
       WHERE customerId = ?
       ORDER BY openedAt DESC`,
      [customerId]
    );

    await logAudit({
      req,
      userId,
      actionType: "customer.view_accounts",
      tableName: "Accounts",
      recordId: null,
      oldValue: null,
      newValue: { customerId },
    });

    return res.json({ accounts: rows });
  } catch (err) {
    console.error("getMyAccounts error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// GET /api/customer/accounts/:accountId
export async function getMyAccountById(req, res) {
  const { customerId, userId } = req.user;
  const { accountId } = req.params;

  try {
    const [[account]] = await pool.query(
      `SELECT *
       FROM accounts
       WHERE id = ? AND customerId = ?`,
      [accountId, customerId]
    );

    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    await logAudit({
      req,
      userId,
      actionType: "customer.view_account_detail",
      tableName: "accounts",
      recordId: Number(accountId),
      oldValue: null,
      newValue: { customerId, accountId: Number(accountId) },
    });

    return res.json({ account });
  } catch (err) {
    console.error("getMyAccountById error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
