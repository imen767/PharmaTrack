// AdminDashboard.js
import React, { useState, useEffect } from "react";
import axios from "axios";
import ChatPanel from "../components/ChatPanel";
import ProductsPage from "../components/ProductsPage";
import TransportersPage from "../components/TransportersPage"; // ✅ ton composant dynamique
import "../css/AdminDashboard.css";

const AdminDashboard = () => {
  const [page, setPage] = useState("dashboard");

  // Stats
  const [stats, setStats] = useState({
    transportersCount: 0,
    totalCommands: 0,
    delivered: 0,
    successRate: 0,
  });

  // Sensor data
  const [sensorData, setSensorData] = useState([]);

  // Transporteurs avec commandes intégrées
  const [transporters, setTransporters] = useState([]);

  // ================= INIT =================
  useEffect(() => {
    fetchAllData();
    fetchSensorData();
  }, []);

  // ================= FETCH GLOBAL =================
  const fetchAllData = async () => {
    try {
      // 🔹 récupérer users
      const usersRes = await axios.get("http://localhost:5000/api/auth/users");

      // 🔹 récupérer commandes
      const commandsRes = await axios.get("http://localhost:5000/api/commands");

      const users = usersRes.data;
      const commands = commandsRes.data;

      // ================= TRANSPORTEURS =================
      const transportersOnly = users.filter((u) => u.role === "TRANSPORTER");

      // LIAISON COMMANDES → TRANSPORTEUR
      const transportersWithCommands = transportersOnly.map((t) => {
        const transporterCommands = commands.filter(
          (c) => c.transporterName === t.name
        );
        return {
          ...t,
          commands: transporterCommands,
          orders: transporterCommands.length,
        };
      });

      setTransporters(transportersWithCommands);

      // ================= STATS =================
      const totalCommands = commands.length;
      const delivered = commands.filter((c) => c.status === "livré").length;
      const successRate =
        totalCommands === 0
          ? 0
          : ((delivered / totalCommands) * 100).toFixed(1);

      setStats({
        transportersCount: transportersOnly.length,
        totalCommands,
        delivered,
        successRate,
      });
    } catch (err) {
      console.error("Erreur fetch data:", err);
    }
  };

  // ================= SENSOR =================
  const fetchSensorData = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/sensordata");
      setSensorData(res.data);
    } catch (err) {
      console.error("Erreur fetch sensors:", err);
    }
  };

  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>PharmaTrack</h2>
        </div>

        <nav className="sidebar-menu">
          <div className="menu-item" onClick={() => setPage("dashboard")}>
            Dashboard
          </div>
          <div className="menu-item" onClick={() => setPage("transporters")}>
            Transporteurs
          </div>
          <div className="menu-item" onClick={() => setPage("products")}>
            Produits
          </div>
        </nav>
      </aside>

      {/* MAIN */}
      <main className="content">
        {/* ================= DASHBOARD ================= */}
        {page === "dashboard" && (
          <>
            <section className="welcome">
              <h1>Bienvenue sur PharmaTrack</h1>
              <p>Système de suivi des produits pharmaceutiques en temps réel</p>
            </section>

            {/* STATS */}
            <div className="stats-grid">
              <div className="stat-card">
                <h2>{stats.transportersCount}</h2>
                <p>Transporteurs actifs</p>
              </div>
              <div className="stat-card">
                <h2>{stats.totalCommands}</h2>
                <p>Commandes totales</p>
              </div>
              <div className="stat-card">
                <h2>{stats.delivered}</h2>
                <p>Livrées</p>
              </div>
              <div className="stat-card">
                <h2>{stats.successRate}%</h2>
                <p>Taux de réussite</p>
              </div>
            </div>

            {/* SENSOR DATA */}
            <div className="records">
              <h2>Sensor Records</h2>
              <h4>Total Records: {sensorData.length}</h4>

              {sensorData.map((item) => (
                <div key={item._id} className="sensor-card">
                  <p><strong>Lot:</strong> {item.lotId}</p>
                  <p>Température: {item.value.temperature} °C</p>
                  <p>Humidité: {item.value.humidity} %</p>
                  <p>Light: {item.value.light}</p>
                  <p>GPS: {item.value.gps.lat}, {item.value.gps.lng}</p>
                  <p>Time: {new Date(item.timestamp).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ================= TRANSPORTERS ================= */}
        {page === "transporters" && (
          <TransportersPage
            transporters={transporters}
            sensorData={sensorData}
          />
        )}

        {/* ================= PRODUCTS ================= */}
        {page === "products" && <ProductsPage />}
      </main>

      {/* CHAT */}
      <ChatPanel />
    </div>
  );
};

export default AdminDashboard;