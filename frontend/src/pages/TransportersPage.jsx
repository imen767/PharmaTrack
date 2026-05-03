import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import API from "../services/api";
import "../templates/AdminDashboard.css";

const TransportersPage = () => {
  const [transporters, setTransporters] = useState([]);
  const navigate = useNavigate();
  const { logout } = useAuth();

  useEffect(() => {
    API.get("/commandes").then((res) => {
      // Grouper les commandes par transporteur
      const map = {};
      res.data.forEach((cmd) => {
        const tid = cmd.transporter?._id;
        if (!tid) return;
        if (!map[tid]) {
          map[tid] = {
            _id:      tid,
            nameU:    cmd.transporter?.nameU || "—",
            commandes: [],
          };
        }
        map[tid].commandes.push(cmd);
      });
      setTransporters(Object.values(map));
    });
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

        {transporters.length === 0 && (
          <p style={{ color: "#aaa" }}>Aucun transporteur trouvé.</p>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
          {transporters.map((t) => {
            const total     = t.commandes.length;
            const enCours   = t.commandes.filter((c) => c.status === "IN_TRANSIT" || c.status === "PENDING").length;
            const livrees   = t.commandes.filter((c) => c.status === "DELIVERED").length;

            return (
              <div key={t._id} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                background: "white", border: "1px solid #e0e0e0",
                borderRadius: "10px", padding: "16px 24px",
              }}>
                {/* Nom transporteur */}
                <div style={{ fontWeight: "700", fontSize: "16px", minWidth: "180px" }}>
                  {t.nameU}
                </div>

                {/* Stats commandes */}
                <div style={{ display: "flex", gap: "20px" }}>
                  <Pill label="Total" value={total} bg="#f5f5f5" color="#555" />
                  <Pill label="En cours" value={enCours} bg="#e3f2fd" color="#1565c0" />
                  <Pill label="Livrées" value={livrees} bg="#e8f5e9" color="#2e7d32" />
                </div>

                {/* Bouton voir détail */}
                <button
                  onClick={() => navigate(`/transporters/${t._id}`)}
                  style={{
                    background: "#3949ab", color: "white", border: "none",
                    padding: "9px 20px", borderRadius: "8px", cursor: "pointer",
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

const Pill = ({ label, value, bg, color }) => (
  <div style={{ textAlign: "center" }}>
    <div style={{
      background: bg, color, borderRadius: "20px",
      padding: "4px 14px", fontSize: "13px", fontWeight: "700",
    }}>
      {value}
    </div>
    <div style={{ fontSize: "11px", color: "#888", marginTop: "3px" }}>{label}</div>
  </div>
);

export default TransportersPage;
