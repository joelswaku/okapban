// utils/mailer.js
import nodemailer from "nodemailer";
import dotenv from "dotenv"

 dotenv.config() //is already called in server.js

if (!process.env.BREVO_USER || !process.env.BREVO_PASS) {
  console.warn("⚠️ BREVO_USER or BREVO_PASS missing in .env");
}

const transporter = nodemailer.createTransport({
  host: "smtp-relay.brevo.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.BREVO_USER,
    pass: process.env.BREVO_PASS,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

// Optional: verify SMTP on startup
transporter.verify((error, success) => {
  if (error) {
    console.error("❌ Brevo transporter error:", error.message || error);
  } else {
    console.log("✅ Brevo transporter ready to send emails");
  }
});

export default transporter;
