// backend/controllers/adminController.js
import { pool } from "../config/db.js";
import { generateCustomerNumber } from "../utils/generateCustomerNumber.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import {
  sendWelcomeEmail,
  sendPasswordResetEmailAdmin,
  
} from "../utils/emails.js";
import { logAudit } from "../utils/audit.js";



/**
 * Helper: safeQuery
 * - Logs SQL errors
 * - Returns fallback (so we don't 500 the whole route)
 */
async function safeQuery(sql, params = [], fallback = [], label = "query") {
  try {
    const [rows] = await pool.query(sql, params);
    return rows;
  } catch (err) {
    console.warn(
      `safeQuery error in ${label}:`,
      err.code,
      err.sqlMessage || err.message
    );
    return fallback;
  }
}

export async function getDashboardStats(req, res) {
  try {
    const today = new Date();
    const startOfDay = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    const startOfDayStr = startOfDay.toISOString().slice(0, 19).replace("T", " ");
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgoStr = thirtyDaysAgo
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");

    // --- SUMMARY ---

    const customersCountRows = await safeQuery(
      "SELECT COUNT(*) AS totalCustomers FROM customers",
      [],
      [{ totalCustomers: 0 }],
      "customersCount"
    );

    const accountsAggRows = await safeQuery(
      `
        SELECT 
          COUNT(*) AS totalAccounts,
          COALESCE(SUM(balance), 0) AS totalBalanceUSD
        FROM accounts
      `,
      [],
      [{ totalAccounts: 0, totalBalanceUSD: 0 }],
      "accountsAgg"
    );

    const pendingKycRows = await safeQuery(
      `
        SELECT COUNT(*) AS pendingKycCount
        FROM Customers
        WHERE kycStatus = 'pending'
      `,
      [],
      [{ pendingKycCount: 0 }],
      "pendingKyc"
    );

    const todayTxRows = await safeQuery(
      `
        SELECT 
          COUNT(*) AS todayTransactionsCount,
          COALESCE(SUM(amount), 0) AS todayVolumeUSD
        FROM transactions
        WHERE createdAt >= ?
      `,
      [startOfDayStr],
      [{ todayTransactionsCount: 0, todayVolumeUSD: 0 }],
      "todayTx"
    );

    const lockedUsersRows = await safeQuery(
      `
        SELECT COUNT(*) AS lockedUsersCount
        FROM users
        WHERE isLocked = 1
      `,
      [],
      [{ lockedUsersCount: 0 }],
      "lockedUsers"
    );

    const onlineUsersRows = await safeQuery(
      `
        SELECT COUNT(DISTINCT userId) AS onlineUsersCount
        FROM loginEvents
        WHERE isSuccessful = 1
          AND createdAt >= (NOW() - INTERVAL 15 MINUTE)
      `,
      [],
      [{ onlineUsersCount: 0 }],
      "onlineUsers"
    );

    const summaryRow = {
      ...customersCountRows[0],
      ...accountsAggRows[0],
      ...pendingKycRows[0],
      ...todayTxRows[0],
      ...lockedUsersRows[0],
      ...onlineUsersRows[0],
    };

    const summary = {
      totalCustomers: Number(summaryRow.totalCustomers || 0),
      totalAccounts: Number(summaryRow.totalAccounts || 0),
      totalBalanceUSD: Number(summaryRow.totalBalanceUSD || 0),
      pendingKycCount: Number(summaryRow.pendingKycCount || 0),
      todayTransactionsCount: Number(summaryRow.todayTransactionsCount || 0),
      todayVolumeUSD: Number(summaryRow.todayVolumeUSD || 0),
      lockedUsersCount: Number(summaryRow.lockedUsersCount || 0),
      onlineUsersCount: Number(summaryRow.onlineUsersCount || 0),
    };

    // --- FAVORITE ACCOUNTS ---
    const favRows = await safeQuery(
      `
        SELECT 
          a.id,
          a.accountNumber,
          a.currency,
          a.balance         AS available,
          a.reservedBalance AS reserved,
          c.firstName,
          c.lastName
        FROM Accounts a
        LEFT JOIN customers c ON c.id = a.customerId
        ORDER BY a.balance DESC
        LIMIT 3
      `,
      [],
      [],
      "favoriteAccounts"
    );

    const favoriteAccounts = favRows.map((row) => ({
      id: row.id,
      label:
        row.firstName || row.lastName
          ? `${row.firstName || ""} ${row.lastName || ""}`.trim()
          : "Account",
      accountNumber: row.accountNumber,
      currency: row.currency || "USD",
      available: Number(row.available || 0),
      reserved: Number(row.reserved || 0),
    }));

    // --- RECENT TRANSACTIONS ---
    const txRows = await safeQuery(
      `
        SELECT 
          t.id,
          t.amount,
          t.type,
          t.description,
          t.createdAt AS date,
          c.firstName,
          c.lastName
        FROM transactions t
        LEFT JOIN Customers c ON c.id = t.customerId
        ORDER BY t.createdAt DESC
        LIMIT 5
      `,
      [],
      [],
      "recentTransactions"
    );

    const recentTransactions = txRows.map((row) => ({
      id: row.id,
      customerName:
        row.firstName || row.lastName
          ? `${row.firstName || ""} ${row.lastName || ""}`.trim()
          : "Customer",
      description: row.description || row.type || "Transaction",
      amount:
        row.type === "debit"
          ? -Number(row.amount || 0)
          : Number(row.amount || 0),
      date: row.date,
    }));

    // --- KYC QUEUE ---
    const kycRows = await safeQuery(
      `
        SELECT 
          c.id AS customerId,
          c.customerNumber,
          CONCAT(p.firstName, ' ', p.lastName) AS name,
          c.kycStatus AS status,
          c.createdAt AS submittedAt
        FROM customers c
        JOIN people p ON p.id = c.personId
        WHERE c.kycStatus = 'pending'
        ORDER BY c.createdAt ASC
        LIMIT 5
      `,
      [],
      [],
      "kycQueue"
    );

    const kycQueue = kycRows.map((row) => ({
      customerId: row.customerId,
      customerNumber: row.customerNumber,
      name: row.name || "Customer",
      status: row.status || "pending",
      submittedAt: row.submittedAt,
    }));

    // --- TRANSACTION RATIO (last 30 days) ---
    const ratioRows = await safeQuery(
      `
        SELECT 
          SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END) AS income,
          SUM(CASE WHEN type = 'debit'  THEN amount ELSE 0 END) AS expenses
        FROM transactions
        WHERE createdAt >= ?
      `,
      [thirtyDaysAgoStr],
      [{ income: 0, expenses: 0 }],
      "transactionRatio"
    );

    const ratioRow = ratioRows[0] || {};
    const transactionRatio = {
      income: Number(ratioRow.income || 0),
      expenses: Number(ratioRow.expenses || 0),
    };

    return res.json({
      summary,
      favoriteAccounts,
      recentTransactions,
      kycQueue,
      transactionRatio,
    });
  } catch (err) {
    console.error("getDashboardStats fatal error:", err);
    return res.status(500).json({ message: "Failed to load dashboard stats" });
  }
}


