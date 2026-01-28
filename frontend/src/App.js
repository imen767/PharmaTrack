import { useEffect, useState } from "react";
import api from "./services/api";
import Header from "./components/Header";
import LotList from "./components/LotList";
import WalletConnect from "./components/WalletConnect";

function App() {
  const [user, setUser] = useState(null);
  const [lots, setLots] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkWallet = async () => {
      try {
        if (!window.ethereum) {
          setLoading(false);
          return;
        }

        const accounts = await window.ethereum.request({
          method: "eth_accounts",
        });

        if (accounts.length > 0) {
          const res = await api.post("/auth/wallet", {
            walletAddress: accounts[0],
          });

          // 🔴 CORRECTION ICI
          setUser(res.data);
        }
      } catch (err) {
        console.error("Wallet check error:", err);
      } finally {
        setLoading(false);
      }
    };

    checkWallet();
  }, []);

  useEffect(() => {
    if (!user) return;

    api.get("/lots")
      .then((res) => setLots(res.data))
      .catch((err) => console.error(err));
  }, [user]);

  if (loading) {
    return <p style={{ padding: "20px" }}>Loading...</p>;
  }

  return (
    <div>
      <Header />

      {!user ? (
        <WalletConnect onConnect={setUser} />
      ) : (
        <LotList lots={lots} />
      )}
    </div>
  );
}

export default App;
