function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * FINAL FEE MODEL
 * - Merchant acceptance fee: 3% (merchant absorbs)
 * - Customer service fee: 1% (min $0.50)
 * - Customer pays invoice + 1% only
 */
function calculateInvoiceFees(invoiceUsd) {
  if (!invoiceUsd || invoiceUsd <= 0) {
    throw new Error("Invalid invoice amount");
  }

  const acceptanceFeeUsd = invoiceUsd * 0.03; // merchant pays
  const customerFeeUsd = Math.max(invoiceUsd * 0.01, 0.5); // customer pays

  const merchantNetUsd = invoiceUsd - acceptanceFeeUsd;
  const totalCustomerPaysUsd = invoiceUsd + customerFeeUsd;

  return {
    invoiceUsd: round2(invoiceUsd),
    acceptanceFeeUsd: round2(acceptanceFeeUsd),
    customerFeeUsd: round2(customerFeeUsd),
    merchantNetUsd: round2(merchantNetUsd),
    totalCustomerPaysUsd: round2(totalCustomerPaysUsd),
  };
}

module.exports = { calculateInvoiceFees };