export async function getStaffList(req, res) {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const offset = (page - 1) * limit;
    const search = (req.query.search || "").trim();
    const roleFilter = (req.query.role || "all").trim();

    const params = [];
    let where = "WHERE role IN ('teller','manager','admin','support','customer')";

    if (roleFilter !== "all") {
      where += " AND role = ?";
      params.push(roleFilter);
    }

    if (search) {
      where += " AND (email LIKE ?)";
      params.push(`%${search}%`);
    }

    const countRows = await safeQuery(
      `SELECT COUNT(*) AS total FROM Users ${where}`,
      params,
      [{ total: 0 }],
      "staffCount"
    );
    const total = countRows[0]?.total || 0;

    const listRows = await safeQuery(
      `
        SELECT 
          id,
          email,
          role,
          createdAt
        FROM Users
        ${where}
        ORDER BY createdAt DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, offset],
      [],
      "staffList"
    );

    const data = listRows.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      employeeRole: u.role,
      isActive: true, // until you add a real column
      createdAt: u.createdAt,
    }));

    return res.json({ data, total });
  } catch (err) {
    console.error("getStaffList fatal error:", err);
    return res.status(500).json({ message: "Failed to load staff list" });
  }
}


export async function getStaffById(req, res) {
  try {
    const { id } = req.params;

    const rows = await safeQuery(
      `
        SELECT 
          id,
          email,
          role,
          createdAt
        FROM Users
        WHERE id = ?
      `,
      [id],
      [],
      "staffById"
    );

    if (!rows.length) {
      return res.status(404).json({ message: "Staff user not found" });
    }

    const u = rows[0];

    return res.json({
      id: u.id,
      email: u.email,
      role: u.role,
      employeeRole: u.role,
      isActive: true,
      createdAt: u.createdAt,
    });
  } catch (err) {
    console.error("getStaffById fatal error:", err);
    return res.status(500).json({ message: "Failed to load staff user" });
  }
}



export async function toggleStaffActive(req, res) {
  const targetUserId = Number(req.params.id);

  if (!targetUserId) {
    return res.status(400).json({ message: "Invalid staff user id" });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    // 1) Load BEFORE
    const [[before]] = await conn.query(
      `
        SELECT id, email, isActive
        FROM users
        WHERE id = ?
      `,
      [targetUserId]
    );

    if (!before) {
      await conn.rollback();
      return res.status(404).json({ message: "Staff user not found" });
    }

    const newIsActive = before.isActive ? 0 : 1;

    // 2) Update
    await conn.query(
      `
        UPDATE Users
        SET isActive = ?
        WHERE id = ?
      `,
      [newIsActive, targetUserId]
    );

    // 3) AFTER
    const after = {
      ...before,
      isActive: newIsActive,
    };

    // 4) Audit
    await logAudit({
      req,
      actionType: "staff.toggle_active",
      tableName: "Users",
      recordId: targetUserId,
      oldValue: before,
      newValue: after,
    });

    await conn.commit();

    return res.json({
      id: targetUserId,
      isActive: !!newIsActive,
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("toggleStaffActive fatal error:", err);
    return res
      .status(500)
      .json({ message: "Failed to change staff active status" });
  } finally {
    if (conn) conn.release();
  }
}


export async function getLoginEvents(req, res) {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 50);
    const offset = (page - 1) * limit;
    const userId = req.query.userId ? Number(req.query.userId) : null;

    const params = [];
    let where = "WHERE 1=1";

    if (userId) {
      where += " AND le.userId = ?";
      params.push(userId);
    }

    const countRows = await safeQuery(
      `
        SELECT COUNT(*) AS total
        FROM loginEvents le
        ${where}
      `,
      params,
      [{ total: 0 }],
      "loginEventsCount"
    );
    const total = countRows[0]?.total || 0;

    const rows = await safeQuery(
      `
        SELECT
          le.id,
          le.userId,
          u.email AS userEmail,
          le.ipAddress,
          le.userAgent AS device,
          le.isSuccessful,
          le.suspiciousReason,
          le.createdAt
        FROM loginEvents le
        LEFT JOIN Users u ON u.id = le.userId
        ${where}
        ORDER BY le.createdAt DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, offset],
      [],
      "loginEventsList"
    );

    const data = rows.map((e) => ({
      id: e.id,
      userId: e.userId,
      userEmail: e.userEmail,
      ipAddress: e.ipAddress,
      device: e.device,
      isSuccessful: !!e.isSuccessful,
      suspiciousReason: e.suspiciousReason,
      createdAt: e.createdAt,
    }));

    return res.json({ data, total });
  } catch (err) {
    console.error("getLoginEvents fatal error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load login/security events" });
  }
}


