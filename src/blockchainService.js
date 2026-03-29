const { ethers } = require("ethers");
require("dotenv").config();
console.log("PRIVATE_KEY (length):", process.env.PRIVATE_KEY.length);
console.log("PRIVATE_KEY (first 10 chars):", process.env.PRIVATE_KEY.slice(0, 10));
console.log("PRIVATE_KEY =", process.env.PRIVATE_KEY);
console.log("RPC_URL =", process.env.RPC_URL);
console.log("CONTRACT_ADDRESS =", process.env.CONTRACT_ADDRESS);

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

const contractABI = require("../blockchain/artifacts/contracts/SensorDataV1.sol/PharmaMonitor.json").abi;
const contractAddress = process.env.CONTRACT_ADDRESS;

const sensorContract = new ethers.Contract(contractAddress, contractABI, wallet);

async function saveToBlockchain(lotId, value) {
  try {
    const tx = await sensorContract.checkAndStore(
      lotId,
      Math.round(value.temperature * 100), // on peut multiplier pour gérer décimales
      Math.round(value.humidity * 100),
    );
    await tx.wait();
    console.log(`🟢 ${lotId} → valeur critique sauvegardée sur blockchain`);
  } catch (err) {
    console.error("❌ Erreur blockchain :", err.message);
  }
}

module.exports = {  saveToBlockchain };