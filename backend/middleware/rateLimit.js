// src/middleware/rateLimit.js
import rateLimit from "express-rate-limit";

// 15 minutes window
const FIFTEEN_MINUTES = 1 * 6 * 1000;

// Limit login attempts per IP
export const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  max: 100, // max 10 login requests / 15 min / IP
  message: { message: "Too many login attempts, please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
  //just for devolopinng we add skip CORS ATTEMPS 
  skip: (req) => req.method === "OPTIONS",
});

// Limit signup per IP
export const signupLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  max: 10, // max 10 signups / 15 min / IP
  message: { message: "Too many signup attempts, please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limit OTP verification & resend
export const otpLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  max: 20, // verification + resend
  message: {
    message: "Too many code attempts, please wait a few minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limit forgot/reset password
export const forgotPasswordLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  max: 10,
  message: {
    message: "Too many password reset attempts, please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
