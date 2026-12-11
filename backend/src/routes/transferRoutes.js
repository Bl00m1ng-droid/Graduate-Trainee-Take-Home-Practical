import express from "express";

import pool from "../config/db.js";
import calculateFee from "../utils/fee.js";

const router = express.Router();

router.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      status: "ok",
    });
  } catch (error) {
    res.status(503).json({
      status: "error",
      message: "Database unavailable",
    });
  }
});


router.get("/customers/:id/recipients", async (req, res) => {
  const customerId = Number(req.params.id);

  try {
    const result = await pool.query(
      `
        SELECT *
        FROM recipients
        WHERE customer_id = $1
      `,
      [customerId]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({
      message: "Could not retrieve recipients",
    });
  }
});


router.post("/transfers", async (req, res) => {
  const { customerId, recipientId, amount } = req.body;

  try {
    const fee = calculateFee(amount);

    const total = Number(
      (amount + fee).toFixed(2)
    );

    const result = await pool.query(
      `
      INSERT INTO transfers
      (
        customer_id,
        recipient_id,
        amount,
        fee,
        total,
        status
      )
      VALUES
      (
        $1,
        $2,
        $3,
        $4,
        $5,
        'PENDING'
      )
      RETURNING *
      `,
      [
        customerId,
        recipientId,
        amount,
        fee,
        total,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});


router.get("/transfers/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT *
      FROM transfers
      WHERE transfer_id = $1
      `,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Transfer not found",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({
      message: "Could not retrieve transfer",
    });
  }
});


router.patch("/transfers/:id/cancel", async (req, res) => {
  try {
    const result = await pool.query(
      `
      UPDATE transfers
      SET status = 'CANCELLED'
      WHERE transfer_id = $1
      AND status = 'PENDING'
      RETURNING *
      `,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(409).json({
        message:
          "Only pending transfers can be cancelled",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({
      message: "Could not cancel transfer",
    });
  }
});


router.get("/customers/:id/transfers", async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT *
      FROM transfers
      WHERE customer_id = $1
      ORDER BY created_at DESC
      `,
      [req.params.id]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({
      message:
        "Could not retrieve customer transfers",
    });
  }
});

export default router;