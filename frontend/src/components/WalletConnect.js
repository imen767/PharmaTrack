import { useState } from "react";
import api from "../services/api";

function WalletConnect() {
  const [wallet, setWallet] = useState(null);
  const [message, setMessage] = useState("");

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        setMessage("MetaMask not installed");
        return;
      }

      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      const walletAddress = accounts[0];
      setWallet(walletAddress);

      // Send wallet to backend
      const res = await api.post("/auth/wallet", {
        walletAddress,
        role: "MANUFACTURER", // pour l’instant fixe
        nameU: "Wallet User",
      });

      setMessage(res.data.message);
    } catch (error) {
      console.error(error);
      setMessage("Wallet connection failed");
    }
  };

  return (
    <div style={{ margin: "20px 0" }}>
      {!wallet ? (
        <button onClick={connectWallet}>
          Connect Wallet
        </button>
      ) : (
        <p><strong>Connected wallet:</strong> {wallet}</p>
      )}

      {message && <p>{message}</p>}
    </div>
  );
}

export default WalletConnect;
