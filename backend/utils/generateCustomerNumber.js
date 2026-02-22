// // backend/utils/generateCustomerNumber.js
// import { pool } from "../config/db.js";

// /**
//  * Generate the next customer number like:
//  *   CUST-000001, CUST-000002, ...
//  *
//  * It looks at the MAX numeric part in the whole table,
//  * so it never collides even if older rows are out of order.
//  *
//  * Works with a transaction connection (conn) or with the pool.
//  */
// export async function generateCustomerNumber(conn) {
//   const db = conn || pool;

//   // Get the highest numeric part from ALL rows that look like CUST-xxxxxx
//   const [rows] = await db.query(
//     `
//       SELECT COALESCE(
//                MAX(CAST(SUBSTRING(customerNumber, 6, 6) AS UNSIGNED)),
//                0
//              ) AS maxNum
//       FROM Customers
//       WHERE customerNumber LIKE 'CUST-%'
//     `
//   );

//   const currentMax = rows[0]?.maxNum || 0;   // e.g. 11 if you have CUST-000011
//   const nextNumeric = currentMax + 1;        // -> 12
//   const numStr = String(nextNumeric).padStart(6, "0"); // "000012"

//   return `CUST-${numStr}`;                   // "CUST-000012"
// }






// backend/utils/generateCustomerNumber.js
import { pool } from "../config/db.js";

/**
 * Generate a unique customer number like CUST-1234567
 * Will loop until it finds a free number (with a safety limit).
 */
export async function generateCustomerNumber(conn) {
  const db = conn || pool;

  let attempts = 0;

  while (true) {
    attempts++;
    if (attempts > 10) {
      throw new Error("Failed to generate unique customer number after 10 attempts");
    }

    // 7-digit random number => CUST-1234567
    const random = Math.floor(1000000 + Math.random() * 9000000);
    const candidate = `CUST-${random}`;

    const [rows] = await db.query(
      "SELECT id FROM Customers WHERE customerNumber = ? LIMIT 1",
      [candidate]
    );

    if (rows.length === 0) {
      // it's free, we can use it
      return candidate;
    }

    // otherwise loop again and try another random
  }
}
