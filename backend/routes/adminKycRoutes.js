import express from "express";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import {
  listPendingDocuments,
  updateDocumentStatus,
} from "../controllers/kycController.js";

const router = express.Router();

router.get(
  "/documents/pending",
  requireAuth,
  requireRole("employee", "admin"),
  listPendingDocuments
);

router.patch(
  "/documents/:id/status",
  requireAuth,
  requireRole("employee", "admin"),
  updateDocumentStatus
);

export default router;




// // backend/routes/adminRoutes.js
// import {
//   listPendingDocuments,
//   updateDocumentStatus,
//   listPendingKycCustomers,
//   updateCustomerKycStatus,
//   adminUploadIdentityDocument,
// } from "../controllers/kycController.js";

// // ...

// // =======================
// //  KYC CENTER (ADMIN)
// // =======================

// // 1) List customers whose KYC is not fully verified
// router.get(
//   "/kyc/customers",
//   requireAuth,
//   requireRole("teller", "manager", "admin", "support"),
//   listPendingKycCustomers
// );

// // 2) Manually override customer-level KYC status
// router.patch(
//   "/kyc/customers/:id/status",
//   requireAuth,
//   requireRole("manager", "admin"),
//   updateCustomerKycStatus
// );

// // 3) List all pending identity documents
// router.get(
//   "/kyc/documents/pending",
//   requireAuth,
//   requireRole("teller", "manager", "admin", "support"),
//   listPendingDocuments
// );

// // 4) Verify or reject a specific document
// router.patch(
//   "/kyc/documents/:id/status",
//   requireAuth,
//   requireRole("manager", "admin"),
//   updateDocumentStatus
// );

// // 5) Admin uploads doc for any customer (branch staff onboarding)
// router.post(
//   "/kyc/documents",
//   requireAuth,
//   requireRole("teller", "manager", "admin", "support"),
//   adminUploadIdentityDocument
// );
