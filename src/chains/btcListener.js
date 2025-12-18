const axios = require("axios");
const { pool } = require("../db");
console.log("BTC watcher pool:", !!pool);

const API = "https://blockstream.info/api";
const CONFIRMATIONS = Number(process.env.BTC_CONFIRMATIONS_REQUIRED || 3);

function norm(a) {
  return (a || "").toLowerCase();
}

async function getTipHeight() {
  const { data } = await axios.get(`${API}/blocks/tip/height`);
  return data;
}

async function checkBTCInvoice(invoice) {
  if (invoice.status === "PAID") return;
  if (!invoice.required_outputs) return;

  // We watch the merchant BTC address
  const merchantOut = invoice.required_outputs.find(o => o.role === "merchant");
  if (!merchantOut) return;

  const addr = merchantOut.address;
  const txs = await axios.get(`${API}/address/${addr}/txs`);
  const tip = await getTipHeight();

  for (const tx of txs.data) {
    if (!tx.status.confirmed) continue;

    const confs = tip - tx.status.block_height + 1;
    if (confs < CONFIRMATIONS) continue;

    const outAddrs = (tx.vout || [])
      .map(v => norm(v.scriptpubkey_address))
      .filter(Boolean);

    const allPresent = invoice.required_outputs.every(o =>
      outAddrs.includes(norm(o.address))
    );

    if (allPresent) {
      await pool.query(
        `UPDATE public.invoices
         SET status='PAID', paid_tx_hash=$2
         WHERE id=$1 AND status!='PAID'`,
        [invoice.id, tx.txid]
      );
      console.log(`✅ BTC PAID ${invoice.id} tx=${tx.txid}`);
      return;
    }
  }
}

async function startBTCWatcher() {
  console.log("🟠 BTC watcher started");

  setInterval(async () => {
    try {
      const { rows } = await pool.query(
        `SELECT * FROM public.invoices
         WHERE currency='BTC' AND status!='PAID'`
      );

      for (const inv of rows) {
        await checkBTCInvoice(inv);
      }
    } catch (err) {
      console.error("BTC watcher error:", err.message);
    }
  }, 30000);
}

module.exports = { startBTCWatcher };

