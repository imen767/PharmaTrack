import React, { useState, useEffect, useRef, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Popup } from "react-leaflet";
import L from "leaflet";
import { Line } from "react-chartjs-2";
import "leaflet/dist/leaflet.css";
import "../css/DashboardTransporter.css";
import { io } from "socket.io-client";
import axios from "axios";
import ChatPanel from "../components/ChatPanel";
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
  iconUrl:       require("leaflet/dist/images/marker-icon.png"),
  shadowUrl:     require("leaflet/dist/images/marker-shadow.png"),
});

const API_URL     = "http://localhost:5000/api";
const DEFAULT_POS = [36.8065, 10.1815];

const SENSOR_META = [
  { key: "temperature", label: "Temperature", unit: "°C",   thMin: "temperatureMin", thMax: "temperatureMax" },
  { key: "humidity",    label: "Humidity",    unit: "%",    thMin: "humidityMin",    thMax: "humidityMax"    },
  { key: "light",       label: "Light",       unit: " lux", thMin: "lightMin",       thMax: "lightMax"       },
];

function getBadgeClass(status) {
  const map = { "livré": "livre", "En cours": "encours", "anomalie": "anomalie", "normale": "normale" };
  return `td-badge ${map[status] || "attente"}`;
}

function checkCommandAnomaly(cmd) {
  const th = cmd.thresholds || {};
  return (cmd.sensorData || []).some((d) => {
    const v = d.value || {};
    return (
      (th.temperatureMax && v.temperature > th.temperatureMax) ||
      (th.temperatureMin && v.temperature < th.temperatureMin) ||
      (th.humidityMax    && v.humidity    > th.humidityMax)    ||
      (th.humidityMin    && v.humidity    < th.humidityMin)    ||
      (th.lightMax       && v.light       > th.lightMax)       ||
      (th.lightMin       && v.light       < th.lightMin)
    );
  });
}

// ✅ CORRIGÉ — utilise sensorDataRaw pour construire alertKey identique à l'admin
function buildAlerts(sensorDataRaw, thresholds, commandId, confirmedKeys) {
  const th = thresholds || {};
  const alerts = [];

  (sensorDataRaw || []).forEach((d, i) => {
    const v = d.value || {};
    const rawTime = d.createdAt || d.timestamp || "";

    SENSOR_META.forEach(({ key, unit }) => {
      const val = v[key];
      if (val == null) return;

      const min = th[`${key}Min`];
      const max = th[`${key}Max`];

      if (max != null && val > max) {
        const alertKey = `${commandId}_${key}_${rawTime}`;
        alerts.push({
          id: `${key}-high-${i}`,
          alertKey,
          name: `${key} Anormale`,
          value: val,
          threshold: max,
          unit,
          time: new Date(rawTime).toLocaleString(),
          fixed: confirmedKeys.has(alertKey),
          type: "HIGH",
          sensor: key,
        });
      }

      if (min != null && val < min) {
        const alertKey = `${commandId}_${key}_${rawTime}`;
        alerts.push({
          id: `${key}-low-${i}`,
          alertKey,
          name: `${key} Anormale`,
          value: val,
          threshold: min,
          unit,
          time: new Date(rawTime).toLocaleString(),
          fixed: confirmedKeys.has(alertKey),
          type: "LOW",
          sensor: key,
        });
      }
    });
  });

  return alerts;
}

