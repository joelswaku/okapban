
// backend/controllers/superAdminController.js
import { pool } from "../config/db.js";
import { logAudit } from "../utils/audit.js";

const SYSTEM_ROLES = ["customer", "employee", "admin", "superadmin"];
const EMPLOYEE_ROLES = ["teller", "manager", "support", "admin", "superadmin"];

/**
 * DELETE /api/admin/customers/:id
 * Deep delete of a customer + all banking data.
 */
export async function superDeleteCustomer(req, res) {
  const customerId = Number(req.params.id);
  if (!customerId) {
    return res.status(400).json({ message: "Invalid customer id" });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    // Grab customer + person for audit
    const [[cust]] = await conn.query(
      `
      SELECT c.id       AS customerId,
             c.personId AS personId,
             p.email    AS email,
             p.firstName,
             p.lastName
      FROM Customers c
      JOIN People    p ON p.id = c.personId
      WHERE c.id = ?
      `,
      [customerId]
    );

    if (!cust) {
      await conn.rollback();
      return res.status(404).json({ message: "Customer not found" });
    }

    const { personId } = cust;

    // 1) Close accounts (optional but nice)
    await conn.query(
      `UPDATE Accounts SET accountStatus = 'closed' WHERE customerId = ?`,
      [customerId]
    );

    // 2) Delete transfers + transactions for those accounts
    await conn.query(
      `
      DELETE t
      FROM Transfers t
      JOIN Accounts a ON t.fromAccountId = a.id
      WHERE a.customerId = ?
      `,
      [customerId]
    );

    await conn.query(
      `
      DELETE t
      FROM Transfers t
      JOIN Accounts a ON t.toAccountId = a.id
      WHERE a.customerId = ?
      `,
      [customerId]
    );

    await conn.query(
      `
      DELETE t
      FROM Transactions t
      JOIN Accounts a ON t.accountId = a.id
      WHERE a.customerId = ?
      `,
      [customerId]
    );

    // 3) Other child tables
    await conn.query(`DELETE FROM Cards             WHERE customerId = ?`, [
      customerId,
    ]);
    await conn.query(`DELETE FROM Loans             WHERE customerId = ?`, [
      customerId,
    ]);
    await conn.query(`DELETE FROM Beneficiaries     WHERE customerId = ?`, [
      customerId,
    ]);
    await conn.query(`DELETE FROM IdentityDocuments WHERE customerId = ?`, [
      customerId,
    ]);

    // 4) Accounts, Users, Customer
    await conn.query(`DELETE FROM Accounts  WHERE customerId = ?`, [
      customerId,
    ]);
    await conn.query(`DELETE FROM Users     WHERE customerId = ?`, [
      customerId,
    ]);
    await conn.query(`DELETE FROM Customers WHERE id = ?`, [customerId]);

    // 5) Delete People if not also an employee
    await conn.query(
      `
      DELETE FROM People
      WHERE id = ?
        AND NOT EXISTS (
          SELECT 1 FROM Employees e WHERE e.personId = ?
        )
      `,
      [personId, personId]
    );

    await conn.commit();

    // Audit (outside transaction)
    await logAudit({
      req,
      actionType: "superadmin.delete_customer",
      tableName: "Customers",
      recordId: customerId,
      oldValue: cust,
      newValue: null,
    });

    return res.json({
      message: "Customer and all related data deleted",
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("superDeleteCustomer error:", err);
    return res.status(500).json({ message: "Failed to delete customer" });
  } finally {
    if (conn) conn.release();
  }
}

/**
 * PATCH /api/admin/users/:id/block
 * Body: { reason?, lockMinutes? }
 * lockMinutes:
 *   - positive number → lock for that many minutes
 *   - 0 / missing / invalid → permanent lock (far future)
 */
export async function superBlockUser(req, res) {
  const userId = Number(req.params.id);
  const { reason, lockMinutes: rawLock } = req.body || {};

  if (!userId) {
    return res.status(400).json({ message: "Invalid user id" });
  }

  let lockMinutes = Number(rawLock);
  if (!Number.isFinite(lockMinutes) || lockMinutes <= 0) {
    lockMinutes = null; // treat as permanent
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [[before]] = await conn.query(
      `
      SELECT id, email, role,
             isActive, is_active,
             failedLoginAttempts, lockedUntil
      FROM Users
      WHERE id = ?
      `,
      [userId]
    );

    if (!before) {
      await conn.rollback();
      return res.status(404).json({ message: "User not found" });
    }

    if (lockMinutes) {
      // time-limited lock
      await conn.query(
        `
        UPDATE Users
        SET isActive = 0,
            is_active = 0,
            lockedUntil = DATE_ADD(NOW(), INTERVAL ? MINUTE)
        WHERE id = ?
        `,
        [lockMinutes, userId]
      );
    } else {
      // permanent lock (far future date)
      await conn.query(
        `
        UPDATE Users
        SET isActive = 0,
            is_active = 0,
            lockedUntil = '9999-12-31 23:59:59'
        WHERE id = ?
        `,
        [userId]
      );
    }

    const [[after]] = await conn.query(
      `
      SELECT id, email, role,
             isActive, is_active,
             failedLoginAttempts, lockedUntil
      FROM Users
      WHERE id = ?
      `,
      [userId]
    );

    await conn.commit();

    await logAudit({
      req,
      actionType: "superadmin.block_user",
      tableName: "Users",
      recordId: userId,
      oldValue: before,
      newValue: { ...after, reason: reason || null, lockMinutes: rawLock ?? null },
    });

    return res.json({ message: "User blocked", user: after });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("superBlockUser error:", err);
    return res.status(500).json({ message: "Failed to block user" });
  } finally {
    if (conn) conn.release();
  }
}

/**
 * PATCH /api/admin/users/:id/unblock
 */
export async function superUnblockUser(req, res) {
  const userId = Number(req.params.id);
  if (!userId) {
    return res.status(400).json({ message: "Invalid user id" });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [[before]] = await conn.query(
      `
      SELECT id, email, role,
             isActive, is_active,
             failedLoginAttempts, lockedUntil
      FROM Users
      WHERE id = ?
      `,
      [userId]
    );

    if (!before) {
      await conn.rollback();
      return res.status(404).json({ message: "User not found" });
    }

    await conn.query(
      `
      UPDATE Users
      SET isActive = 1,
          is_active = 1,
          failedLoginAttempts = 0,
          lockedUntil = NULL
      WHERE id = ?
      `,
      [userId]
    );

    const [[after]] = await conn.query(
      `
      SELECT id, email, role,
             isActive, is_active,
             failedLoginAttempts, lockedUntil
      FROM Users
      WHERE id = ?
      `,
      [userId]
    );

    await conn.commit();

    await logAudit({
      req,
      actionType: "superadmin.unblock_user",
      tableName: "Users",
      recordId: userId,
      oldValue: before,
      newValue: after,
    });

    return res.json({ message: "User unblocked", user: after });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("superUnblockUser error:", err);
    return res.status(500).json({ message: "Failed to unblock user" });
  } finally {
    if (conn) conn.release();
  }
}

export async function superUpdateEmployeeRole(req, res) {
  const userId = Number(req.params.id);
  const { role, employeeRole } = req.body || {};

  if (!userId) return res.status(400).json({ message: "Invalid user id" });
  if (role === undefined && employeeRole === undefined) {
    return res.status(400).json({ message: "role or employeeRole is required" });
  }

  const roleProvided = role !== undefined && role !== null && String(role).trim() !== "";
  const employeeRoleProvided =
    employeeRole !== undefined && employeeRole !== null && String(employeeRole).trim() !== "";

  // validate if provided
  if (roleProvided && !SYSTEM_ROLES.includes(String(role))) {
    return res.status(400).json({
      message: `Invalid role. Allowed: ${SYSTEM_ROLES.join(", ")}`,
    });
  }
  if (employeeRole !== null && employeeRole !== undefined && String(employeeRole).trim() !== "") {
    if (!EMPLOYEE_ROLES.includes(String(employeeRole))) {
      return res.status(400).json({
        message: `Invalid employeeRole. Allowed: ${EMPLOYEE_ROLES.join(", ")}`,
      });
    }
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [[before]] = await conn.query(
      `
      SELECT id, email, role,
             employee_role AS employeeRole,
             isActive, is_active,
             lockedUntil, failedLoginAttempts
      FROM Users
      WHERE id = ?
      `,
      [userId]
    );

    if (!before) {
      await conn.rollback();
      return res.status(404).json({ message: "User not found" });
    }

    // --------------------------
    // ✅ compute final nextRole + nextEmployeeRole
    // --------------------------
    let nextRole = before.role;
    let nextEmployeeRole = before.employeeRole ?? null;

    // If employeeRole explicitly set to null -> remove staff role
    if (employeeRole === null) {
      nextEmployeeRole = null;
    }

    // If employeeRole is provided (teller/manager/support/admin/superadmin)
    if (employeeRoleProvided) {
      const er = String(employeeRole);

      nextEmployeeRole = er;

      // map employeeRole -> system role
      if (er === "superadmin") nextRole = "superadmin";
      else if (er === "admin") nextRole = "admin";
      else nextRole = "employee"; // teller/manager/support
    }

    // If role provided explicitly, allow it to override *only* in safe way
    if (roleProvided) {
      nextRole = String(role);

      // if role becomes customer -> must clear employee_role
      if (nextRole === "customer") nextEmployeeRole = null;

      // if role becomes employee/admin/superadmin and employee_role empty, keep as is
      // (no auto fill)
    }

    await conn.query(
      `
      UPDATE Users
      SET role = ?, employee_role = ?
      WHERE id = ?
      `,
      [nextRole, nextEmployeeRole, userId]
    );

    const [[after]] = await conn.query(
      `
      SELECT id, email, role,
             employee_role AS employeeRole,
             isActive, is_active,
             lockedUntil, failedLoginAttempts
      FROM Users
      WHERE id = ?
      `,
      [userId]
    );

    await conn.commit();

    await logAudit({
      req,
      actionType: "superadmin.update_employee_role",
      tableName: "Users",
      recordId: userId,
      oldValue: before,
      newValue: after,
    });

    const isActive = after.isActive ?? after.is_active ?? 1;

    return res.json({
      message: "User updated",
      user: {
        id: after.id,
        email: after.email,
        role: after.role,
        employeeRole: after.employeeRole,
        isActive: !!isActive,
        lockedUntil: after.lockedUntil,
        failedLoginAttempts: after.failedLoginAttempts || 0,
      },
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("superUpdateEmployeeRole error:", err);

    return res.status(500).json({ message: "Failed to update user role" });
  } finally {
    if (conn) conn.release();
  }
}
// export async function superUpdateEmployeeRole(req, res) {
//   const userId = Number(req.params.id);
//   const { role, employeeRole } = req.body || {};

//   if (!userId) {
//     return res.status(400).json({ message: "Invalid user id" });
//   }
//   if (!role && !employeeRole) {
//     return res
//       .status(400)
//       .json({ message: "role or employeeRole is required" });
//   }

//   let conn;
//   try {
//     conn = await pool.getConnection();
//     await conn.beginTransaction();

//     const [[before]] = await conn.query(
//       `
//       SELECT id, email, role,
//              employee_role AS employeeRole,
//              isActive, is_active
//       FROM Users
//       WHERE id = ?
//       `,
//       [userId]
//     );

//     if (!before) {
//       await conn.rollback();
//       return res.status(404).json({ message: "User not found" });
//     }

//     await conn.query(
//       `
//       UPDATE Users
//       SET
//         role          = COALESCE(?, role),
//         employee_role = COALESCE(?, employee_role)
//       WHERE id = ?
//       `,
//       [role || null, employeeRole || null, userId]
//     );

//     const [[after]] = await conn.query(
//       `
//       SELECT id, email, role,
//              employee_role AS employeeRole,
//              isActive, is_active
//       FROM Users
//       WHERE id = ?
//       `,
//       [userId]
//     );

//     await conn.commit();

//     await logAudit({
//       req,
//       actionType: "superadmin.update_employee_role",
//       tableName: "Users",
//       recordId: userId,
//       oldValue: before,
//       newValue: after,
//     });

//     return res.json({ message: "User role updated", user: after });
//   } catch (err) {
//     if (conn) await conn.rollback();
//     console.error("superUpdateEmployeeRole error:", err);
//     return res.status(500).json({ message: "Failed to update user role" });
//   } finally {
//     if (conn) conn.release();
//   }
// }

/**
 * GET /api/admin/super/users
 * List all "privileged" users: any role != customer OR employee_role not null
 * Used by SuperAdmin tools page.
 */
export async function listPrivilegedUsers(req, res) {
  try {
    const [rows] = await pool.query(
      `
      SELECT 
        id,
        email,
        role,
        employee_role AS employeeRole,
        isActive,
        is_active,
        failedLoginAttempts,
        lockedUntil,
        createdAt
      FROM Users
      WHERE role <> 'customer' OR employee_role IS NOT NULL
      ORDER BY createdAt DESC
      `
    );

    const data = rows.map((u) => {
      const isActive = u.isActive ?? u.is_active ?? 1;
      return {
        id: u.id,
        email: u.email,
        role: u.role,
        employeeRole: u.employeeRole,
        isActive: !!isActive,
        failedLoginAttempts: u.failedLoginAttempts || 0,
        lockedUntil: u.lockedUntil,
        createdAt: u.createdAt,
      };
    });

    return res.json({ data });
  } catch (err) {
    console.error("listPrivilegedUsers error:", err);
    return res.status(500).json({ message: "Failed to load staff list" });
  }
}





