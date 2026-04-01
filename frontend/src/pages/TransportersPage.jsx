import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import API from "../services/api";
import "../templates/AdminDashboard.css";

const STATUS_COLOR = {
  PENDING:     { bg: "#fff3e0", color: "#f57c00" },
  IN_TRANSIT:  { bg: "#e3f2fd", color: "#1565c0" },
  DELIVERED:   { bg: "#e8f5e9", color: "#2e7d32" },
  CANCELLED:   { bg: "#ffebee", color: "#c62828" },
};

const TransportersPage = () => {
  const [commandes, setCommandes] = useState([]);
  const navigate = useNavigate();
  const { logout } = useAuth();

  useEffect(() => {
    API.get("/commandes")
      .then((res) => setCommandes(res.data))
      .catch((err) => console.error(err));
  }, []);

  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>PharmaTrack</h2>
        </div>
        <div className="menu-item" onClick={() => navigate("/")}>Dashboard</div>
        <div className="menu-item" onClick={() => navigate("/alerts")}>Alerts</div>
        <div className="menu-item active" onClick={() => navigate("/transporters")}>Transporteurs</div>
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
        <h1>Transporteurs</h1>

        {commandes.length === 0 && (
          <p style={{ color: "#aaa" }}>Aucune commande trouvée.</p>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
          {commandes.map((cmd) => {
            const style = STATUS_COLOR[cmd.status] || { bg: "#f5f5f5", color: "#555" };
            return (
              <div key={cmd._id} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                background: "white", border: "1px solid #e0e0e0",
                borderRadius: "10px", padding: "16px 20px",
              }}>
                {/* Nom transporteur */}
                <div style={{ fontWeight: "600", fontSize: "15px", minWidth: "180px" }}>
                  {cmd.transporter?.nameU || "—"}
                </div>

                {/* Statut commande */}
                <span style={{
                  background: style.bg, color: style.color,
                  borderRadius: "20px", padding: "4px 14px",
                  fontSize: "13px", fontWeight: "600",
                }}>
                  {cmd.status}
                </span>

                {/* Bouton voir détail */}
                <button
                  onClick={() => navigate(`/transporters/${cmd.transporter?._id}`)}
                  style={{
                    background: "#3949ab", color: "white", border: "none",
                    padding: "8px 18px", borderRadius: "8px", cursor: "pointer",
                    fontSize: "13px", fontWeight: "600",
                  }}
                >
                  Voir détail
                </button>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default TransportersPage;
