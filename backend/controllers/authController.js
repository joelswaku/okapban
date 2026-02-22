// controllers/authController.js
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { pool } from "../config/db.js";
import { signJwt } from "../config/jwtToken.js";
import { generateCustomerNumber } from "../utils/generateCustomerNumber.js";
import { generateAccountNumber } from "../utils/generateAccountNumber.js";
import { generateOtp } from "../utils/generateOtp.js";
import { logAudit } from "../utils/audit.js";




// Very simple password strength check (you can tune later)
function isStrongPassword(pw = "") {
  if (pw.length < 8) return false;
  const hasLetter = /[A-Za-z]/.test(pw);
  const hasNumber = /[0-9]/.test(pw);
  return hasLetter && hasNumber;
}
// ----------------------
// Suspicious login helper
// ----------------------
async function detectSuspiciousLogin({ userId, email, ip, ua, isSuccessful }) {
  // If we don't know the user yet (wrong email), we can't compare history
  if (!userId) return null;

  try {
    // 1) Last successful login for this user
    const [[lastSuccess]] = await pool.query(
      `
        SELECT ipAddress, createdAt
        FROM LoginEvents
        WHERE userId = ? AND isSuccessful = 1
        ORDER BY createdAt DESC
        LIMIT 1
      `,
      [userId]
    );

    const flags = [];

    // IP changed since last successful login
    if (lastSuccess && lastSuccess.ipAddress && lastSuccess.ipAddress !== ip) {
      flags.push("ip_changed");
    }

    // 2) Count recent failed logins (last 10 minutes)
    const [[fails]] = await pool.query(
      `
        SELECT COUNT(*) AS cnt
        FROM LoginEvents
        WHERE userId = ?
          AND isSuccessful = 0
          AND createdAt >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
      `,
      [userId]
    );

    if ((fails?.cnt || 0) >= 5) {
      flags.push("many_recent_failures");
    }

    // If this login is successful AND we already flagged something,
    // mark it explicitly as suspicious_login.
    if (isSuccessful && flags.length) {
      flags.push("suspicious_login");
    }

    if (!flags.length) return null;
    return flags.join(","); // e.g. "ip_changed,many_recent_failures"
  } catch (err) {
    console.error("detectSuspiciousLogin error:", err.message);
    // Never block login because of detection failure
    return null;
  }
}

// controllers/authController.js

// ...imports...

// 🔐 Simple in-memory rate limit for forgotPassword
const FORGOT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const FORGOT_MAX_PER_WINDOW = 5;         // 5 attempts per email+IP in 15 min

const forgotPwRate = new Map();          // key -> { count, firstAt }

function checkForgotPasswordRateLimit(key) {
  const now = Date.now();
  const entry = forgotPwRate.get(key);

  if (!entry) {
    forgotPwRate.set(key, { count: 1, firstAt: now });
    return;
  }

  if (now - entry.firstAt > FORGOT_WINDOW_MS) {
    // window expired → reset
    forgotPwRate.set(key, { count: 1, firstAt: now });
    return;
  }

  if (entry.count >= FORGOT_MAX_PER_WINDOW) {
    throw new Error("FORGOT_RATE_LIMIT");
  }

  entry.count += 1;
}



import {
  sendVerificationEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendPasswordResetConfirmationEmail,
  sendNewDeviceLoginEmail,
  sendSuspiciousActivityEmail,
} from "../utils/emails.js";

// controllers/authController.js
const MAX_FAILED_LOGINS = 5;      // after 5 bad attempts
const LOCK_MINUTES = 15;          // lock for 15 minutes

