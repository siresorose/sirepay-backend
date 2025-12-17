const { ethers } = require("ethers");

const USDT_ABI = [
  "event Transfer(address indexed from, address indexed to, uint256 value)"
];

function startUSDTListener({ invoicesStore }) {
  const provider = new ethers.JsonRpcProvider(process.env.ALCHEMY_ETH_RPC);

  const usdt = new ethers.Contract(
    process.env.USDT_CONTRACT,
    USDT_ABI,
    provider
  );

  console.log("🟢 USDT listener started");

  // Listen for USDT transfers
  usdt.on("Transfer", async (from, to, value, event) => {
    const amount = Number(value) / 1e6; // USDT has 6 decimals
    const txHash = event.transactionHash;

    for (const invoice of invoicesStore.values()) {
      if (invoice.currency !== "USDT") continue;
      if (invoice.status === "PAID") continue;

      const matchesMerchant =
        to.toLowerCase() === invoice.merchant.address.toLowerCase() &&
        amount === invoice.merchant.receivesUsd;

      const matchesCustomerFee =
        to.toLowerCase() === invoice.sirepay.serviceAddress.toLowerCase() &&
        amount === invoice.sirepay.customerFeeUsd;

      const matchesAcceptanceFee =
        to.toLowerCase() === invoice.sirepay.acceptanceAddress.toLowerCase() &&
        amount === invoice.sirepay.acceptanceFeeUsd;

      if (matchesMerchant || matchesCustomerFee || matchesAcceptanceFee) {
        invoice.payments.push({
          to,
          amount,
          txHash,
          confirmations: 0
        });

        console.log(`💰 USDT transfer detected for invoice ${invoice.id}`);
      }
    }
  });

  // Track confirmations
  provider.on("block", async (blockNumber) => {
    const required = Number(process.env.CONFIRMATIONS_REQUIRED || 12);

    for (const invoice of invoicesStore.values()) {
      if (invoice.status === "PAID") continue;
      if (!invoice.payments.length) continue;

      for (const payment of invoice.payments) {
        const receipt = await provider.getTransactionReceipt(payment.txHash);
        if (!receipt || !receipt.blockNumber) continue;
        payment.confirmations = blockNumber - receipt.blockNumber;
      }

      const merchantPaid = invoice.payments.some(
        p => p.amount === invoice.merchant.receivesUsd && p.confirmations >= required
      );

      const servicePaid = invoice.payments.some(
        p => p.amount === invoice.sirepay.customerFeeUsd && p.confirmations >= required
      );

      const acceptancePaid = invoice.payments.some(
        p => p.amount === invoice.sirepay.acceptanceFeeUsd && p.confirmations >= required
      );

      if (merchantPaid && servicePaid && acceptancePaid) {
        invoice.status = "PAID";
        console.log(`✅ INVOICE PAID: ${invoice.id}`);
      }
    }
  });
}

module.exports = { startUSDTListener };