// ── CommandDetails ─────────────────────────────────────────────────────────────
function CommandDetails({ command, liveHistory, livePath, confirmedKeys }) {
  const [chartData, setChartData] = useState({ temperature: [], humidity: [], light: [], timestamps: [] });
  const [gpsPath, setGpsPath] = useState([]);

  useEffect(() => {
    if (liveHistory?.temperature?.length > 0) {
      setChartData(liveHistory);
      setGpsPath(livePath || []);
      return;
    }
    const sensors = { temperature: [], humidity: [], light: [], timestamps: [] };
    const path = [];
    (command.sensorData || []).forEach((d) => {
      sensors.temperature.push(d.value?.temperature ?? 0);
      sensors.humidity.push(d.value?.humidity       ?? 0);
      sensors.light.push(d.value?.light             ?? 0);
      sensors.timestamps.push(new Date(d.createdAt || d.timestamp).toLocaleString());
      if (d.value?.gps?.lat && d.value?.gps?.lng) path.push([d.value.gps.lat, d.value.gps.lng]);
    });
    setChartData(sensors);
    setGpsPath(path);
  }, [command._id, command.sensorData, liveHistory, livePath]);

  const th = command.thresholds || {};
  const lastGps = gpsPath.length > 0 ? gpsPath[gpsPath.length - 1] : DEFAULT_POS;

  const isAnomalyVal = (key, val) => {
    const min = th[`${key}Min`];
    const max = th[`${key}Max`];
    return (min != null && val < min) || (max != null && val > max);
  };

  // ✅ buildAlerts lit command.sensorData brut — mis à jour en temps réel via socket
  const alerts       = buildAlerts(command.sensorData || [], command.thresholds, command._id, confirmedKeys);
  const fixedCount   = alerts.filter((a) => a.fixed).length;
  const unfixedCount = alerts.filter((a) => !a.fixed).length;

  return (
    <>
      <div className="td-summary-card">
        <h2 className="td-summary-title">Commande #{command._id?.slice(0, 8)}...</h2>
        <div className="td-summary-meta">
          <span><strong>Status:</strong>&nbsp;<span className={getBadgeClass(command.status)}>{command.status}</span></span>
          <span><strong>Lot:</strong>&nbsp;{command.lotId}</span>
          {alerts.length > 0 && (
            <span>
              <strong>Alertes:</strong>&nbsp;
              <span className="td-alert-count">{alerts.length} détectée(s)</span>
            </span>
          )}
          {command.products?.length > 0 && (
            <span>
              <strong>Produits:</strong>&nbsp;
              {command.products.map((p, i) => (
                <span key={i} style={{ marginRight: 6 }}>{p.name} x{p.quantity}</span>
              ))}
            </span>
          )}
        </div>
      </div>

      <div className="td-map-card">
        <div className="td-map-wrap">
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
      </div>

      <div className="td-charts-card">
        <h3 className="td-section-title">Surveillance Environnementale</h3>
        <div className="td-charts-row">
          {SENSOR_META.map(({ key, label, unit }) => {
            const data = chartData[key] || [];
            const labels = data.map((_, i) => i + 1);
            const lastVal = data[data.length - 1];
            const anomaly = lastVal != null && isAnomalyVal(key, lastVal);
            const pointColors = data.map((v) =>
              isAnomalyVal(key, v) ? "#e74c3c" : "#0d6efd"
            );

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
                  borderColor: (ctx) =>
                    isAnomalyVal(key, ctx.p1.parsed.y) ? "#e74c3c" : "#0d6efd",
                },
              },
            ];

            if (th[`${key}Min`] != null)
              datasets.push({
                label: "Seuil Min",
                data: Array(data.length).fill(th[`${key}Min`]),
                borderColor: "rgba(231,76,60,0.4)",
                borderDash: [5, 5],
                pointRadius: 0,
                fill: false,
              });
            if (th[`${key}Max`] != null)
              datasets.push({
                label: "Seuil Max",
                data: Array(data.length).fill(th[`${key}Max`]),
                borderColor: "rgba(231,76,60,0.4)",
                borderDash: [5, 5],
                pointRadius: 0,
                fill: false,
              });

            return (
              <div
                key={key}
                className="td-sensor-card"
                style={{ borderTop: `3px solid ${anomaly ? "#e74c3c" : "#0d6efd"}` }}
              >
                <h5 className="td-sensor-title">{label}</h5>
                <div className="td-chart-wrap">
                  <Line
                    data={{ labels, datasets }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { x: { ticks: { maxTicksLimit: 8 } } },
                    }}
                  />
                </div>
                <div className={`td-live-val${anomaly ? " anomaly" : ""}`}>
                  Dernière valeur: {lastVal != null ? `${lastVal}${unit}` : "--"}
                  {anomaly && <span className="td-anomaly-inline">⚠️ Dépassement</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="td-alerts-card">
        <h3 className="td-section-title">📋 Historique des Alertes ({alerts.length})</h3>
        {alerts.length === 0 ? (
          <p style={{ color: "#27ae60", fontWeight: 600 }}>✅ Aucune anomalie détectée</p>
        ) : (
          <>
            {alerts.map((a) => (
              <div key={a.id} className={`td-alert-item ${a.fixed ? "fixed" : "unfixed"}`}>
                <div className="td-alert-icon">{a.fixed ? "✓" : "⚠️"}</div>
                <div className="td-alert-body">
                  <div className="td-alert-name">{a.name}</div>
                  <div className="td-alert-detail">
                    Valeur: <strong>{a.value}{a.unit}</strong> | Seuil: <strong>{a.threshold}{a.unit}</strong>
                  </div>
                  {a.time && <div className="td-alert-time">📅 {a.time}</div>}
                </div>
                <div className={`td-alert-status-badge ${a.fixed ? "fixed" : "unfixed"}`}>
                  {a.fixed ? "Fixée ✅" : "Non fixée ❗"}
                </div>
              </div>
            ))}
            <div className="td-alerts-footer">
              <span>Total: {alerts.length} alerte(s)</span>
              <span className="td-fixed-count">✅ Fixées: {fixedCount}</span>
              <span className="td-unfixed-count">⚠️ Non fixées: {unfixedCount}</span>
            </div>
          </>
        )}
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN — TransporterDashboard
// ═══════════════════════════════════════════════════════════════════════════════
function TransporterDashboard() {
  const [commands,        setCommands]        = useState([]);
  const [selectedCommand, setSelectedCommand] = useState(null);
  const [loading,         setLoading]         = useState(true);
  const [liveHistory,     setLiveHistory]     = useState({});
  const [livePaths,       setLivePaths]       = useState({});
  const confirmedKeysRef = useRef(new Set());
  const [confirmedKeys,   setConfirmedKeys]   = useState(new Set());

  const socketRef = useRef(null);

  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  const userId   = currentUser?.id   || currentUser?._id;
  const userName = currentUser?.name;

  const chatRoom = userId ? `admin_transporter_${userId}` : null;

  const loadConfirmedAlerts = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/alerts`);
      const keys = new Set();
      res.data.forEach((a) => {
        if (a.alertKey) keys.add(a.alertKey);
      });
      confirmedKeysRef.current = keys;
      setConfirmedKeys(new Set(keys));
    } catch (err) {
      console.error("Erreur chargement alertes:", err);
    }
  }, []);

  const loadCommands = useCallback(async () => {
    if (!userId) { setLoading(false); return; }
    try {
      setLoading(true);
      const url = `${API_URL}/commands/transporter/${userId}?name=${encodeURIComponent(userName || "")}`;
      const res = await axios.get(url);
      const cmdsWithSensors = await Promise.all(
        res.data.map(async (cmd) => {
          try {
            const sRes = await axios.get(`${API_URL}/sensordata/lot/${cmd.lotId}`);
            return { ...cmd, sensorData: sRes.data };
          } catch {
            return { ...cmd, sensorData: [] };
          }
        })
      );
      setCommands(cmdsWithSensors);
      if (cmdsWithSensors.length > 0) setSelectedCommand(cmdsWithSensors[0]);
    } catch (err) {
      console.error("Erreur chargement commandes:", err.message);
    } finally {
      setLoading(false);
    }
  }, [userId, userName]);

  useEffect(() => {
    loadConfirmedAlerts();
    loadCommands();
  }, [loadConfirmedAlerts, loadCommands]);

  useEffect(() => {
    const interval = setInterval(loadConfirmedAlerts, 10000);
    return () => clearInterval(interval);
  }, [loadConfirmedAlerts]);

  useEffect(() => {
    socketRef.current = io("http://localhost:5000");

    socketRef.current.on("commandAdded", (cmd) => {
      const isForMe =
        String(cmd.transporterId) === String(userId) ||
        cmd.transporterName === userName;
      if (!isForMe) return;
      setCommands((prev) => {
        if (prev.some((c) => c._id === cmd._id)) return prev;
        return [...prev, { ...cmd, sensorData: [] }];
      });
    });

    socketRef.current.on("commandUpdated", (updated) => {
      setCommands((prev) =>
        prev.map((c) => c._id === updated._id ? { ...c, ...updated } : c)
      );
      setSelectedCommand((prev) =>
        prev?._id === updated._id ? { ...prev, ...updated } : prev
      );
    });

    // ✅ CORRIGÉ — met à jour sensorData brut pour que buildAlerts fonctionne en temps réel
    socketRef.current.on("sensorData", (newData) => {
      const { lotId, value } = newData;
      if (!lotId || !value) return;
      const ts = new Date().toLocaleString();

      // ✅ Ajouter la nouvelle donnée brute dans sensorData de la commande
      setCommands((prev) =>
        prev.map((c) => {
          if (c.lotId !== lotId) return c;
          return {
            ...c,
            lat: value.gps?.lat ?? c.lat,
            lng: value.gps?.lng ?? c.lng,
            sensorData: [...(c.sensorData || []), newData],
          };
        })
      );

      // ✅ Mettre à jour selectedCommand aussi pour re-render immédiat
      setSelectedCommand((prev) => {
        if (!prev || prev.lotId !== lotId) return prev;
        return {
          ...prev,
          sensorData: [...(prev.sensorData || []), newData],
        };
      });

      setLiveHistory((prev) => {
        const ex = prev[lotId] || { temperature: [], humidity: [], light: [], timestamps: [] };
        return {
          ...prev,
          [lotId]: {
            temperature: [...ex.temperature, value.temperature ?? 0],
            humidity:    [...ex.humidity,    value.humidity    ?? 0],
            light:       [...ex.light,       value.light       ?? 0],
            timestamps:  [...ex.timestamps,  ts],
          },
        };
      });

      if (value.gps?.lat && value.gps?.lng)
        setLivePaths((prev) => ({
          ...prev,
          [lotId]: [...(prev[lotId] || []), [value.gps.lat, value.gps.lng]],
        }));
    });

    return () => socketRef.current?.disconnect();
  }, [userId, userName]);

  const getMergedHistory = (cmd) => {
    if (!cmd) return null;
    const live = liveHistory[cmd.lotId];
    const base = { temperature: [], humidity: [], light: [], timestamps: [] };
    (cmd.sensorData || []).forEach((d) => {
      base.temperature.push(d.value?.temperature ?? 0);
      base.humidity.push(d.value?.humidity       ?? 0);
      base.light.push(d.value?.light             ?? 0);
      base.timestamps.push(new Date(d.createdAt || d.timestamp).toLocaleString());
    });
    if (!live || live.temperature.length === 0) return base;
    return {
      temperature: [...base.temperature, ...live.temperature],
      humidity:    [...base.humidity,    ...live.humidity],
      light:       [...base.light,       ...live.light],
      timestamps:  [...base.timestamps,  ...live.timestamps],
    };
  };

  const getMergedPath = (cmd) => {
    if (!cmd) return [];
    const basePath = (cmd.sensorData || [])
      .filter((d) => d.value?.gps?.lat && d.value?.gps?.lng)
      .map((d) => [d.value.gps.lat, d.value.gps.lng]);
    return [...basePath, ...(livePaths[cmd.lotId] || [])];
  };

  if (loading) return (
    <div className="td-loading">
      <div className="td-spinner" />
      <p>Chargement des commandes...</p>
    </div>
  );

  return (
    <div className="td-dashboard">
      {/* SIDEBAR */}
      <aside className="td-sidebar">
        <div className="td-sidebar-header">
          <h2 className="td-sidebar-title">PharmaTrack</h2>
          <div className="td-user-pill">🚚 {userName || "Transporteur"}</div>
        </div>

        <div className="td-cmd-list-header">
          <span>📦 Mes Commandes</span>
          <span className="td-count-badge">{commands.length}</span>
        </div>

        <div className="td-command-list">
          {commands.length === 0 ? (
            <p className="td-no-commands">Aucune commande assignée</p>
          ) : (
            commands.map((cmd) => (
              <div
                key={cmd._id}
                className={`td-command-item${selectedCommand?._id === cmd._id ? " active" : ""}`}
                onClick={() => setSelectedCommand(cmd)}
              >
                <div className="td-command-item-top">
                  <span className="td-command-lot">{cmd.lotId}</span>
                  <span className={getBadgeClass(cmd.status)}>{cmd.status?.toUpperCase()}</span>
                </div>
                <p className="td-command-client">👤 {cmd.clientId}</p>
                {cmd.products?.length > 0 && (
                  <div className="td-product-tags">
                    {cmd.products.map((p, i) => (
                      <span key={i} className="td-product-tag-sm">{p.name}</span>
                    ))}
                  </div>
                )}
                {checkCommandAnomaly(cmd) && (
                  <div className="td-anomaly-dot">⚠️ Anomalie détectée</div>
                )}
              </div>
            ))
          )}
        </div>
      </aside>

      {/* MAIN */}
      <main className="td-main">
        {selectedCommand ? (
          <CommandDetails
            command={selectedCommand}
            liveHistory={getMergedHistory(selectedCommand)}
            livePath={getMergedPath(selectedCommand)}
            confirmedKeys={confirmedKeys}
          />
        ) : (
          <div className="td-empty-state"><p>Sélectionnez une commande</p></div>
        )}
      </main>

      {/* CHAT */}
      {chatRoom && (
        <ChatPanel
          room={chatRoom}
          senderRole="transporter"
          senderName={userName || "Transporteur"}
          title="💬 Chat Admin"
        />
      )}
    </div>
  );
}

export default TransporterDashboard;