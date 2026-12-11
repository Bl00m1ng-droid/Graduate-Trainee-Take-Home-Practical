import express from "express";

import pool from "../config/db.js";
import calculateFee from "../utils/fee.js";

const router = express.Router();

const STATUSES = ["PENDING", "PAID", "FAILED", "CANCELLED"];

// ids in the URL must be positive whole numbers, otherwise Postgres throws an error
const isId = (value) => /^[1-9]\d{0,14}$/.test(value);

router.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  } catch (error) {
    res.status(503).json({ status: "error", message: "Database unavailable" });
  }
});

// (extra) fills the "Sender" dropdown on the web page
router.get("/customers", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT cust_id, first_name, last_name FROM customers ORDER BY cust_id"
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: "Could not retrieve customers" });
  }
});

router.get("/customers/:id/recipients", async (req, res) => {
  if (!isId(req.params.id)) return res.json([]);

  try {
    const result = await pool.query(
      "SELECT * FROM recipients WHERE customer_id = $1 ORDER BY recipient_id",
      [req.params.id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: "Could not retrieve recipients" });
  }
});

router.post("/transfers", async (req, res) => {
  const { customerId, recipientId, amount } = req.body || {};

  // 1. validate the input
  if (!Number.isInteger(customerId) || customerId < 1) {
    return res.status(400).json({ message: "customerId must be a positive whole number" });
  }
  if (!Number.isInteger(recipientId) || recipientId < 1) {
    return res.status(400).json({ message: "recipientId must be a positive whole number" });
  }

  let fee;
  try {
    fee = calculateFee(amount);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
  const total = Number((Number(amount) + fee).toFixed(2));

  try {
    // 2. the customer must exist
    const customer = await pool.query(
      "SELECT 1 FROM customers WHERE cust_id = $1",
      [customerId]
    );
    if (customer.rowCount === 0) {
      return res.status(400).json({ message: "Customer does not exist" });
    }

    // 3. the recipient must belong to that customer
    const recipient = await pool.query(
      "SELECT 1 FROM recipients WHERE recipient_id = $1 AND customer_id = $2",
      [recipientId, customerId]
    );
    if (recipient.rowCount === 0) {
      return res.status(400).json({ message: "Recipient not found for this customer" });
    }

    // 4. save it as PENDING
    const result = await pool.query(
      `
      INSERT INTO transfers
        (customer_id, recipient_id, amount, fee, total, transfer_status)
      VALUES ($1, $2, $3, $4, $5, 'PENDING')
      RETURNING *
      `,
      [customerId, recipientId, amount, fee, total]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not create transfer" });
  }
});


router.get("/transfers/:id", async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ message: "Transfer not found" });
  }

  try {
    const result = await pool.query(
      "SELECT * FROM transfers WHERE transfer_id = $1",
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Transfer not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: "Could not retrieve transfer" });
  }
});


router.patch("/transfers/:id/cancel", async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ message: "Transfer not found" });
  }

  try {
    // Only updates while the transfer is still PENDING (safe if two requests arrive together)
    const result = await pool.query(
      `
      UPDATE transfers
      SET transfer_status = 'CANCELLED'
      WHERE transfer_id = $1 AND transfer_status = 'PENDING'
      RETURNING *
      `,
      [req.params.id]
    );

    if (result.rowCount === 1) {
      return res.json(result.rows[0]);
    }

    // Nothing updated: it either doesn't exist (404) or isn't PENDING (409)
    const exists = await pool.query(
      "SELECT 1 FROM transfers WHERE transfer_id = $1",
      [req.params.id]
    );
    if (exists.rowCount === 0) {
      return res.status(404).json({ message: "Transfer not found" });
    }
    res.status(409).json({ message: "Only pending transfers can be cancelled" });
  } catch (error) {
    res.status(500).json({ message: "Could not cancel transfer" });
  }
});


router.get("/customers/:id/transfers", async (req, res) => {
  const status = req.query.status ? String(req.query.status).toUpperCase() : null;

  if (status && !STATUSES.includes(status)) {
    return res.status(400).json({ message: `status must be one of ${STATUSES.join(", ")}` });
  }
  if (!isId(req.params.id)) return res.json([]);

  try {
    const result = await pool.query(
      `
      SELECT *
      FROM transfers
      WHERE customer_id = $1
        AND ($2::text IS NULL OR transfer_status = $2)
      ORDER BY created_at DESC, transfer_id DESC
      `,
      [req.params.id, status]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: "Could not retrieve customer transfers" });
  }
});

export default router;
