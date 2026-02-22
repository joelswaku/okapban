
// backend/routes/adminRoutes.js
import express from "express";
import {
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

import {
  getDashboardStats,
  getStaffList,
  getStaffById,
  toggleStaffActive,
  getLoginEvents,
  listAdminCustomers,
  createAdminCustomer,
  getCustomerOverview,
  updateCustomerProfile,
  listCustomerAccounts,
  listCustomerLoans,
  listCustomerTransactions,
  listCustomerDocumentsHistory,
  getCustomerLoginEvents,
  getCustomerLastActivity,

 
} from "../controllers/adminController.js";

import {
  listPendingDocuments,
  updateDocumentStatus,
  listPendingKycCustomers,
  updateCustomerKycStatus,
  adminUploadIdentityDocument,
} from "../controllers/kycController.js";

// Audit center
import {
  listAuditLogs,
  listCustomerAuditLogs,
  exportAuditLogsPdf,
} from "../controllers/auditController.js";
import {
  adminCreateLoanForCustomer,
  adminApproveLoan,
  adminRecordLoanPayment,
  adminListLoanPayments,
} from "../controllers/adminLoansController.js";


const router = express.Router();

/**
 * All these routes are under /api/admin in server.js
 *
 * Roles:
 *  - staff level: teller, manager, support, admin, superadmin
 *  - admin level: admin, superadmin
 */

// helper: all staff roles
const STAFF_ROLES = ["teller", "manager", "support", "admin", "superadmin"];

// ----- DASHBOARD -----
router.get(
  "/dashboard-stats",
  requireAuth,
  requireRole(...STAFF_ROLES),
  getDashboardStats
);

// ----- STAFF -----
router.get(
  "/users",
  requireAuth,
  requireRole(...STAFF_ROLES),
  getStaffList
);

router.get(
  "/users/:id",
  requireAuth,
  requireRole(...STAFF_ROLES),
  getStaffById
);

router.patch(
  "/users/:id/toggle-active",
  requireAuth,
  requireRole("admin"), // admin + superadmin
  toggleStaffActive
);

// Aliases for /admin/staff page
router.get(
  "/staff",
  requireAuth,
  requireRole(...STAFF_ROLES),
  getStaffList
);

router.get(
  "/staff/:id",
  requireAuth,
  requireRole(...STAFF_ROLES),
  getStaffById
);

router.patch(
  "/staff/:id/toggle-active",
  requireAuth,
  requireRole("admin", "manager"), // manager, admin, superadmin
  toggleStaffActive
);

// ----- SECURITY / LOGIN EVENTS -----
router.get(
  "/login-events",
  requireAuth,
  requireRole(...STAFF_ROLES),
  getLoginEvents
);

// legacy path /loginEvents (same roles)
router.get(
  "/loginEvents",
  requireAuth,
  requireRole(...STAFF_ROLES),
  getLoginEvents
);

// ----- CUSTOMERS (ADMIN ONLY) -----
router.get(
  "/customers",
  requireAuth,
  requireRole("admin"), // admin + superadmin
  listAdminCustomers
);

router.post(
  "/customers",
  requireAuth,
  requireRole("admin"), // admin + superadmin
  createAdminCustomer
);

// CUSTOMER DOCUMENT HISTORY
router.get(
  "/customers/:id/documents",
  requireAuth,
  requireRole(...STAFF_ROLES),
  listCustomerDocumentsHistory
);

// =======================
//  KYC CENTER
// =======================

// list customers with non-verified KYC
router.get(
  "/kyc/customers",
  requireAuth,
  requireRole(...STAFF_ROLES),
  listPendingKycCustomers
);

// manually override customer-level KYC status
router.patch(
  "/kyc/customers/:id/status",
  requireAuth,
  requireRole("manager", "admin"), // manager, admin, superadmin
  updateCustomerKycStatus
);

// list pending KYC documents
router.get(
  "/kyc/documents/pending",
  requireAuth,
  requireRole(...STAFF_ROLES),
  listPendingDocuments
);

// verify / reject a document
router.patch(
  "/kyc/documents/:id/status",
  requireAuth,
  requireRole("manager", "admin"), // manager, admin, superadmin
  updateDocumentStatus
);

// admin uploads a document for a customer (e.g. in-branch onboarding)
router.post(
  "/kyc/documents",
  requireAuth,
  requireRole(...STAFF_ROLES),
  adminUploadIdentityDocument
);

// ----- CUSTOMERS DETAIL / PROFILE (STAFF) -----

// Get full overview for a customer (profile + accounts + loans)
router.get(
  "/customers/:id/overview",
  requireAuth,
  requireRole(...STAFF_ROLES),
  getCustomerOverview
);

// Update basic profile info (name, email, phone, address...)
router.patch(
  "/customers/:id/profile",
  requireAuth,
  requireRole("teller", "manager", "admin"), // + superadmin via "admin"
  updateCustomerProfile
);

// accounts / loans / transactions for a specific customer
router.get(
  "/customers/:id/accounts",
  requireAuth,
  requireRole(...STAFF_ROLES),
  listCustomerAccounts
);

router.get(
  "/customers/:id/loans",
  requireAuth,
  requireRole(...STAFF_ROLES),
  listCustomerLoans
);

router.get(
  "/customers/:id/transactions",
  requireAuth,
  requireRole(...STAFF_ROLES),
  listCustomerTransactions
);

// ----- AUDIT CENTER (ADMIN / SUPERADMIN) -----

// Global audit logs (all actions)
router.get(
  "/audit/logs",
  requireAuth,
  requireRole("admin"), // admin + superadmin
  listAuditLogs
);

// Full audit + document history for one customer
router.get(
  "/customers/:id/audit",
  requireAuth,
  requireRole("admin"), // admin + superadmin
  listCustomerAuditLogs
);

// Export audit logs as PDF (for printing / archiving)
router.get(
  "/audit/logs/export-pdf",
  requireAuth,
  requireRole("admin"), // admin + superadmin
  exportAuditLogsPdf
);

// ----- CUSTOMER SECURITY DETAILS (ADMIN ONLY) -----
router.get(
  "/customers/:id/security/login-events",
  requireAuth,
  requireRole("admin", "superadmin"),
  getCustomerLoginEvents
);

router.get(
  "/customers/:id/security/last-activity",
  requireAuth,
  requireRole("admin", "superadmin"),
  getCustomerLastActivity
);

// Create loan (teller/manager/admin/superadmin)
router.post(
  "/customers/:id/loans",
  requireAuth,
  requireRole("teller", "manager", "admin"), // + superadmin via admin
  adminCreateLoanForCustomer
);

// Approve loan (manager/admin/superadmin)
router.patch(
  "/loans/:loanId/approve",
  requireAuth,
  requireRole("manager", "admin"),
  adminApproveLoan
);

// Record payment (teller/manager/admin/superadmin)
router.post(
  "/loans/:loanId/payments",
  requireAuth,
  requireRole("teller", "manager", "admin"),
  adminRecordLoanPayment
);

// Payments history
router.get(
  "/loans/:loanId/payments",
  requireAuth,
  requireRole("teller", "manager", "admin"),
  adminListLoanPayments
);


//

export default router;