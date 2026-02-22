













// backend/routes/superAdminRoute.js
import express from "express";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import {
  listAuditLogs,
  listCustomerAuditLogs,
  exportAuditLogsPdf,
} from "../controllers/auditController.js";
import {
  superDeleteCustomer,
  superBlockUser,
  superUnblockUser,
  superUpdateEmployeeRole,
  listPrivilegedUsers,          // 👈 ADD THIS
} from "../controllers/superAdminController.js";

const router = express.Router();

// AUDIT – superadmin only
router.get(
  "/audit/logs",
  requireAuth,
  requireRole("superadmin"),
  listAuditLogs
);

router.get(
  "/customers/:id/audit",
  requireAuth,
  requireRole("superadmin"),
  listCustomerAuditLogs
);

router.get(
  "/audit/logs/export-pdf",
  requireAuth,
  requireRole("superadmin"),
  exportAuditLogsPdf
);

// 🔹 LIST ALL STAFF / PRIVILEGED USERS
router.get(
  "/super/users",
  requireAuth,
  requireRole("superadmin"),
  listPrivilegedUsers
);

// SUPERADMIN ACTIONS
router.delete(
  "/customers/:id",
  requireAuth,
  requireRole("superadmin"),
  superDeleteCustomer
);

router.post(
  "/users/:id/block",
  requireAuth,
  requireRole("superadmin"),
  superBlockUser
);

router.post(
  "/users/:id/unblock",
  requireAuth,
  requireRole("superadmin"),
  superUnblockUser
);

router.patch(
  "/users/:id/role",
  requireAuth,
  requireRole("superadmin"),
  superUpdateEmployeeRole
);

export default router;



































// import express from "express";
// import { requireAuth, requireRole, } from "../middleware/authMiddleware.js";
// import {
//   listAuditLogs,
//   listCustomerAuditLogs,
//   exportAuditLogsPdf,
// } from "../controllers/auditController.js";
// import {
//   superDeleteCustomer,
//   superBlockUser,
//   superUnblockUser,
//   superUpdateEmployeeRole,
// } from "../controllers/superAdminController.js";

// const router = express.Router();

// // AUDIT – superadmin only
// router.get(
//   "/audit/logs",
//   requireAuth,
//   requireRole("superadmin"),
//   listAuditLogs
// );

// router.get(
//   "/customers/:id/audit",
//   requireAuth,
//   requireRole("superadmin"),
//   listCustomerAuditLogs
// );

// router.get(
//   "/audit/logs/export-pdf",
//   requireAuth,
//   requireRole("superadmin"),
//   exportAuditLogsPdf
// );

// // SUPERADMIN ACTIONS (examples)
// router.delete(
//   "/customers/:id",
//   requireAuth,
//   requireRole("superadmin"),
//   superDeleteCustomer
// );

// router.post(
//   "/users/:id/block",
//   requireAuth,
//   requireRole("superadmin"),
//   superBlockUser
// );

// router.post(
//   "/users/:id/unblock",
//   requireAuth,
//   requireRole("superadmin"),
//   superUnblockUser
// );

// router.patch(
//   "/users/:id/role",
//   requireAuth,
//   requireRole("superadmin"),
//   superUpdateEmployeeRole
// );

// export default router;




























































