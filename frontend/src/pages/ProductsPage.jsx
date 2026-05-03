import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import API from "../services/api";
import "../templates/AdminDashboard.css";

// Données statiques pour l'instant
const productsData = [
  {
    id: "P001",
    name: "Vaccins COVID-19",
    category: "Vaccins",
    description: "Vaccins contre le COVID-19, conservation réfrigérée",
    stock: 1200,
    unit: "doses",
    tempRange: "2°C à 8°C",
    humidity: "40% à 60%",
    light: "Max 100 lux",
  },
  {
    id: "P002",
    name: "Insuline",
    category: "Hormones",
    description: "Insuline humaine pour traitement du diabète",
    stock: 850,
    unit: "flacons",
    tempRange: "2°C à 8°C",
    humidity: "30% à 70%",
    light: "Max 100 lux",
  },
  {
    id: "P003",
    name: "Antibiotiques",
    category: "Anti-infectieux",
    description: "Antibiotiques à large spectre",
    stock: 2400,
    unit: "boîtes",
    tempRange: "15°C à 25°C",
    humidity: "30% à 70%",
    light: "Max 150 lux",
  },
  {
    id: "P004",
    name: "Plasma sanguin",
    category: "Produits sanguins",
    description: "Plasma sanguin congelé pour transfusion",
    stock: 180,
    unit: "poches",
    tempRange: "-25°C à -15°C",
    humidity: "20% à 50%",
    light: "Max 50 lux",
  },
  {
    id: "P005",
    name: "Médicaments oncologiques",
    category: "Anticancéreux",
    description: "Traitements pour chimiothérapie",
    stock: 320,
    unit: "flacons",
    tempRange: "2°C à 8°C",
    humidity: "30% à 60%",
    light: "Max 80 lux",
  },
  {
    id: "P006",
    name: "Vitamines injectables",
    category: "Compléments",
    description: "Complexes vitaminiques pour injection",
    stock: 1650,
    unit: "ampoules",
    tempRange: "15°C à 25°C",
    humidity: "30% à 70%",
    light: "Max 150 lux",
  },
];

