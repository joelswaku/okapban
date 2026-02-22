
import express from "express";
import {
  signupCustomer,
  loginCustomer,
  verifyEmail,
  logout,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  checkAuth,         // ⬅️ add this
} from "../controllers/authController.js";


import { requireAuth } from "../middleware/authMiddleware.js";
import {
  signupLimiter,
  loginLimiter,
  otpLimiter,
  forgotPasswordLimiter,

} from "../middleware/rateLimit.js";

const router = express.Router();



// signup & login
router.post("/signup", signupLimiter, signupCustomer);
router.post("/login", loginLimiter, loginCustomer);

// email verification
router.post("/verify-email", otpLimiter, verifyEmail);
router.post("/resend-verification-email", otpLimiter, resendVerificationEmail);

// password reset
router.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
router.post("/reset-password", forgotPasswordLimiter, resetPassword);

// ✅ used by frontend on refresh
router.get("/check", requireAuth, checkAuth);

router.post("/logout", logout);





// // ...
// router.get("/check", requireAuth, (req, res) => {
//   const { id, email, role, customerId } = req.user;
//   res.json({
//     ok: true,
//     user: { id, email, role, customerId },
//   });
// });





















// Example protected route to test JWT cookie
router.get("/me", requireAuth, (req, res) => {
  res.json({
    message: "You are authenticated",
    user: req.user,
  });
});

export default router;

