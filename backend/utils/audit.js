// backend/utils/audit.js
import { pool } from "../config/db.js";

export async function logAudit({
  req,
  userId,
  actionType,
  tableName,
  recordId,
  oldValue,
  newValue,
}) {
  try {
    // be VERY generous with what we accept as the staff id
    const actorId =
      userId ??
      req?.user?.id ??
      req?.user?.userId ??
      req?.user?.staffId ??
      null;

    const ip =
      req?.headers?.["x-forwarded-for"]?.split(",")[0] ||
      req?.socket?.remoteAddress ||
      null;

    const ua = req?.headers?.["user-agent"] || null;

    await pool.query(
      `
        INSERT INTO AuditLogs
          (userId, actionType, tableName, recordId, oldValue, newValue, ipAddress, userAgent)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        actorId,
        actionType,
        tableName || null,
        recordId || null,
        oldValue ? JSON.stringify(oldValue) : null,
        newValue ? JSON.stringify(newValue) : null,
        ip,
        ua,
      ]
    );
  } catch (err) {
    console.error("logAudit error:", err.message);
  }
}


// //
// // backend/utils/auditLogger.js
// import { pool } from "../config/db.js";

// export async function auditLog({
//   userId,
//   customerId,
//   action,
//   entity,
//   entityId = null,
//   ipAddress,
//   userAgent,
// }) {
//   try {
//     await pool.query(
//       `INSERT INTO AuditLog 
//         (userId, customerId, action, entity, entityId, ipAddress, userAgent)
//        VALUES (?, ?, ?, ?, ?, ?, ?)`,
//       [
//         userId || null,
//         customerId || null,
//         action,
//         entity,
//         entityId || null,
//         ipAddress || null,
//         userAgent || null,
//       ]
//     );
//   } catch (err) {
//     console.error("AuditLog insert error:", err);
//   }
// }
