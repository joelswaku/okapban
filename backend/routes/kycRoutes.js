// backend/routes/kycRoutes.js
import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  uploadIdentityDocument,
  getMyDocuments,
} from "../controllers/kycController.js";

const router = express.Router();

// Customer: upload KYC document
router.post("/kyc/documents", requireAuth, uploadIdentityDocument);

// Customer: list own KYC documents
router.get("/kyc/documents", requireAuth, getMyDocuments);

export default router;






































// // src/routes/kycRoutes.js
// import express from "express";
// import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
// import {
//   uploadIdentityDocument,
//   getMyDocuments,
//   listPendingDocuments,
//   updateDocumentStatus,
//   listPendingKycCustomers,
//   updateCustomerKycStatus,
//   adminUploadIdentityDocument,
// } from "../controllers/kycController.js";

// const router = express.Router();

// // -------- CUSTOMER SIDE --------
// router.post("/kyc/documents", requireAuth, uploadIdentityDocument);
// router.get("/kyc/documents", requireAuth, getMyDocuments);

// // -------- ADMIN SIDE --------

// // list customers with pending/partial/rejected KYC
// router.get(
//   "/admin/kyc/customers",
//   requireAuth,
//   requireAdmin,
//   listPendingKycCustomers
// );

// // list pending identity docs
// router.get(
//   "/admin/kyc/documents/pending",
//   requireAuth,
//   requireAdmin,
//   listPendingDocuments
// );

// // approve / reject a specific document
// router.patch(
//   "/admin/kyc/documents/:id/status",
//   requireAuth,
//   requireAdmin,
//   updateDocumentStatus
// );

// // manually override customer KYC status (optional)
// router.patch(
//   "/admin/kyc/customers/:id/status",
//   requireAuth,
//   requireAdmin,
//   updateCustomerKycStatus
// );

// // admin uploads an identity document for ANY customer
// router.post(
//   "/admin/kyc/documents",
//   requireAuth,
//   requireAdmin,
//   adminUploadIdentityDocument
// );

// export default router;


































// // src/routes/kycRoutes.js
// import express from "express";
// import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
// import {
//   uploadIdentityDocument,
//   getMyDocuments,
//   listPendingDocuments,
//   updateDocumentStatus,
//   listPendingKycCustomers,
//   updateCustomerKycStatus,
//   adminUploadIdentityDocument,
// } from "../controllers/kycController.js";

// const router = express.Router();

// // Customer side
// router.post("/kyc/documents", requireAuth, uploadIdentityDocument);
// router.get("/kyc/documents", requireAuth, getMyDocuments);

// // Admin side
// router.get(
//   "/admin/kyc/customers",
//   requireAuth,
//   requireAdmin,
//   listPendingKycCustomers
// );

// router.get(
//   "/admin/kyc/documents/pending",
//   requireAuth,
//   requireAdmin,
//   listPendingDocuments
// );

// router.patch(
//   "/admin/kyc/documents/:id/status",
//   requireAuth,
//   requireAdmin,
//   updateDocumentStatus
// );

// router.patch(
//   "/admin/kyc/customers/:id/status",
//   requireAuth,
//   requireAdmin,
//   updateCustomerKycStatus
// );

// // 🔹 NEW: admin uploads doc for any customer
// router.post(
//   "/admin/kyc/documents",
//   requireAuth,
//   requireAdmin,
//   adminUploadIdentityDocument
// );
// export default router;
