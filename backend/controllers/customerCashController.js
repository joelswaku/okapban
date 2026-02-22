import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

async function findAccountForUpdate(conn, accountNumber) {
  const [rows] = await conn.query(
    `
    SELECT id, accountNumber, accountStatus, currency, currentBalance, customerId
    FROM Accounts
    WHERE accountNumber = ?
    FOR UPDATE
    `,
    [accountNumber]
  );
  return rows[0] || null;
}

/**
 * POST /api/customer/cash/deposit
 * body: { accountNumber, amount, description? }
 */
export async function customerDeposit(req, res) {
  const { accountNumber, amount, description } = req.body || {};
  const createdByUserId = req.user?.id || null;
  const customerId = req.user?.customerId;

  if (!customerId) return res.status(401).json({ message: "No customerId in token" });
  if (!accountNumber || Number(amount) <= 0) {
    return res.status(400).json({ message: "accountNumber and a valid amount are required" });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const acc = await findAccountForUpdate(conn, accountNumber);
    if (!acc) {
      await conn.rollback();
      return res.status(404).json({ message: "Account not found" });
    }

    // ✅ customer can only deposit to own account
    if (Number(acc.customerId) !== Number(customerId)) {
      await conn.rollback();
      return res.status(403).json({ message: "Forbidden: not your account" });
    }

    if (acc.accountStatus !== "active") {
      await conn.rollback();
      return res.status(400).json({ message: `Account is ${acc.accountStatus}` });
    }

    const beforeAccount = {
      accountId: acc.id,
      accountNumber: acc.accountNumber,
      customerId: acc.customerId,
      currency: acc.currency,
      currentBalance: Number(acc.currentBalance || 0),
    };

    const amt = Number(amount || 0);
    const newBalance = beforeAccount.currentBalance + amt;

    // 1) update balance
    await conn.query(`UPDATE accounts SET currentBalance = ? WHERE id = ?`, [
      newBalance,
      acc.id,
    ]);

    // 2) insert transaction
    const reference = `CUST-CASH-IN-${Date.now()}`;
    const txPayload = {
      accountId: acc.id,
      transactionType: "credit",
      amount: amt,
      currency: acc.currency || "USD",
      balanceAfter: newBalance,
      description: description || "Customer cash deposit",
      reference,
      createdByUserId,
    };

    const [txRes] = await conn.query(
      `
      INSERT INTO transactions
        (accountId, transactionType, amount, currency, balanceAfter, description, reference, createdByUserId)
      VALUES
        (?, 'credit', ?, ?, ?, ?, ?, ?)
      `,
      [
        txPayload.accountId,
        txPayload.amount,
        txPayload.currency,
        txPayload.balanceAfter,
        txPayload.description,
        txPayload.reference,
        txPayload.createdByUserId,
      ]
    );

    const transactionId = txRes.insertId;

    await conn.commit();

    // ✅ AUDIT: Accounts balance change
    await logAudit({
      req,
      actionType: "customer.cash_deposit",
      tableName: "accounts",
      recordId: Number(acc.id),
      oldValue: beforeAccount,
      newValue: { ...beforeAccount, currentBalance: newBalance },
    });

    // ✅ AUDIT: Transaction created
    await logAudit({
      req,
      actionType: "transaction.create.customer_cash_deposit",
      tableName: "transactions",
      recordId: Number(transactionId),
      oldValue: null,
      newValue: { id: transactionId, ...txPayload },
    });

    return res.json({
      message: "Deposit successful",
      accountId: acc.id,
      accountNumber: acc.accountNumber,
      transactionId,
      balanceAfter: newBalance,
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("customerDeposit error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}

/**
 * POST /api/customer/cash/withdraw
 * body: { accountNumber, amount, description? }
 */
export async function customerWithdraw(req, res) {
  const { accountNumber, amount, description } = req.body || {};
  const createdByUserId = req.user?.id || null;
  const customerId = req.user?.customerId;

  if (!customerId) return res.status(401).json({ message: "No customerId in token" });
  if (!accountNumber || Number(amount) <= 0) {
    return res.status(400).json({ message: "accountNumber and a valid amount are required" });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const acc = await findAccountForUpdate(conn, accountNumber);
    if (!acc) {
      await conn.rollback();
      return res.status(404).json({ message: "Account not found" });
    }

    // ✅ customer can only withdraw from own account
    if (Number(acc.customerId) !== Number(customerId)) {
      await conn.rollback();
      return res.status(403).json({ message: "Forbidden: not your account" });
    }

    if (acc.accountStatus !== "active") {
      await conn.rollback();
      return res.status(400).json({ message: `Account is ${acc.accountStatus}` });
    }

    const beforeBalance = Number(acc.currentBalance || 0);
    const amt = Number(amount || 0);

    if (beforeBalance < amt) {
      await conn.rollback();
      return res.status(400).json({ message: "Insufficient funds" });
    }

    const beforeAccount = {
      accountId: acc.id,
      accountNumber: acc.accountNumber,
      customerId: acc.customerId,
      currency: acc.currency,
      currentBalance: beforeBalance,
    };

    const newBalance = beforeBalance - amt;

    // 1) update balance
    await conn.query(`UPDATE accounts SET currentBalance = ? WHERE id = ?`, [
      newBalance,
      acc.id,
    ]);

    // 2) insert transaction
    const reference = `CUST-CASH-OUT-${Date.now()}`;
    const txPayload = {
      accountId: acc.id,
      transactionType: "debit",
      amount: amt,
      currency: acc.currency || "USD",
      balanceAfter: newBalance,
      description: description || "Customer cash withdrawal",
      reference,
      createdByUserId,
    };

    const [txRes] = await conn.query(
      `
      INSERT INTO transactions
        (accountId, transactionType, amount, currency, balanceAfter, description, reference, createdByUserId)
      VALUES
        (?, 'debit', ?, ?, ?, ?, ?, ?)
      `,
      [
        txPayload.accountId,
        txPayload.amount,
        txPayload.currency,
        txPayload.balanceAfter,
        txPayload.description,
        txPayload.reference,
        txPayload.createdByUserId,
      ]
    );

    const transactionId = txRes.insertId;

    await conn.commit();

    // ✅ AUDIT: Accounts balance change
    await logAudit({
      req,
      actionType: "customer.cash_withdrawal",
      tableName: "accounts",
      recordId: Number(acc.id),
      oldValue: beforeAccount,
      newValue: { ...beforeAccount, currentBalance: newBalance },
    });

    // ✅ AUDIT: Transaction created
    await logAudit({
      req,
      actionType: "transaction.create.customer_cash_withdrawal",
      tableName: "transactions",
      recordId: Number(transactionId),
      oldValue: null,
      newValue: { id: transactionId, ...txPayload },
    });

    return res.json({
      message: "Withdrawal successful",
      accountId: acc.id,
      accountNumber: acc.accountNumber,
      transactionId,
      balanceAfter: newBalance,
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("customerWithdraw error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}