export async function listAdminCustomers(req, res) {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = (page - 1) * limit;
    const search = (req.query.search || "").trim();

    let where = "";
    const params = [];

    if (search) {
      const like = `%${search}%`;
      where = `
        WHERE
          p.firstName       LIKE ?
          OR p.lastName     LIKE ?
          OR p.email        LIKE ?
          OR p.phone        LIKE ?
          OR c.customerNumber LIKE ?
      `;
      params.push(like, like, like, like, like);
    }

    const listSql = `
      SELECT
        c.id,
        c.customerNumber,
        p.firstName,
        p.lastName,
        p.email,
        p.phone,
        p.dateOfBirth,
        p.addressLine1,
        p.city,
        p.country,
        c.kycStatus,
        c.riskRating,
        c.createdAt
      FROM Customers c
      JOIN People p ON c.personId = p.id
      ${where}
      ORDER BY c.createdAt DESC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(listSql, [...params, limit, offset]);

    const countSql = `
      SELECT COUNT(*) AS total
      FROM customers c
      JOIN people p ON c.personId = p.id
      ${where}
    `;
    const [countRows] = await pool.query(countSql, params);
    const total = countRows[0]?.total || 0;

    res.json({
      data: rows,
      total,
      page,
      limit,
    });
  } catch (err) {
    console.error("listAdminCustomers error:", err);
    res.status(500).json({ message: "Failed to load customers list" });
  }
}

export async function createAdminCustomer(req, res) {
  const {
    firstName,
    lastName,
    email,
    phone,
    dateOfBirth,
    addressLine1,
    city,
    country,
  } = req.body || {};

  if (!firstName || !lastName || !email) {
    return res
      .status(400)
      .json({ message: "First name, last name and email are required" });
  }

  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    // 1) Check if this email already has a user or person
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
      return res.status(409).json({
        message: "A customer with this email already exists",
      });
    }

    // 2) Insert People
    const [personResult] = await conn.query(
      `
        INSERT INTO people
          (firstName, lastName, dateOfBirth, email, phone,
           addressLine1, city, country)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        firstName,
        lastName,
        dateOfBirth || null,
        email,
        phone || null,
        addressLine1 || null,
        city || null,
        country || null,
      ]
    );

    const personId = personResult.insertId;

    // 3) Generate unique customer number
    const customerNumber = await generateCustomerNumber(conn);

    // 4) Insert Customer
    const [custResult] = await conn.query(
      `
        INSERT INTO customers
          (personId, customerNumber, kycStatus, riskRating)
        VALUES (?, ?, 'pending', 'low')
      `,
      [personId, customerNumber]
    );

    const customerId = custResult.insertId;

    // 5) Create a Users row with a random temp password
    const tempPassword = crypto.randomBytes(12).toString("hex");
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(tempPassword, salt);

    const [userResult] = await conn.query(
      `
        INSERT INTO users
          (customerId, email, passwordHash, role, isActive)
        VALUES (?, ?, ?, 'customer', 1)
      `,
      [customerId, email, passwordHash]
    );

    const userId = userResult.insertId;

    // 6) Create a password-reset token so customer can SET their password
    await conn.query(
      `
        UPDATE passwordResetTokens
        SET usedAt = NOW()
        WHERE userId = ? AND usedAt IS NULL
      `,
      [userId]
    );

    const resetToken = crypto.randomBytes(32).toString("hex");

    await conn.query(
      `
        INSERT INTO passwordResetTokens (userId, token, expiresAt)
        VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 DAY))
      `,
      [userId, resetToken]
    );

    const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
    const resetUrl = `${clientOrigin}/reset-password?token=${resetToken}&email=${encodeURIComponent(
      email
    )}`;

    // 7) Load full customer row for response
    const [rows] = await conn.query(
      `
        SELECT
          c.id,
          c.customerNumber,
          p.firstName,
          p.lastName,
          p.email,
          p.phone,
          p.dateOfBirth,
          p.addressLine1,
          p.city,
          p.country,
          c.kycStatus,
          c.riskRating,
          c.createdAt
        FROM Customers c
        JOIN people p ON c.personId = p.id
        WHERE c.id = ?
      `,
      [customerId]
    );

    const customerRow = rows[0];

    await conn.commit();

    // 8) Audit log (actor = req.user.id from requireAuth)
    await logAudit({
      req,
      actionType: "customer.create",
      tableName: "customers",
      recordId: Number(customerId),
      oldValue: null,
      newValue: {
        ...customerRow,
        userId,          // link to Users row
        personId,        // link to People row
      },
    });

    // 9) Send emails (welcome + set password) OUTSIDE transaction
    const displayName = firstName || email;
    const safeCountry = country || "CD";

    try {
      await sendWelcomeEmail(email, displayName, safeCountry);
    } catch (e) {
      console.error("createAdminCustomer: error sending welcome email:", e);
    }

    try {
      await sendPasswordResetEmailAdmin(email, resetUrl, safeCountry);
    } catch (e) {
      console.error(
        "createAdminCustomer: error sending set-password email:",
        e
      );
    }

    // 10) Response for frontend
    return res.status(201).json({ customer: customerRow });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("createAdminCustomer error:", err);

    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "A customer with this email or number already exists",
      });
    }

    return res.status(500).json({ message: "Failed to register customer" });
  } finally {
    if (conn) conn.release();
  }
}


