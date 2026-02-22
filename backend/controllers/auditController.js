// backend/controllers/auditController.js
import { pool } from "../config/db.js";
import PDFDocument from "pdfkit";

function parseJsonSafe(value) {
  if (!value) return null;
  try {
    if (typeof value === "object") return value;
    return JSON.parse(value);
  } catch {
    return null;
  }
}

/**
 * GLOBAL AUDIT LOG LIST
 * GET /api/admin/audit/logs
 * Only for admin/superadmin
 * Query params: page, limit, userId, tableName, actionType
 */
export async function listAuditLogs(req, res) {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50;
    const offset = (page - 1) * limit;

    const { userId, tableName, actionType } = req.query;

    const where = [];
    const params = [];

    if (userId) {
      where.push("a.userId = ?");
      params.push(Number(userId));
    }
    if (tableName) {
      where.push("a.tableName = ?");
      params.push(tableName);
    }
    if (actionType) {
      where.push("a.actionType = ?");
      params.push(actionType);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await pool.query(
      `
      SELECT
        a.id,
        a.userId,
        u.email AS userEmail,
        a.actionType,
        a.tableName,
        a.recordId,
        a.oldValue,
        a.newValue,
        a.ipAddress,
        a.userAgent,
        a.createdAt
      FROM AuditLogs a
      LEFT JOIN Users u ON u.id = a.userId
      ${whereSql}
      ORDER BY a.createdAt DESC
      LIMIT ? OFFSET ?
    `,
      [...params, limit, offset]
    );

    const [countRows] = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM AuditLogs a
      ${whereSql}
    `,
      params
    );

    const data = rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      userEmail: row.userEmail,
      actionType: row.actionType,
      tableName: row.tableName,
      recordId: row.recordId,
      oldValue: parseJsonSafe(row.oldValue),
      newValue: parseJsonSafe(row.newValue),
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      createdAt: row.createdAt,
    }));

    return res.json({
      data,
      total: countRows[0]?.total || 0,
      page,
      limit,
    });
  } catch (err) {
    console.error("listAuditLogs error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load audit logs" });
  }
}

/**
 * CUSTOMER-FOCUSED AUDIT + DOCUMENT HISTORY
 * GET /api/admin/customers/:id/audit
 * Shows:
 *  - All audit logs related to this customer (customer/accounts/loans)
 *  - All identity documents for this customer
 */
export async function listCustomerAuditLogs(req, res) {
  const customerId = Number(req.params.id);
  if (!customerId) {
    return res.status(400).json({ message: "Invalid customer id" });
  }

  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50;
    const offset = (page - 1) * limit;

    // 1) Audit logs related to this customer
    const [rows] = await pool.query(
      `
      SELECT
        a.id,
        a.userId,
        u.email AS userEmail,
        a.actionType,
        a.tableName,
        a.recordId,
        a.oldValue,
        a.newValue,
        a.ipAddress,
        a.userAgent,
        a.createdAt,
        cust.id AS customerId,
        cust.customerNumber,
        CONCAT(p.firstName, ' ', p.lastName) AS customerName,
        COALESCE(acc.branchId, loan.branchId) AS branchId,
        COALESCE(bAcc.name, bLoan.name)       AS branchName
      FROM AuditLogs a
      LEFT JOIN Users u  ON u.id = a.userId
      LEFT JOIN Accounts acc
        ON (a.tableName = 'Accounts' AND a.recordId = acc.id)
      LEFT JOIN Loans loan
        ON (a.tableName = 'Loans' AND a.recordId = loan.id)
      LEFT JOIN Customers cust
        ON (
          (a.tableName = 'Customers' AND a.recordId = cust.id)
          OR acc.customerId = cust.id
          OR loan.customerId = cust.id
        )
      LEFT JOIN People p   ON p.id = cust.personId
      LEFT JOIN Branches bAcc ON bAcc.id = acc.branchId
      LEFT JOIN Branches bLoan ON bLoan.id = loan.branchId
      WHERE cust.id = ?
      ORDER BY a.createdAt DESC
      LIMIT ? OFFSET ?
    `,
      [customerId, limit, offset]
    );

    const [countRows] = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM AuditLogs a
      LEFT JOIN Accounts acc
        ON (a.tableName = 'Accounts' AND a.recordId = acc.id)
      LEFT JOIN Loans loan
        ON (a.tableName = 'Loans' AND a.recordId = loan.id)
      LEFT JOIN Customers cust
        ON (
          (a.tableName = 'Customers' AND a.recordId = cust.id)
          OR acc.customerId = cust.id
          OR loan.customerId = cust.id
        )
      WHERE cust.id = ?
    `,
      [customerId]
    );

    const logs = rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      userEmail: row.userEmail,
      actionType: row.actionType,
      tableName: row.tableName,
      recordId: row.recordId,
      oldValue: parseJsonSafe(row.oldValue),
      newValue: parseJsonSafe(row.newValue),
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      createdAt: row.createdAt,
      branchId: row.branchId || null,
      branchName: row.branchName || null,
      customerId: row.customerId,
      customerNumber: row.customerNumber,
      customerName: row.customerName,
    }));

    // 2) Identity document history for this customer
    const [docRows] = await pool.query(
      `
      SELECT
        id,
        documentType,
        documentNumber,
        issueDate,
        expiryDate,
        status,
        frontImageUrl,
        backImageUrl,
        createdAt,
        reviewedAt,
        reviewedByUserId
      FROM IdentityDocuments
      WHERE customerId = ?
      ORDER BY createdAt DESC
    `,
      [customerId]
    );

    const documents = docRows.map((row) => ({
      id: row.id,
      documentType: row.documentType,
      documentNumber: row.documentNumber,
      issueDate: row.issueDate,
      expiryDate: row.expiryDate,
      status: row.status,
      frontImageUrl: row.frontImageUrl,
      backImageUrl: row.backImageUrl,
      createdAt: row.createdAt,
      reviewedAt: row.reviewedAt,
      reviewedByUserId: row.reviewedByUserId,
    }));

    return res.json({
      customerId,
      auditLogs: logs,
      documents,
      total: countRows[0]?.total || 0,
      page,
      limit,
    });
  } catch (err) {
    console.error("listCustomerAuditLogs error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load customer audit history" });
  }
}