const ProductsPage = () => {
  const [activeTab, setActiveTab]   = useState("produits");
  const [livraisons, setLivraisons] = useState([]);
  const navigate = useNavigate();
  const { logout } = useAuth();

  useEffect(() => {
    if (activeTab !== "livraisons") return;
    API.get("/commandes").then((res) => {
      setLivraisons(res.data.filter((c) => c.status === "DELIVERED"));
    });
  }, [activeTab]);

  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>PharmaTrack</h2>
        </div>
        
          <div className="menu-item" onClick={() => navigate("/")}>
            Dashboard
          </div>
          <div className="menu-item" onClick={() => navigate("/alerts")}>
            Alerts
          </div>
          <div className="menu-item" onClick={() => navigate("/transporters")}>
            Transporteurs
          </div>
          <div className="menu-item active" onClick={() => navigate("/products")}>
            Produit
          </div>
          <div
            className="menu-item"
            style={{ marginTop: "auto", color: "#c62828" }}
            onClick={() => { logout(); navigate("/login"); }}
          >
            Déconnexion
          </div>
       
      </aside>

      {/* CONTENT */}
      <main className="content">
        <h1 style={{ textAlign: "left", fontSize: "24px", marginBottom: "4px" }}>
          Gestion des Produits
        </h1>
        <p style={{ textAlign: "left", color: "#888", marginBottom: "20px" }}>
          Produits disponibles et historique des livraisons
        </p>

        {/* TABS */}
        <div style={{ display: "flex", gap: "20px", borderBottom: "2px solid #eee", marginBottom: "24px" }}>
          <div
            onClick={() => setActiveTab("produits")}
            style={{
              padding: "10px 0",
              cursor: "pointer",
              fontWeight: activeTab === "produits" ? "600" : "400",
              color: activeTab === "produits" ? "#4CAF50" : "#888",
              borderBottom: activeTab === "produits" ? "2px solid #4CAF50" : "2px solid transparent",
              marginBottom: "-2px",
            }}
          >
            Produits Disponibles
          </div>
          <div
            onClick={() => setActiveTab("livraisons")}
            style={{
              padding: "10px 0",
              cursor: "pointer",
              fontWeight: activeTab === "livraisons" ? "600" : "400",
              color: activeTab === "livraisons" ? "#4CAF50" : "#888",
              borderBottom: activeTab === "livraisons" ? "2px solid #4CAF50" : "2px solid transparent",
              marginBottom: "-2px",
            }}
          >
            Historique des Livraisons
          </div>
        </div>

        {/* PRODUCTS GRID */}
        {activeTab === "produits" && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "20px",
          }}>
            {productsData.map((product) => (
              <div
                key={product.id}
                style={{
                  background: "white",
                  borderRadius: "12px",
                  padding: "24px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                }}
              >
                {/* Header: icon + code */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <div style={{
                    width: "40px", height: "40px", borderRadius: "10px",
                    background: "#e8f5e9", display: "flex",
                    alignItems: "center", justifyContent: "center",
                    color: "#4CAF50", fontSize: "18px",
                  }}>
                    📦
                  </div>
                  <span style={{ color: "#bbb", fontSize: "13px" }}>{product.id}</span>
                </div>

                {/* Name + Category */}
                <h3 style={{ margin: "0 0 4px", fontSize: "16px", color: "#1a1a2e" }}>
                  {product.name}
                </h3>
                <p style={{ color: "#4CAF50", fontSize: "13px", fontWeight: "600", margin: "0 0 6px" }}>
                  {product.category}
                </p>
                <p style={{ color: "#888", fontSize: "13px", margin: "0 0 16px" }}>
                  {product.description}
                </p>

                {/* Stock */}
                <div style={{
                  background: "#fafafa", borderRadius: "8px",
                  padding: "12px 16px", marginBottom: "16px",
                  border: "1px solid #f0f0f0",
                }}>
                  <p style={{ color: "#aaa", fontSize: "12px", margin: "0 0 4px" }}>
                    Stock disponible
                  </p>
                  <p style={{ margin: 0, fontSize: "22px", fontWeight: "700", color: "#1a1a2e" }}>
                    {product.stock}{" "}
                    <span style={{ fontSize: "14px", fontWeight: "400", color: "#888" }}>
                      {product.unit}
                    </span>
                  </p>
                </div>

                {/* Conditions */}
                <p style={{ color: "#888", fontSize: "12px", margin: "0 0 8px" }}>
                  Conditions de conservation :
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <span style={{ fontSize: "13px", color: "#555" }}>
                    🌡️ {product.tempRange}
                  </span>
                  <span style={{ fontSize: "13px", color: "#555" }}>
                    💧 {product.humidity}
                  </span>
                  <span style={{ fontSize: "13px", color: "#555" }}>
                    ☀️ {product.light}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* LIVRAISONS TAB */}
        {activeTab === "livraisons" && (
          <div style={{ background: "white", borderRadius: "12px", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
            {livraisons.length === 0 ? (
              <div style={{ padding: "40px", textAlign: "center", color: "#aaa" }}>
                <p style={{ fontSize: "16px" }}>Aucune livraison effectuée pour l'instant</p>
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f8f9fc", borderBottom: "2px solid #f0f0f0" }}>
                    {["Commande", "Produits", "Transporteur", "Destination", "Date", "Statut"].map((h) => (
                      <th key={h} style={{ padding: "14px 16px", textAlign: "left", fontSize: "12px", color: "#888", fontWeight: "600" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {livraisons.map((cmd, i) => (
                    <tr key={cmd._id} style={{ borderBottom: "1px solid #f5f5f5", background: i % 2 === 0 ? "white" : "#fafafa" }}>
                      <td style={{ padding: "14px 16px", fontFamily: "monospace", fontSize: "12px", color: "#3949ab" }}>
                        {cmd._id}
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: "13px", color: "#333" }}>
                        {cmd.products?.map((p) => p.name).join(", ") || "—"}
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: "13px", color: "#555" }}>
                        {cmd.transporter?.nameU || "—"}
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: "13px", color: "#555" }}>
                        Pharmacie El Amal, Sfax
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: "13px", color: "#777" }}>
                        {new Date(cmd.updatedAt || cmd.createdAt).toLocaleDateString("fr-FR", {
                          day: "numeric", month: "short", year: "numeric",
                        })}
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span style={{
                          background: "#e8f5e9", color: "#0ca642",
                          borderRadius: "20px", padding: "4px 12px",
                          fontSize: "12px", fontWeight: "700",
                        }}>
                          ✓ Livré
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default ProductsPage;