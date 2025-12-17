const express = require("express");
const cors = require("cors");

const { router: invoicesRouter, INVOICES } = require("./routes/invoices");
const { startUSDTListener } = require("./chains/usdtListener");
const { startBTCWatcher } = require("./chains/btcListener");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "SirePay backend LIVE" });
});

app.use("/api/invoices", invoicesRouter);

// START BLOCKCHAIN LISTENERS
startUSDTListener({ invoicesStore: INVOICES });
startBTCWatcher({ invoicesStore: INVOICES });

module.exports = app;
