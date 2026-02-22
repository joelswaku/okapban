// backend/controllers/customerBeneficiariesController.js
import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

// POST /api/customer/beneficiaries
export async function createBeneficiary(req, res) {
  const { customerId, userId } = req.user;
  const { name, bankName, accountNumber, accountType } = req.body;

  if (!name || !accountNumber) {
    return res.status(400).json({ message: "Name and accountNumber required" });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO beneficiaries
         (customerId, name, bankName, accountNumber, accountType)
       VALUES (?, ?, ?, ?, ?)`,
      [customerId, name, bankName || null, accountNumber, accountType || "internal"]
    );

    const beneficiaryId = result.insertId;

    await logAudit({
      req,
      userId,
      actionType: "customer.create_beneficiary",
      tableName: "beneficiaries",
      recordId: Number(beneficiaryId),
      oldValue: null,
      newValue: {
        customerId,
        name,
        bankName,
        accountNumber,
        accountType,
      },
    });

    return res.status(201).json({
      message: "Beneficiary created",
      beneficiaryId,
    });
  } catch (err) {
    console.error("createBeneficiary error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// GET /api/customer/beneficiaries
// return all beneficiaries for the logged-in customer
export async function getMyBeneficiaries(req, res) {
  const { customerId, userId } = req.user;

  if (!customerId) {
    return res
      .status(400)
      .json({ message: "Customer context missing on this user" });
  }

  try {
    const [rows] = await pool.query(
      `
      SELECT 
        id,
        name,
        bankName,
        accountNumber,
        accountType,
        createdAt
      FROM beneficiaries
      WHERE customerId = ?
      ORDER BY createdAt DESC, id DESC
    `,
      [customerId]
    );

    // optional audit "read" – light touch
    await logAudit({
      req,
      userId,
      actionType: "customer.list_beneficiaries",
      tableName: "beneficiaries",
      recordId: null,
      oldValue: null,
      newValue: {
        count: rows.length,
      },
    });

    return res.json({
      message: "Beneficiaries loaded",
      beneficiaries: rows,
    });
  } catch (err) {
    console.error("getMyBeneficiaries error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// DELETE /api/customer/beneficiaries/:beneficiaryId
export async function deleteBeneficiary(req, res) {
  const { customerId, userId } = req.user;
  const { beneficiaryId } = req.params;

  try {
    const [[existing]] = await pool.query(
      `SELECT * FROM beneficiaries WHERE id = ? AND customerId = ?`,
      [beneficiaryId, customerId]
    );

    if (!existing) {
      return res.status(404).json({ message: "Beneficiary not found" });
    }

    await pool.query(
      `DELETE FROM beneficiaries WHERE id = ? AND customerId = ?`,
      [beneficiaryId, customerId]
    );

    await logAudit({
      req,
      userId,
      actionType: "customer.delete_beneficiary",
      tableName: "beneficiaries",
      recordId: Number(beneficiaryId),
      oldValue: existing,
      newValue: null,
    });

    return res.json({ message: "Beneficiary deleted" });
  } catch (err) {
    console.error("deleteBeneficiary error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
