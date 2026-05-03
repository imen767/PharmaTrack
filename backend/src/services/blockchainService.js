const { ethers } = require("ethers");

const ABI = [
  "function reportAlert(string commandeId, string alertType) public",
  "function registerCommande(string commandeId, string description) public",
  "event AlertReported(string indexed commandeId, string indexed alertType, address sender, uint256 timestamp)",
  "event CommandeRegistered(string indexed commandeId, string description, uint256 timestamp)",
];

const CONTRACT_ADDRESS   = process.env.CONTRACT_ADDRESS       || "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
const RPC_URL            = process.env.BLOCKCHAIN_RPC_URL     || "http://127.0.0.1:8545";
const SIGNER_PRIVATE_KEY = process.env.BLOCKCHAIN_PRIVATE_KEY ||
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

let provider = null;
let signer   = null;
let contract = null;
let available = null; // null = pas encore testé, true/false = résultat du test

// ── Test unique de disponibilité au premier appel ───────────────
async function checkAvailability() {
  if (available !== null) return available;
  try {
    const http = require("http");
    await new Promise((resolve, reject) => {
      const req = http.request(RPC_URL, { method: "POST",
        headers: { "Content-Type": "application/json" },
        timeout: 1500,
      }, (res) => resolve(res));
      req.on("error", reject);
      req.on("timeout", () => { req.destroy(); reject(new Error("timeout")); });
      req.write(JSON.stringify({ jsonrpc: "2.0", method: "eth_chainId", params: [], id: 1 }));
      req.end();
    });
    available = true;
  } catch {
    available = false;
  }
  return available;
}

function getContract() {
  if (contract) return contract;
  try {
    // staticNetwork évite la détection réseau automatique (qui spamme les logs)
    provider = new ethers.JsonRpcProvider(RPC_URL, undefined, { staticNetwork: true });
    signer   = new ethers.Wallet(SIGNER_PRIVATE_KEY, provider);
    contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
    console.log("⛓️  Blockchain service connecté →", CONTRACT_ADDRESS);
  } catch (e) {
    console.warn("⚠️  Blockchain service non disponible:", e.message);
  }
  return contract;
}

let localNonce = null;
let txQueue    = Promise.resolve();

function enqueue(fn) {
  txQueue = txQueue.then(() => fn().catch(() => null));
  return txQueue;
}

async function sendTx(method, ...args) {
  // Si blockchain indisponible, on ne tente même pas (pas de spam)
  const ok = await checkAvailability();
  if (!ok) return null;

  return new Promise((resolve) => {
    enqueue(async () => {
      try {
        const c = getContract();
        if (!c) { resolve(null); return; }

        if (localNonce === null) {
          localNonce = await provider.getTransactionCount(signer.address, "latest");
        }
        const nonce = localNonce++;
        const tx      = await c[method](...args, { nonce });
        const receipt = await tx.wait();
        resolve(receipt.hash);
      } catch (e) {
        localNonce = null;
        console.warn(`⚠️  ${method} failed:`, e.message.split("\n")[0]);
        resolve(null);
      }
    });
  });
}

async function reportAlertOnChain(commandeId, alertType) {
  const hash = await sendTx("reportAlert", String(commandeId), String(alertType));
  if (hash) console.log(`⛓️  Alert on-chain [${alertType}] tx:`, hash);
  return hash;
}

async function registerCommandeOnChain(commandeId, description) {
  const hash = await sendTx("registerCommande", String(commandeId), String(description));
  if (hash) console.log(`⛓️  Commande on-chain [${commandeId}] tx:`, hash);
  return hash;
}

module.exports = { reportAlertOnChain, registerCommandeOnChain };
