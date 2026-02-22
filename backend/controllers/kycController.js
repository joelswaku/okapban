// backend/controllers/kycController.js
import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

/**
 * POST /api/kyc/documents
 * Customer uploads own identity document
 */
export async function uploadIdentityDocument(req, res) {
  const customerId = req.user.customerId;
  if (!customerId) {
    return res
      .status(400)
      .json({ message: "No customerId linked to this user" });
  }

  const {
    documentType,
    documentNumber,
    issueDate,
    expiryDate,
    frontImageUrl,
    backImageUrl,
  } = req.body;

  if (!documentType || !frontImageUrl) {
    return res
      .status(400)
      .json({ message: "documentType and frontImageUrl are required" });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO IdentityDocuments
        (customerId, documentType, countryCode, documentNumber,
         issueDate, expiryDate, frontImageUrl, backImageUrl, status)
       VALUES (?, ?, 'CD', ?, ?, ?, ?, ?, 'pending')`,
      [
        customerId,
        documentType,
        documentNumber || null,
        issueDate || null,
        expiryDate || null,
        frontImageUrl,
        backImageUrl || null,
      ]
    );

    const docId = result.insertId;

    const [rows] = await pool.query(
      "SELECT * FROM IdentityDocuments WHERE id = ?",
      [docId]
    );

    return res.status(201).json({
      message: "Identity document uploaded, pending verification",
      document: rows[0],
    });
  } catch (err) {
    console.error("uploadIdentityDocument error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * GET /api/kyc/documents
 * Customer reads own docs
 */
export async function getMyDocuments(req, res) {
  const customerId = req.user.customerId;
  if (!customerId) {
    return res
      .status(400)
      .json({ message: "No customerId linked to this user" });
  }

  try {
    const [rows] = await pool.query(
      `SELECT id, documentType, countryCode, documentNumber,
              issueDate, expiryDate, frontImageUrl, backImageUrl,
              status, rejectionReason, createdAt, updatedAt
       FROM IdentityDocuments
       WHERE customerId = ?
       ORDER BY createdAt DESC`,
      [customerId]
    );

    return res.json({ documents: rows });
  } catch (err) {
    console.error("getMyDocuments error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * GET /api/admin/kyc/documents/pending
 */
// export async function listPendingDocuments(req, res) {
//   try {
//     const [rows] = await pool.query(
//       `
//       SELECT
//         d.id,
//         d.customerId,
//         d.documentType,
//         d.countryCode,
//         d.documentNumber,
//         d.frontImageUrl,
//         d.backImageUrl,
//         d.status,
//         d.createdAt,

//         c.customerNumber,
//         p.firstName,
//         p.lastName,
//         p.email,
//         p.phone
//       FROM IdentityDocuments d
//       JOIN Customers c ON c.id = d.customerId
//       JOIN People p    ON p.id = c.personId
//       WHERE d.status = 'pending'
//       ORDER BY d.createdAt ASC
//       `
//     );

//     return res.json({ documents: rows });
//   } catch (err) {
//     console.error("listPendingDocuments error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }
/**
 * GET /api/admin/kyc/documents/pending
 * (path still has "pending" for compatibility, BUT we allow filters)
 *
 * Optional query:
 *   status   = pending | verified | rejected | all   (default: pending)
 *   search   = text (customer name/email/number)
 *   dateFrom = '2025-12-01'
 *   dateTo   = '2025-12-31'
 */
export async function listPendingDocuments(req, res) {
  try {
    const rawStatus = (req.query.status || "pending").trim().toLowerCase();
    const search = (req.query.search || "").trim();
    const dateFrom = (req.query.dateFrom || "").trim();
    const dateTo = (req.query.dateTo || "").trim();

    const params = [];
    let where = "WHERE 1=1";

    // Status filter
    if (rawStatus !== "all") {
      where += " AND d.status = ?";
      params.push(rawStatus);
    }

    // Search (customer name/email/customer #)
    if (search) {
      const like = `%${search}%`;
      where += `
        AND (
          p.firstName LIKE ?
          OR p.lastName LIKE ?
          OR p.email LIKE ?
          OR c.customerNumber LIKE ?
        )
      `;
      params.push(like, like, like, like);
    }

    // Date range
    if (dateFrom) {
      where += " AND d.createdAt >= ?";
      params.push(dateFrom);
    }
    if (dateTo) {
      where += " AND d.createdAt <= ?";
      params.push(dateTo);
    }

    const [rows] = await pool.query(
      `
        SELECT
          d.id,
          d.customerId,
          d.documentType,
          d.countryCode,
          d.documentNumber,
          d.frontImageUrl,
          d.backImageUrl,
          d.status,
          d.createdAt,
          d.updatedAt,

          c.customerNumber,
          p.firstName,
          p.lastName,
          p.email,
          p.phone
        FROM IdentityDocuments d
        JOIN Customers c ON c.id = d.customerId
        JOIN People p    ON p.id = c.personId
        ${where}
        ORDER BY d.createdAt ASC
      `,
      params
    );

    return res.json({ documents: rows });
  } catch (err) {
    console.error("listPendingDocuments error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}


/**
 * PATCH /api/admin/kyc/documents/:id/status
 */
export async function updateDocumentStatus(req, res) {
  const { id } = req.params;
  const { status, rejectionReason } = req.body;

  if (!["verified", "rejected"].includes(status)) {
    return res
      .status(400)
      .json({ message: "Status must be 'verified' or 'rejected'" });
  }

  try {
    const [existingRows] = await pool.query(
      "SELECT * FROM IdentityDocuments WHERE id = ?",
      [id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: "Document not found" });
    }

    const [result] = await pool.query(
      `UPDATE IdentityDocuments
       SET status = ?, rejectionReason = ?,
           verifiedByEmployeeId = ?
       WHERE id = ?`,
      [
        status,
        status === "rejected" ? rejectionReason || null : null,
        req.user.employeeId || null,
        id,
      ]
    );

    // TRIGGER on IdentityDocuments can update Customers.kycStatus

    return res.json({
      message: `Document status updated to ${status}`,
      affectedRows: result.affectedRows,
    });
  } catch (err) {
    console.error("updateDocumentStatus error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * GET /api/admin/kyc/customers
 */
// export async function listPendingKycCustomers(req, res) {
//   try {
//     const [rows] = await pool.query(
//       `SELECT 
//           c.id          AS customerId,
//           c.customerNumber,
//           c.kycStatus,
//           p.firstName,
//           p.lastName,
//           p.email,
//           p.phone,
//           c.createdAt
//        FROM Customers c
//        JOIN People p ON p.id = c.personId
//        WHERE c.kycStatus IN ('pending','partial_verified','rejected')
//        ORDER BY c.createdAt ASC`
//     );

//     return res.json({ customers: rows });
//   } catch (err) {
//     console.error("listPendingKycCustomers error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }

export async function listPendingKycCustomers(req, res) {
  try {
    const rawStatus = (req.query.status || "").trim().toLowerCase();
    const search = (req.query.search || "").trim();
    const dateFrom = (req.query.dateFrom || "").trim();
    const dateTo = (req.query.dateTo || "").trim();

    const params = [];
    let where = "WHERE 1=1";

    // Status filter
    if (!rawStatus) {
      // default behaviour from before
      where += " AND c.kycStatus IN ('pending','partial_verified','rejected')";
    } else if (rawStatus !== "all") {
      where += " AND c.kycStatus = ?";
      params.push(rawStatus);
    }

    // Search by name / email / customer #
    if (search) {
      const like = `%${search}%`;
      where += `
        AND (
          p.firstName LIKE ?
          OR p.lastName LIKE ?
          OR p.email LIKE ?
          OR p.phone LIKE ?
          OR c.customerNumber LIKE ?
        )
      `;
      params.push(like, like, like, like, like);
    }

    // Date range (createdAt)
    if (dateFrom) {
      where += " AND c.createdAt >= ?";
      params.push(dateFrom);
    }
    if (dateTo) {
      where += " AND c.createdAt <= ?";
      params.push(dateTo);
    }

    const [rows] = await pool.query(
      `
        SELECT 
          c.id          AS customerId,
          c.customerNumber,
          c.kycStatus,
          c.riskRating,
          c.createdAt,
          p.firstName,
          p.lastName,
          p.email,
          p.phone
        FROM Customers c
        JOIN People p ON p.id = c.personId
        ${where}
        ORDER BY c.createdAt ASC
      `,
      params
    );

    return res.json({ customers: rows });
  } catch (err) {
    console.error("listPendingKycCustomers error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * PATCH /api/admin/kyc/customers/:id/status
 */
export async function updateCustomerKycStatus(req, res) {
  const { id } = req.params;
  const { kycStatus } = req.body;

  const allowed = ["pending", "partial_verified", "verified", "rejected"];
  if (!allowed.includes(kycStatus)) {
    return res.status(400).json({
      message: "Invalid kycStatus (pending, partial_verified, verified, rejected)",
    });
  }

  try {
    const [result] = await pool.query(
      "UPDATE Customers SET kycStatus = ? WHERE id = ?",
      [kycStatus, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }

    return res.json({
      message: "Customer KYC status updated",
      kycStatus,
    });
  } catch (err) {
    console.error("updateCustomerKycStatus error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}


// export async function adminUploadIdentityDocument(req, res) {
//   const {
//     customerId,
//     documentType,
//     documentNumber,
//     issueDate,
//     expiryDate,
//     frontImageUrl,
//     backImageUrl,
//   } = req.body;

//   if (!customerId) {
//     return res.status(400).json({ message: "customerId is required" });
//   }

//   if (!documentType || !frontImageUrl) {
//     return res
//       .status(400)
//       .json({ message: "documentType and frontImageUrl are required" });
//   }

//   try {
//     const [result] = await pool.query(
//       `INSERT INTO IdentityDocuments
//          (customerId, documentType, countryCode, documentNumber,
//           issueDate, expiryDate,
//           frontImageUrl, backImageUrl,
//           status, verifiedByEmployeeId)
//        VALUES (?, ?, 'CD', ?, ?, ?, ?, ?, 'pending', NULL)`,
//       [
//         customerId,
//         documentType,
//         documentNumber || null,
//         issueDate || null,
//         expiryDate || null,
//         frontImageUrl,
//         backImageUrl || null,
//       ]
//     );

//     const docId = result.insertId;
//     const [rows] = await pool.query(
//       "SELECT * FROM IdentityDocuments WHERE id = ?",
//       [docId]
//     );

//     return res.status(201).json({
//       message: "Identity document saved for customer (pending verification)",
//       document: rows[0],
//     });
//   } catch (err) {
//     console.error("adminUploadIdentityDocument error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }
































// import { pool } from "../config/db.js";

// /**
//  * POST /api/kyc/documents
//  */
// export async function uploadIdentityDocument(req, res) {
//   const customerId = req.user.customerId;
//   if (!customerId) {
//     return res
//       .status(400)
//       .json({ message: "No customerId linked to this user" });
//   }

//   const {
//     documentType,
//     documentNumber,
//     issueDate,
//     expiryDate,
//     frontImageUrl,
//     backImageUrl,
//   } = req.body;

//   if (!documentType || !frontImageUrl) {
//     return res
//       .status(400)
//       .json({ message: "documentType and frontImageUrl are required" });
//   }

//   try {
//     const [result] = await pool.query(
//       `INSERT INTO IdentityDocuments
//         (customerId, documentType, countryCode, documentNumber,
//          issueDate, expiryDate, frontImageUrl, backImageUrl, status)
//        VALUES (?, ?, 'CD', ?, ?, ?, ?, ?, 'pending')`,
//       [
//         customerId,
//         documentType,
//         documentNumber || null,
//         issueDate || null,
//         expiryDate || null,
//         frontImageUrl,
//         backImageUrl || null,
//       ]
//     );

//     const docId = result.insertId;

//     const [rows] = await pool.query(
//       "SELECT * FROM IdentityDocuments WHERE id = ?",
//       [docId]
//     );

//     return res.status(201).json({
//       message: "Identity document uploaded, pending verification",
//       document: rows[0],
//     });
//   } catch (err) {
//     console.error("uploadIdentityDocument error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }

// /**
//  * GET /api/kyc/documents
//  */
// export async function getMyDocuments(req, res) {
//   const customerId = req.user.customerId;
//   if (!customerId) {
//     return res
//       .status(400)
//       .json({ message: "No customerId linked to this user" });
//   }

//   try {
//     const [rows] = await pool.query(
//       `SELECT id, documentType, countryCode, documentNumber,
//               issueDate, expiryDate, frontImageUrl, backImageUrl,
//               status, rejectionReason, createdAt, updatedAt
//        FROM IdentityDocuments
//        WHERE customerId = ?
//        ORDER BY createdAt DESC`,
//       [customerId]
//     );

//     return res.json({ documents: rows });
//   } catch (err) {
//     console.error("getMyDocuments error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }



// /**
//  * GET /api/admin/kyc/documents/pending
//  */
// export async function listPendingDocuments(req, res) {
//   try {
//     const [rows] = await pool.query(
//       `
//       SELECT
//         d.id,
//         d.customerId,
//         d.documentType,
//         d.countryCode,
//         d.documentNumber,
//         d.frontImageUrl,
//         d.backImageUrl,
//         d.status,
//         d.createdAt,

//         c.customerNumber,
//         p.firstName,
//         p.lastName,
//         p.email,
//         p.phone
//       FROM IdentityDocuments d
//       JOIN Customers c ON c.id = d.customerId
//       JOIN People p    ON p.id = c.personId
//       WHERE d.status = 'pending'
//       ORDER BY d.createdAt ASC
//       `
//     );

//     return res.json({ documents: rows });
//   } catch (err) {
//     console.error("listPendingDocuments error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }

// /**
//  * PATCH /api/admin/kyc/documents/:id/status
//  */
// export async function updateDocumentStatus(req, res) {
//   const { id } = req.params;
//   const { status, rejectionReason } = req.body;

//   if (!["verified", "rejected"].includes(status)) {
//     return res
//       .status(400)
//       .json({ message: "Status must be 'verified' or 'rejected'" });
//   }

//   try {
//     const [existingRows] = await pool.query(
//       "SELECT * FROM IdentityDocuments WHERE id = ?",
//       [id]
//     );
//     if (existingRows.length === 0) {
//       return res.status(404).json({ message: "Document not found" });
//     }

//     const [result] = await pool.query(
//       `UPDATE IdentityDocuments
//        SET status = ?, rejectionReason = ?,
//            verifiedByEmployeeId = ?
//        WHERE id = ?`,
//       [
//         status,
//         status === "rejected" ? rejectionReason || null : null,
//         req.user.employeeId || null,
//         id,
//       ]
//     );

//     // After UPDATE trigger will update Customers.kycStatus

//     return res.json({
//       message: `Document status updated to ${status}`,
//       affectedRows: result.affectedRows,
//     });
//   } catch (err) {
//     console.error("updateDocumentStatus error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }


// // src/controllers/kycController.js


// /**
//  * GET /api/admin/kyc/customers
//  * List customers whose KYC is still not fully verified
//  */
// export async function listPendingKycCustomers(req, res) {
//   try {
//     const [rows] = await pool.query(
//       `SELECT 
//           c.id          AS customerId,
//           c.customerNumber,
//           c.kycStatus,
//           p.firstName,
//           p.lastName,
//           p.email,
//           p.phone,
//           c.createdAt
//        FROM Customers c
//        JOIN People p ON p.id = c.personId
//        WHERE c.kycStatus IN ('pending','partial_verified','rejected')
//        ORDER BY c.createdAt ASC`
//     );

//     return res.json({ customers: rows });
//   } catch (err) {
//     console.error("listPendingKycCustomers error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }

// /**
//  * PATCH /api/admin/kyc/customers/:id/status
//  * (Optional) allow admin to manually override customer-level KYC
//  */
// export async function updateCustomerKycStatus(req, res) {
//   const { id } = req.params;
//   const { kycStatus } = req.body;

//   const allowed = ["pending", "partial_verified", "verified", "rejected"];
//   if (!allowed.includes(kycStatus)) {
//     return res.status(400).json({
//       message: "Invalid kycStatus (pending, partial_verified, verified, rejected)",
//     });
//   }

//   try {
//     const [result] = await pool.query(
//       "UPDATE Customers SET kycStatus = ? WHERE id = ?",
//       [kycStatus, id]
//     );

//     if (result.affectedRows === 0) {
//       return res.status(404).json({ message: "Customer not found" });
//     }

//     return res.json({
//       message: "Customer KYC status updated",
//       kycStatus,
//     });
//   } catch (err) {
//     console.error("updateCustomerKycStatus error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }
// export async function adminUploadIdentityDocument(req, res) {
//   const {
//     customerId,
//     documentType,
//     documentNumber,
//     issueDate,
//     expiryDate,
//     frontImageUrl,
//     backImageUrl,
//   } = req.body;

//   if (!customerId) {
//     return res.status(400).json({ message: "customerId is required" });
//   }

//   if (!documentType || !frontImageUrl) {
//     return res
//       .status(400)
//       .json({ message: "documentType and frontImageUrl are required" });
//   }

//   try {
//     const [result] = await pool.query(
//       `INSERT INTO IdentityDocuments
//          (customerId, documentType, countryCode, documentNumber,
//           issueDate, expiryDate,
//           frontImageUrl, backImageUrl,
//           status, verifiedByEmployeeId)
//        VALUES (?, ?, 'CD', ?, ?, ?, ?, ?, 'pending', NULL)`,
//       [
//         customerId,
//         documentType,
//         documentNumber || null,
//         issueDate || null,
//         expiryDate || null,
//         frontImageUrl,
//         backImageUrl || null,
//       ]
//     );

//     const docId = result.insertId;

//     const [rows] = await pool.query(
//       "SELECT * FROM IdentityDocuments WHERE id = ?",
//       [docId]
//     );

//     return res.status(201).json({
//       message: "Identity document saved for customer (pending verification)",
//       document: rows[0],
//     });
//   } catch (err) {
//     console.error("adminUploadIdentityDocument error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }

// backend/controllers/kycController.js



export async function adminUploadIdentityDocument(req, res) {
  const {
    customerId,
    documentType,
    documentNumber,
    issueDate,
    expiryDate,
    frontImageUrl,
    backImageUrl,
  } = req.body || {};

  if (!customerId) {
    return res.status(400).json({ message: "customerId is required" });
  }

  if (!documentType || !frontImageUrl) {
    return res
      .status(400)
      .json({ message: "documentType and frontImageUrl are required" });
  }

  try {
    // ✅ 1) verify customer exists + get customerNumber/person/email for UI debug
    const [[cust]] = await pool.query(
      `
      SELECT 
        c.id,
        c.customerNumber,
        p.email,
        CONCAT(p.firstName,' ',p.lastName) AS fullName
      FROM customers c
      JOIN People p ON p.id = c.personId
      WHERE c.id = ?
      LIMIT 1
      `,
      [Number(customerId)]
    );

    if (!cust) {
      return res.status(404).json({
        message: `Customer not found for customerId=${customerId}`,
      });
    }

    // ✅ 2) insert document
    const [result] = await pool.query(
      `
      INSERT INTO identityDocuments
        (customerId, documentType, countryCode, documentNumber,
         issueDate, expiryDate,
         frontImageUrl, backImageUrl,
         status, verifiedByEmployeeId,
         createdAt, updatedAt)
      VALUES (?, ?, 'CD', ?, ?, ?, ?, ?, 'pending', NULL, NOW(), NOW())
      `,
      [
        Number(customerId),
        documentType,
        documentNumber || null,
        issueDate || null,
        expiryDate || null,
        frontImageUrl,
        backImageUrl || null,
      ]
    );

    const docId = result.insertId;

    // ✅ 3) fetch inserted row (for response)
    const [[doc]] = await pool.query(
      `SELECT * FROM IdentityDocuments WHERE id = ? LIMIT 1`,
      [docId]
    );

    // ✅ 4) audit log
    try {
      await logAudit({
        req,
        actionType: "kyc.admin_upload_document",
        tableName: "identityDocuments",
        recordId: Number(docId),
        oldValue: null,
        newValue: {
          customerId: Number(customerId),
          customerNumber: cust.customerNumber,
          documentType,
          status: "pending",
        },
      });
    } catch (e) {
      console.warn("audit failed (ignored):", e?.message);
    }

    return res.status(201).json({
      message: "Identity document saved for customer (pending verification)",
      customer: cust,         // ✅ helps frontend confirm correct customer
      document: doc,
    });
  } catch (err) {
    console.error("adminUploadIdentityDocument error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
