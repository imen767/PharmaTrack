import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { io } from "socket.io-client";
import API from "../services/api";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../templates/AdminDashboard.css";

// Fix icône Leaflet manquante avec Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const startIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

const truckIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

const endIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

// Composant pour recentrer la carte automatiquement
function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng], map.getZoom()); }, [lat, lng, map]);
  return null;
}

const SOCKET_URL = "http://localhost:5000";

const lsKey = (id, k) => `pharma_${id}_${k}`;
const lsLoad = (id, k, def) => { try { const v = localStorage.getItem(lsKey(id, k)); return v ? JSON.parse(v) : def; } catch { return def; } };
const lsSave = (id, k, v) => localStorage.setItem(lsKey(id, k), JSON.stringify(v));

const STATUS_COLOR = {
  PENDING:    { bg: "#fff3e0", color: "#f57c00" },
  IN_TRANSIT: { bg: "#e3f2fd", color: "#1565c0" },
  DELIVERED:  { bg: "#e8f5e9", color: "#2e7d32" },
  CANCELLED:  { bg: "#ffebee", color: "#c62828" },
};

const TransporterDetailPage = () => {
  const { id: transporterId } = useParams();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [transporter, setTransporter]   = useState(null);
  const [commandes, setCommandes]       = useState([]);
  const [alertsByCmd, setAlertsByCmd]   = useState({});
  const [gps, setGps]                   = useState(() => lsLoad(transporterId, "gps", null));
  const [gpsPath, setGpsPath]           = useState(() => lsLoad(transporterId, "gpsPath", []));
  const [sensors, setSensors]           = useState(() => lsLoad(transporterId, "sensors", { temp: null, hum: null, light: null }));
  const [tempHistory, setTempHistory]   = useState(() => lsLoad(transporterId, "tempHistory", []));
  const [humHistory, setHumHistory]     = useState(() => lsLoad(transporterId, "humHistory", []));
  const [lightHistory, setLightHistory] = useState(() => lsLoad(transporterId, "lightHistory", []));
  const [messages, setMessages]         = useState([]);
  const [msgInput, setMsgInput]         = useState("");
  const chatEndRef = useRef(null);
  const socketRef  = useRef(null);

  // Fetch commandes du transporteur + leurs alertes
  useEffect(() => {
    API.get("/commandes").then(async (res) => {
      const mine = res.data.filter(
        (c) => String(c.transporter?._id || c.transporter) === String(transporterId)
      );
      setCommandes(mine);
      if (mine.length > 0) setTransporter(mine[0].transporter);

      // Fetch alertes pour chaque commande
      const alertMap = {};
      await Promise.all(
        mine.map(async (cmd) => {
          const r = await API.get(`/alerts/commande/${cmd._id}`);
          alertMap[cmd._id] = r.data;
        })
      );
      setAlertsByCmd(alertMap);
    });
  }, [transporterId]);

  // Socket.io
  useEffect(() => {
    const socket = io(SOCKET_URL);
    socketRef.current = socket;
    socket.emit("joinChat", transporterId);

    socket.on("sensorData", (data) => {
      const point = { time: new Date().toLocaleTimeString(), value: data.value };
      setSensors((prev) => { const next = { ...prev, [data.type]: data.value }; lsSave(transporterId, "sensors", next); return next; });
      if (data.type === "temp")  setTempHistory((p) => { const next = [...p.slice(-19), point]; lsSave(transporterId, "tempHistory", next); return next; });
      if (data.type === "hum")   setHumHistory((p)  => { const next = [...p.slice(-19), point]; lsSave(transporterId, "humHistory",  next); return next; });
      if (data.type === "light") setLightHistory((p) => { const next = [...p.slice(-19), point]; lsSave(transporterId, "lightHistory", next); return next; });
    });

    socket.on("gpsData", (d) => {
      setGps(d); lsSave(transporterId, "gps", d);
      setGpsPath((prev) => { const next = [...prev, [d.lat, d.lng]]; lsSave(transporterId, "gpsPath", next); return next; });
    });

    socket.on("alertCreated", (alert) => {
      const cId = alert.commande?._id || alert.commande;
      setAlertsByCmd((prev) => ({
        ...prev,
        [cId]: [alert, ...(prev[cId] || [])],
      }));
    });

    socket.on("newMessage", (msg) => setMessages((prev) => [...prev, msg]));

    return () => socket.disconnect();
  }, [transporterId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (!msgInput.trim()) return;
    socketRef.current?.emit("sendMessage", {
      transporterId,
      message: msgInput.trim(),
      sender: "Admin",
    });
    setMsgInput("");
  };

  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header"><h2>PharmaTrack</h2></div>
        <div className="menu-item" onClick={() => navigate("/")}>Dashboard</div>
        <div className="menu-item" onClick={() => navigate("/alerts")}>Alerts</div>
        <div className="menu-item active" onClick={() => navigate("/transporters")}>Transporteurs</div>
        <div className="menu-item" onClick={() => navigate("/products")}>Products</div>
        <div className="menu-item" style={{ marginTop: "auto", color: "#c62828" }}
          onClick={() => { logout(); navigate("/login"); }}>
          Déconnexion
        </div>
      </aside>

      {/* MAIN */}
      <main className="content" style={{ display: "flex", gap: "20px", padding: "24px", overflow: "auto" }}>

        {/* LEFT COLUMN */}
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* Header — nom seulement */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ cursor: "pointer", fontSize: "20px" }} onClick={() => navigate("/transporters")}>←</span>
            <h2 style={{ margin: 0 }}>{transporter?.nameU || "Transporteur"}</h2>
          </div>

          {/* GPS */}
          <div style={{ background: "white", borderRadius: "12px", border: "1px solid #e0e0e0", padding: "16px" }}>
            <h3 style={{ margin: "0 0 12px" }}>Position en temps réel</h3>
            <div style={{ borderRadius: "10px", overflow: "hidden", height: "300px" }}>
              <MapContainer
                center={[34.7406, 10.7603]}
                zoom={14}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
                />

                {/* Marqueur départ */}
                <Marker position={[34.7406, 10.7603]} icon={startIcon}>
                  <Popup>Pharmacie Centrale Sfax (départ)</Popup>
                </Marker>

                {/* Marqueur destination */}
                <Marker position={[34.7481, 10.7756]} icon={endIcon}>
                  <Popup>Pharmacie El Amal Sfax (destination)</Popup>
                </Marker>

                {/* Position actuelle du transporteur */}
                {gps && (
                  <>
                    <Marker position={[gps.lat, gps.lng]} icon={truckIcon}>
                      <Popup>
                        Transporteur 1<br />
                        {gps.lat.toFixed(5)}, {gps.lng.toFixed(5)}
                      </Popup>
                    </Marker>
                    <RecenterMap lat={gps.lat} lng={gps.lng} />
                  </>
                )}

                {/* Trace du trajet */}
                {gpsPath.length > 1 && (
                  <Polyline positions={gpsPath} color="#3949ab" weight={3} dashArray="6" />
                )}
              </MapContainer>
            </div>
          </div>

          {/* Sensor cards */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
            {[
              { label: "Température", key: "temp",  unit: "°C",   color: "#e53935" },
              { label: "Humidité",    key: "hum",   unit: "%",    color: "#1e88e5" },
              { label: "Lumière",     key: "light", unit: " lux", color: "#f9a825" },
            ].map(({ label, key, unit, color }) => (
              <div key={key} style={{
                background: "white", borderRadius: "12px", border: "1px solid #e0e0e0",
                padding: "16px", textAlign: "center",
              }}>
                <div style={{ fontSize: "12px", color: "#888" }}>{label}</div>
                <div style={{ fontSize: "22px", fontWeight: "700", color, marginTop: "6px" }}>
                  {sensors[key] !== null ? `${sensors[key]}${unit}` : "—"}
                </div>
              </div>
            ))}
          </div>

          {/* COMMANDES */}
          <div style={{ background: "white", borderRadius: "12px", border: "1px solid #e0e0e0", padding: "16px" }}>
            <h3 style={{ margin: "0 0 12px" }}>Commandes du transporteur</h3>
            {commandes.length === 0 && (
              <p style={{ color: "#aaa", fontSize: "13px" }}>Aucune commande.</p>
            )}
            {commandes.map((cmd) => {
              const cmdAlerts = alertsByCmd[cmd._id] || [];
              const openAlerts = cmdAlerts.filter((a) => a.status === "OPEN");
              const hasAlert = openAlerts.length > 0;
              const statusStyle = STATUS_COLOR[cmd.status] || { bg: "#f5f5f5", color: "#555" };
              return (
                <div key={cmd._id} style={{
                  border: `1px solid ${hasAlert ? "#ef9a9a" : "#e0e0e0"}`,
                  borderLeft: hasAlert ? "4px solid #c62828" : "4px solid #e0e0e0",
                  borderRadius: "10px", padding: "12px 16px", marginBottom: "10px",
                  background: hasAlert ? "#fff8f8" : "white",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <strong style={{ fontSize: "13px", fontFamily: "monospace" }}>
                      {cmd._id}
                    </strong>
                    {hasAlert && (
                      <span style={{
                        background: "#ffebee", color: "#c62828", borderRadius: "12px",
                        padding: "2px 8px", fontSize: "11px", fontWeight: "700",
                      }}>
                        ⚠ WARNING
                      </span>
                    )}
                    <span style={{
                      marginLeft: "auto", background: statusStyle.bg, color: statusStyle.color,
                      borderRadius: "12px", padding: "2px 10px", fontSize: "12px", fontWeight: "600",
                    }}>
                      {cmd.status}
                    </span>
                  </div>
                  <div style={{ fontSize: "13px", color: "#e53935" }}>
                    {cmd.products?.map((p) => p.name).join(", ")}
                  </div>
                  {cmd.seuil && (
                    <div style={{ fontSize: "12px", color: "#999", marginTop: "4px" }}>
                      Seuils: Temp {cmd.seuil.tempLow}°C à {cmd.seuil.tempHigh}°C
                      {" | "} Humidité {cmd.seuil.humLow}% à {cmd.seuil.humHigh}%
                      {" | "} Lumière max {cmd.seuil.lightHigh} lux
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Charts */}
          {[
            { title: "Température en temps réel", data: tempHistory,  color: "#e53935", unit: "°C" },
            { title: "Humidité en temps réel",    data: humHistory,   color: "#1e88e5", unit: "%" },
            { title: "Luminosité en temps réel",  data: lightHistory, color: "#f9a825", unit: " lux" },
          ].map(({ title, data, color, unit }) => (
            <div key={title} style={{ background: "white", borderRadius: "12px", border: "1px solid #e0e0e0", padding: "16px" }}>
              <h3 style={{ margin: "0 0 12px", fontSize: "14px" }}>{title}</h3>
              {data.length === 0 ? (
                <p style={{ color: "#aaa", fontSize: "13px", textAlign: "center", margin: "20px 0" }}>
                  En attente des données...
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={160}>
                  <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => `${v}${unit}`} />
                    <Line type="monotone" dataKey="value" stroke={color} dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          ))}
        </div>

        {/* RIGHT COLUMN — Chat */}
        <div style={{
          width: "300px", flexShrink: 0, background: "white",
          border: "1px solid #e0e0e0", borderRadius: "12px",
          display: "flex", flexDirection: "column",
          position: "sticky", top: "24px", maxHeight: "calc(100vh - 80px)",
        }}>
          <div style={{ padding: "16px", borderBottom: "1px solid #f0f0f0" }}>
            <div style={{ fontWeight: "700", fontSize: "15px" }}>Chat</div>
            <div style={{ fontSize: "12px", color: "#888" }}>{transporter?.nameU || "—"}</div>
          </div>

          <div style={{
            flex: 1, overflowY: "auto", padding: "12px",
            display: "flex", flexDirection: "column", gap: "8px",
          }}>
            {messages.length === 0 && (
              <p style={{ color: "#ccc", fontSize: "12px", textAlign: "center", marginTop: "20px" }}>
                Aucun message
              </p>
            )}
            {messages.map((m, i) => (
              <div key={i} style={{
                alignSelf: m.sender === "Admin" ? "flex-end" : "flex-start",
                background: m.sender === "Admin" ? "#3949ab" : "#f5f5f5",
                color: m.sender === "Admin" ? "white" : "#333",
                borderRadius: "12px", padding: "8px 12px",
                maxWidth: "80%", fontSize: "13px",
              }}>
                <div>{m.message}</div>
                <div style={{ fontSize: "10px", opacity: 0.7, marginTop: "2px" }}>
                  {new Date(m.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div style={{ padding: "12px", borderTop: "1px solid #f0f0f0", display: "flex", gap: "8px" }}>
            <input
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Envoyer un message..."
              style={{
                flex: 1, padding: "8px 12px", borderRadius: "20px",
                border: "1px solid #e0e0e0", fontSize: "13px", outline: "none",
              }}
            />
            <button onClick={sendMessage} style={{
              background: "#3949ab", color: "white", border: "none",
              borderRadius: "50%", width: "36px", height: "36px",
              cursor: "pointer", fontSize: "16px", flexShrink: 0,
            }}>
              ➤
            </button>
          </div>
        </div>

      </main>
    </div>
  );
};

export default TransporterDetailPage;
