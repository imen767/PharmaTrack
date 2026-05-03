import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { io } from "socket.io-client";
import API from "../services/api";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../templates/AdminDashboard.css";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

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

const START      = [34.7406, 10.7603];
const DEST       = [34.7481, 10.7756];
const ARRIVAL_KM = 0.05;

// Mapping pharmacy name → coordonnées destination
const PHARMACY_COORDS = {
  "Pharmacie El Amal":  { lat: 34.7481, lng: 10.7756 },
  "Pharmacie Ibn Sina": { lat: 34.7350, lng: 10.7550 },
};

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng], map.getZoom()); }, [lat, lng, map]);
  return null;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const SOCKET_URL = "http://localhost:5000";

const TransporterDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [commandes, setCommandes]     = useState([]);
  const [alertsByCmd, setAlertsByCmd] = useState({});
  const [gps, setGps]                 = useState(null);
  const [gpsPath, setGpsPath]         = useState([]);
  const [messages, setMessages]       = useState([]);
  const [msgInput, setMsgInput]       = useState("");
  const [selectedCmd, setSelectedCmd]   = useState(null);
  const [chartData, setChartData]       = useState({ temp: [], hum: [], light: [] });
  const [liveData, setLiveData]         = useState({ temp: [], hum: [], light: [] });
  const liveModeCmdIdRef                = useRef(null); // mis à jour DIRECTEMENT, pas via useEffect

  const chatEndRef      = useRef(null);
  const socketRef       = useRef(null);
  const commandesRef    = useRef([]);
  const destRef         = useRef({ lat: DEST[0], lng: DEST[1] });
  const deliveredSent   = useRef(false); // évite double PATCH

  useEffect(() => { commandesRef.current = commandes; }, [commandes]);

  // ── Derived stats ────────────────────────────────────────────
  const enCours   = commandes.filter((c) => c.status !== "DELIVERED" && c.status !== "CANCELLED");
  const livrees   = commandes.filter((c) => c.status === "DELIVERED");
  const anomalies = Object.values(alertsByCmd).flat().filter((a) => a.status === "OPEN").length;

  // ── Fetch data ───────────────────────────────────────────────
  useEffect(() => {
    if (!user?.id) return;
    API.get("/commandes").then(async (res) => {
      const mine = res.data.filter(
        (c) => String(c.transporter?._id || c.transporter) === String(user.id)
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

      // Charger GPS uniquement pour la commande active (IN_TRANSIT ou PENDING)
      const activeCmd = mine.find((c) => c.status === "IN_TRANSIT" || c.status === "PENDING");
      if (activeCmd) {
        // Toujours déduire la destination depuis le nom de la pharmacie
        const pharmacyName = activeCmd.pharmacy?.nameU;
        const coords = PHARMACY_COORDS[pharmacyName];
        if (coords) {
          destRef.current = coords;
        }

        const gpsR = await API.get(`/history/${activeCmd._id}/gps`);
        if (gpsR.data.length) {
          setGpsPath(gpsR.data.map((r) => [r.lat, r.lng]));
          const last = gpsR.data[gpsR.data.length - 1];
          setGps({ lat: last.lat, lng: last.lng });
          // Affiner destRef si destLat/destLng sauvegardé
          const withDest = [...gpsR.data].reverse().find((r) => r.destLat && r.destLng);
          if (withDest) {
            destRef.current = { lat: withDest.destLat, lng: withDest.destLng, name: withDest.destName || pharmacyName };
          }
        }
      }
    });
  }, [user]);

  // ── Socket ───────────────────────────────────────────────────
  useEffect(() => {
    if (!user?.id) return;
    const socket = io(SOCKET_URL);
    socketRef.current = socket;
    socket.emit("joinChat", user.id);

    socket.on("chatHistory", (history) => setMessages(history));
    socket.on("newMessage", (msg) => setMessages((prev) => [...prev, msg]));

    socket.on("gpsData", (d) => {
      if (d.reset) {
        // Nouvelle simulation → on repart d'un tracé vide
        deliveredSent.current = false;
        setGpsPath([[d.lat, d.lng]]);
      } else {
        setGpsPath((prev) => [...prev, [d.lat, d.lng]]);
      }
      setGps(d);
      if (d.destLat && d.destLng) {
        destRef.current = { lat: d.destLat, lng: d.destLng, name: d.destName || "Destination" };
      }

      const dist = haversineKm(d.lat, d.lng, destRef.current.lat, destRef.current.lng);
      console.log("[GPS check] dist:", dist.toFixed(4), "km | truck:", d.lat, d.lng, "| dest:", destRef.current.lat, destRef.current.lng);
      if (dist < ARRIVAL_KM && !deliveredSent.current) {
        const activeCmd = commandesRef.current.find(
          (c) => (c.status === "IN_TRANSIT" || c.status === "PENDING") &&
                 (!d.commandeId || String(c._id) === String(d.commandeId))
        );
        console.log("[DELIVERED trigger] activeCmd:", activeCmd?._id, activeCmd?.status, "| all:", commandesRef.current.map(c => c._id + "=" + c.status));
        if (activeCmd) {
          deliveredSent.current = true;
          API.patch(`/commandes/${activeCmd._id}/status`, { status: "DELIVERED" })
            .then((r) => {
              console.log("[DELIVERED] success:", r.data);
              setCommandes((prev) =>
                prev.map((c) =>
                  c._id === activeCmd._id ? { ...c, status: "DELIVERED" } : c
                )
              );
            })
            .catch((e) => {
              deliveredSent.current = false; // retry allowed on error
              console.error("[DELIVERED] error:", e.response?.data || e.message);
            });
        }
      }
    });

    socket.on("alertCreated", (alert) => {
      const cId = alert.commande?._id || alert.commande;
      setAlertsByCmd((prev) => ({
        ...prev,
        [cId]: [alert, ...(prev[cId] || [])],
      }));
    });

    socket.on("alertUpdated", (alert) => {
      const cId = alert.commande?._id || alert.commande;
      setAlertsByCmd((prev) => ({
        ...prev,
        [cId]: (prev[cId] || []).map((a) => (a._id === alert._id ? alert : a)),
      }));
    });

    socket.on("commandeUpdated", ({ _id, status }) => {
      setCommandes((prev) =>
        prev.map((c) => (c._id === _id ? { ...c, status } : c))
      );
    });

    // Données capteurs en temps réel → alimenter les charts live
    socket.on("sensorData", (d) => {
      console.log("[sensorData]", d.type, d.value, "| liveMode:", liveModeCmdIdRef.current);
      if (!liveModeCmdIdRef.current) return;
      const point = { time: new Date().toLocaleTimeString(), value: d.value };
      setLiveData((p) => {
        if (d.type === "temp")  return { ...p, temp:  [...p.temp.slice(-49),  point] };
        if (d.type === "hum")   return { ...p, hum:   [...p.hum.slice(-49),   point] };
        if (d.type === "light") return { ...p, light: [...p.light.slice(-49), point] };
        return p;
      });
    });

    return () => socket.disconnect();
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (!msgInput.trim()) return;
    socketRef.current?.emit("sendMessage", {
      transporterId: user?.id,
      message: msgInput.trim(),
      sender: user?.nameU || "Transporteur",
    });
    setMsgInput("");
  };

  // ── Sélection d'une commande (en cours = live, livrée = historique) ─────
  const selectCmd = async (cmd) => {
    if (selectedCmd?._id === cmd._id) {
      setSelectedCmd(null);
      liveModeCmdIdRef.current = null;
      return;
    }
    setSelectedCmd(cmd);

    if (cmd.status === "DELIVERED") {
      liveModeCmdIdRef.current = null;
      const toPoint = (r) => ({ time: new Date(r.createdAt).toLocaleTimeString(), value: r.value });
      const [tR, hR, lR] = await Promise.all([
        API.get(`/history/${cmd._id}/sensors?type=temp&limit=50`),
        API.get(`/history/${cmd._id}/sensors?type=hum&limit=50`),
        API.get(`/history/${cmd._id}/sensors?type=light&limit=50`),
      ]);
      setChartData({
        temp:  tR.data.map(toPoint),
        hum:   hR.data.map(toPoint),
        light: lR.data.map(toPoint),
      });
    } else {
      // Activer le mode live IMMÉDIATEMENT (pas de useEffect)
      liveModeCmdIdRef.current = String(cmd._id);
      console.log("[selectCmd] live mode ON →", liveModeCmdIdRef.current);
      setLiveData({ temp: [], hum: [], light: [] });
    }
  };

  // ── Commande card helper ─────────────────────────────────────
  const CommandeCard = ({ cmd, showStatus }) => {
    const cmdAlerts  = alertsByCmd[cmd._id] || [];
    const hasAnomaly = cmdAlerts.some((a) => a.status === "OPEN");
    const isSelected = selectedCmd?._id === cmd._id;
    return (
      <div
        onClick={() => selectCmd(cmd)}
        style={{
          background: isSelected ? "#f0fff4" : "white", borderRadius: "12px",
          border: isSelected ? "1px solid #0ca642" : "1px solid #e8e8e8",
          padding: "14px 16px", marginBottom: "10px",
          boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
          cursor: "pointer",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
          <div style={{ fontWeight: "700", fontSize: "14px", color: "#1a1a2e" }}>
            {cmd.transporter?.nameU || user?.nameU || "Transporteur"}
          </div>
          <span style={{
            background: hasAnomaly ? "#ffebee" : "#e3f2fd",
            color: hasAnomaly ? "#c62828" : "#1565c0",
            borderRadius: "20px", padding: "3px 12px",
            fontSize: "12px", fontWeight: "700", whiteSpace: "nowrap",
          }}>
            {hasAnomaly ? "Anomalie" : "Normale"}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#3949ab", fontSize: "13px", marginBottom: "6px" }}>
          <span>📍</span>
          <span>{cmd.pharmacy?.nameU || "—"}, Sfax</span>
        </div>

        <div style={{ display: "flex", gap: "16px", fontSize: "12px", color: "#777" }}>
          <span>📦 {cmd.products?.length || 0} article{(cmd.products?.length || 0) > 1 ? "s" : ""}</span>
          <span>🕐 {new Date(cmd.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
        </div>

        {showStatus && (
          <div style={{ marginTop: "8px", fontSize: "12px", color: "#0ca642", fontWeight: "600" }}>
            ✓ Livré
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", fontFamily: "Inter, sans-serif", background: "#f8f9fc" }}>

      {/* ── APP SIDEBAR ──────────────────────────────────────── */}
      <aside style={{
        width: "220px", flexShrink: 0, background: "white",
        borderRight: "1px solid #e8e8e8",
        display: "flex", flexDirection: "column", padding: "24px 0",
      }}>
        <div style={{ padding: "0 20px 24px", borderBottom: "1px solid #f0f0f0" }}>
          <h2 style={{ color: "#0ca642", margin: 0, fontSize: "18px" }}>PharmaTrack</h2>
          <p style={{ color: "#aaa", margin: "4px 0 0", fontSize: "12px" }}>Transporteur</p>
        </div>
        <div style={{ padding: "12px 12px 0", flex: 1 }}>
          <div style={{
            padding: "10px 12px", borderRadius: "8px", background: "#e8f5e9",
            color: "#0ca642", fontSize: "14px", cursor: "pointer", marginBottom: "4px", fontWeight: "600",
          }}>
            Dashboard
          </div>
        </div>
        <div
          style={{ padding: "10px 24px", color: "#c62828", fontSize: "13px", cursor: "pointer" }}
          onClick={() => { logout(); navigate("/login"); }}
        >
          Déconnexion
        </div>
      </aside>

      {/* ── COMMANDES SIDEBAR ────────────────────────────────── */}
      <div style={{
        width: "280px", flexShrink: 0, background: "white",
        borderRight: "1px solid #e8e8e8", display: "flex", flexDirection: "column",
        overflow: "hidden",
      }}>
        <div style={{ padding: "20px 16px 12px" }}>
          <h2 style={{ margin: 0, fontSize: "15px", color: "#1a1a2e" }}>
            Bienvenue, {user?.nameU || "Transporteur"}
          </h2>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "0 12px 12px" }}>

          {/* Commandes en cours */}
          <div style={{ marginBottom: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 4px 8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "16px" }}>📦</span>
                <span style={{ fontWeight: "700", fontSize: "14px", color: "#1a1a2e" }}>Commandes en cours</span>
              </div>
              <span style={{
                background: "#3949ab", color: "white",
                borderRadius: "50%", width: "22px", height: "22px",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "12px", fontWeight: "700",
              }}>
                {enCours.length}
              </span>
            </div>
            {enCours.length === 0 ? (
              <p style={{ color: "#bbb", fontSize: "12px", textAlign: "center", padding: "10px 0" }}>
                Aucune commande en cours
              </p>
            ) : (
              enCours.map((cmd) => <CommandeCard key={cmd._id} cmd={cmd} showStatus={false} />)
            )}
          </div>

          {/* Historique des livraisons */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 4px 8px", borderTop: "1px solid #f0f0f0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "16px" }}>🔄</span>
                <span style={{ fontWeight: "700", fontSize: "14px", color: "#1a1a2e" }}>Historique des livraisons</span>
              </div>
              <span style={{
                background: "#e8f5e9", color: "#0ca642",
                borderRadius: "50%", width: "22px", height: "22px",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "12px", fontWeight: "700",
              }}>
                {livrees.length}
              </span>
            </div>
            {livrees.length === 0 ? (
              <p style={{ color: "#bbb", fontSize: "12px", textAlign: "center", padding: "10px 0" }}>
                Aucune livraison effectuée
              </p>
            ) : (
              livrees.map((cmd) => <CommandeCard key={cmd._id} cmd={cmd} showStatus={true} />)
            )}
          </div>

        </div>
      </div>

      {/* ── MAIN CONTENT ─────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", gap: "0", overflow: "hidden" }}>

        {/* CENTER */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* Stats cards */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px" }}>
            <div style={{
              background: "white", borderRadius: "14px", border: "1px solid #e0e0e0",
              padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <div>
                <div style={{ fontSize: "13px", color: "#777", marginBottom: "6px" }}>Livraisons totales</div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: "#333" }}>{livrees.length}</div>
              </div>
              <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "#e8f5e9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px" }}>
                ✅
              </div>
            </div>

            <div style={{
              background: "white", borderRadius: "14px", border: "1px solid #e0e0e0",
              padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <div>
                <div style={{ fontSize: "13px", color: "#777", marginBottom: "6px" }}>Commandes en cours</div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: "#333" }}>{enCours.length}</div>
              </div>
              <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "#e3f2fd", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px" }}>
                📦
              </div>
            </div>

            <div style={{
              background: "white", borderRadius: "14px",
              border: `1px solid ${anomalies > 0 ? "#ef9a9a" : "#e0e0e0"}`,
              padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <div>
                <div style={{ fontSize: "13px", color: "#777", marginBottom: "6px" }}>Anomalies</div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: anomalies > 0 ? "#c62828" : "#333" }}>{anomalies}</div>
              </div>
              <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: anomalies > 0 ? "#ffebee" : "#f5f5f5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px" }}>
                ⚠️
              </div>
            </div>
          </div>

          {/* GPS Map */}
          <div style={{ background: "white", borderRadius: "12px", border: "1px solid #e0e0e0", padding: "16px", flex: 1 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: "15px" }}>Ma position en temps réel</h3>
            <div style={{ borderRadius: "10px", overflow: "hidden", height: "380px" }}>
              <MapContainer center={START} zoom={14} style={{ height: "100%", width: "100%" }}>
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
                />
                <Marker position={START} icon={startIcon}>
                  <Popup>Pharmacie Centrale (départ)</Popup>
                </Marker>
                {/* Toutes les destinations */}
                {commandes
                  .filter((c) => c.pharmacy?.nameU && PHARMACY_COORDS[c.pharmacy.nameU])
                  .reduce((acc, c) => {
                    const name = c.pharmacy.nameU;
                    if (!acc.find((d) => d.name === name))
                      acc.push({ ...PHARMACY_COORDS[name], name });
                    return acc;
                  }, [])
                  .map((d) => (
                    <Marker key={d.name} position={[d.lat, d.lng]} icon={endIcon}>
                      <Popup>{d.name}</Popup>
                    </Marker>
                  ))}
                {gps && (
                  <>
                    <Marker position={[gps.lat, gps.lng]} icon={truckIcon}>
                      <Popup>Ma position</Popup>
                    </Marker>
                    <RecenterMap lat={gps.lat} lng={gps.lng} />
                  </>
                )}
                {gpsPath.length > 1 && (
                  <Polyline positions={gpsPath} color="#3949ab" weight={3} dashArray="6" />
                )}
              </MapContainer>
            </div>
          </div>

          {/* ── CHARTS ───────────────────────────────────────────── */}
          {selectedCmd && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <h3 style={{ margin: 0, fontSize: "14px", color: "#555" }}>
                {selectedCmd.status === "DELIVERED" ? "Historique capteurs" : "Capteurs en temps réel"}{" "}
                — <span style={{ fontFamily: "monospace", color: "#3949ab", fontSize: "12px" }}>{selectedCmd._id}</span>
              </h3>
              {[
                { title: "Température", data: selectedCmd.status === "DELIVERED" ? chartData.temp  : liveData.temp,  color: "#e53935", unit: "°C" },
                { title: "Humidité",    data: selectedCmd.status === "DELIVERED" ? chartData.hum   : liveData.hum,   color: "#1e88e5", unit: "%" },
                { title: "Luminosité",  data: selectedCmd.status === "DELIVERED" ? chartData.light : liveData.light, color: "#f9a825", unit: " lux" },
              ].map(({ title, data, color, unit }) => (
                <div key={title} style={{ background: "white", borderRadius: "12px", border: "1px solid #e0e0e0", padding: "14px 16px" }}>
                  <div style={{ fontSize: "13px", fontWeight: "600", marginBottom: "10px", color: "#444" }}>{title}</div>
                  {data.length === 0 ? (
                    <p style={{ color: "#bbb", fontSize: "12px", textAlign: "center", margin: "12px 0" }}>Aucune donnée</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={140}>
                      <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v) => `${v}${unit}`} />
                        <Line type="monotone" dataKey="value" stroke={color} dot={false} strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              ))}
            </div>
          )}

        </div>

        {/* RIGHT — Chat */}
        <div style={{
          width: "290px", flexShrink: 0, background: "white",
          borderLeft: "1px solid #e8e8e8", display: "flex", flexDirection: "column",
        }}>
          <div style={{ padding: "20px 16px 14px", borderBottom: "1px solid #f0f0f0" }}>
            <div style={{ fontWeight: "700", fontSize: "15px" }}>Chat</div>
            <div style={{ fontSize: "12px", color: "#888" }}>Admin PharmaTrack</div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
            {messages.length === 0 && (
              <p style={{ color: "#ccc", fontSize: "12px", textAlign: "center", marginTop: "20px" }}>
                Aucun message
              </p>
            )}
            {messages.map((m, i) => (
              <div key={i} style={{
                alignSelf: m.sender !== "Admin" ? "flex-end" : "flex-start",
                background: m.sender !== "Admin" ? "#3949ab" : "#f5f5f5",
                color: m.sender !== "Admin" ? "white" : "#333",
                borderRadius: "12px", padding: "8px 12px",
                maxWidth: "80%", fontSize: "13px",
              }}>
                <div style={{ fontSize: "10px", fontWeight: "600", opacity: 0.7, marginBottom: "2px" }}>
                  {m.sender}
                </div>
                <div>{m.message}</div>
                <div style={{ fontSize: "10px", opacity: 0.6, marginTop: "2px", textAlign: "right" }}>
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

      </div>
    </div>
  );
};

export default TransporterDashboard;
