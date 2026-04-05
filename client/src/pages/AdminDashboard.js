import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { ethers } from "ethers";
import ChatPanel from "../components/ChatPanel";
import ProductsPage from "../components/ProductsPage";
import TransportersPage from "../components/TransportersPage";
import "../css/AdminDashboard.css";

const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const contractABI = [
  {
    inputs: [
      { internalType: "string", name: "_alertKey", type: "string" },
      { internalType: "string", name: "_commandId", type: "string" },
      { internalType: "string", name: "_alertType", type: "string" },
      { internalType: "uint256", name: "_value", type: "uint256" },
      { internalType: "uint256", name: "_threshold", type: "uint256" },
    ],
    name: "recordAlert",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "string", name: "_alertKey", type: "string" }],
    name: "isAlertConfirmed",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "getAlertsCount",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "index", type: "uint256" }],
    name: "getAlert",
    outputs: [
      { internalType: "string", name: "alertKey", type: "string" },
      { internalType: "string", name: "commandId", type: "string" },
      { internalType: "string", name: "alertType", type: "string" },
      { internalType: "uint256", name: "value", type: "uint256" },
      { internalType: "uint256", name: "threshold", type: "uint256" },
      { internalType: "address", name: "confirmedBy", type: "address" },
      { internalType: "uint256", name: "confirmedAt", type: "uint256" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "string", name: "commandId", type: "string" },
      { indexed: true, internalType: "string", name: "alertType", type: "string" },
      { indexed: false, internalType: "string", name: "alertKey", type: "string" },
      { indexed: false, internalType: "uint256", name: "value", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "threshold", type: "uint256" },
      { indexed: false, internalType: "address", name: "confirmedBy", type: "address" },
      { indexed: false, internalType: "uint256", name: "confirmedAt", type: "uint256" },
    ],
    name: "AlertRecorded",
    type: "event",
  },
];

