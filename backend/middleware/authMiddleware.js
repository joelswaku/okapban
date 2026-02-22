// backend/middleware/authMiddleware.js
import dotenv from "dotenv";
import { pool } from "../config/db.js";
import { verifyJwt } from "../config/jwtToken.js";

dotenv.config();

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.okapi_token;
    if (!token) return res.status(401).json({ message: "Not authenticated" });

    let decoded;
    try {
      decoded = verifyJwt(token);
    } catch (err) {
      console.error("Auth error:", err.message);
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    const userId = decoded.userId;
    if (!userId) return res.status(401).json({ message: "Invalid token payload" });

    const [[row]] = await pool.query(
      `
      SELECT 
        id, email, role,
        employee_role AS employeeRole,
        isActive, is_active,
        sessionVersion,
        lockedUntil
      FROM Users
      WHERE id = ?
      `,
      [userId]
    );

    if (!row) return res.status(401).json({ message: "User not found" });

    const active = row.isActive ?? row.is_active ?? 1;
    if (!active) return res.status(403).json({ message: "User is disabled" });

    // optional: lockedUntil enforcement (if you use it)
    if (row.lockedUntil && new Date(row.lockedUntil).getTime() > Date.now()) {
      return res.status(403).json({ message: "Account is locked" });
    }

    // session version check
    if (
      typeof decoded.sessionVersion === "number" &&
      decoded.sessionVersion !== row.sessionVersion
    ) {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    req.user = {
      id: row.id,
      userId: row.id,
      email: row.email || null,
      role: row.role, // customer | employee | admin | superadmin
      employeeRole: row.employeeRole || null, // teller | manager | support | admin | superadmin
      customerId: decoded.customerId || null,
      employeeId: decoded.employeeId || null,
    };

    next();
  } catch (err) {
    console.error("requireAuth error:", err.message);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

/**
 * requireRole supports BOTH:
 * - system roles: customer | employee | admin | superadmin
 * - staff roles: teller | manager | support | admin | superadmin  (from employeeRole)
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const userRole = req.user?.role; // system role
    const employeeRole = req.user?.employeeRole; // staff role

    if (!userRole) return res.status(401).json({ message: "Not authenticated" });

    // Normalize
    const allowed = new Set(allowedRoles.map((r) => String(r).toLowerCase()));

    // If admin is allowed, superadmin is also allowed
    if (allowed.has("admin")) allowed.add("superadmin");

    // ✅ Case 1: system role is allowed
    if (allowed.has(String(userRole).toLowerCase())) return next();

    // ✅ Case 2: employee staff role is allowed (teller/manager/support/admin/superadmin)
    if (employeeRole && allowed.has(String(employeeRole).toLowerCase())) return next();

    return res.status(403).json({ message: "Forbidden" });
  };
}


// // backend/middleware/authMiddleware.js
// import jwt from "jsonwebtoken";
// import dotenv from "dotenv";
// import { pool } from "../config/db.js";
// import { verifyJwt } from "../config/jwtToken.js";  // 👈 use same secret

// dotenv.config();


//  // const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key-change-me";

// export function signJwt(payload, options = {}) {
//   return jwt.sign(payload, JWT_SECRET, {
//     expiresIn: "7d",
//     ...options,
//   });
// }


// export async function requireAuth(req, res, next) {
//   try {
//     const token = req.cookies?.okapi_token;
//     if (!token) {
//       return res.status(401).json({ message: "Not authenticated" });
//     }

//     let decoded;
//     try {
//       decoded = verifyJwt(token);       // 👈 same secret as signJwt
//     } catch (err) {
//       console.error("Auth error:", err.message);
//       return res.status(401).json({ message: "Invalid or expired token" });
//     }

//     const userId = decoded.userId;
//     if (!userId) {
//       return res.status(401).json({ message: "Invalid token payload" });
//     }

//     const [[row]] = await pool.query(
//       `SELECT id, email, role, isActive, sessionVersion
//        FROM Users
//        WHERE id = ?`,
//       [userId]
//     );

//     if (!row) {
//       return res.status(401).json({ message: "User not found" });
//     }
//     if (!row.isActive) {
//       return res.status(403).json({ message: "User is disabled" });
//     }

//     // session version
//     if (
//       typeof decoded.sessionVersion === "number" &&
//       decoded.sessionVersion !== row.sessionVersion
//     ) {
//       return res
//         .status(401)
//         .json({ message: "Session expired. Please log in again." });
//     }

//     req.user = {
//       id: row.id,
//       userId: row.id,
//       email: row.email || null,
//       customerId: decoded.customerId || null,
//       employeeId: decoded.employeeId || null,
//       role: row.role,
//     };

//     next();
//   } catch (err) {
//     console.error("Auth error:", err.message);
//     return res.status(401).json({ message: "Invalid or expired token" });
//   }
// }

// /**
//  * Generic role middleware
//  */
// export function requireRole(...allowedRoles) {
//   return (req, res, next) => {
//     const userRole = req.user?.role;

//     if (!userRole) {
//       return res.status(401).json({ message: "Not authenticated" });
//     }

//     const effectiveAllowed = new Set(allowedRoles);

//     // if "admin" is allowed, also allow "superadmin"
//     if (allowedRoles.includes("admin")) {
//       effectiveAllowed.add("superadmin");
//     }

//     if (!effectiveAllowed.has(userRole)) {
//       return res.status(403).json({ message: "Forbidden" });
//     }

//     next();
//   };
// }