function pretty(val) {
  if (!val) return "";
  try {
    const obj = typeof val === "string" ? JSON.parse(val) : val;
    return JSON.stringify(obj, null, 2);
  } catch {
    return typeof val === "string" ? val : JSON.stringify(val, null, 2);
  }
}

export async function exportAuditLogsPdf(req, res) {
  try {
    const {
      targetCustomerId,
      actorUserId,
      actionType,
      tableName,
      dateFrom,
      dateTo,
      sort = "desc",
    } = req.query;

    let where = "WHERE 1=1";
    const params = [];

    if (targetCustomerId) {
      where += " AND al.recordId = ?";
      params.push(Number(targetCustomerId));
    }
    if (actorUserId) {
      where += " AND al.userId = ?";
      params.push(Number(actorUserId));
    }
    if (actionType) {
      where += " AND al.actionType LIKE ?";
      params.push(`%${actionType}%`);
    }
    if (tableName) {
      where += " AND al.tableName LIKE ?";
      params.push(`%${tableName}%`);
    }
    if (dateFrom) {
      where += " AND al.createdAt >= ?";
      params.push(dateFrom);
    }
    if (dateTo) {
      where += " AND al.createdAt <= ?";
      params.push(dateTo);
    }

    const orderDir = sort === "asc" ? "ASC" : "DESC";

    const [rows] = await pool.query(
      `
      SELECT
        al.*,
        u.email AS actorEmail,
        -- build name from People using email
        CONCAT(p.firstName, ' ', p.lastName) AS actorName,
        u.role AS actorRole
      FROM AuditLogs al
      LEFT JOIN Users  u ON u.id = al.userId
      LEFT JOIN People p ON p.email = u.email
      ${where}
      ORDER BY al.createdAt ${orderDir}
      `,
      params
    );

    // --- PDF headers ---
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="okapi-audit-logs-${Date.now()}.pdf"`
    );

    const doc = new PDFDocument({ margin: 40, size: "A4" });
    doc.pipe(res);

    // Title
    doc.fontSize(18).text("Okapi Bank – Audit Logs", { align: "center" });
    doc.moveDown();
    doc.fontSize(9).text(`Generated at: ${new Date().toISOString()}`);
    doc.moveDown();

    for (const log of rows) {
      const actorLabel =
        (log.actorName && log.actorName.trim()) ||
        log.actorEmail ||
        (log.userId ? `User #${log.userId}` : "System");

      doc
        .fontSize(10)
        .text(`Date: ${new Date(log.createdAt).toString()}`);
      doc.text(`Employee: ${actorLabel} (ID: ${log.userId || "-"})`);
      doc.text(`Role: ${log.actorRole || "-"}`);
      doc.text(`Action: ${log.actionType}`);
      doc.text(
        `Table: ${log.tableName}${
          log.recordId != null ? ` #${log.recordId}` : ""
        }`
      );
      doc.text(`IP: ${log.ipAddress || "-"}`);
      doc.moveDown(0.5);

      const oldVal = pretty(log.oldValue);
      const newVal = pretty(log.newValue);

      if (oldVal) {
        doc.font("Helvetica-Bold").text("Old:");
        doc.font("Helvetica").text(oldVal);
        doc.moveDown(0.3);
      }

      if (newVal) {
        doc.font("Helvetica-Bold").text("New:");
        doc.font("Helvetica").text(newVal);
      }

      doc.moveDown();

      if (doc.y > 720) {
        doc.addPage();
      }
    }

    doc.end();
  } catch (err) {
    console.error("exportAuditLogsPdf error:", err);
    res.status(500).json({ message: "Failed to export audit logs PDF" });
  }
}

