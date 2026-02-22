// backend/config/jwtToken.js
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();


const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key-change-me";
const JWT_EXPIRES_IN = "7d";

// sign helper
export function signJwt(payload, options = {}) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
    ...options,
  });
}

// verify helper
export function verifyJwt(token) {
  return jwt.verify(token, JWT_SECRET);
}