// -------------------------------------------------
// 8) CUSTOMER OVERVIEW
// GET /api/admin/customers/:id/overview
// -------------------------------------------------
export async function getCustomerOverview(req, res) {
  const { id } = req.params; // customerId

  if (!id) {
    return res.status(400).json({ message: "Customer ID is required" });
  }

  try {
    // 1) CUSTOMER + PERSON INFO
    const [custRows] = await pool.query(
      `
      SELECT
        c.id,
        c.customerNumber,
        c.kycStatus,
        c.riskRating,
        c.createdAt,

        p.firstName,
        p.lastName,
        p.email,
        p.phone,
        p.dateOfBirth,
        p.addressLine1,
        p.city,
        p.country
      FROM customers c
      JOIN people p ON p.id = c.personId
      WHERE c.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (!custRows.length) {
      return res.status(404).json({ message: "Customer not found" });
    }

    const c = custRows[0];
    const customerSummary = {
      id: c.id,
      customerNumber: c.customerNumber,
      fullName: `${c.firstName || ""} ${c.lastName || ""}`.trim(),
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      phone: c.phone,
      dateOfBirth: c.dateOfBirth,
      addressLine1: c.addressLine1,
      city: c.city,
      country: c.country,
      kycStatus: c.kycStatus,
      riskRating: c.riskRating,
      createdAt: c.createdAt,
    };

    // 2) ACCOUNTS (matches your Accounts schema)
    const [accountRows] = await pool.query(
      `
      SELECT
        id,
        accountNumber,
        accountType,
        accountStatus,
        currency,
        currentBalance,
        openedAt,
        createdAt
      FROM accounts
      WHERE customerId = ?
      ORDER BY createdAt DESC
      `,
      [id]
    );

    const accounts = accountRows.map((row) => ({
      id: row.id,
      accountNumber: row.accountNumber,
      accountType: row.accountType,
      status: row.accountStatus,
      currency: row.currency,
      currentBalance: Number(row.currentBalance || 0),
      openedAt: row.openedAt,
      createdAt: row.createdAt,
    }));

    // 3) LOANS (matches your Loans + LoanPayments schema)
    const [loanRows] = await pool.query(
      `
      SELECT
        l.id,
        l.loanType,
        l.amount,
        l.interestRate,
        l.termMonths,
        l.status,
        l.startDate,
        l.endDate,
        l.createdAt,
        (
          SELECT COALESCE(SUM(lp.amount), 0)
          FROM loanPayments lp
          WHERE lp.loanId = l.id
        ) AS totalPaid
      FROM loans l
      WHERE l.customerId = ?
      ORDER BY l.createdAt DESC
      `,
      [id]
    );

    const loans = loanRows.map((row) => {
      const principal = Number(row.amount || 0);
      const totalPaid = Number(row.totalPaid || 0);
      const outstanding = Math.max(principal - totalPaid, 0);

      return {
        id: row.id,
        // synthetic loan number, since there is no loanNumber column
        loanNumber: `LN-${String(row.id).padStart(6, "0")}`,
        loanType: row.loanType,
        principalAmount: principal,
        outstandingBalance: outstanding,
        interestRate: Number(row.interestRate || 0),
        termMonths: row.termMonths,
        status: row.status,
        startDate: row.startDate,
        endDate: row.endDate,
        createdAt: row.createdAt,
        totalPaid,
      };
    });

    // 4) RECENT TRANSACTIONS (matches your Transactions schema)
    const [txRows] = await pool.query(
      `
      SELECT
        t.id,
        t.accountId,
        t.transactionType,
        t.amount,
        t.currency,
        t.description,
        t.reference,
        t.createdAt,
        a.accountNumber
      FROM transactions t
      JOIN accounts a ON a.id = t.accountId
      WHERE a.customerId = ?
      ORDER BY t.createdAt DESC
      LIMIT 10
      `,
      [id]
    );

    const recentTransactions = txRows.map((row) => ({
      id: row.id,
      accountId: row.accountId,
      accountNumber: row.accountNumber,
      type: row.transactionType,
      amount:
        row.transactionType === "debit"
          ? -Number(row.amount || 0)
          : Number(row.amount || 0),
      currency: row.currency,
      description: row.description || "",
      reference: row.reference || "",
      createdAt: row.createdAt,
    }));

    // 5) IDENTITY DOCUMENTS (KYC)
    const [docRows] = await pool.query(
      `
      SELECT
        id,
        documentType,
        countryCode,
        documentNumber,
        issueDate,
        expiryDate,
        frontImageUrl,
        backImageUrl,
        status,
        rejectionReason,
        createdAt,
        updatedAt
      FROM identityDocuments
      WHERE customerId = ?
      ORDER BY createdAt DESC
      `,
      [id]
    );

    const documents = docRows.map((row) => ({
      id: row.id,
      documentType: row.documentType,
      countryCode: row.countryCode,
      documentNumber: row.documentNumber,
      issueDate: row.issueDate,
      expiryDate: row.expiryDate,
      frontImageUrl: row.frontImageUrl,
      backImageUrl: row.backImageUrl,
      status: row.status,
      rejectionReason: row.rejectionReason,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));

    return res.json({
      customer: customerSummary,
      accounts,
      loans,
      recentTransactions,
      documents,
    });
  } catch (err) {
    console.error("getCustomerOverview error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load customer overview" });
  }
}

export async function updateCustomerProfile(req, res) {
  const customerId = Number(req.params.id);

  const {
    firstName,
    lastName,
    email,
    phone,
    dateOfBirth,
    addressLine1,
    city,
    country,
    kycStatus,
    riskRating,
  } = req.body || {};

  // ✅ Normalize inputs
  const normalizedEmail =
    typeof email === "string" && email.trim()
      ? email.trim().toLowerCase()
      : null;

  const normalizedPhone =
    phone !== undefined && phone !== null && String(phone).trim() !== ""
      ? String(phone).trim()
      : null;

  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    /* --------------------------------------------------
       1) Load BEFORE snapshot (People + Customers)
    -------------------------------------------------- */
    const [rows] = await conn.query(
      `
        SELECT
          c.id        AS customerId,
          c.kycStatus,
          c.riskRating,
          p.id        AS personId,
          p.firstName,
          p.lastName,
          p.email,
          p.phone,
          p.dateOfBirth,
          p.addressLine1,
          p.city,
          p.country
        FROM customers c
        JOIN people p ON p.id = c.personId
        WHERE c.id = ?
        FOR UPDATE
      `,
      [customerId]
    );

    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ message: "Customer not found" });
    }

    const before = rows[0];
    const personId = before.personId;

    const beforeEmail = before.email
      ? String(before.email).trim().toLowerCase()
      : null;

    /* --------------------------------------------------
       2) EMAIL uniqueness check (ONLY if changed)
       🔒 Phone is intentionally NOT unique
    -------------------------------------------------- */
    if (normalizedEmail && normalizedEmail !== beforeEmail) {
      const [dupEmail] = await conn.query(
        `
          SELECT id
          FROM people
          WHERE LOWER(email) = ?
            AND id <> ?
          LIMIT 1
        `,
        [normalizedEmail, personId]
      );

      if (dupEmail.length > 0) {
        await conn.rollback();
        return res.status(409).json({
          message: "Another customer is already using this email",
        });
      }
    }

    /* --------------------------------------------------
       3) Update PEOPLE
    -------------------------------------------------- */
    await conn.query(
      `
        UPDATE people
        SET
          firstName    = COALESCE(?, firstName),
          lastName     = COALESCE(?, lastName),
          email        = COALESCE(?, email),
          phone        = COALESCE(?, phone),
          dateOfBirth  = COALESCE(?, dateOfBirth),
          addressLine1 = COALESCE(?, addressLine1),
          city         = COALESCE(?, city),
          country      = COALESCE(?, country)
        WHERE id = ?
      `,
      [
        firstName ?? null,
        lastName ?? null,
        normalizedEmail,
        normalizedPhone,
        dateOfBirth || null,
        addressLine1 ?? null,
        city ?? null,
        country ?? null,
        personId,
      ]
    );

    /* --------------------------------------------------
       4) Update CUSTOMERS
    -------------------------------------------------- */
    await conn.query(
      `
        UPDATE customers
        SET
          kycStatus  = COALESCE(?, kycStatus),
          riskRating = COALESCE(?, riskRating)
        WHERE id = ?
      `,
      [kycStatus ?? null, riskRating ?? null, customerId]
    );

    /* --------------------------------------------------
       5) AFTER snapshot
    -------------------------------------------------- */
    const [afterRows] = await conn.query(
      `
        SELECT
          c.id        AS customerId,
          c.kycStatus,
          c.riskRating,
          p.id        AS personId,
          p.firstName,
          p.lastName,
          p.email,
          p.phone,
          p.dateOfBirth,
          p.addressLine1,
          p.city,
          p.country
        FROM customers c
        JOIN people p ON p.id = c.personId
        WHERE c.id = ?
      `,
      [customerId]
    );

    const after = afterRows[0];

    /* --------------------------------------------------
       6) Audit log
    -------------------------------------------------- */
    await logAudit({
      req,
      actionType: "customer.update_profile",
      tableName: "customers",
      recordId: customerId,
      oldValue: before,
      newValue: after,
    });

    await conn.commit();

    return res.json({
      message: "Customer profile updated successfully",
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error("updateCustomerProfile error:", err);

    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Duplicate email detected",
      });
    }

    return res.status(500).json({
      message: "Failed to update customer profile",
    });
  } finally {
    if (conn) conn.release();
  }
}

// export async function updateCustomerProfile(req, res) {
//   const customerId = Number(req.params.id);

//   const {
//     firstName,
//     lastName,
//     email,
//     phone,
//     dateOfBirth,
//     addressLine1,
//     city,
//     country,
//     kycStatus,
//     riskRating,
//   } = req.body || {};

//   // ✅ normalize inputs (avoid false duplicates)
//   const normalizedEmail =
//     typeof email === "string" && email.trim() ? email.trim().toLowerCase() : null;

//  // const normalizedPhone =
//   /*  typeof phone === "string" && phone.trim() ? phone.trim() : null; */
//   const normalizedPhone = phone !== undefined && phone !== null && String(phone).trim() !== ''
//     ? String(phone).trim()
//     : null;

//   let conn;

//   try {
//     conn = await pool.getConnection();
//     await conn.beginTransaction();

//     // 1) BEFORE snapshot
//     const [rows] = await conn.query(
//       `
//         SELECT
//           c.id          AS customerId,
//           c.kycStatus   AS customerKycStatus,
//           c.riskRating  AS customerRiskRating,
//           p.id          AS personId,
//           p.firstName,
//           p.lastName,
//           p.email,
//           p.phone,
//           p.dateOfBirth,
//           p.addressLine1,
//           p.city,
//           p.country
//         FROM customers c
//         JOIN people p ON p.id = c.personId
//         WHERE c.id = ?
//       `,
//       [customerId]
//     );

//     if (!rows.length) {
//       await conn.rollback();
//       return res.status(404).json({ message: "Customer not found" });
//     }

//     const before = rows[0];
//     const personId = before.personId;

//     // ✅ normalize BEFORE values too
//     const beforeEmail = before.email ? String(before.email).trim().toLowerCase() : null;
//     const beforePhone = before.phone ? String(before.phone).trim() : null;

//     // 2) Duplicate guard (ONLY if changed)
//     const emailChanged =
//       normalizedEmail !== null && normalizedEmail !== beforeEmail;

//      const phoneChanged =
//       normalizedPhone !== null && normalizedPhone !== beforePhone;

//     if (emailChanged || phoneChanged) {
//       const conditions = [];
//       const params = [];

//       if (emailChanged) {
//         conditions.push("LOWER(email) = ?");
//         params.push(normalizedEmail);
//       }
//       if (phoneChanged) {
//         conditions.push("phone = ?");
//         params.push(normalizedPhone);
//       }

//       const [dupRows] = await conn.query(
//         `
//           SELECT id
//           FROM People
//           WHERE (${conditions.join(" OR ")})
//             AND id <> ?
//           LIMIT 1
//         `,
//         [...params, personId]
//       );

//       if (dupRows.length > 0) {
//         await conn.rollback();
//         return res.status(409).json({
//           message: "Another customer is already using this email or phone number",
//         });
//       }
//     }

//     // 3) Update People (use normalized values)
//     await conn.query(
//       `
//         UPDATE People
//         SET
//           firstName    = COALESCE(?, firstName),
//           lastName     = COALESCE(?, lastName),
//           email        = COALESCE(?, email),
//           phone        = COALESCE(?, phone),
//           dateOfBirth  = COALESCE(?, dateOfBirth),
//           addressLine1 = COALESCE(?, addressLine1),
//           city         = COALESCE(?, city),
//           country      = COALESCE(?, country)
//         WHERE id = ?
//       `,
//       [
//         firstName ?? null,
//         lastName ?? null,
//         normalizedEmail,          // ✅ normalized
//         normalizedPhone,          // ✅ normalized
//         dateOfBirth || null,
//         addressLine1 ?? null,
//         city ?? null,
//         country ?? null,
//         personId,
//       ]
//     );

//     // 4) Update Customers
//     await conn.query(
//       `
//         UPDATE Customers
//         SET
//           kycStatus  = COALESCE(?, kycStatus),
//           riskRating = COALESCE(?, riskRating)
//         WHERE id = ?
//       `,
//       [kycStatus ?? null, riskRating ?? null, customerId]
//     );

//     // 5) AFTER snapshot
//     const [afterRows] = await conn.query(
//       `
//         SELECT
//           c.id          AS customerId,
//           c.kycStatus   AS customerKycStatus,
//           c.riskRating  AS customerRiskRating,
//           p.id          AS personId,
//           p.firstName,
//           p.lastName,
//           p.email,
//           p.phone,
//           p.dateOfBirth,
//           p.addressLine1,
//           p.city,
//           p.country
//         FROM Customers c
//         JOIN people p ON p.id = c.personId
//         WHERE c.id = ?
//       `,
//       [customerId]
//     );

//     const after = afterRows[0];

//     // 6) Audit
//     await logAudit({
//       req,
//       actionType: "customer.update_profile",
//       tableName: "Customers",
//       recordId: customerId,
//       oldValue: before,
//       newValue: after,
//     });

//     await conn.commit();
//     return res.json({ message: "Customer profile updated" });
//   } catch (err) {
//     if (conn) await conn.rollback();
//     console.error("updateCustomerProfile error:", err);

//     if (err.code === "ER_DUP_ENTRY") {
//       return res.status(409).json({
//         message: "Another customer is already using this email or phone number",
//       });
//     }

//     return res.status(500).json({ message: "Failed to update customer profile" });
//   } finally {
//     if (conn) conn.release();
//   }
// }


export async function listCustomerAccounts(req, res) {
  try {
    const { id } = req.params; // customerId

    const rows = await safeQuery(
      `
        SELECT
          a.id,
          a.accountNumber,
          a.accountType,
          a.accountStatus,
          a.currency,
          a.currentBalance AS balance,
          a.openedAt,
          a.createdAt
        FROM Accounts a
        WHERE a.customerId = ?
        ORDER BY a.openedAt ASC, a.id ASC
      `,
      [id],
      [],
      "listCustomerAccounts"
    );

    return res.json({ accounts: rows });
  } catch (err) {
    console.error("listCustomerAccounts fatal error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load customer accounts" });
  }
}


export async function listCustomerLoans(req, res) {
  try {
    const { id } = req.params; // customerId

    const rows = await safeQuery(
      `
        SELECT
          l.id,
          l.loanType,
          l.amount           AS principalAmount,
          l.interestRate,
          l.termMonths,
          l.status,
          l.startDate,
          l.endDate,
          l.createdAt
        FROM loans l
        WHERE l.customerId = ?
        ORDER BY l.createdAt DESC
      `,
      [id],
      [],
      "listCustomerLoans"
    );

    return res.json({ loans: rows });
  } catch (err) {
    console.error("listCustomerLoans fatal error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load customer loans" });
  }
}



export async function listCustomerTransactions(req, res) {
  try {
    const { id } = req.params; // customerId

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 25;
    const offset = (page - 1) * limit;

    // total count
    const countRows = await safeQuery(
      `
        SELECT COUNT(*) AS total
        FROM transactions t
        JOIN tccounts a ON a.id = t.accountId
        WHERE a.customerId = ?
      `,
      [id],
      [{ total: 0 }],
      "listCustomerTransactions.count"
    );
    const total = countRows[0]?.total || 0;

    // paginated list
    const rows = await safeQuery(
      `
        SELECT
          t.id,
          t.accountId,
          a.accountNumber,
          t.transactionType,
          t.amount,
          t.currency,
          t.balanceAfter,
          t.description,
          t.reference,
          t.createdByUserId,
          t.createdAt
        FROM transactions t
        JOIN accounts a ON a.id = t.accountId
        WHERE a.customerId = ?
        ORDER BY t.createdAt DESC, t.id DESC
        LIMIT ? OFFSET ?
      `,
      [id, limit, offset],
      [],
      "listCustomerTransactions.list"
    );

    // optional: add signedAmount if you want debits negative, credits positive
    const data = rows.map((row) => ({
      ...row,
      signedAmount:
        row.transactionType === "debit"
          ? -Number(row.amount || 0)
          : Number(row.amount || 0),
    }));

    return res.json({
      data,
      total,
      page,
      limit,
    });
  } catch (err) {
    console.error("listCustomerTransactions fatal error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load customer transactions" });
  }
}