const AdminDashboard = () => {
  const [page, setPage] = useState("dashboard");
  const [stats, setStats] = useState({
    transportersCount: 0,
    totalCommands: 0,
    delivered: 0,
    successRate: 0,
  });
  const [transporters, setTransporters] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [walletAddress, setWalletAddress] = useState(null);
  const [activeChatTransporter, setActiveChatTransporter] = useState(null);

  const confirmedKeysRef = useRef(new Set());

  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  const adminName = currentUser?.name || "Admin";

  // ================= CHARGER ALERTES CONFIRMÉES =================
  // ✅ CORRIGÉ — retourne le Set pour pouvoir l'utiliser directement
  const loadConfirmedAlertsFromDB = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/alerts");
      const confirmedSet = new Set();
      res.data.forEach((a) => {
        const key = a.alertKey || `${a.commandId}_${a.type}_${a.value}`;
        confirmedSet.add(key);
      });
      confirmedKeysRef.current = confirmedSet;
      return confirmedSet; // ✅ retourne le set
    } catch (err) {
      console.error("Erreur chargement alertes confirmées:", err);
      return confirmedKeysRef.current; // retourne l'ancien si erreur
    }
  };

  // ================= FETCH ALL DATA =================
  // ✅ CORRIGÉ — charge les alertes confirmées EN PREMIER, puis construit les alertes
  const fetchAllData = async () => {
    try {
      // ✅ Attendre les alertes confirmées avant tout
      const confirmedSet = await loadConfirmedAlertsFromDB();

      const [usersRes, commandsRes, sensorsRes] = await Promise.all([
        axios.get("http://localhost:5000/api/auth/users"),
        axios.get("http://localhost:5000/api/commands"),
        axios.get("http://localhost:5000/api/sensordata"),
      ]);

      const users = usersRes.data;
      const commands = commandsRes.data;
      const sensors = sensorsRes.data;

      const transportersOnly = users.filter((u) => u.role === "TRANSPORTER");

      const transportersWithCommands = transportersOnly.map((t) => {
        const transporterCommands = commands
          .filter((c) => c.transporterId === t._id)
          .map((cmd) => {
            const cmdSensors = sensors.filter((s) => s.lotId === cmd.lotId);
            const thresholds = cmd.thresholds || {};
            const anomalyHistory = [];

            cmdSensors.forEach((s) => {
              if (
                (thresholds.temperatureMax && s.value.temperature > thresholds.temperatureMax) ||
                (thresholds.temperatureMin && s.value.temperature < thresholds.temperatureMin)
              ) {
                anomalyHistory.push({
                  sensorType: "temperature",
                  value: s.value.temperature,
                  threshold: thresholds.temperatureMax || thresholds.temperatureMin,
                  time: s.createdAt,
                  commandId: cmd._id,
                });
              }
              if (
                (thresholds.humidityMax && s.value.humidity > thresholds.humidityMax) ||
                (thresholds.humidityMin && s.value.humidity < thresholds.humidityMin)
              ) {
                anomalyHistory.push({
                  sensorType: "humidity",
                  value: s.value.humidity,
                  threshold: thresholds.humidityMax || thresholds.humidityMin,
                  time: s.createdAt,
                  commandId: cmd._id,
                });
              }
              if (
                (thresholds.lightMax && s.value.light > thresholds.lightMax) ||
                (thresholds.lightMin && s.value.light < thresholds.lightMin)
              ) {
                anomalyHistory.push({
                  sensorType: "light",
                  value: s.value.light,
                  threshold: thresholds.lightMax || thresholds.lightMin,
                  time: s.createdAt,
                  commandId: cmd._id,
                });
              }
            });

            return {
              ...cmd,
              sensorData: cmdSensors,
              isAnomaly: anomalyHistory.length > 0,
              anomalyHistory,
            };
          });

        return {
          ...t,
          commands: transporterCommands,
          orders: transporterCommands.length,
        };
      });

      setTransporters(transportersWithCommands);

      const totalCommands = commands.length;
      const delivered = commands.filter((c) => c.status === "livré").length;
      const successRate = totalCommands === 0 ? 0 : ((delivered / totalCommands) * 100).toFixed(1);
      setStats({ transportersCount: transportersOnly.length, totalCommands, delivered, successRate });

      // ✅ CORRIGÉ — utilise confirmedSet récupéré juste avant (pas confirmedKeysRef qui peut être stale)
      const newAlerts = [];
      transportersWithCommands.forEach((t) => {
        t.commands.forEach((c) => {
          (c.anomalyHistory || []).forEach((a) => {
            const alertKey = `${a.commandId}_${a.sensorType}_${a.time}`;
            const isConfirmed = confirmedSet.has(alertKey);
            newAlerts.push({
              _id: alertKey,
              alertKey,
              commandId: a.commandId,
              type: a.sensorType,
              value: a.value,
              threshold: a.threshold,
              sensorTime: a.time,
              isAnomaly: true,
              confirmed: isConfirmed,
            });
          });
        });
      });

      setAlerts(newAlerts);
    } catch (err) {
      console.error("Erreur fetch data:", err);
    }
  };

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(fetchAllData, 5000);
    return () => clearInterval(interval);
  }, []);

  // ================= WALLET =================
  const connectWallet = async () => {
    if (!window.ethereum) return alert("Installe MetaMask !");
    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      setWalletAddress(accounts[0]);
    } catch (err) {
      console.error(err);
    }
  };

  const ensureHardhatNetwork = async () => {
    if (!window.ethereum) { alert("Installe MetaMask !"); return false; }
    const HARDHAT_CHAIN_ID = "0x7a69";
    try {
      await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: HARDHAT_CHAIN_ID }] });
      return true;
    } catch (error) {
      if (error.code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{ chainId: HARDHAT_CHAIN_ID, chainName: "Hardhat Local", rpcUrls: ["http://127.0.0.1:8545"], nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 } }],
          });
          return true;
        } catch { return false; }
      }
      return false;
    }
  };

  // ================= CONFIRMER ALERTE =================
  const confirmAlertOnBlockchain = async (alertItem) => {
    try {
      if (!window.ethereum) { alert("Installe MetaMask !"); return; }
      const ok = await ensureHardhatNetwork();
      if (!ok) return alert("Impossible de se connecter au réseau Hardhat");

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const network = await provider.getNetwork();
      if (Number(network.chainId) !== 31337) return alert("MetaMask n'est pas sur Hardhat (31337) !");

      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      const alertKey  = String(alertItem.alertKey);
      const commandId = String(alertItem.commandId);
      const alertType = String(alertItem.type);
      const value     = Math.floor(Number(alertItem.value));
      const threshold = Math.floor(Number(alertItem.threshold || 0));

      if (isNaN(value) || isNaN(threshold)) return alert("Valeurs invalides !");

      try {
        const alreadyOnChain = await contract.isAlertConfirmed(alertKey);
        if (alreadyOnChain) {
          // ✅ Déjà sur blockchain — s'assurer que c'est aussi dans MongoDB
          try {
            const signerAddress = await signer.getAddress();
            await axios.post("http://localhost:5000/api/alerts", {
              alertKey,
              commandId,
              type: alertType,
              value,
              threshold,
              confirmedBy: signerAddress,
              txHash: "already_on_chain",
            });
          } catch {}

          // ✅ Mettre à jour ref + state pour qu'il reste signed
          confirmedKeysRef.current.add(alertKey);
          setAlerts((prev) =>
            prev.map((a) => a.alertKey === alertKey ? { ...a, confirmed: true } : a)
          );
          alert("⚠️ Cette alerte est déjà confirmée sur la blockchain !");
          return;
        }
      } catch {}

      const tx = await contract.recordAlert(alertKey, commandId, alertType, value, threshold);
      alert("⏳ Transaction envoyée : " + tx.hash.substring(0, 20) + "...");
      await tx.wait();
      const signerAddress = await signer.getAddress();

      // ✅ Sauvegarder dans MongoDB
      try {
        await axios.post("http://localhost:5000/api/alerts", {
          alertKey,
          commandId,
          type: alertType,
          value,
          threshold,
          confirmedBy: signerAddress,
          txHash: tx.hash,
        });
      } catch {}

      // ✅ Mettre à jour ref + state immédiatement
      confirmedKeysRef.current.add(alertKey);
      setAlerts((prev) =>
        prev.map((a) =>
          a.alertKey === alertKey
            ? { ...a, confirmed: true, txHash: tx.hash, confirmedBy: signerAddress }
            : a
        )
      );
      alert("✅ Alerte confirmée sur blockchain !");

    } catch (err) {
      if (err.code === 4001 || err.code === "ACTION_REJECTED") alert("❌ Transaction refusée dans MetaMask");
      else if (err.reason) alert("❌ Erreur contrat : " + err.reason);
      else alert("❌ Erreur : " + (err.shortMessage || err.message));
    }
  };
  // ================= RENDER =================
  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>PharmaTrack</h2>
          {walletAddress ? (
            <p className="wallet">{walletAddress.substring(0, 6)}...{walletAddress.slice(-4)}</p>
          ) : (
            <button className="wallet-btn" onClick={connectWallet}>Connect Wallet</button>
          )}
        </div>
        <nav className="sidebar-menu">
          <div className={`menu-item ${page === "dashboard" ? "active" : ""}`} onClick={() => setPage("dashboard")}>
            📊 Dashboard
          </div>
          <div className={`menu-item ${page === "transporters" ? "active" : ""}`} onClick={() => setPage("transporters")}>
            🚚 Transporteurs
          </div>
          <div className={`menu-item ${page === "products" ? "active" : ""}`} onClick={() => setPage("products")}>
            💊 Produits
          </div>
        </nav>

        {page === "transporters" && transporters.length > 0 && (
          <div className="sidebar-chat-section">
            <p className="sidebar-chat-label">💬 Chats</p>
            {transporters.map((t) => (
              <div
                key={t._id}
                className={`sidebar-chat-item ${activeChatTransporter?._id === t._id ? "active" : ""}`}
                onClick={() => setActiveChatTransporter(activeChatTransporter?._id === t._id ? null : t)}
              >
                🚚 {t.name || t.email}
              </div>
            ))}
          </div>
        )}
      </aside>

      {/* MAIN CONTENT */}
      <main className="content">
        {page === "dashboard" && (
          <>
            <h1 className="title">Dashboard PharmaTrack</h1>

            <div className="stats-grid">
              <div className="stat-card"><h2>{stats.transportersCount}</h2><p>Transporteurs</p></div>
              <div className="stat-card"><h2>{stats.totalCommands}</h2><p>Commandes</p></div>
              <div className="stat-card"><h2>{stats.delivered}</h2><p>Livrées</p></div>
              <div className="stat-card"><h2>{stats.successRate}%</h2><p>Succès</p></div>
            </div>

            <div className="records">
              <h2>
                Alertes ({alerts.filter((a) => !a.confirmed).length} non confirmées / {alerts.length} total)
              </h2>
              {alerts.length === 0 && <p>Aucune alerte ✅</p>}
              <div className="alerts-grid">
                {alerts.map((item) => (
                  <div key={item._id} className={`alert-card ${item.confirmed ? "confirmed" : ""}`}>
                    <p><b>Commande:</b> {item.commandId}</p>
                    <p><b>Type:</b> {item.type}</p>
                    <p><b>Valeur:</b> {item.value}</p>
                    <p><b>Seuil:</b> {item.threshold}</p>
                    {item.confirmed ? (
                      <div className="confirmed-info">
                        <span className="signed">✅ Signé</span>
                        {item.txHash && <p className="tx-hash">TX: {item.txHash.substring(0, 14)}...</p>}
                      </div>
                    ) : (
                      <button className="alert-btn" onClick={() => confirmAlertOnBlockchain(item)}>
                        Confirmer Blockchain
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {page === "transporters" && (
          <TransportersPage transporters={transporters} confirmedAlerts={alerts} />
        )}
        {page === "products" && <ProductsPage />}
      </main>

      {/* CHAT PANEL */}
      {page === "transporters" && activeChatTransporter && (
        <ChatPanel
          room={`admin_transporter_${activeChatTransporter._id}`}
          senderRole="admin"
          senderName={adminName}
          title={`💬 Chat — ${activeChatTransporter.name || activeChatTransporter.email}`}
        />
      )}
    </div>
  );
};

export default AdminDashboard;