export async function signupCustomer(req, res) {
  const {
    firstName,
    lastName,
    email,
    phone,
    dateOfBirth,
    addressLine1,
    city,
    country,
    password,
  } = req.body;

  if (!firstName || !lastName || !email || !password) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    // 1) Check if email already exists in Users or People
    const [[existingUser]] = await conn.query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );
    const [[existingPerson]] = await conn.query(
      "SELECT id FROM people WHERE email = ?",
      [email]
    );

    if (existingUser || existingPerson) {
      await conn.rollback();
      return res.status(409).json({ message: "Email already in use" });
    }

    // 2) People
    const [peopleResult] = await conn.query(
      `INSERT INTO people
        (firstName, lastName, email, phone, dateOfBirth, addressLine1, city, country)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        firstName,
        lastName,
        email,
        phone || null,
        dateOfBirth || null,
        addressLine1 || null,
        city || null,
        country || "CD",
      ]
    );
    const personId = peopleResult.insertId;

    // 3) Customers  ✅ using generator with transaction connection
    const customerNumber = await generateCustomerNumber(conn);

    const [customerResult] = await conn.query(
      `INSERT INTO Customers
        (personId, customerNumber, kycStatus, riskRating)
       VALUES (?, ?, 'pending', 'low')`,
      [personId, customerNumber]
    );
    const customerId = customerResult.insertId;

    // 4) Users
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const [userResult] = await conn.query(
      `INSERT INTO Users
        (customerId, email, passwordHash, role, isActive)
       VALUES (?, ?, ?, 'customer', 1)`,
      [customerId, email, passwordHash]
    );
    const userId = userResult.insertId;

    // 5) Default checking account
    const accountNumber = generateAccountNumber(customerId);
    const [accountResult] = await conn.query(
      `INSERT INTO Accounts
        (customerId, accountNumber, accountType, accountStatus, currency, currentBalance)
       VALUES (?, ?, 'checking', 'active', 'USD', 0.00)`,
      [customerId, accountNumber]
    );
    const accountId = accountResult.insertId;

    // 6) OTP for email verification
    const otp = generateOtp(6);
    await conn.query(
      `INSERT INTO VerificationCodes
        (userId, channel, purpose, code, expiresAt)
       VALUES (?, 'email', 'email_verification', ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
      [userId, otp]
    );

    // ✅ Commit DB changes first
    await conn.commit();

    // 🔐 7) AUDIT: customer self-signup
    // actor is the new user (userId), record is the Customer row
    await logAudit({
      req,
      userId, // treat the customer as the actor of their own signup
      actionType: "auth.signup_customer",
      tableName: "Customers",
      recordId: Number(customerId),
      oldValue: null,
      newValue: {
        customerId,
        customerNumber,
        userId,
        personId,
        accountId,
        accountNumber,
        email,
        firstName,
        lastName,
        phone,
        country: country || "CD",
        kycStatus: "pending",
        riskRating: "low",
      },
    });

    // 8) Send OTP email (best-effort)
    try {
      await sendVerificationEmail(
        email,
        otp,
        firstName,
        country || "CD"
      );
    } catch (emailErr) {
      console.error("Error sending OTP email:", emailErr);
    }

    // 9) JWT cookie
    const tokenPayload = {
      userId,
      customerId,
      role: "customer",
      sessionVersion: 1
    };
    const token = signJwt(tokenPayload);

    res.cookie("okapi_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(201).json({
      message: "Signup successful. Please verify your email with the OTP.",
      user: { id: userId, email, role: "customer" },
      customer: {
        id: customerId,
        customerNumber,
        kycStatus: "pending",
      },
      account: {
        id: accountId,
        accountNumber,
        accountType: "checking",
        currentBalance: 0,
      },
      //debugOtp: otp, // remove later
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("Signup error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}

// --- LOGIN ----------------------------------------------------
// export async function loginCustomer(req, res) {
//   const { email, password } = req.body;

//   if (!email || !password) {
//     return res
//       .status(400)
//       .json({ message: "Email and password are required" });
//   }

//   // basic request metadata
//   const ipAddress =
//     (req.headers["x-forwarded-for"] || "")
//       .toString()
//       .split(",")[0]
//       .trim() ||
//     req.ip ||
//     "unknown";
//   const userAgent = req.headers["user-agent"] || "unknown";
//   const deviceId =
//     req.cookies?.okapi_device || req.headers["x-device-id"] || null; // can be null

//   console.log("🔐 Login attempt:", email);

//   let conn;
//   try {
//     conn = await pool.getConnection();

//     // 1) Find user + customer + person
//     const [rows] = await conn.query(
//       `
//       SELECT 
//         u.id,
//         u.customerId,
//         u.employeeId,
//         u.email,
//         u.passwordHash,
//         u.role,
//         u.isActive,
//         u.sessionVersion,        -- 👈 add this
//         u.failedLoginAttempts,
//         u.lockedUntil,
//         c.customerNumber,
//         c.kycStatus,
//         p.firstName,
//         p.country
//       FROM Users u
//       LEFT JOIN Customers c ON u.customerId = c.id
//       LEFT JOIN People    p ON c.personId = p.id
//       WHERE u.email = ?
//       LIMIT 1
//     `,
//       [email]
//     );

//     // --- USER NOT FOUND ---
//     if (rows.length === 0) {
//       // log FAILED event but don't crash on error
//       try {
//         await conn.query(
//           `
//           INSERT INTO LoginEvents
//             (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
//           VALUES (NULL, ?, ?, ?, 0, 'unknown_email')
//         `,
//           [deviceId, ipAddress, userAgent]
//         );
//       } catch (e) {
//         console.warn(
//           "⚠️ Could not log failed login (unknown email):",
//           e.message
//         );
//       }

//       // audit: failed login with unknown email (no actor userId)
//       await logAudit({
//         req,
//         actionType: "auth.login_failed_unknown_email",
//         tableName: "Users",
//         recordId: null,
//         oldValue: null,
//         newValue: {
//           emailTried: email,
//           ipAddress,
//           userAgent,
//         },
//       });

//       return res.status(401).json({ message: "Invalid credentials" });
//     }

//     const user = rows[0];

//     // --- ACCOUNT DISABLED ---
//     if (!user.isActive) {
//       try {
//         await conn.query(
//           `
//           INSERT INTO LoginEvents
//             (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
//           VALUES (?, ?, ?, ?, 0, 'account_disabled')
//         `,
//           [user.id, deviceId, ipAddress, userAgent]
//         );
//       } catch (e) {
//         console.warn(
//           "⚠️ Could not log disabled-account login:",
//           e.message
//         );
//       }

//       await logAudit({
//         req,
//         userId: user.id,
//         actionType: "auth.login_failed_disabled",
//         tableName: "Users",
//         recordId: user.id,
//         oldValue: null,
//         newValue: {
//           ipAddress,
//           userAgent,
//         },
//       });

//       return res.status(403).json({ message: "Account is disabled" });
//     }

//     // --- ACCOUNT LOCKED? ---
//     const now = new Date();
//     if (user.lockedUntil && new Date(user.lockedUntil) > now) {
//       const minutesLeft = Math.ceil(
//         (new Date(user.lockedUntil).getTime() - Date.now()) /
//           (60 * 1000)
//       );

//       try {
//         await conn.query(
//           `
//           INSERT INTO LoginEvents
//             (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
//           VALUES (?, ?, ?, ?, 0, 'account_locked_attempt')
//         `,
//           [user.id, deviceId, ipAddress, userAgent]
//         );
//       } catch (e) {
//         console.warn(
//           "⚠️ Could not log locked-account attempt:",
//           e.message
//         );
//       }

//       await logAudit({
//         req,
//         userId: user.id,
//         actionType: "auth.login_failed_locked",
//         tableName: "Users",
//         recordId: user.id,
//         oldValue: null,
//         newValue: {
//           ipAddress,
//           userAgent,
//           lockedUntil: user.lockedUntil,
//         },
//       });

//       // Optional: send suspicious email for locked attempts
//       try {
//         const nameOrEmail = user.firstName || email;
//         await sendSuspiciousActivityEmail(
//           email,
//           nameOrEmail,
//           user.country || "CD",
//           "account_locked"
//         );
//       } catch (e) {
//         console.error("Error sending suspicious activity email:", e);
//       }

//       return res.status(423).json({
//         message: `Too many failed attempts. Account locked. Try again in ${minutesLeft} minutes.`,
//       });
//     }

//     // --- CHECK PASSWORD ---
//     const isMatch = await bcrypt.compare(password, user.passwordHash);

//     // ❌ WRONG PASSWORD
//     if (!isMatch) {
//       const failed = (user.failedLoginAttempts || 0) + 1;

//       if (failed >= MAX_FAILED_LOGINS) {
//         // Lock the account
//         await conn.query(
//           `
//           UPDATE Users
//           SET failedLoginAttempts = 0,
//               lockedUntil = DATE_ADD(NOW(), INTERVAL ? MINUTE),
//               lastFailedLoginAt = NOW()
//           WHERE id = ?
//         `,
//           [LOCK_MINUTES, user.id]
//         );

//         // log lock
//         try {
//           await conn.query(
//             `
//             INSERT INTO LoginEvents
//               (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
//             VALUES (?, ?, ?, ?, 0, 'account_locked')
//           `,
//             [user.id, deviceId, ipAddress, userAgent]
//           );
//         } catch (e) {
//           console.warn("⚠️ Could not log account lock:", e.message);
//         }

//         // audit lock
//         await logAudit({
//           req,
//           userId: user.id,
//           actionType: "auth.lock_account",
//           tableName: "Users",
//           recordId: user.id,
//           oldValue: {
//             failedLoginAttempts: user.failedLoginAttempts,
//             lockedUntil: user.lockedUntil,
//           },
//           newValue: {
//             failedLoginAttempts: 0,
//             lockedUntil: new Date(
//               Date.now() + LOCK_MINUTES * 60 * 1000
//             ).toISOString(),
//           },
//         });

//         // suspicious email for lock
//         try {
//           const nameOrEmail = user.firstName || email;
//           await sendSuspiciousActivityEmail(
//             email,
//             nameOrEmail,
//             user.country || "CD",
//             "account_locked"
//           );
//         } catch (e) {
//           console.error("Error sending suspicious activity email:", e);
//         }

//         return res.status(423).json({
//           message: `Too many failed attempts. Account locked for ${LOCK_MINUTES} minutes.`,
//         });
//       } else {
//         // only increment counter
//         await conn.query(
//           `
//           UPDATE Users
//           SET failedLoginAttempts = ?, lastFailedLoginAt = NOW()
//           WHERE id = ?
//         `,
//           [failed, user.id]
//         );

//         try {
//           await conn.query(
//             `
//             INSERT INTO LoginEvents
//               (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
//             VALUES (?, ?, ?, ?, 0, 'bad_password')
//           `,
//             [user.id, deviceId, ipAddress, userAgent]
//           );
//         } catch (e) {
//           console.warn("⚠️ Could not log bad-password login:", e.message);
//         }

//         await logAudit({
//           req,
//           userId: user.id,
//           actionType: "auth.login_failed_bad_password",
//           tableName: "Users",
//           recordId: user.id,
//           oldValue: null,
//           newValue: {
//             ipAddress,
//             userAgent,
//           },
//         });

//         return res.status(401).json({ message: "Invalid credentials" });
//       }
//     }

//     // ✅ CORRECT PASSWORD

//     // reset counters & lock
//     await conn.query(
//       `
//       UPDATE Users
//       SET failedLoginAttempts = 0,
//           lockedUntil = NULL
//       WHERE id = ?
//     `,
//       [user.id]
//     );

//     // Check if this device has been used successfully before
//     let isNewDevice = false;
//     if (deviceId) {
//       try {
//         const [[existingDevice]] = await conn.query(
//           `
//           SELECT id
//           FROM LoginEvents
//           WHERE userId = ?
//             AND deviceId = ?
//             AND isSuccessful = 1
//           LIMIT 1
//         `,
//           [user.id, deviceId]
//         );
//         isNewDevice = !existingDevice;
//       } catch (e) {
//         console.warn("⚠️ Could not check existing device:", e.message);
//       }
//     }

//     // Log successful login
//     try {
//       await conn.query(
//         `
//         INSERT INTO LoginEvents
//           (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
//         VALUES (?, ?, ?, ?, 1, ?)
//       `,
//         [
//           user.id,
//           deviceId,
//           ipAddress,
//           userAgent,
//           isNewDevice ? "new_device" : null,
//         ]
//       );
//     } catch (e) {
//       console.warn("⚠️ Could not log successful login:", e.message);
//     }

//     // Update lastLoginAt (best effort)
//     try {
//       await conn.query(
//         "UPDATE Users SET lastLoginAt = NOW() WHERE id = ?",
//         [user.id]
//       );
//     } catch (e) {
//       console.warn("⚠️ Could not update lastLoginAt:", e.message);
//     }

//     // If this is a new device, send new-device email
//     if (isNewDevice) {
//       try {
//         const nameOrEmail = user.firstName || email;
//         const deviceInfo = {
//           ipAddress,
//           userAgent,
//           timeText: new Date().toISOString(),
//         };

//         await sendNewDeviceLoginEmail(
//           email,
//           nameOrEmail,
//           user.country || "CD",
//           deviceInfo
//         );
//       } catch (e) {
//         console.error("Error sending new device email:", e);
//       }

//       // audit new-device login
//       await logAudit({
//         req,
//         userId: user.id,
//         actionType: "auth.login_new_device",
//         tableName: "Users",
//         recordId: user.id,
//         oldValue: null,
//         newValue: {
//           ipAddress,
//           userAgent,
//           deviceId,
//         },
//       });
//     } else {
//       // audit normal login
//       await logAudit({
//         req,
//         userId: user.id,
//         actionType: "auth.login_success",
//         tableName: "Users",
//         recordId: user.id,
//         oldValue: null,
//         newValue: {
//           ipAddress,
//           userAgent,
//           deviceId,
//         },
//       });
//     }

//     // Build token payload
//     const tokenPayload = {
//       userId: user.id,
//       customerId: user.customerId,
//       employeeId: user.employeeId,
//       role: user.role,
//       sessionVersion: user.sessionVersion || 1,
//     };
//     const token = signJwt(tokenPayload);

//     // Set auth cookie
//     res.cookie("okapi_token", token, {
//       httpOnly: true,
//       secure: process.env.NODE_ENV === "production",
//       sameSite: "strict",
//       maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
//     });

//     // Response to frontend
//     return res.json({
//       message: "Login successful",
//       user: {
//         id: user.id,
//         email: user.email,
//         role: user.role,
//         employeeId: user.employeeId,
//         customerId: user.customerId,
//       },
//       customer:
//         user.customerId != null
//           ? {
//               id: user.customerId,
//               customerNumber: user.customerNumber,
//               kycStatus: user.kycStatus,
//             }
//           : null,
//     });
//   } catch (err) {
//     console.error("💥 Login error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   } finally {
//     if (conn) conn.release();
//   }
// }
export async function loginCustomer(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res
      .status(400)
      .json({ message: "Email and password are required" });
  }

  // basic request metadata
  const ipAddress =
    (req.headers["x-forwarded-for"] || "")
      .toString()
      .split(",")[0]
      .trim() ||
    req.ip ||
    "unknown";
  const userAgent = req.headers["user-agent"] || "unknown";
  const deviceId =
    req.cookies?.okapi_device || req.headers["x-device-id"] || null; // can be null

  console.log("🔐 Login attempt:", email);

  let conn;
  try {
    conn = await pool.getConnection();

    // 1) Find user + customer + person
    const [rows] = await conn.query(
      `
      SELECT 
        u.id,
        u.customerId,
        u.employeeId,
        u.email,
        u.passwordHash,
        u.role,
        u.isActive,
        u.sessionVersion,
        u.failedLoginAttempts,
        u.lockedUntil,
        c.customerNumber,
        c.kycStatus,
        p.firstName,
        p.country
      FROM users u
      LEFT JOIN customers c ON u.customerId = c.id
      LEFT JOIN people    p ON c.personId = p.id
      WHERE u.email = ?
      LIMIT 1
    `,
      [email]
    );

    // small helper to merge our short code with smart detection
    const buildReason = async ({ code, userId, isSuccessful }) => {
      const extra = await detectSuspiciousLogin({
        userId,
        email,
        ip: ipAddress,
        ua: userAgent,
        isSuccessful,
      });
      if (!extra) return code || null;
      if (!code) return extra;
      return `${code}; ${extra}`;
    };

    // --- USER NOT FOUND ---
    if (rows.length === 0) {
      const suspiciousReason = await buildReason({
        code: "unknown_email",
        userId: null,
        isSuccessful: false,
      });

      // log FAILED event but don't crash on error
      try {
        await conn.query(
          `
          INSERT INTO LoginEvents
            (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
          VALUES (NULL, ?, ?, ?, 0, ?)
        `,
          [deviceId, ipAddress, userAgent, suspiciousReason]
        );
      } catch (e) {
        console.warn(
          "⚠️ Could not log failed login (unknown email):",
          e.message
        );
      }

      // audit: failed login with unknown email (no actor userId)
      await logAudit({
        req,
        actionType: "auth.login_failed_unknown_email",
        tableName: "Users",
        recordId: null,
        oldValue: null,
        newValue: {
          emailTried: email,
          ipAddress,
          userAgent,
        },
      });

      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = rows[0];

    // --- ACCOUNT DISABLED ---
    if (!user.isActive) {
      const suspiciousReason = await buildReason({
        code: "account_disabled",
        userId: user.id,
        isSuccessful: false,
      });

      try {
        await conn.query(
          `
          INSERT INTO LoginEvents
            (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
          VALUES (?, ?, ?, ?, 0, ?)
        `,
          [user.id, deviceId, ipAddress, userAgent, suspiciousReason]
        );
      } catch (e) {
        console.warn(
          "⚠️ Could not log disabled-account login:",
          e.message
        );
      }

      await logAudit({
        req,
        userId: user.id,
        actionType: "auth.login_failed_disabled",
        tableName: "Users",
        recordId: user.id,
        oldValue: null,
        newValue: {
          ipAddress,
          userAgent,
        },
      });

      return res.status(403).json({ message: "Account is disabled" });
    }

    // --- ACCOUNT LOCKED? ---
    const now = new Date();
    if (user.lockedUntil && new Date(user.lockedUntil) > now) {
      const minutesLeft = Math.ceil(
        (new Date(user.lockedUntil).getTime() - Date.now()) /
          (60 * 1000)
      );

      const suspiciousReason = await buildReason({
        code: "account_locked_attempt",
        userId: user.id,
        isSuccessful: false,
      });

      try {
        await conn.query(
          `
          INSERT INTO LoginEvents
            (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
          VALUES (?, ?, ?, ?, 0, ?)
        `,
          [user.id, deviceId, ipAddress, userAgent, suspiciousReason]
        );
      } catch (e) {
        console.warn(
          "⚠️ Could not log locked-account attempt:",
          e.message
        );
      }

      await logAudit({
        req,
        userId: user.id,
        actionType: "auth.login_failed_locked",
        tableName: "Users",
        recordId: user.id,
        oldValue: null,
        newValue: {
          ipAddress,
          userAgent,
          lockedUntil: user.lockedUntil,
        },
      });

      // Optional: send suspicious email for locked attempts
      try {
        const nameOrEmail = user.firstName || email;
        await sendSuspiciousActivityEmail(
          email,
          nameOrEmail,
          user.country || "CD",
          "account_locked_attempt"
        );
      } catch (e) {
        console.error("Error sending suspicious activity email:", e);
      }

      return res.status(423).json({
        message: `Too many failed attempts. Account locked. Try again in ${minutesLeft} minutes.`,
      });
    }

    // --- CHECK PASSWORD ---
    const isMatch = await bcrypt.compare(password, user.passwordHash);

    // ❌ WRONG PASSWORD
    if (!isMatch) {
      const failed = (user.failedLoginAttempts || 0) + 1;

      if (failed >= MAX_FAILED_LOGINS) {
        // Lock the account
        await conn.query(
          `
          UPDATE Users
          SET failedLoginAttempts = 0,
              lockedUntil = DATE_ADD(NOW(), INTERVAL ? MINUTE),
              lastFailedLoginAt = NOW()
          WHERE id = ?
        `,
          [LOCK_MINUTES, user.id]
        );

        const suspiciousReason = await buildReason({
          code: "account_locked",
          userId: user.id,
          isSuccessful: false,
        });

        // log lock
        try {
          await conn.query(
            `
            INSERT INTO LoginEvents
              (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
            VALUES (?, ?, ?, ?, 0, ?)
          `,
            [user.id, deviceId, ipAddress, userAgent, suspiciousReason]
          );
        } catch (e) {
          console.warn("⚠️ Could not log account lock:", e.message);
        }

        // audit lock
        await logAudit({
          req,
          userId: user.id,
          actionType: "auth.lock_account",
          tableName: "Users",
          recordId: user.id,
          oldValue: {
            failedLoginAttempts: user.failedLoginAttempts,
            lockedUntil: user.lockedUntil,
          },
          newValue: {
            failedLoginAttempts: 0,
            lockedUntil: new Date(
              Date.now() + LOCK_MINUTES * 60 * 1000
            ).toISOString(),
          },
        });

        // suspicious email for lock
        try {
          const nameOrEmail = user.firstName || email;
          await sendSuspiciousActivityEmail(
            email,
            nameOrEmail,
            user.country || "CD",
            "account_locked"
          );
        } catch (e) {
          console.error("Error sending suspicious activity email:", e);
        }

        return res.status(423).json({
          message: `Too many failed attempts. Account locked for ${LOCK_MINUTES} minutes.`,
        });
      } else {
        // only increment counter
        await conn.query(
          `
          UPDATE Users
          SET failedLoginAttempts = ?, lastFailedLoginAt = NOW()
          WHERE id = ?
        `,
          [failed, user.id]
        );

        const suspiciousReason = await buildReason({
          code: "bad_password",
          userId: user.id,
          isSuccessful: false,
        });

        try {
          await conn.query(
            `
            INSERT INTO LoginEvents
              (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
            VALUES (?, ?, ?, ?, 0, ?)
          `,
            [user.id, deviceId, ipAddress, userAgent, suspiciousReason]
          );
        } catch (e) {
          console.warn("⚠️ Could not log bad-password login:", e.message);
        }

        await logAudit({
          req,
          userId: user.id,
          actionType: "auth.login_failed_bad_password",
          tableName: "Users",
          recordId: user.id,
          oldValue: null,
          newValue: {
            ipAddress,
            userAgent,
          },
        });

        return res.status(401).json({ message: "Invalid credentials" });
      }
    }

    // ✅ CORRECT PASSWORD

    // reset counters & lock
    await conn.query(
      `
      UPDATE Users
      SET failedLoginAttempts = 0,
          lockedUntil = NULL
      WHERE id = ?
    `,
      [user.id]
    );

    // Check if this device has been used successfully before
    let isNewDevice = false;
    if (deviceId) {
      try {
        const [[existingDevice]] = await conn.query(
          `
          SELECT id
          FROM LoginEvents
          WHERE userId = ?
            AND deviceId = ?
            AND isSuccessful = 1
          LIMIT 1
        `,
          [user.id, deviceId]
        );
        isNewDevice = !existingDevice;
      } catch (e) {
        console.warn("⚠️ Could not check existing device:", e.message);
      }
    }

    // Suspicious logic for successful login
    const smartSuspicious = await detectSuspiciousLogin({
      userId: user.id,
      email,
      ip: ipAddress,
      ua: userAgent,
      isSuccessful: true,
    });

    let finalReason = null;
    if (isNewDevice && smartSuspicious) {
      finalReason = `new_device; ${smartSuspicious}`;
    } else if (isNewDevice) {
      finalReason = "new_device";
    } else {
      finalReason = smartSuspicious || null;
    }

    // Log successful login
    try {
      await conn.query(
        `
        INSERT INTO LoginEvents
          (userId, deviceId, ipAddress, userAgent, isSuccessful, suspiciousReason)
        VALUES (?, ?, ?, ?, 1, ?)
      `,
        [user.id, deviceId, ipAddress, userAgent, finalReason]
      );
    } catch (e) {
      console.warn("⚠️ Could not log successful login:", e.message);
    }

    // Update lastLoginAt (best effort)
    try {
      await conn.query(
        "UPDATE Users SET lastLoginAt = NOW() WHERE id = ?",
        [user.id]
      );
    } catch (e) {
      console.warn("⚠️ Could not update lastLoginAt:", e.message);
    }

    // If this is a new device, send new-device email
    if (isNewDevice) {
      try {
        const nameOrEmail = user.firstName || email;
        const deviceInfo = {
          ipAddress,
          userAgent,
          timeText: new Date().toISOString(),
        };

        await sendNewDeviceLoginEmail(
          email,
          nameOrEmail,
          user.country || "CD",
          deviceInfo
        );
      } catch (e) {
        console.error("Error sending new device email:", e);
      }

      // audit new-device login
      await logAudit({
        req,
        userId: user.id,
        actionType: "auth.login_new_device",
        tableName: "Users",
        recordId: user.id,
        oldValue: null,
        newValue: {
          ipAddress,
          userAgent,
          deviceId,
        },
      });
    } else {
      // audit normal login
      await logAudit({
        req,
        userId: user.id,
        actionType: "auth.login_success",
        tableName: "Users",
        recordId: user.id,
        oldValue: null,
        newValue: {
          ipAddress,
          userAgent,
          deviceId,
        },
      });
    }

    // Build token payload
    const tokenPayload = {
      userId: user.id,
      customerId: user.customerId,
      employeeId: user.employeeId,
      role: user.role,
      sessionVersion: user.sessionVersion || 1,
    };
    const token = signJwt(tokenPayload);

    // Set auth cookie
    res.cookie("okapi_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

  //  // Build token payload
  //       const tokenPayload = {
  //         userId: user.id,
  //         customerId: user.customerId,
  //         employeeId: user.employeeId,
  //         role: user.role,
  //         sessionVersion: user.sessionVersion || 1,
  //       };
  //       const token = signJwt(tokenPayload);
    
  //       // Set auth cookie
  //       res.cookie("okapi_token", token, {
  //         httpOnly: true,
  //         secure: process.env.NODE_ENV === "production",
  //         sameSite: "strict",
  //         maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  //       });

    // Response to frontend
    return res.json({
      message: "Login successful",
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        employeeId: user.employeeId,
        customerId: user.customerId,
      },
      customer:
        user.customerId != null
          ? {
              id: user.customerId,
              customerNumber: user.customerNumber,
              kycStatus: user.kycStatus,
            }
          : null,
    });
  } catch (err) {
    console.error("💥 Login error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}

export async function verifyEmail(req, res) {
  const { email, code } = req.body;

  if (!email || !code) {
    return res.status(400).json({ message: "Email and code are required" });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [users] = await conn.query(
      `SELECT u.id, u.customerId, u.emailVerifiedAt,
              p.firstName, p.lastName, p.country
       FROM Users u
       LEFT JOIN Customers c ON u.customerId = c.id
       LEFT JOIN People p ON c.personId = p.id
       WHERE u.email = ?`,
      [email]
    );
    if (users.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "User not found" });
    }
    const user = users[0];

    if (user.emailVerifiedAt) {
      await conn.rollback();
      return res.status(400).json({ message: "Email already verified" });
    }

    const [codes] = await conn.query(
      `SELECT id, code, expiresAt, consumedAt
       FROM VerificationCodes
       WHERE userId = ?
         AND purpose = 'email_verification'
         AND channel = 'email'
         AND code = ?
         AND expiresAt > NOW()
         AND consumedAt IS NULL
       ORDER BY createdAt DESC
       LIMIT 1`,
      [user.id, code]
    );

    if (codes.length === 0) {
      await conn.rollback();
      return res.status(400).json({ message: "Invalid or expired code" });
    }

    const verification = codes[0];

    await conn.query(
      "UPDATE Users SET emailVerifiedAt = NOW() WHERE id = ?",
      [user.id]
    );

    await conn.query(
      "UPDATE VerificationCodes SET consumedAt = NOW() WHERE id = ?",
      [verification.id]
    );

    if (user.customerId) {
      await conn.query(
        `UPDATE Customers
         SET kycStatus = CASE
           WHEN kycStatus = 'pending' THEN 'partial_verified'
           ELSE kycStatus
         END
         WHERE id = ?`,
        [user.customerId]
      );
    }

    await conn.commit();
    // 🔐 Audit: email verified
    await logAudit({
      req,
      userId: user.id,
      actionType: "auth.verify_email",
      tableName: "Users",
      recordId: user.id,
      oldValue: { emailVerifiedAt: user.emailVerifiedAt },
      newValue: { emailVerifiedAt: new Date().toISOString() },
    });

    // Send welcome email after successful verification
    try {
      const nameOrEmail = user.firstName || email;
      await sendWelcomeEmail(email, nameOrEmail, user.country || "CD");
    } catch (e) {
      console.error("Error sending welcome email:", e);
    }

    return res.json({ message: "Email verified successfully" });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("Verify email error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}

export async function logout(req, res) {
  res.clearCookie("okapi_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  // 🔐 Audit: logout (if user is known)
  const userId = req.user?.userId || null;
  await logAudit({
    req,
    userId,
    actionType: "auth.logout",
    tableName: "Users",
    recordId: userId,
    oldValue: null,
    newValue: null,
  });
  return res.json({ message: "Logged out" });
}

export async function resendVerificationEmail(req, res) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [[user]] = await conn.query(
      `SELECT u.id, u.emailVerifiedAt, p.country, p.firstName
       FROM Users u
       LEFT JOIN Customers c ON u.customerId = c.id
       LEFT JOIN People p ON c.personId = p.id
       WHERE u.email = ?`,
      [email]
    );

    if (!user) {
      await conn.rollback();
      return res.json({
        message: "If an account exists, a verification email has been sent.",
      });
    }

    if (user.emailVerifiedAt) {
      await conn.rollback();
      return res
        .status(400)
        .json({ message: "Email is already verified" });
    }

    // Invalidate old codes
    await conn.query(
      `UPDATE VerificationCodes
       SET consumedAt = NOW()
       WHERE userId = ?
         AND purpose = 'email_verification'
         AND channel = 'email'
         AND consumedAt IS NULL`,
      [user.id]
    );

    // New OTP
    const otp = generateOtp(6);

    await conn.query(
      `INSERT INTO VerificationCodes
        (userId, channel, purpose, code, expiresAt)
       VALUES (?, 'email', 'email_verification', ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
      [user.id, otp]
    );

    await conn.commit();

    // send email
    try {
      await sendVerificationEmail(
        email,
        otp,
        user?.firstName || email,
        user?.country || "CD"
      );
    } catch (e) {
      console.error("Error sending resend verification email:", e);
    }

    return res.json({
      message: "Verification email sent (if account exists).",
      debugOtp: otp,
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("Resend verification email error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}

export async function forgotPassword(req, res) {
  const { email } = req.body;
  
  

  const ipAddress = req.ip || req.headers["x-forwarded-for"] || "unknown";

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  // 🔒 Rate limit per email + IP
  const rateKey = `${email.toLowerCase()}|${ipAddress}`;
  try {
    checkForgotPasswordRateLimit(rateKey);
  } catch (e) {
    if (e.message === "FORGOT_RATE_LIMIT") {
      // Optional: log audit / security event
      await logAudit({
        req,
        actionType: "auth.forgot_password_rate_limited",
        tableName: "Users",
        recordId: null,
        oldValue: null,
        newValue: { email, ipAddress },
      });

      return res.status(429).json({
        message:
          "Too many password reset attempts. Please try again in a few minutes.",
      });
    }
    throw e;
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [[user]] = await conn.query(
      `SELECT u.id, u.email, p.country
       FROM Users u
       LEFT JOIN Customers c ON u.customerId = c.id
       LEFT JOIN People p ON c.personId = p.id
       WHERE u.email = ?`,
      [email]
    );

    if (!user) {
      await conn.rollback();
      // Don't reveal if email exists
      return res.json({
        message: "If an account exists, a password reset email has been sent.",
      });
    }

    // Invalidate old tokens
    await conn.query(
      `UPDATE PasswordResetTokens
       SET usedAt = NOW()
       WHERE userId = ?
         AND usedAt IS NULL`,
      [user.id]
    );

    // Generate token
    const token = crypto.randomBytes(32).toString("hex");

    await conn.query(
      `INSERT INTO PasswordResetTokens (userId, token, expiresAt)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
      [user.id, token]
    );

    const resetUrl = `http://localhost:5173/reset-password?token=${token}&email=${encodeURIComponent(
      email
    )}`;
     
   
    await conn.commit();
   
    // Audit: forgot password requested
    await logAudit({
      req,
      userId: user.id,
      actionType: "auth.forgot_password",
      tableName: "Users",
      recordId: user.id,
      oldValue: null,
      newValue: { ipAddress },
    });

    try {
      await sendPasswordResetEmail(email, resetUrl, user?.country || "CD");
    } catch (e) {
      console.error("Error sending reset password email:", e);
    }

    return res.json({
      message:
        "If an account exists, a password reset email has been sent.",
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("Forgot password error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}


//   const { email } = req.body;

//   if (!email) {
//     return res.status(400).json({ message: "Email is required" });
//   }

//   // Always define ipAddress
//   const ipAddress =
//     req.headers["x-forwarded-for"]?.toString().split(",")[0].trim() ||
//     req.ip ||
//     req.connection?.remoteAddress ||
//     "unknown";

//   let conn;
//   try {
//     conn = await pool.getConnection();
//     await conn.beginTransaction();

//     const [[user]] = await conn.query(
//       `
//       SELECT u.id, u.email, p.country
//       FROM Users u
//       LEFT JOIN Customers c ON u.customerId = c.id
//       LEFT JOIN People p ON c.personId = p.id
//       WHERE u.email = ?
//       `,
//       [email]
//     );

//     // If user doesn't exist, respond with generic message
//     if (!user) {
//       await conn.rollback();
//       return res.json({
//         message:
//           "If an account exists, a password reset email has been sent.",
//       });
//     }

//     // 🔐 RATE LIMIT: max 3 reset requests in last 15 minutes
//     const [[rateRow]] = await conn.query(
//       `
//       SELECT COUNT(*) AS recentCount
//       FROM PasswordResetTokens
//       WHERE userId = ?
//         AND createdAt > DATE_SUB(NOW(), INTERVAL 15 MINUTE)
//       `,
//       [user.id]
//     );

//     if ((rateRow?.recentCount || 0) >= 3) {
//       await conn.rollback();

//       // still generic message (no enumeration)
//       return res.json({
//         message:
//           "If an account exists, a password reset email has been sent.",
//       });
//     }

//     // Invalidate old tokens
//     await conn.query(
//       `
//       UPDATE PasswordResetTokens
//       SET usedAt = NOW()
//       WHERE userId = ?
//         AND usedAt IS NULL
//       `,
//       [user.id]
//     );

//     // Generate token
//     const token = crypto.randomBytes(32).toString("hex");

//     await conn.query(
//       `
//       INSERT INTO PasswordResetTokens (userId, token, expiresAt)
//       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))
//       `,
//       [user.id, token]
//     );

//     const resetUrl = `http://localhost:3000/reset-password?token=${token}&email=${encodeURIComponent(
//       email
//     )}`;

//     await conn.commit();

//     // AUDIT: forgot password request
//     await logAudit({
//       req,
//       userId: user.id,
//       actionType: "auth.forgot_password",
//       tableName: "Users",
//       recordId: user.id,
//       oldValue: null,
//       newValue: {
//         ipAddress,
//         resetRequested: true,
//       },
//     });

//     // Send email (best effort)
//     try {
//       await sendPasswordResetEmail(email, resetUrl, user?.country || "CD");
//     } catch (e) {
//       console.error("Error sending reset password email:", e);
//     }

//     return res.json({
//       message:
//         "If an account exists, a password reset email has been sent.",
//     });
//   } catch (err) {
//     if (conn) await conn.rollback();
//     console.error("Forgot password error:", err);
//     return res.status(500).json({ message: "Internal server error" });
//   } finally {
//     if (conn) conn.release();
//   }
// }
// controllers/authController.js
export async function resetPassword(req, res) {
  const { email, token, newPassword } = req.body;

  if (!email || !token || !newPassword) {
    return res
      .status(400)
      .json({ message: "Email, token and newPassword are required" });
  }

  // 🔒 Optional: simple password strength check
  if (newPassword.length < 8) {
    return res
      .status(400)
      .json({ message: "Password must be at least 8 characters long" });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [[user]] = await conn.query(
      `SELECT u.id, u.email, p.country
       FROM Users u
       LEFT JOIN Customers c ON u.customerId = c.id
       LEFT JOIN People p ON c.personId = p.id
       WHERE u.email = ?`,
      [email]
    );
    if (!user) {
      await conn.rollback();
      return res.status(400).json({ message: "Invalid token or email" });
    }

    const [[resetRow]] = await conn.query(
      `SELECT id, token, expiresAt, usedAt
       FROM PasswordResetTokens
       WHERE userId = ?
         AND token = ?
         AND expiresAt > NOW()
         AND usedAt IS NULL
       ORDER BY createdAt DESC
       LIMIT 1`,
      [user.id, token]
    );

    if (!resetRow) {
      await conn.rollback();
      return res.status(400).json({ message: "Invalid or expired token" });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    // ✅ Update password AND bump sessionVersion -> logs out all other devices
    await conn.query(
      `
      UPDATE Users
      SET passwordHash   = ?,
          sessionVersion = sessionVersion + 1
      WHERE id = ?
      `,
      [passwordHash, user.id]
    );

    // Mark this token as used (and optionally all others)
    await conn.query(
      "UPDATE PasswordResetTokens SET usedAt = NOW() WHERE id = ?",
      [resetRow.id]
    );

    // (Optional) Invalidate any other still-open reset tokens
    await conn.query(
      "UPDATE PasswordResetTokens SET usedAt = NOW() WHERE userId = ? AND usedAt IS NULL",
      [user.id]
    );

    await conn.commit();

    // 🔐 Audit: password reset
    await logAudit({
      req,
      userId: user.id,
      actionType: "auth.reset_password",
      tableName: "Users",
      recordId: user.id,
      oldValue: null,
      newValue: { via: "reset_token" },
    });

    // 📧 Confirmation email (best-effort)
    try {
      await sendPasswordResetConfirmationEmail(
        email,
        email,
        user?.country || "CD"
      );
    } catch (e) {
      console.error("Error sending reset confirmation email:", e);
      // do not fail the response just because email failed
    }

    return res.json({ message: "Password reset successful" });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("Reset password error:", err);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    if (conn) conn.release();
  }
}

export async function checkAuth(req, res) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const [rows] = await pool.query(
      `SELECT 
         id,
         email,
         role,
         employee_role AS employeeRole,
         is_active AS isActive
       FROM Users
       WHERE id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "User not found" });
    }

    const user = rows[0];

    if (!user.isActive) {
      return res.status(403).json({ message: "User is disabled" });
    }

    res.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        employeeRole: user.employeeRole,
        isActive: user.isActive,
      },
      customer: null,
      account: null,
    });
  } catch (err) {
    console.error("checkAuth error:", err);
    res.status(500).json({ message: "Failed to check session" });
  }
}



