export async function listCustomerDocumentsHistory(req, res) {
  const customerId = Number(req.params.id);

  if (!customerId) {
    return res.status(400).json({ message: "Invalid customer id" });
  }

  try {
    // ✅ matches your IdentityDocuments schema exactly
    const [rows] = await pool.query(
      `
        SELECT 
          d.id,
          d.customerId,
          d.documentType,
          d.countryCode,
          d.documentNumber,
          d.issueDate,
          d.expiryDate,
          d.status,
          d.rejectionReason,
          d.frontImageUrl,
          d.backImageUrl,
          d.verifiedByEmployeeId,
          d.createdAt,
          d.updatedAt,

          -- optional: if your Users table has employeeId (common), show reviewer email
          u.email AS verifiedByEmail

        FROM identityDocuments d
        LEFT JOIN users u
          ON u.employeeId = d.verifiedByEmployeeId
        WHERE d.customerId = ?
        ORDER BY d.createdAt DESC, d.id DESC
      `,
      [customerId]
    );

    // ✅ audit view
    await logAudit({
      req,
      actionType: "kyc.view_documents",
      tableName: "IdentityDocuments",
      recordId: customerId,
      oldValue: null,
      newValue: { customerId, viewedCount: rows.length },
    });

    return res.json({ documents: rows });
  } catch (err) {
    console.error("listCustomerDocumentsHistory error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load customer document history" });
  }
}


