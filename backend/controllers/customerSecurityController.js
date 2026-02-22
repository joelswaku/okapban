// backend/controllers/customerSecurityController.js
import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

/**
 * GET /api/customer/security/login-events
 * Returns login & security events for the logged-in customer only
 * Supports pagination: ?page=1&limit=20
 */
export async function getMyLoginEvents(req, res) {
  const userId = req.user?.userId || req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  const page = parseInt(req.query.page, 10) || 1;
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const offset = (page - 1) * limit;

  try {
    const [rows] = await pool.query(
      `
      SELECT 
        le.id,
        le.userId,
        u.email AS userEmail,
        le.ipAddress,
        le.userAgent,
        le.isSuccessful,
        le.suspiciousReason,
        le.createdAt
      FROM loginEvents le
      LEFT JOIN Users u ON u.id = le.userId
      WHERE le.userId = ?
      ORDER BY le.createdAt DESC, le.id DESC
      LIMIT ? OFFSET ?
      `,
      [userId, limit, offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM loginEvents
       WHERE userId = ?`,
      [userId]
    );

    await logAudit({
      req,
      userId,
      actionType: "customer.view_security_activity",
      tableName: "loginEvents",
      recordId: null,
      oldValue: null,
      newValue: {
        page,
        limit,
        eventCount: rows.length,
      },
    });

    return res.json({
      events: rows,
      total,
      page,
      limit,
    });
  } catch (err) {
    console.error("getMyLoginEvents error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * GET /api/customer/security/last-activity
 * Last successful login for this user
 */
export async function getMyLastActivity(req, res) {
  const userId = req.user?.userId || req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  try {
    const [rows] = await pool.query(
      `
      SELECT 
        le.id,
        le.userId,
        u.email AS userEmail,
        le.ipAddress,
        le.userAgent,
        le.isSuccessful,
        le.suspiciousReason,
        le.createdAt
      FROM loginEvents le
      LEFT JOIN Users u ON u.id = le.userId
      WHERE le.userId = ?
        AND le.isSuccessful = 1
      ORDER BY le.createdAt DESC, le.id DESC
      LIMIT 1
      `,
      [userId]
    );

    const lastEvent = rows[0] || null;

    await logAudit({
      req,
      userId,
      actionType: "customer.view_last_activity",
      tableName: "loginEvents",
      recordId: lastEvent?.id || null,
      oldValue: null,
      newValue: {
        viewedAt: new Date().toISOString(),
      },
    });

    return res.json({ lastEvent });
  } catch (err) {
    console.error("getMyLastActivity error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}















// // backend/controllers/customerSecurityController.js
// import { pool } from "../config/db.js";
// import { logAudit } from "../utils/audit.js";

// /**
//  * GET /api/customer/security/login-events
//  * Returns login & security events for the logged-in customer only
//  * Supports pagination: ?page=1&limit=20
//  */
// export async function getMyLoginEvents(req, res) {
//   const { userId } = req.user || {};
//   if (!userId) {
//     return res.status(401).json({ message: "Not authenticated" });
//   }

//   const page = parseInt(req.query.page, 10) || 1;
//   const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
//   const offset = (page - 1) * limit;

//   try {
//     // 👇 Same shape as admin security page: id, userEmail, ipAddress, userAgent, isSuccessful, suspiciousReason, createdAt
//     const [rows] = await pool.query(
//       `SELECT 
//          id,
//          userId,
//          userEmail,
//          ipAddress,
//          userAgent,
//          isSuccessful,
//          suspiciousReason,
//          createdAt
//        FROM LoginEvents
//        WHERE userId = ?
//        ORDER BY createdAt DESC
//        LIMIT ? OFFSET ?`,
//       [userId, limit, offset]
//     );

//     const [[{ total }]] = await pool.query(
//       `SELECT COUNT(*) AS total
//        FROM LoginEvents
//        WHERE userId = ?`,
//       [userId]
//     );

//     // 🔐 Audit that user viewed their own security activity
//     await logAudit({
//       req,
//       userId,
//       actionType: "customer.view_security_activity",
//       tableName: "LoginEvents",
//       recordId: null,
//       oldValue: null,
//       newValue: {
//         page,
//         limit,
//         eventCount: rows.length,
//       },
//     });

//     return res.json({
//       events: rows,
//       total,
//       page,
//       limit,
//     });
//   } catch (err) {
//     console.error("getMyLoginEvents error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// }
// export async function getMyLastActivity(req, res) {
//     const { userId } = req.user || {};
//     if (!userId) {
//       return res.status(401).json({ message: "Not authenticated" });
//     }
  
//     try {
//       const [rows] = await pool.query(
//         `
//         SELECT 
//           id,
//           userId,
//           userEmail,
//           ipAddress,
//           userAgent,
//           isSuccessful,
//           suspiciousReason,
//           createdAt
//         FROM LoginEvents
//         WHERE userId = ?
//           AND isSuccessful = 1
//         ORDER BY createdAt DESC
//         LIMIT 1
//       `,
//         [userId]
//       );
  
//       const lastEvent = rows[0] || null;
  
//       await logAudit({
//         req,
//         userId,
//         actionType: "customer.view_last_activity",
//         tableName: "LoginEvents",
//         recordId: lastEvent?.id || null,
//         oldValue: null,
//         newValue: {
//           viewedAt: new Date().toISOString(),
//         },
//       });
  
//       return res.json({
//         lastEvent,
//       });
//     } catch (err) {
//       console.error("getMyLastActivity error:", err);
//       return res.status(500).json({ message: "Internal server error" });
//     }
//   }