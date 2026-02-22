// backend/controllers/customerTransactionsController.js
import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

// GET /api/customer/accounts/:accountId/transactions
export async function getAccountTransactions(req, res) {
  const { customerId, userId } = req.user;
  const { accountId } = req.params;

  try {
    const [[account]] = await pool.query(
      `SELECT id
       FROM accounts
       WHERE id = ? AND customerId = ?`,
      [accountId, customerId]
    );

    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    const [rows] = await pool.query(
      `SELECT *
       FROM transactions
       WHERE accountId = ?
       ORDER BY createdAt DESC`,
      [accountId]
    );

    await logAudit({
      req,
      userId,
      actionType: "customer.view_transactions",
      tableName: "transactions",
      recordId: Number(accountId),
      oldValue: null,
      newValue: {
        accountId: Number(accountId),
        count: rows.length,
      },
    });

    return res.json({ transactions: rows });
  } catch (err) {
    console.error("getAccountTransactions error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
