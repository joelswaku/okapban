import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

/**
 * POST /api/admin/customers/:id/loans
 * teller creates loan => pending
 */
export async function adminCreateLoanForCustomer(req, res) {
  const customerId = Number(req.params.id);
  const {
    accountId = null,
    branchId = null,
    loanType,
    amount,
    interestRate,
    termMonths,
    startDate = null,
    endDate = null,
  } = req.body || {};

  if (!customerId) return res.status(400).json({ message: "Invalid customer id" });
  if (!loanType) return res.status(400).json({ message: "loanType is required" });
  if (amount == null) return res.status(400).json({ message: "amount is required" });
  if (interestRate == null) return res.status(400).json({ message: "interestRate is required" });
  if (!termMonths) return res.status(400).json({ message: "termMonths is required" });

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [ins] = await conn.query(
      `
      INSERT INTO loans
        (customerId, accountId, branchId, loanType, amount, interestRate, termMonths, startDate, endDate, status)
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      `,
      [
        customerId,
        accountId,
        branchId,
        loanType,
        Number(amount),
        Number(interestRate),
        Number(termMonths),
        startDate || null,
        endDate || null,
      ]
    );

    const loanId = ins.insertId;

    const [[loan]] = await conn.query(`SELECT * FROM Loans WHERE id = ?`, [loanId]);

    await conn.commit();

    await logAudit({
      req,
      actionType: "loan.create",
      tableName: "loans",
      recordId: Number(loanId),
      oldValue: null,
      newValue: loan,
    });

    return res.status(201).json({ message: "Loan created (pending)", loan });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("adminCreateLoanForCustomer error:", err);
    return res.status(500).json({ message: "Failed to create loan" });
  } finally {
    if (conn) conn.release();
  }
}

/**
 * PATCH /api/admin/loans/:loanId/approve
 * super approves => approved
 */
export async function adminApproveLoan(req, res) {
  const loanId = Number(req.params.loanId);
  if (!loanId) return res.status(400).json({ message: "Invalid loanId" });

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [[before]] = await conn.query(`SELECT * FROM loans WHERE id = ?`, [loanId]);
    if (!before) {
      await conn.rollback();
      return res.status(404).json({ message: "Loan not found" });
    }

    if (before.status !== "pending") {
      await conn.rollback();
      return res.status(400).json({ message: `Only pending loans can be approved. Current: ${before.status}` });
    }

    await conn.query(
      `UPDATE Loans SET status = 'approved', startDate = COALESCE(startDate, CURDATE()) WHERE id = ?`,
      [loanId]
    );

    const [[after]] = await conn.query(`SELECT * FROM loans WHERE id = ?`, [loanId]);

    await conn.commit();

    await logAudit({
      req,
      actionType: "loan.approve",
      tableName: "loans",
      recordId: Number(loanId),
      oldValue: before,
      newValue: after,
    });

    return res.json({ message: "Loan approved", loan: after });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("adminApproveLoan error:", err);
    return res.status(500).json({ message: "Failed to approve loan" });
  } finally {
    if (conn) conn.release();
  }
}

/**
 * POST /api/admin/loans/:loanId/payments
 * when fully paid => closed (auto)
 */
export async function adminRecordLoanPayment(req, res) {
  const loanId = Number(req.params.loanId);

  const {
    accountId = null,
    amount,
    paymentMethod,
    principalComponent = null,
    interestComponent = null,
    paymentDate = null,
  } = req.body || {};

  if (!loanId) return res.status(400).json({ message: "Invalid loanId" });
  if (amount == null) return res.status(400).json({ message: "amount is required" });

  const allowedMethods = new Set(["internal_transfer", "cash", "card", "external_transfer"]);
  const finalMethod = allowedMethods.has(String(paymentMethod))
    ? String(paymentMethod)
    : "internal_transfer";

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [[loan]] = await conn.query(
      `SELECT id, amount, status FROM loans WHERE id = ? LIMIT 1`,
      [loanId]
    );
    if (!loan) {
      await conn.rollback();
      return res.status(404).json({ message: "Loan not found" });
    }

    // optional guard: don’t accept payments on closed loans
    if (loan.status === "closed") {
      await conn.rollback();
      return res.status(400).json({ message: "Loan already closed" });
    }

    const [ins] = await conn.query(
      `
      INSERT INTO loanPayments
        (loanId, accountId, paymentDate, amount, principalComponent, interestComponent, paymentMethod)
      VALUES
        (?, ?, COALESCE(?, NOW()), ?, ?, ?, ?)
      `,
      [
        loanId,
        accountId || null,
        paymentDate || null,
        Number(amount),
        principalComponent == null ? null : Number(principalComponent),
        interestComponent == null ? null : Number(interestComponent),
        finalMethod,
      ]
    );

    const [[paidRow]] = await conn.query(
      `SELECT COALESCE(SUM(amount),0) AS totalPaid FROM loanPayments WHERE loanId = ?`,
      [loanId]
    );

    const totalPaid = Number(paidRow?.totalPaid || 0);
    const principal = Number(loan.amount || 0);

    // ✅ fully paid => closed
    if (principal > 0 && totalPaid >= principal && loan.status !== "closed") {
      await conn.query(
        `UPDATE loans SET status = 'closed', endDate = COALESCE(endDate, CURDATE()) WHERE id = ?`,
        [loanId]
      );
    }

    const [[afterLoan]] = await conn.query(`SELECT * FROM Loans WHERE id = ?`, [loanId]);

    await conn.commit();

    await logAudit({
      req,
      actionType: "loan.payment",
      tableName: "loanPayments",
      recordId: Number(ins.insertId),
      oldValue: null,
      newValue: { loanId, amount: Number(amount), paymentMethod: finalMethod },
    });

    return res.status(201).json({
      message: "Payment recorded",
      paymentId: ins.insertId,
      totalPaid,
      loan: afterLoan,
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("adminRecordLoanPayment error:", err);
    return res.status(500).json({ message: "Failed to record payment" });
  } finally {
    if (conn) conn.release();
  }
}

export async function adminListLoanPayments(req, res) {
  const loanId = Number(req.params.loanId);
  if (!loanId) return res.status(400).json({ message: "Invalid loanId" });

  try {
    const [rows] = await pool.query(
      `
      SELECT id, loanId, accountId, paymentDate, amount,
             principalComponent, interestComponent, paymentMethod, createdAt
      FROM loanPayments
      WHERE loanId = ?
      ORDER BY paymentDate DESC, id DESC
      `,
      [loanId]
    );
    return res.json({ payments: rows });
  } catch (err) {
    console.error("adminListLoanPayments error:", err);
    return res.status(500).json({ message: "Failed to load payments" });
  }
}
