import { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { io } from "socket.io-client";
import { signAlertOnChain } from "../services/blockchain";
import API from "../services/api";

const AlertsPage = () => {
  const [searchParams] = useSearchParams();
  const [commandeIdInput, setCommandeIdInput] = useState(searchParams.get("commande") || "");
  const [blockchainAlerts, setBlockchainAlerts] = useState([]);
  const [blockchainLoading, setBlockchainLoading] = useState(false);
  const [blockchainError, setBlockchainError] = useState(null);
  const [searched, setSearched] = useState(false);
  const navigate = useNavigate();
  const { logout } = useAuth();
  const currentCommandeId = useRef("");

  // Socket.io — temps réel
  useEffect(() => {
    const socket = io("http://localhost:5000");

    socket.on("alertCreated", (alert) => {
      const commandeId = alert.commande?._id || alert.commande;
      if (commandeId === currentCommandeId.current) {
        setBlockchainAlerts((prev) => {
          const exists = prev.find((a) => a._id === alert._id);
          if (exists) return prev;
          return [alert, ...prev];
        });
      }
    });

    return () => socket.disconnect();
  }, []);

  const handleSign = async (a) => {
    try {
      const txHash = await signAlertOnChain(a.commande?._id || a.commande, a.type);
      await API.patch(`/alerts/${a._id}/sign`, { blockchainHash: txHash });
      setBlockchainAlerts((prev) =>
        prev.map((al) => al._id === a._id ? { ...al, blockchainHash: txHash, status: "ACKNOWLEDGED" } : al)
      );
    } catch (err) {
      if (err.code === 4001) alert("Signature refusée dans MetaMask");
      else console.error(err);
    }
  };

  const updateStatus = async (alertId, status) => {
    try {
      await API.patch(`/alerts/${alertId}/status`, { status });
      setBlockchainAlerts((prev) =>
        prev.map((a) => (a._id === alertId ? { ...a, status } : a))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleQuery = async (id) => {
    const query = (id || commandeIdInput).trim();
    if (!query) return;
    currentCommandeId.current = query;
    setBlockchainLoading(true);
    setBlockchainError(null);
    setBlockchainAlerts([]);
    setSearched(true);
    try {
      const res = await API.get(`/alerts/commande/${query}`);
      setBlockchainAlerts(res.data);
    } catch (err) {
      setBlockchainError(err.response?.data?.error || err.message || "Erreur lors de la requête");
    } finally {
      setBlockchainLoading(false);
    }
  };

  // Auto-query si commande ID dans l'URL
  useEffect(() => {
    const id = searchParams.get("commande");
    if (id) handleQuery(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>PharmaTrack</h2>
        </div>
        <div className="menu-item" onClick={() => navigate("/")}>Dashboard</div>
        <div className="menu-item active" onClick={() => navigate("/alerts")}>Alerts</div>
        <div className="menu-item" onClick={() => navigate("/transporters")}>Transports</div>
        <div className="menu-item" onClick={() => navigate("/products")}>Products</div>
        <div
          className="menu-item"
          style={{ marginTop: "auto", color: "#c62828" }}
          onClick={() => { logout(); navigate("/login"); }}
        >
          Déconnexion
        </div>
      </aside>

      {/* MAIN */}
      <main className="content">
        <h1>Historique des Alertes</h1>
        <p style={{ color: "#666", marginBottom: "24px" }}>
          Entrez un ID de commande pour consulter ses alertes enregistrées sur la blockchain.
        </p>

        {/* Search bar */}
        <div style={{ display: "flex", gap: "10px", marginBottom: "24px" }}>
          <input
            type="text"
            placeholder="ID de la commande..."
            value={commandeIdInput}
            onChange={(e) => setCommandeIdInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleQuery()}
            style={{
              flex: 1, padding: "10px 14px", borderRadius: "8px",
              border: "1px solid #c5cae9", fontSize: "14px",
            }}
          />
          <button
            onClick={() => handleQuery()}
            disabled={blockchainLoading}
            style={{
              padding: "10px 24px", background: "#3949ab", color: "white",
              border: "none", borderRadius: "8px", cursor: "pointer",
              fontWeight: "600", fontSize: "14px", opacity: blockchainLoading ? 0.7 : 1,
            }}
          >
            {blockchainLoading ? "Chargement..." : "Rechercher"}
          </button>
        </div>

        {/* Error */}
        {blockchainError && (
          <div style={{
            color: "#c62828", background: "#ffebee", padding: "12px 16px",
            borderRadius: "8px", marginBottom: "16px", fontSize: "13px",
          }}>
            {blockchainError}
          </div>
        )}

        {/* No results */}
        {!blockchainLoading && !blockchainError && searched && blockchainAlerts.length === 0 && (
          <p style={{ color: "#888", textAlign: "center", marginTop: "40px" }}>
            Aucune alerte trouvée sur la blockchain pour cette commande.
          </p>
        )}

        {/* Results */}
        {blockchainAlerts.length > 0 && (
          <>
            <p style={{ fontWeight: "600", color: "#3949ab", marginBottom: "12px" }}>
              {blockchainAlerts.length} alerte(s) trouvée(s) pour la commande{" "}
              <span style={{ fontFamily: "monospace" }}>{commandeIdInput}</span>
            </p>
            {blockchainAlerts.map((a) => (
              <div key={a._id} style={{
                background: "white", border: "1px solid #e0e0e0",
                borderRadius: "10px", padding: "14px 18px", marginBottom: "10px",
              }}>
                <div style={{ fontWeight: "600", color: "#c62828", fontSize: "14px", marginBottom: "6px" }}>
                  {a.type.includes("TEMP") ? "🌡" : a.type.includes("HUM") ? "💧" : "☀️"} {a.type}
                </div>
                <div style={{ fontSize: "13px", color: "#555" }}>
                  Valeur : <strong>{a.value}</strong> — Seuil : <strong>{a.threshold}</strong>
                </div>
                <div style={{ fontSize: "13px", marginTop: "6px" }}>
                  Statut :{" "}
                  <strong style={{
                    color: a.status === "RESOLVED" ? "#2e7d32" : a.status === "ACKNOWLEDGED" ? "#f57c00" : "#c62828"
                  }}>
                    {a.status}
                  </strong>
                </div>
                <div style={{ fontSize: "12px", fontFamily: "monospace", color: "#4CAF50", marginTop: "6px" }}>
                  ✔ {a.blockchainHash}
                </div>
                <div style={{ fontSize: "12px", color: "#aaa", marginTop: "4px" }}>
                  {new Date(a.createdAt).toLocaleString()}
                </div>
                <div style={{ display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
                  {!a.blockchainHash && (
                    <button
                      onClick={() => handleSign(a)}
                      style={{
                        background: "#4CAF50", color: "white", border: "none",
                        padding: "6px 14px", borderRadius: "8px", cursor: "pointer",
                        fontSize: "13px", fontWeight: "600",
                      }}
                    >
                      Signer sur Blockchain
                    </button>
                  )}
                  <button
                    onClick={() => updateStatus(a._id, "ACKNOWLEDGED")}
                    style={{
                      background: "#fff3e0", border: "1px solid #f57c00", color: "#f57c00",
                      padding: "6px 14px", borderRadius: "8px", cursor: "pointer", fontSize: "13px", fontWeight: "600",
                    }}
                  >
                    ACK
                  </button>
                  <button
                    onClick={() => updateStatus(a._id, "RESOLVED")}
                    style={{
                      background: "#eee", border: "none",
                      padding: "6px 14px", borderRadius: "8px", cursor: "pointer", fontSize: "13px",
                    }}
                  >
                    RESOLVE
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
      </main>
    </div>
  );
};

export default AlertsPage;