export async function getCustomerLoginEvents(req, res) {
  const customerId = Number(req.params.id);
  const page = parseInt(req.query.page, 10) || 1;
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const offset = (page - 1) * limit;

  try {
    const [[u]] = await pool.query(
      `SELECT id AS userId, email FROM Users WHERE customerId = ? LIMIT 1`,
      [customerId]
    );

    if (!u) return res.status(404).json({ message: "Customer user not found" });

    const [events] = await pool.query(
      `
      SELECT id, userId, ipAddress, userAgent, isSuccessful, suspiciousReason, createdAt
      FROM loginEvents
      WHERE userId = ?
      ORDER BY createdAt DESC, id DESC
      LIMIT ? OFFSET ?
      `,
      [u.userId, limit, offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM loginEvents WHERE userId = ?`,
      [u.userId]
    );

    return res.json({ user: u, events, total, page, limit });
  } catch (err) {
    console.error("getCustomerLoginEvents error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function getCustomerLastActivity(req, res) {
  const customerId = Number(req.params.id);

  try {
    const [[u]] = await pool.query(
      `SELECT id AS userId, email FROM users WHERE customerId = ? LIMIT 1`,
      [customerId]
    );

    if (!u) return res.status(404).json({ message: "Customer user not found" });

    const [rows] = await pool.query(
      `
      SELECT id, userId, ipAddress, userAgent, isSuccessful, suspiciousReason, createdAt
      FROM loginEvents
      WHERE userId = ? AND isSuccessful = 1
      ORDER BY createdAt DESC, id DESC
      LIMIT 1
      `,
      [u.userId]
    );

    return res.json({ user: u, lastEvent: rows[0] || null });
  } catch (err) {
    console.error("getCustomerLastActivity error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}



