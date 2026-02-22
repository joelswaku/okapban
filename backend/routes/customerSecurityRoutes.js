// backend/routes/customerSecurityRoutes.js
import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getMyLoginEvents,
  getMyLastActivity,
} from "../controllers/customerSecurityController.js";

const router = express.Router();


router.get("/security/login-events", requireAuth, getMyLoginEvents);
router.get("/security/last-activity", requireAuth, getMyLastActivity);

export default router;













