// backend/controllers/tellerController.js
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
 * POST /api/admin/teller/deposit
 * body: { accountNumber, amount, description? }
 */
export async function tellerDeposit(req, res) {
  const { accountNumber, amount, description } = req.body || {};
  const createdByUserId = req.user?.id || null;

  if (!accountNumber || Number(amount) <= 0) {
    return res
      .status(400)
      .json({ message: "accountNumber and a valid amount are required" });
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
    const reference = `CASH-IN-${Date.now()}`;
    const txPayload = {
      accountId: acc.id,
      transactionType: "credit",
      amount: amt,
      currency: acc.currency || "USD",
      balanceAfter: newBalance,
      description: description || "Cash deposit",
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

    // 3) AUDIT #1: Accounts (balance change)
    // AUDIT #2: Transactions (new transaction created)
await logAudit({
  req,
  actionType: "transaction.create.cash_deposit",
  tableName: "Transactions",
  recordId: Number(transactionId),
  oldValue: null,
  newValue: {
    id: transactionId,
    ...txPayload,
  },
});

    // await logAudit({
    //   req,
    //   actionType: "teller.cash_deposit",
    //   tableName: "Accounts",
    //   recordId: Number(acc.id),
    //   oldValue: beforeAccount,
    //   newValue: { ...beforeAccount, currentBalance: newBalance },
    // });

    // 4) AUDIT #2: Transactions (new transaction created)
    await logAudit({
      req,
      actionType: "transaction.create",
      tableName: "transactions",
      recordId: Number(transactionId),
      oldValue: null,
      newValue: {
        id: transactionId,
        ...txPayload,
      },
    });

    await conn.commit();

    return res.json({
      message: "Deposit successful",
      accountId: acc.id,
      accountNumber: acc.accountNumber,
      transactionId,
      balanceAfter: newBalance,
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("tellerDeposit error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}

/**
 * POST /api/admin/teller/withdraw
 * body: { accountNumber, amount, description? }
 */
export async function tellerWithdraw(req, res) {
  const { accountNumber, amount, description } = req.body || {};
  const createdByUserId = req.user?.id || null;

  if (!accountNumber || Number(amount) <= 0) {
    return res
      .status(400)
      .json({ message: "accountNumber and a valid amount are required" });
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
    const reference = `CASH-OUT-${Date.now()}`;
    const txPayload = {
      accountId: acc.id,
      transactionType: "debit",
      amount: amt,
      currency: acc.currency || "USD",
      balanceAfter: newBalance,
      description: description || "Cash withdrawal",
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

    // 3) AUDIT #1: Accounts (balance change)
    await logAudit({
      req,
      actionType: "teller.cash_withdrawal",
      tableName: "accounts",
      recordId: Number(acc.id),
      oldValue: beforeAccount,
      newValue: { ...beforeAccount, currentBalance: newBalance },
    });

    // 4) AUDIT #2: Transactions (new transaction created)
    // AUDIT #2: Transactions (new transaction created)
await logAudit({
  req,
  actionType: "transaction.create.cash_withdrawal",
  tableName: "transactions",
  recordId: Number(transactionId),
  oldValue: null,
  newValue: {
    id: transactionId,
    ...txPayload,
  },
});

    // await logAudit({
    //   req,
    //   actionType: "transaction.create",
    //   tableName: "Transactions",
    //   recordId: Number(transactionId),
    //   oldValue: null,
    //   newValue: {
    //     id: transactionId,
    //     ...txPayload,
    //   },
    // });

    await conn.commit();

    return res.json({
      message: "Withdrawal successful",
      accountId: acc.id,
      accountNumber: acc.accountNumber,
      transactionId,
      balanceAfter: newBalance,
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("tellerWithdraw error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}
