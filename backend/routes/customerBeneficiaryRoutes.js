// backend/routes/customerBeneficiaryRoutes.js
import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getMyBeneficiaries,
  createBeneficiary,
  deleteBeneficiary,
} from "../controllers/customerBeneficiariesController.js";

const router = express.Router();

router.use(requireAuth);

router.get("/beneficiaries", getMyBeneficiaries);
router.post("/beneficiaries", createBeneficiary);
router.delete("/beneficiaries/:beneficiaryId", deleteBeneficiary);

export default router;
