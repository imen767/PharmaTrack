const { ethers } = require("ethers");

const ABI = [
  "function getAlertsCount() public view returns (uint256)",
  "function getAlert(uint256 index) public view returns (string commandeId, string alertType, address sender, uint256 timestamp)",
  "function getCommande(string commandeId) public view returns (string description, uint256 timestamp)",
];

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
const RPC_URL          = process.env.BLOCKCHAIN_RPC_URL || "http://127.0.0.1:8545";

async function main() {
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

  console.log("\n⛓️  === VÉRIFICATION BLOCKCHAIN ===\n");

  // ── Alertes enregistrées ──────────────────────────────────────
  const count = await contract.getAlertsCount();
  console.log(`📋 Total alertes on-chain : ${count}\n`);

  for (let i = 0; i < count; i++) {
    const [commandeId, alertType, sender, timestamp] = await contract.getAlert(i);
    const date = new Date(Number(timestamp) * 1000).toLocaleString("fr-FR");
    console.log(`  [${i}] ${alertType.padEnd(12)} | commande: ${commandeId} | par: ${sender} | ${date}`);
  }

  // ── Commande DELIVERED ────────────────────────────────────────
  const cmdId = process.argv[2];
  if (cmdId) {
    console.log(`\n📦 Commande on-chain : ${cmdId}`);
    try {
      const [description, timestamp] = await contract.getCommande(cmdId);
      if (timestamp > 0) {
        const date = new Date(Number(timestamp) * 1000).toLocaleString("fr-FR");
        console.log(`  Description : ${description}`);
        console.log(`  Enregistrée : ${date}`);
      } else {
        console.log("  ❌ Non enregistrée sur la blockchain");
      }
    } catch (e) {
      console.log("  ❌ Erreur :", e.message);
    }
  }

  console.log("\n✅ Vérification terminée\n");
}

main().catch(console.error);
