const bitcoin = require("bitcoinjs-lib");
const bip32 = require("bip32");

const NETWORK = bitcoin.networks.bitcoin; // mainnet

function deriveBTCAddress(xpub, index = 0) {
  const node = bip32.fromBase58(xpub, NETWORK);
  const child = node.derive(0).derive(index); // m/0/index
  const { address } = bitcoin.payments.p2wpkh({
    pubkey: child.publicKey,
    network: NETWORK,
  });
  return address;
}

module.exports = { deriveBTCAddress };
