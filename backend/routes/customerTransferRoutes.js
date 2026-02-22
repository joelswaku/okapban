
// backend/routes/customerTransferRoutes.js
import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  createInternalTransfer,
  getMyTransfers,
} from "../controllers/customerTransfersController.js";

const router = express.Router();

// ✅ ALL routes below require a logged-in customer
router.use(requireAuth);

router.post("/transfers/internal", createInternalTransfer);
router.get("/transfers", getMyTransfers);

export default router;


















// // backend/routes/customerTransferRoutes.js
// import express from "express";
// import { requireAuth } from "../middleware/authMiddleware.js";
// import {
//   createInternalTransfer,
//   getMyTransfers,
// } from "../controllers/customerTransfersController.js";

// const router = express.Router();

// //router.use(requireAuth);

// // internal transfers
// router.post("/transfers/internal", createInternalTransfer);

// // list own transfers
// router.get("/transfers", getMyTransfers);

// export default router;
