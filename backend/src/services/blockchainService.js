const { ethers } = require("ethers");

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const ABI = require("../../../blockchain/artifacts/contracts/DrugTraceability.sol/DrugTraceability.json").abi;

const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

const privateKey = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

const wallet = new ethers.Wallet(privateKey, provider);

const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, wallet);

async function registerCommande(commandeId, description) {
  const tx = await contract.registerCommande(commandeId, description);
  await tx.wait();
  return tx.hash;
}

async function registerAlert(commandeId, alertType) {
  const tx = await contract.reportAlert(commandeId, alertType);
  await tx.wait();
  return tx.hash;
}

module.exports = { registerCommande, registerAlert };