// backend/controllers/customerTransfersController.js
import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

// POST /api/customer/transfers/internal
export async function createInternalTransfer(req, res) {
  const { userId, customerId } = req.user;
  const { fromAccountId, toAccountId, amount, description } = req.body;

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    // ... your checks, balances, insert into Transfers + Transactions ...
    // assume we get transferId at the end

    const [transferResult] = await conn.query(
      `INSERT INTO transfers 
         (fromAccountId, toAccountId, amount, currency, transferType, status,
          reference, description, initiatedByUserId)
       VALUES (?, ?, ?, 'USD', 'internal', 'completed', ?, ?, ?)`,
      [
        fromAccountId,
        toAccountId,
        amount,
        `INT-${Date.now()}`,
        description || null,
        userId,
      ]
    );

    const transferId = transferResult.insertId;

    await conn.commit();

    await logAudit({
      req,
      userId,
      actionType: "customer.create_internal_transfer",
      tableName: "transfers",
      recordId: Number(transferId),
      oldValue: null,
      newValue: {
        fromAccountId,
        toAccountId,
        amount,
        customerId,
      },
    });

    return res.status(201).json({
      message: "Transfer completed",
      transferId,
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("createInternalTransfer error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}

// GET /api/customer/transfers
export async function getMyTransfers(req, res) {
  const { userId, customerId } = req.user;

  try {
    const [rows] = await pool.query(
      `SELECT *
       FROM transfers
       WHERE initiatedByUserId = ?
       ORDER BY createdAt DESC`,
      [userId]
    );

    await logAudit({
      req,
      userId,
      actionType: "customer.view_transfers",
      tableName: "transfers",
      recordId: null,
      oldValue: null,
      newValue: { customerId, count: rows.length },
    });

    return res.json({ transfers: rows });
  } catch (err) {
    console.error("getMyTransfers error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
