import { ethers } from "ethers";

const CONTRACT_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

const ABI = [
  "function reportAlert(string commandeId, string alertType) public",
  "function getAlertsByCommande(string commandeId) public view returns (uint256[])",
  "function getAlert(uint256 index) public view returns (string, string, address, uint256)",
  "function getAlertsCount() public view returns (uint256)"
];

const HARDHAT_CHAIN_ID = 31337;

// Utilise le wallet MetaMask de l'admin pour signer
async function getContract() {
  if (!window.ethereum) throw new Error("MetaMask non détecté");

  const provider = new ethers.BrowserProvider(window.ethereum);
  const network = await provider.getNetwork();

  if (Number(network.chainId) !== HARDHAT_CHAIN_ID) {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x7A69" }], // 31337 en hex
      });
    } catch (switchError) {
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: "0x7A69",
            chainName: "Hardhat Local",
            rpcUrls: ["http://127.0.0.1:8545"],
            nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
          }],
        });
      } else {
        throw switchError;
      }
    }
  }

  const signer = await provider.getSigner();
  return new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
}

// L'admin signe l'alerte sur la blockchain
export async function signAlertOnChain(commandeId, alertType) {
  const contract = await getContract();
  const tx = await contract.reportAlert(commandeId, alertType);
  await tx.wait();
  return tx.hash;
}

// Récupérer les alertes d'une commande depuis la blockchain
export async function getAlertsByCommande(commandeId) {
  const contract = await getContract();
  const indexes = await contract.getAlertsByCommande(commandeId);

  const alerts = [];
  for (let index of indexes) {
    const [cId, alertType, sender, timestamp] = await contract.getAlert(index);
    alerts.push({
      commandeId: cId,
      alertType,
      sender,
      timestamp: Number(timestamp),
    });
  }

  return alerts;
}