// backend/server.js
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";

import path from "path";

import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import kycRoutes from "./routes/kycRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import superAdminRoute from "./routes/superAdminRoute.js";

import { notFound, errorHandler } from "./middleware/errorHandler.js";
import customerAccountRoutes from "./routes/customerAccountRoutes.js";
import customerTransferRoutes from "./routes/customerTransferRoutes.js";

import customerLoanRoutes from "./routes/customerLoanRoutes.js";
import customerBeneficiaryRoutes from "./routes/customerBeneficiaryRoutes.js";
import customerSecurityRoutes from "./routes/customerSecurityRoutes.js";
import tellerRoutes from "./routes/tellerRoutes.js";
import customerCashRoutes from "./routes/customerCashRoutes.js";







dotenv.config();

const app = express();

// ---------- MIDDLEWARE ----------
app.use(express.json());
app.use(cookieParser());

// CORS – allow your Vite React front-end + cookies
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173", // ⚠ no space
    credentials: true,
  })
);

// Security headers
app.use(helmet());

// ---------- HEALTH CHECK ----------
app.get("/", (req, res) => {
  res.json({ message: "Okapi Bank API running" });
});


app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));


// ---------- AUTH ----------
app.use("/api/auth", authRoutes);

// ---------- ADMIN (dashboard, staff, customers, KYC) ----------
app.use("/api/admin", adminRoutes);

// --- SUPER ADMIN (audit, delete user, block/unblock, etc.) ----------
app.use("/api/admin", superAdminRoute);

// ---------- KYC (customer self-service) ----------
app.use("/api", kycRoutes);
// gives:
//   POST /api/kyc/documents
//   GET  /api/kyc/documents

// ---------- UPLOAD (Cloudinary) ----------
app.use("/api/upload", uploadRoutes);
//   POST /api/upload/image
app.use("/api/customer", customerAccountRoutes);
app.use("/api/customer", customerTransferRoutes);

app.use("/api/customer", customerLoanRoutes);
app.use("/api/customer", customerBeneficiaryRoutes);

// ...
app.use("/api/customer", customerSecurityRoutes);
app.use("/api/admin/teller", tellerRoutes);
app.use("/api/customer/cash", customerCashRoutes);


// ---------- ERROR HANDLERS ----------
app.use(notFound);
app.use(errorHandler);

// ---------- SERVER START ----------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
