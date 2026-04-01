import { useState, useEffect } from "react";
import "../templates/AdminDashboard.css";
import { useAuth } from "../context/AuthProvider";
import { io } from "socket.io-client";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000/api";




const AdminDashboard = () => {
  const [alerts, setAlerts] = useState([]);
  const navigate = useNavigate();
  const {  logout } = useAuth();

  

useEffect(() => {
    const fetchAlerts = async () => {
      try {
        console.log("🚀 FETCH ALERTS");

        const res = await axios.get(`${API_URL}/alerts`);

        const sorted = res.data.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );

        console.log("📦 ALERTS:", sorted);

        setAlerts(sorted);
      } catch (err) {
        console.error("❌ FETCH ALERTS ERROR:", err);
      }
    };

    fetchAlerts();
  }, []);
  // 🔥 SOCKET REALTIME
  useEffect(() => {
    const socket = io("http://localhost:5000");

    socket.on("connect", () => {
      console.log("🟢 Socket connecté");
    });

    socket.on("alertCreated", (alert) => {
      console.log("🔥 ALERT RECEIVED:", alert);

      setAlerts((prev) => {
        const exists = prev.find((a) => a._id === alert._id);
        if (exists) return prev;
        return [alert, ...prev];
      });
    });

    return () => socket.disconnect();
  }, []);

  /* -------- STATS -------- */

  

  return (
  <div className="dashboard-container">
    

    {/* SIDEBAR */}
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>PharmaTrack</h2>
        <p>Admin Dashboard</p>
      </div>

      <div className="sidebar-menu">
  <div
    className="menu-item active"
    onClick={() => navigate("/")}
  >
    Dashboard
  </div>

  <div
    className="menu-item"
    onClick={() => navigate("/alerts")}
  >
    Alerts
  </div>

  <div
  className="menu-item"
  onClick={() => navigate("/transporters")}
>
  Transporteurs
</div>
  <div className="menu-item" onClick={() => navigate("/products")}
    >Produit</div>
</div>

<div
  className="menu-item"
  style={{ marginTop: "auto", color: "#c62828" }}
  onClick={() => {
    logout();
    navigate("/login");
  }}
>
  Déconnexion
</div>
    </aside>

    {/* CONTENT */}
    <main className="content">

      {/* HEADER */}
      <div className="welcome">
        <h1>Bienvenue sur PharmaTrack</h1>
        
      </div>

      {/* STATS */}
        <div className="stats-grid">
    <div className="stat-card">
      <h2>4</h2>
      <p>Transporteurs actifs</p>
    </div>
    <div className="stat-card">
      <h2>12</h2>
      <p>Commandes en cours</p>
    </div>
    <div className="stat-card">
      <h2>248</h2>
      <p>Livrées avec succès</p>
    </div>
    <div className="stat-card">
      <h2>98.5%</h2>
      <p>Taux de réussite</p>
    </div>
  </div>  

      {/* MAIN GRID */}
      <div className="main-grid">

        {/* ACTIVITÉ */}
        <div className="activity">
          <h3>Suivi des livraisons</h3>

          {/* Livraison PENDING */}
          <div className="activity-item" style={{ borderLeft: "4px solid #f57c00", background: "#fff8f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>Transporteur 1</strong>
              <span style={{
                background: "#fff3e0", color: "#f57c00",
                borderRadius: "12px", padding: "2px 10px", fontSize: "11px", fontWeight: "700"
              }}>EN ATTENTE</span>
            </div>
            <p style={{ margin: "6px 0 2px", color: "#555", fontSize: "13px" }}>
              Vaccin COVID-19 · Insuline
            </p>
            <p style={{ margin: 0, color: "#999", fontSize: "12px" }}>
              Pharmacie Centrale → Pharmacie El Amal, Sfax
            </p>
          </div>

          {/* Livraison IN_TRANSIT */}
          <div className="activity-item" style={{ borderLeft: "4px solid #1565c0", background: "#f0f4ff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>Transporteur 2</strong>
              <span style={{
                background: "#e3f2fd", color: "#1565c0",
                borderRadius: "12px", padding: "2px 10px", fontSize: "11px", fontWeight: "700"
              }}>EN COURS</span>
            </div>
            <p style={{ margin: "6px 0 2px", color: "#555", fontSize: "13px" }}>
              Antibiotiques · Paracétamol
            </p>
            <p style={{ margin: 0, color: "#999", fontSize: "12px" }}>
              Pharmacie Ibn Sina → Pharmacie Nouvelle, Sfax
            </p>
          </div>

          {/* Livraison DELIVERED */}
          <div className="activity-item" style={{ borderLeft: "4px solid #2e7d32", background: "#f0fff4" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>Transporteur 3</strong>
              <span style={{
                background: "#e8f5e9", color: "#2e7d32",
                borderRadius: "12px", padding: "2px 10px", fontSize: "11px", fontWeight: "700"
              }}>LIVRÉE</span>
            </div>
            <p style={{ margin: "6px 0 2px", color: "#555", fontSize: "13px" }}>
              Insuline · Sérums
            </p>
            <p style={{ margin: 0, color: "#999", fontSize: "12px" }}>
              Pharmacie El Amal → Clinique Hannibal, Sfax
            </p>
          </div>
        </div>

        {/* ALERTS PAR COMMANDE */}
        <div className="alerts">
          <h3>Alertes </h3>

          {alerts.length === 0 && <p style={{ color: "#aaa", fontSize: "13px" }}>Aucune alerte</p>}

          {Object.entries(
            alerts.reduce((groups, a) => {
              const commandeId = a.commande?._id || a.commande || "Inconnue";
              if (!groups[commandeId]) groups[commandeId] = [];
              groups[commandeId].push(a);
              return groups;
            }, {})
          ).map(([commandeId, commandeAlerts]) => (
            <div
              key={commandeId}
              className={`alert ${commandeAlerts.some(a => a.status === "OPEN") ? "red" : "blue"}`}
              onClick={() => navigate(`/alerts?commande=${commandeId}`)}
              style={{ cursor: "pointer" }}
            >
              <p style={{ margin: 0, fontSize: "13px" }}>
                <strong>Alertes pour Commande :</strong>
              </p>
              <p style={{ margin: "4px 0 0", fontFamily: "monospace", fontSize: "12px", color: "#3949ab" }}>
                {commandeId}
              </p>
            </div>
          ))}
        </div>

      </div>

    </main>
  </div>
);

};

export default AdminDashboard;