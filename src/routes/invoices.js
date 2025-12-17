const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { calculateInvoiceFees } = require("../utils/fees");

const router = express.Router();

// SINGLE SOURCE OF TRUTH — DECLARED ONCE
const INVOICES = new Map();

/**
 * POST /api/invoices
 * body:
 * {
 *   amountUsd: number,
 *   currency: "USDT" | "BTC",
 *   merchantAddress: string
 * }
 */
router.post("/", (req, res) => {
  try {
    const { amountUsd, currency, merchantAddress } = req.body;

    if (!amountUsd || amountUsd <= 0)
      return res.status(400).json({ error: "Invalid amountUsd" });

    if (!["USDT", "BTC"].includes(currency))
      return res.status(400).json({ error: "Unsupported currency" });

    if (!merchantAddress)
      return res.status(400).json({ error: "merchantAddress required" });

    const fees = calculateInvoiceFees(Number(amountUsd));
    const id = uuidv4();

    const invoice = {
      id,
      currency,
      status: "PENDING",
      createdAt: new Date().toISOString(),

      merchant: {
        address: merchantAddress,
        receivesUsd: fees.merchantNetUsd,
      },

      sirepay: {
        acceptanceFeeUsd: fees.acceptanceFeeUsd,
        customerFeeUsd: fees.customerFeeUsd,

        // PLACEHOLDERS (we wire real addresses next)
        acceptanceAddress: process.env.SIREPAY_ETH_ACCEPTANCE_ADDRESS || "",
        serviceAddress: process.env.SIREPAY_ETH_SERVICE_ADDRESS || ""
      },

      customer: {
        totalUsd: fees.totalCustomerPaysUsd,
      },

      payments: []
    };

    INVOICES.set(id, invoice);
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:id", (req, res) => {
  const invoice = INVOICES.get(req.params.id);
  if (!invoice) return res.status(404).json({ error: "Not found" });
  res.json(invoice);
});

// EXPORT BOTH — ROUTER + STORE
module.exports = {
  router,
  INVOICES
};

