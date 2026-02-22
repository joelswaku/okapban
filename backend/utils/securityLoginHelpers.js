// backend/utils/securityLoginHelpers.js
import { pool } from "../config/db.js";

/**
 * Decide if a login is suspicious and why.
 * Rules:
 *  - If 3+ failed attempts from this IP in last 10 minutes → suspicious
 *  - If successful login and IP or UA ≠ last successful login → suspicious
 */
export async function detectSuspiciousLogin({ userId, email, ip, ua, isSuccessful }) {
  let reasons = [];

  try {
    // 1) Too many failed attempts from this IP (any user) in last 10 min
    const [failedRows] = await pool.query(
      `
      SELECT COUNT(*) AS failCount
      FROM LoginEvents
      WHERE ipAddress = ?
        AND isSuccessful = 0
        AND createdAt >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
    `,
      [ip || null]
    );

    const failCount = failedRows?.[0]?.failCount || 0;
    if (failCount >= 3) {
      reasons.push("Multiple failed attempts from this IP in the last 10 minutes");
    }

    // 2) For *successful* login: check new device/IP vs last successful login of this user
    if (isSuccessful && userId) {
      const [lastSuccessRows] = await pool.query(
        `
        SELECT ipAddress, userAgent
        FROM LoginEvents
        WHERE userId = ?
          AND isSuccessful = 1
        ORDER BY createdAt DESC
        LIMIT 1
      `,
        [userId]
      );

      const last = lastSuccessRows?.[0];
      if (last) {
        const ipChanged = last.ipAddress && ip && last.ipAddress !== ip;
        const uaChanged = last.userAgent && ua && last.userAgent !== ua;

        if (ipChanged || uaChanged) {
          reasons.push("New device or IP compared to your last login");
        }
      }
    }
  } catch (err) {
    console.error("detectSuspiciousLogin error:", err);
    // we don't block login if detection fails
  }

  if (!reasons.length) return null;
  return reasons.join("; ");
}
