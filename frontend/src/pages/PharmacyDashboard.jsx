import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { io } from "socket.io-client";
import API from "../services/api";
import "../templates/AdminDashboard.css";

const PharmacyDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [commandes, setCommandes]     = useState([]);
  const [alertsByCmd, setAlertsByCmd] = useState({});

  useEffect(() => {
    if (!user?.id) return;
    API.get("/commandes").then(async (res) => {
      const mine = res.data.filter(
        (c) => String(c.pharmacy?._id || c.pharmacy) === String(user.id)
      );
      setCommandes(mine);

      const alertMap = {};
      await Promise.all(
        mine.map(async (cmd) => {
          const r = await API.get(`/alerts/commande/${cmd._id}`);
          alertMap[cmd._id] = r.data;
        })
      );
      setAlertsByCmd(alertMap);
    });
  }, [user]);

  // Socket — mise à jour statut en temps réel
  useEffect(() => {
    const socket = io("http://localhost:5000");
    socket.on("commandeUpdated", ({ _id, status }) => {
      setCommandes((prev) =>
        prev.map((c) => (c._id === _id ? { ...c, status } : c))
      );
    });
    socket.on("alertCreated", (alert) => {
      const cId = alert.commande?._id || alert.commande;
      setAlertsByCmd((prev) => ({
        ...prev,
        [cId]: [alert, ...(prev[cId] || [])],
      }));
    });
    return () => socket.disconnect();
  }, []);

  // Statut avec anomalie
  const getStatus = (cmd) => {
    const alerts = alertsByCmd[cmd._id] || [];
    const hadAnomaly = alerts.length > 0;
    if (cmd.status === "DELIVERED") {
      return hadAnomaly
        ? { label: "Reçu avec anomalie", bg: "#fff3e0", color: "#e65100", icon: "⚠️" }
        : { label: "Bien reçu",          bg: "#e8f5e9", color: "#0ca642", icon: "✅" };
    }
    if (cmd.status === "IN_TRANSIT") return { label: "En cours",    bg: "#e3f2fd", color: "#1565c0", icon: "🚚" };
    return                                 { label: "En attente",  bg: "#fff3e0", color: "#f57c00", icon: "🕐" };
  };

  const stats = [
    { label: "En cours",          value: commandes.filter((c) => c.status === "IN_TRANSIT").length, color: "#1565c0", bg: "#e3f2fd", icon: "🚚" },
    { label: "Bien reçu",         value: commandes.filter((c) => c.status === "DELIVERED" && (alertsByCmd[c._id] || []).length === 0).length, color: "#0ca642", bg: "#e8f5e9", icon: "✅" },
    { label: "Reçu avec anomalie",value: commandes.filter((c) => c.status === "DELIVERED" && (alertsByCmd[c._id] || []).length > 0).length,  color: "#e65100", bg: "#fff3e0", icon: "⚠️" },
    { label: "En attente",        value: commandes.filter((c) => c.status === "PENDING").length,    color: "#f57c00", bg: "#fff8e1", icon: "🕐" },
  ];

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2 style={{ color: "#0ca642" }}>PharmaTrack</h2>
          <p style={{ color: "#888", fontSize: "12px", margin: "4px 0 0" }}>Pharmacie</p>
        </div>
        <div className="sidebar-menu">
          <div className="menu-item active">Dashboard</div>
        </div>
        <div
          className="menu-item"
          style={{ marginTop: "auto", color: "#c62828" }}
          onClick={() => { logout(); navigate("/login"); }}
        >
          Déconnexion
        </div>
      </aside>

      <main className="content" style={{ overflowY: "auto" }}>

        {/* HEADER */}
        <div style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "4px" }}>
            <span style={{ fontSize: "24px" }}>📦</span>
            <h1 style={{ margin: 0, fontSize: "26px", color: "#1a1a2e" }}>
              Tableau de bord — {user?.nameU || "Pharmacie"}
            </h1>
          </div>
          
        </div>

        {/* STATS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "28px" }}>
          {stats.map(({ label, value, color, bg, icon }) => (
            <div key={label} style={{
              background: "white", borderRadius: "14px", border: "1px solid #e8e8e8",
              padding: "20px 22px", display: "flex", justifyContent: "space-between", alignItems: "center",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}>
              <div>
                <div style={{ fontSize: "12px", color: "#888", marginBottom: "8px" }}>{label}</div>
                <div style={{ fontSize: "32px", fontWeight: "800", color }}>{value}</div>
              </div>
              <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px" }}>
                {icon}
              </div>
            </div>
          ))}
        </div>

        {/* COMMANDES GRID */}
        {commandes.length === 0 ? (
          <div style={{ background: "white", borderRadius: "14px", padding: "40px", textAlign: "center", color: "#aaa" }}>
            <p>Aucune commande assignée à cette pharmacie</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "18px" }}>
            {commandes.map((cmd) => {
              const s = getStatus(cmd);
              const alerts = alertsByCmd[cmd._id] || [];
              const hasAnomaly = alerts.length > 0;
              return (
                <div
                  key={cmd._id}
                  onClick={() => navigate(`/pharmacy/commande/${cmd._id}`)}
                  style={{
                    background: "white", borderRadius: "14px",
                    border: hasAnomaly && cmd.status === "DELIVERED" ? "1px solid #ffcc80" : "1px solid #e8e8e8",
                    borderLeft: hasAnomaly && cmd.status === "DELIVERED" ? "4px solid #e65100" : "4px solid #e8e8e8",
                    padding: "22px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                    cursor: "pointer", display: "flex", flexDirection: "column", gap: "14px",
                    transition: "box-shadow 0.2s",
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.10)"}
                  onMouseLeave={(e) => e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.04)"}
                >
                  {/* Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ fontFamily: "monospace", fontSize: "12px", color: "#3949ab", fontWeight: "600", wordBreak: "break-all" }}>
                      {cmd._id}
                    </div>
                    <span style={{
                      background: s.bg, color: s.color, borderRadius: "20px",
                      padding: "4px 12px", fontSize: "11px", fontWeight: "700",
                      whiteSpace: "nowrap", marginLeft: "8px", flexShrink: 0,
                    }}>
                      {s.icon} {s.label}
                    </span>
                  </div>

                  {/* Transporteur */}
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#f0f4ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", flexShrink: 0 }}>
                      🚚
                    </div>
                    <div>
                      <div style={{ fontWeight: "600", fontSize: "14px", color: "#1a1a2e" }}>
                        {cmd.transporter?.nameU || "—"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#888" }}>Transporteur</div>
                    </div>
                  </div>

                  {/* Destination */}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                    <span style={{ color: "#3949ab", fontSize: "16px", marginTop: "1px" }}>📍</span>
                    <div>
                      <div style={{ fontSize: "11px", color: "#aaa", marginBottom: "2px" }}>Destination</div>
                      <div style={{ fontSize: "13px", color: "#555" }}>{cmd.pharmacy?.nameU || "—"}, Sfax</div>
                    </div>
                  </div>

                  {/* Products */}
                  {cmd.products?.length > 0 && (
                    <div style={{ fontSize: "13px", color: "#555", borderTop: "1px solid #f5f5f5", paddingTop: "10px" }}>
                      {cmd.products.map((p, i) => (
                        <span key={i} style={{ marginRight: "10px" }}>• {p.name} ({p.quantity})</span>
                      ))}
                    </div>
                  )}

                  {/* Anomalie hint */}
                  {hasAnomaly && cmd.status === "DELIVERED" && (
                    <div style={{ background: "#fff3e0", borderRadius: "8px", padding: "8px 12px", fontSize: "12px", color: "#e65100", fontWeight: "600" }}>
                      ⚠️ {alerts.length} anomalie{alerts.length > 1 ? "s" : ""} détectée{alerts.length > 1 ? "s" : ""} — Cliquer pour voir
                    </div>
                  )}

                  <div style={{ fontSize: "12px", color: "#bbb", textAlign: "right" }}>
                    Cliquer pour voir le détail →
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default PharmacyDashboard;
