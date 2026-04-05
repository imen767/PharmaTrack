import React, { useEffect, useState, useRef, useCallback } from "react";
import "../css/DashboardPharmacy.css";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { io } from "socket.io-client";
import { Line } from "react-chartjs-2";
import axios from "axios";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement, Tooltip, Legend);

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const socket = io("http://localhost:5000");
const API_URL = "http://localhost:5000/api";
const DEFAULT_POS = [36.8065, 10.1815];

const SENSOR_META = [
  { key: "temperature", label: "Température", unit: "°C", thMin: "temperatureMin", thMax: "temperatureMax" },
  { key: "humidity",    label: "Humidité",    unit: "%",  thMin: "humidityMin",    thMax: "humidityMax"    },
  { key: "light",       label: "Lumière",     unit: " lux", thMin: "lightMin",     thMax: "lightMax"       },
];

function getBadgeClass(status) {
  const map = { "livré": "ph-badge-livre", "En cours": "ph-badge-encours", "anomalie": "ph-badge-anomalie" };
  return `ph-badge ${map[status] || "ph-badge-attente"}`;
}

// ── CommandDetail view ────────────────────────────────────────────────────────
function CommandDetailView({ command, confirmedAlertKeys = new Set(), onBack }) {
  const [chartData, setChartData] = useState({ temperature: [], humidity: [], light: [], timestamps: [] });
  const [gpsPath, setGpsPath] = useState([]);

  useEffect(() => {
    const sensors = { temperature: [], humidity: [], light: [], timestamps: [] };
    const path = [];
    (command.sensorData || []).forEach((d) => {
      sensors.temperature.push(d.value?.temperature ?? 0);
      sensors.humidity.push(d.value?.humidity ?? 0);
      sensors.light.push(d.value?.light ?? 0);
      sensors.timestamps.push(new Date(d.createdAt || d.timestamp).toLocaleString());
      if (d.value?.gps?.lat && d.value?.gps?.lng)
        path.push([d.value.gps.lat, d.value.gps.lng]);
    });
    setChartData(sensors);
    setGpsPath(path);
  }, [command._id, command.sensorData]);

  const th = command.thresholds || {};
  const lastGps = gpsPath.length > 0 ? gpsPath[gpsPath.length - 1] : DEFAULT_POS;

  const isAnomalyVal = (key, val) => {
    const min = th[`${key}Min`];
    const max = th[`${key}Max`];
    return (min != null && val < min) || (max != null && val > max);
  };

  const alertHistory = (command.anomalyHistory || []).map((a) => {
    const alertKey = `${a.commandId}_${a.sensorType}_${a.time}`;
    const isConfirmed = confirmedAlertKeys.has(alertKey);
    return { ...a, alertKey, confirmed: isConfirmed };
  });

  const formatTime = (t) => {
    if (!t) return "";
    return new Date(t).toLocaleString("fr-FR");
  };

  return (
    <div className="ph-detail-wrap">
      <button className="ph-back-btn" onClick={onBack}>← Retour aux commandes</button>

      {/* Summary */}
      <div className="ph-card ph-summary-card">
        <h2 className="ph-summary-title">Commande #{command._id?.substring(0, 8)}...</h2>
        <div className="ph-summary-meta">
          <span><strong>Status:</strong> <span className={getBadgeClass(command.status)}>{command.status}</span></span>
          <span><strong>Lot:</strong> {command.lotId}</span>
          <span><strong>Transporteur:</strong> {command.transporterName || "N/A"}</span>
          {alertHistory.length > 0 && (
            <span><strong>Alertes:</strong> <span className="ph-alert-count">{alertHistory.length} détectée(s)</span></span>
          )}
        </div>
        {command.products?.length > 0 && (
          <div className="ph-products-row">
            <strong>Produits:</strong>
            {command.products.map((p, i) => (
              <span key={i} className="ph-product-tag">{p.name} x{p.quantity}</span>
            ))}
          </div>
        )}
      </div>

      {/* Map */}
      <div className="ph-card ph-map-card">
        <MapContainer center={lastGps} zoom={12} style={{ height: "100%", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {gpsPath.length > 1 && (
            <Polyline positions={gpsPath} pathOptions={{ color: "#0d6efd", weight: 3, dashArray: "6,8" }} />
          )}
          {gpsPath.length > 0 && (
            <Marker position={lastGps}><Popup>Position actuelle</Popup></Marker>
          )}
        </MapContainer>
      </div>

      {/* Charts */}
      <div className="ph-card ph-charts-card">
        <h3 className="ph-section-title">Surveillance Environnementale</h3>
        <div className="ph-charts-row">
          {SENSOR_META.map(({ key, label, unit }) => {
            const data = chartData[key] || [];
            const lastVal = data[data.length - 1];
            const anomaly = lastVal != null && isAnomalyVal(key, lastVal);
            const pointColors = data.map((v) => isAnomalyVal(key, v) ? "#e74c3c" : "#0d6efd");

            const datasets = [
              {
                label,
                data,
                borderColor: pointColors,
                backgroundColor: "transparent",
                fill: false,
                tension: 0.35,
                pointRadius: 4,
                pointBackgroundColor: pointColors,
                segment: {
                  borderColor: (ctx) => isAnomalyVal(key, ctx.p1.parsed.y) ? "#e74c3c" : "#0d6efd",
                },
              },
            ];
            if (th[`${key}Min`] != null)
              datasets.push({ label: "Seuil Min", data: Array(data.length).fill(th[`${key}Min`]), borderColor: "rgba(231,76,60,0.4)", borderDash: [5,5], pointRadius: 0, fill: false });
            if (th[`${key}Max`] != null)
              datasets.push({ label: "Seuil Max", data: Array(data.length).fill(th[`${key}Max`]), borderColor: "rgba(231,76,60,0.4)", borderDash: [5,5], pointRadius: 0, fill: false });

            return (
              <div key={key} className="ph-sensor-card" style={{ borderTop: `3px solid ${anomaly ? "#e74c3c" : "#0d6efd"}` }}>
                <h5 className="ph-sensor-title">{label}</h5>
                <div className="ph-chart-wrap">
                  <Line
                    data={{ labels: data.map((_, i) => i + 1), datasets }}
                    options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { maxTicksLimit: 8 } } } }}
                  />
                </div>
                <div className={`ph-live-val${anomaly ? " anomaly" : ""}`}>
                  Dernière valeur: {lastVal != null ? `${lastVal}${unit}` : "--"}
                  {anomaly && <span className="ph-anomaly-inline">⚠️ Dépassement</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Alert History */}
      <div className="ph-card ph-alerts-card">
        <h3 className="ph-section-title">📋 Historique des Alertes ({alertHistory.length})</h3>
        {alertHistory.length === 0 ? (
          <p style={{ color: "#27ae60", fontWeight: 600 }}>✅ Aucune anomalie détectée</p>
        ) : (
          <>
            {alertHistory.map((a, i) => (
              <div key={a.alertKey || i} className={`ph-alert-item ${a.confirmed ? "confirmed" : ""}`}>
                <div className="ph-alert-icon">{a.confirmed ? "✅" : "⚠️"}</div>
                <div className="ph-alert-body">
                  <div className="ph-alert-name" style={{ textTransform: "capitalize" }}>{a.sensorType} anormale</div>
                  <div className="ph-alert-detail">Valeur: <strong>{a.value}</strong> | Seuil: <strong>{a.threshold}</strong></div>
                  {a.time && <div className="ph-alert-time">📅 {formatTime(a.time)}</div>}
                </div>
                <div className={`ph-alert-status-badge ${a.confirmed ? "fixed" : "unfixed"}`}>
                  {a.confirmed ? "Fixée ✅" : "Non fixée ❗"}
                </div>
              </div>
            ))}
            <div className="ph-alerts-footer">
              <span>Total: {alertHistory.length} alerte(s)</span>
              <span style={{ color: "#27ae60" }}>✅ Fixées: {alertHistory.filter(a => a.confirmed).length}</span>
              <span style={{ color: "#e74c3c" }}>⚠️ Non fixées: {alertHistory.filter(a => !a.confirmed).length}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Main PharmacyDashboard ────────────────────────────────────────────────────
export default function PharmacyDashboard() {
  const [commands, setCommands]               = useState([]);
  const [selectedCommand, setSelectedCommand] = useState(null);
  const [detailView, setDetailView]           = useState(false);
  const [loading, setLoading]                 = useState(true);
  const [liveHistory, setLiveHistory]         = useState({});
  const [confirmedAlertKeys, setConfirmedAlertKeys] = useState(new Set());
  const didFetch = useRef(false);

  const currentUserRef = useRef(JSON.parse(localStorage.getItem("user") || "{}"));
  const currentUser = currentUserRef.current;
  const clientId    = String(currentUser?.id || currentUser?._id || "");
  const clientEmail = String(currentUser?.email || "");
  const clientName  = currentUser?.name || "Client";

  const buildAnomalyHistory = useCallback((cmd, sensors) => {
    const th = cmd.thresholds || {};
    const history = [];
    sensors.forEach((s) => {
      [
        { key: "temperature", val: s.value?.temperature },
        { key: "humidity",    val: s.value?.humidity    },
        { key: "light",       val: s.value?.light       },
      ].forEach(({ key, val }) => {
        if (val == null) return;
        const min = th[`${key}Min`];
        const max = th[`${key}Max`];
        if ((max != null && val > max) || (min != null && val < min)) {
          history.push({
            sensorType: key,
            value: val,
            threshold: max ?? min,
            time: s.createdAt,
            commandId: cmd._id,
          });
        }
      });
    });
    return history;
  }, []);

  useEffect(() => {
    if (didFetch.current) return;
    didFetch.current = true;

    const fetchAll = async () => {
      try {
        setLoading(true);

        let confirmedKeys = new Set();
        try {
          const alertsRes = await axios.get(`${API_URL}/alerts`);
          alertsRes.data.forEach((a) => {
            if (a.alertKey) confirmedKeys.add(a.alertKey);
          });
          setConfirmedAlertKeys(new Set(confirmedKeys));
        } catch (e) {
          console.error("Alerts load error:", e);
        }

        const cmdRes = await axios.get(`${API_URL}/commands`);

        const seen = new Set();
        const myCommands = cmdRes.data.filter((cmd) => {
          if (seen.has(cmd._id)) return false;
          const cid = String(cmd.clientId || "").trim();
          if (cid === clientId || cid === clientEmail) {
            seen.add(cmd._id);
            return true;
          }
          return false;
        });

        const cmdsWithSensors = await Promise.all(
          myCommands.map(async (cmd) => {
            try {
              const sRes = await axios.get(`${API_URL}/sensordata/lot/${cmd.lotId}`);
              return { ...cmd, sensorData: sRes.data, anomalyHistory: buildAnomalyHistory(cmd, sRes.data) };
            } catch {
              return { ...cmd, sensorData: [], anomalyHistory: [] };
            }
          })
        );

        setCommands(cmdsWithSensors);
        if (cmdsWithSensors.length > 0) setSelectedCommand(cmdsWithSensors[0]);
      } catch (err) {
        console.error("Erreur chargement:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, []);

  useEffect(() => {
    socket.on("sensorData", (newData) => {
      if (!newData.lotId) return;
      setLiveHistory((prev) => {
        const ex = prev[newData.lotId] || { temperature: [], humidity: [], light: [], timestamps: [] };
        return {
          ...prev,
          [newData.lotId]: {
            temperature: [...ex.temperature, newData.value?.temperature ?? 0],
            humidity:    [...ex.humidity,    newData.value?.humidity ?? 0],
            light:       [...ex.light,       newData.value?.light ?? 0],
            timestamps:  [...ex.timestamps,  new Date().toLocaleString()],
          },
        };
      });
    });

    return () => {
      socket.off("sensorData");
    };
  }, []);

  if (loading) return (
    <div className="ph-loading">
      <div className="ph-spinner" />
      <p>Chargement des commandes...</p>
    </div>
  );

  return (
    <div className="ph-dashboard">
      {/* SIDEBAR */}
      <aside className="ph-sidebar">
        <div className="ph-sidebar-header">
          <h2 className="ph-sidebar-title">PharmaTrack</h2>
          <div className="ph-user-pill">💊 {clientName}</div>
        </div>

        <div className="ph-cmd-list-header">
          <span>📦 Mes Commandes</span>
          <span className="ph-count-badge">{commands.length}</span>
        </div>

        <div className="ph-command-list">
          {commands.length === 0 ? (
            <p className="ph-no-commands">Aucune commande disponible</p>
          ) : (
            commands.map((cmd) => {
              const hasAnomaly = (cmd.anomalyHistory || []).length > 0;
              return (
                <div
                  key={cmd._id}
                  className={`ph-command-item${selectedCommand?._id === cmd._id ? " active" : ""}`}
                  onClick={() => { setSelectedCommand(cmd); setDetailView(false); }}
                >
                  <div className="ph-command-item-top">
                    <span className="ph-command-lot">{cmd.lotId}</span>
                    <span className={getBadgeClass(cmd.status)}>{cmd.status?.toUpperCase()}</span>
                  </div>
                  {cmd.products?.length > 0 && (
                    <div className="ph-product-tags-sm">
                      {cmd.products.map((p, i) => (
                        <span key={i} className="ph-tag-sm">{p.name}</span>
                      ))}
                    </div>
                  )}
                  {hasAnomaly && <div className="ph-anomaly-dot">⚠️ {cmd.anomalyHistory.length} anomalie(s)</div>}
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* MAIN */}
      <main className="ph-main">
        {detailView && selectedCommand ? (
          <CommandDetailView command={selectedCommand} confirmedAlertKeys={confirmedAlertKeys} onBack={() => setDetailView(false)} />
        ) : selectedCommand ? (
          <div className="ph-overview">
            {/* Stats cards */}
            <div className="ph-stats-grid">
              <div className="ph-stat-card">
                <h2>{commands.length}</h2>
                <p>Mes Commandes</p>
              </div>
              <div className="ph-stat-card">
                <h2>{commands.filter(c => c.status === "livré").length}</h2>
                <p>Livrées</p>
              </div>
              <div className="ph-stat-card">
                <h2>{commands.filter(c => c.status === "En cours").length}</h2>
                <p>En cours</p>
              </div>
              <div className="ph-stat-card">
                <h2>{commands.reduce((acc, c) => acc + (c.anomalyHistory?.length || 0), 0)}</h2>
                <p>Anomalies</p>
              </div>
            </div>

            {/* Selected command summary */}
            <div className="ph-card ph-summary-card">
              <h2 className="ph-summary-title">Commande #{selectedCommand._id?.substring(0, 8)}...</h2>
              <div className="ph-summary-meta">
                <span><strong>Status:</strong> <span className={getBadgeClass(selectedCommand.status)}>{selectedCommand.status}</span></span>
                <span><strong>Lot:</strong> {selectedCommand.lotId}</span>
                <span><strong>Transporteur:</strong> {selectedCommand.transporterName || "N/A"}</span>
              </div>
              {selectedCommand.products?.length > 0 && (
                <div className="ph-products-row">
                  <strong>Produits:</strong>
                  {selectedCommand.products.map((p, i) => (
                    <span key={i} className="ph-product-tag">{p.name} x{p.quantity}</span>
                  ))}
                </div>
              )}
              <button className="ph-detail-btn" onClick={() => setDetailView(true)}>
                Voir détails complets →
              </button>
            </div>

            {/* Quick sensor preview */}
            {(selectedCommand.sensorData || []).length > 0 && (
              <div className="ph-card ph-quick-sensors">
                <h3 className="ph-section-title">Dernières Valeurs Capteurs</h3>
                <div className="ph-quick-sensor-row">
                  {["temperature", "humidity", "light"].map((key) => {
                    const last = selectedCommand.sensorData.slice(-1)[0]?.value;
                    const val = last?.[key];
                    const th = selectedCommand.thresholds || {};
                    const max = th[`${key}Max`];
                    const min = th[`${key}Min`];
                    const isAnomaly = val != null && ((max != null && val > max) || (min != null && val < min));
                    const icons = { temperature: "🌡️", humidity: "💧", light: "💡" };
                    const units = { temperature: "°C", humidity: "%", light: " lux" };
                    return (
                      <div key={key} className={`ph-quick-sensor-card${isAnomaly ? " anomaly" : ""}`}>
                        <span className="ph-sensor-icon">{icons[key]}</span>
                        <span className="ph-sensor-val">{val != null ? `${val}${units[key]}` : "--"}</span>
                        <span className="ph-sensor-key">{key}</span>
                        {isAnomaly && <span className="ph-anomaly-tag">⚠️</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="ph-empty-state"><p>Aucune commande sélectionnée</p></div>
        )}
      </main>
    </div>
  );
}