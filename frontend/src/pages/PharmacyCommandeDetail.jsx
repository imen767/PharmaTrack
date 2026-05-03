import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { io } from "socket.io-client";
import API from "../services/api";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import "../templates/AdminDashboard.css";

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
const endIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

const PHARMACY_COORDS = {
  "Pharmacie El Amal":  { lat: 34.7481, lng: 10.7756 },
  "Pharmacie Ibn Sina": { lat: 34.7350, lng: 10.7550 },
  "Pharmacie Centrale": { lat: 34.7406, lng: 10.7603 },
};

const truckIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng], map.getZoom()); }, [lat, lng, map]);
  return null;
}

const ALERT_TYPE_LABEL = {
  TEMP_HIGH:  "Température trop élevée",
  TEMP_LOW:   "Température trop basse",
  HUM_HIGH:   "Humidité trop élevée",
  HUM_LOW:    "Humidité trop basse",
  LIGHT_HIGH: "Luminosité trop élevée",
  LIGHT_LOW:  "Luminosité trop basse",
};

const PharmacyCommandeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [commande, setCommande]       = useState(null);
  const [alerts, setAlerts]           = useState([]);
  const [gpsPath, setGpsPath]         = useState([]);
  const [mapStart, setMapStart]       = useState({ pos: [34.7406, 10.7603], name: "Départ" });
  const [mapDest, setMapDest]         = useState({ pos: [34.7481, 10.7756], name: "Destination" });
  const [liveGps, setLiveGps]         = useState(null);
  const [lastSensors, setLastSensors] = useState({ temp: null, hum: null, light: null });
  const [charts, setCharts]           = useState({ temp: [], hum: [], light: [] });
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    const toPoint = (r) => ({ time: new Date(r.createdAt).toLocaleTimeString(), value: r.value });

    Promise.all([
      API.get("/commandes"),
      API.get(`/alerts/commande/${id}`),
      API.get(`/history/${id}/gps`),
      API.get(`/history/${id}/sensors?type=temp&limit=50`),
      API.get(`/history/${id}/sensors?type=hum&limit=50`),
      API.get(`/history/${id}/sensors?type=light&limit=50`),
    ]).then(([cmdRes, alertRes, gpsRes, tempRes, humRes, lightRes]) => {
      const cmd = cmdRes.data.find((c) => c._id === id);
      setCommande(cmd || null);
      setAlerts(alertRes.data);

      // Destination = toujours depuis la pharmacie de la commande (toujours correct)
      if (cmd?.pharmacy?.nameU) {
        const pharmacyName = cmd.pharmacy.nameU;
        const coords = PHARMACY_COORDS[pharmacyName];
        if (coords) setMapDest({ pos: [coords.lat, coords.lng], name: pharmacyName });
      }

      if (gpsRes.data.length) {
        setGpsPath(gpsRes.data.map((r) => [r.lat, r.lng]));
        // Départ = premier point GPS + nom depuis startName sauvegardé
        const first    = gpsRes.data[0];
        const withStart = gpsRes.data.find((r) => r.startName);
        setMapStart({
          pos:  [first.lat, first.lng],
          name: withStart?.startName || "Départ",
        });
        // Affiner la destination si destLat/destLng sauvegardé
        const withDest = [...gpsRes.data].reverse().find((r) => r.destLat && r.destLng);
        if (withDest) {
          setMapDest((prev) => ({ pos: [withDest.destLat, withDest.destLng], name: withDest.destName || prev.name }));
        }
      }

      const last = (arr) => arr.length ? arr[arr.length - 1].value : null;
      setLastSensors({
        temp:  last(tempRes.data),
        hum:   last(humRes.data),
        light: last(lightRes.data),
      });
      setCharts({
        temp:  tempRes.data.map(toPoint),
        hum:   humRes.data.map(toPoint),
        light: lightRes.data.map(toPoint),
      });
    }).finally(() => setLoading(false));
  }, [id]);

  // Socket — GPS + capteurs en temps réel pour commande EN_TRANSIT
  useEffect(() => {
    const socket = io("http://localhost:5000");

    socket.on("gpsData", (d) => {
      if (d.commandeId && d.commandeId !== id) return;
      setLiveGps({ lat: d.lat, lng: d.lng });
      setGpsPath((prev) => {
        if (d.reset) return [[d.lat, d.lng]];
        return [...prev, [d.lat, d.lng]];
      });
    });

    socket.on("sensorData", (d) => {
      if (d.commandeId && d.commandeId !== id) return;
      const point = { time: new Date().toLocaleTimeString(), value: d.value };
      // Mettre à jour la dernière valeur
      if (d.type === "temp")  setLastSensors((p) => ({ ...p, temp:  d.value }));
      if (d.type === "hum")   setLastSensors((p) => ({ ...p, hum:   d.value }));
      if (d.type === "light") setLastSensors((p) => ({ ...p, light: d.value }));
      // Mettre à jour les charts
      setCharts((p) => {
        if (d.type === "temp")  return { ...p, temp:  [...p.temp.slice(-49),  point] };
        if (d.type === "hum")   return { ...p, hum:   [...p.hum.slice(-49),   point] };
        if (d.type === "light") return { ...p, light: [...p.light.slice(-49), point] };
        return p;
      });
    });

    return () => socket.disconnect();
  }, [id]);

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "Inter, sans-serif" }}>
      Chargement...
    </div>
  );

  if (!commande) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
      Commande introuvable.
    </div>
  );

  const hadAnomaly = alerts.length > 0;
  const isDelivered = commande.status === "DELIVERED";
  const receptionStatus = isDelivered
    ? (hadAnomaly ? { label: "Reçu avec anomalie", bg: "#fff3e0", color: "#e65100", icon: "⚠️" }
                  : { label: "Bien reçu",           bg: "#e8f5e9", color: "#0ca642", icon: "✅" })
    : { label: commande.status === "IN_TRANSIT" ? "En cours" : "En attente", bg: "#e3f2fd", color: "#1565c0", icon: "🚚" };

  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2 style={{ color: "#0ca642" }}>PharmaTrack</h2>
          <p style={{ color: "#888", fontSize: "12px", margin: "4px 0 0" }}>Pharmacie</p>
        </div>
        <div className="sidebar-menu">
          <div className="menu-item" onClick={() => navigate("/pharmacy")}>Dashboard</div>
        </div>
        <div className="menu-item" style={{ marginTop: "auto", color: "#c62828" }}
          onClick={() => { logout(); navigate("/login"); }}>
          Déconnexion
        </div>
      </aside>

      {/* CONTENT */}
      <main className="content" style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "20px" }}>

        {/* HEADER */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span style={{ fontSize: "20px", cursor: "pointer" }} onClick={() => navigate("/pharmacy")}>←</span>
          <div>
            <h2 style={{ margin: 0, fontSize: "18px", color: "#1a1a2e" }}>Détail commande</h2>
            <div style={{ fontFamily: "monospace", fontSize: "12px", color: "#3949ab", marginTop: "2px" }}>{id}</div>
          </div>
          <span style={{
            marginLeft: "auto", background: receptionStatus.bg, color: receptionStatus.color,
            borderRadius: "20px", padding: "6px 16px", fontSize: "13px", fontWeight: "700",
          }}>
            {receptionStatus.icon} {receptionStatus.label}
          </span>
        </div>

        {/* ANOMALIE BANNER */}
        {hadAnomaly && (
          <div style={{
            background: "#fff3e0", border: "1px solid #ffcc80", borderRadius: "12px",
            padding: "16px 20px",
          }}>
            <div style={{ fontWeight: "700", color: "#e65100", fontSize: "14px", marginBottom: "12px" }}>
              ⚠️ {alerts.length} anomalie{alerts.length > 1 ? "s" : ""} détectée{alerts.length > 1 ? "s" : ""} durant cette livraison
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {alerts.map((a) => (
                <div key={a._id} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  background: "white", borderRadius: "8px", padding: "10px 14px",
                  border: "1px solid #ffe0b2",
                }}>
                  <div>
                    <span style={{ fontWeight: "600", fontSize: "13px", color: "#bf360c" }}>
                      {ALERT_TYPE_LABEL[a.type] || a.type}
                    </span>
                    <span style={{ fontSize: "12px", color: "#888", marginLeft: "10px" }}>
                      Valeur mesurée : {a.value} | Seuil : {a.threshold}
                    </span>
                  </div>
                  <span style={{
                    background: a.status === "RESOLVED" ? "#e8f5e9" : a.status === "ACKNOWLEDGED" ? "#e3f2fd" : "#ffebee",
                    color:      a.status === "RESOLVED" ? "#0ca642" : a.status === "ACKNOWLEDGED" ? "#1565c0" : "#c62828",
                    borderRadius: "12px", padding: "2px 10px", fontSize: "11px", fontWeight: "700",
                  }}>
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GPS MAP */}
        <div style={{ background: "white", borderRadius: "12px", border: "1px solid #e0e0e0", padding: "16px" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px" }}>Trajet de livraison</h3>
          <div style={{ borderRadius: "10px", overflow: "hidden", height: "280px" }}>
            <MapContainer
              center={gpsPath.length ? gpsPath[Math.floor(gpsPath.length / 2)] : mapStart.pos}
              zoom={14}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
              />
              <Marker position={mapStart.pos} icon={startIcon}>
                <Popup>{mapStart.name} (départ)</Popup>
              </Marker>
              <Marker position={mapDest.pos} icon={endIcon}>
                <Popup>{mapDest.name} (arrivée)</Popup>
              </Marker>
              {liveGps && (
                <>
                  <Marker position={[liveGps.lat, liveGps.lng]} icon={truckIcon}>
                    <Popup>Position actuelle</Popup>
                  </Marker>
                  <RecenterMap lat={liveGps.lat} lng={liveGps.lng} />
                </>
              )}
              {gpsPath.length > 1 && (
                <Polyline positions={gpsPath} color="#3949ab" weight={3} dashArray="6" />
              )}
              {gpsPath.length === 0 && (
                <Marker position={mapStart.pos} icon={startIcon}>
                  <Popup>Aucune donnée GPS enregistrée</Popup>
                </Marker>
              )}
            </MapContainer>
          </div>
        </div>

        {/* DERNIÈRES VALEURS */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px" }}>
          {[
            { label: " température", value: lastSensors.temp,  unit: "°C",   color: "#e53935", bg: "#fff5f5" },
            { label: " humidité",    value: lastSensors.hum,   unit: "%",    color: "#0ca642", bg: "#f0fff4" },
            { label: " luminosité",  value: lastSensors.light, unit: " lux", color: "#f57c00", bg: "#fff8f0" },
          ].map(({ label, value, unit, color, bg }) => (
            <div key={label} style={{
              background: bg, borderRadius: "14px", border: "1px solid #e8e8e8",
              padding: "20px", textAlign: "center",
            }}>
              <div style={{ fontSize: "12px", color: "#888", marginBottom: "8px" }}>{label}</div>
              <div style={{ fontSize: "30px", fontWeight: "800", color }}>
                {value !== null ? `${value}${unit}` : "—"}
              </div>
            </div>
          ))}
        </div>

        {/* CHARTS */}
        {[
          { title: "Température durant la livraison", data: charts.temp,  color: "#e53935", unit: "°C" },
          { title: "Humidité durant la livraison",    data: charts.hum,   color: "#0ca642", unit: "%" },
          { title: "Luminosité durant la livraison",  data: charts.light, color: "#f57c00", unit: " lux" },
        ].map(({ title, data, color, unit }) => (
          <div key={title} style={{ background: "white", borderRadius: "12px", border: "1px solid #e0e0e0", padding: "16px" }}>
            <h3 style={{ margin: "0 0 12px", fontSize: "14px", color: "#444" }}>{title}</h3>
            {data.length === 0 ? (
              <p style={{ color: "#bbb", fontSize: "13px", textAlign: "center", margin: "20px 0" }}>Aucune donnée enregistrée</p>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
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

      </main>
    </div>
  );
};

export default PharmacyCommandeDetail;
