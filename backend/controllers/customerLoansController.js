// backend/controllers/customerLoansController.js
import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

// GET /api/customer/loans
export async function getMyLoans(req, res) {
  const { customerId, userId } = req.user;

  try {
    const [rows] = await pool.query(
      `SELECT *
       FROM loans
       WHERE customerId = ?
       ORDER BY createdAt DESC`,
      [customerId]
    );

    await logAudit({
      req,
      userId,
      actionType: "customer.view_loans",
      tableName: "loans",
      recordId: null,
      oldValue: null,
      newValue: { customerId, count: rows.length },
    });

    return res.json({ loans: rows });
  } catch (err) {
    console.error("getMyLoans error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// GET /api/customer/loans/:loanId/payments
export async function getLoanPayments(req, res) {
  const { customerId, userId } = req.user;
  const { loanId } = req.params;

  try {
    const [[loan]] = await pool.query(
      `SELECT id FROM loans WHERE id = ? AND customerId = ?`,
      [loanId, customerId]
    );
    if (!loan) {
      return res.status(404).json({ message: "Loan not found" });
    }

    const [payments] = await pool.query(
      `SELECT *
       FROM loanPayments
       WHERE loanId = ?
       ORDER BY paymentDate DESC`,
      [loanId]
    );

    await logAudit({
      req,
      userId,
      actionType: "customer.view_loan_payments",
      tableName: "loanPayments",
      recordId: Number(loanId),
      oldValue: null,
      newValue: { loanId: Number(loanId), count: payments.length },
    });

    return res.json({ payments });
  } catch (err) {
    console.error("getLoanPayments error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
