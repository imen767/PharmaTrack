import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Popup,
} from "react-leaflet";
import { Line } from "react-chartjs-2";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const CommandDetails = ({ command, confirmedAlerts, onBack }) => {
  const defaultPosition = [36.8065, 10.1815];
  const [chartData, setChartData] = useState({
    temperature: [],
    humidity: [],
    light: [],
  });
  const [gpsPath, setGpsPath] = useState([]);

  // ✅ Construire l'historique des alertes avec statut confirmé/non confirmé
  const alertHistory = (command.anomalyHistory || []).map((a) => {
    const alertKey = `${a.commandId}_${a.sensorType}_${a.time}`;
    const confirmedAlert = (confirmedAlerts || []).find(
      (ca) => ca.alertKey === alertKey && ca.confirmed
    );
    return {
      ...a,
      alertKey,
      confirmed: !!confirmedAlert,
      txHash: confirmedAlert?.txHash || null,
      confirmedBy: confirmedAlert?.confirmedBy || null,
    };
  });

  useEffect(() => {
    const sensors = { temperature: [], humidity: [], light: [] };
    const path = [];

    (command.sensorData || []).forEach((d) => {
      sensors.temperature.push(d.value.temperature || 0);
      sensors.humidity.push(d.value.humidity || 0);
      sensors.light.push(d.value.light || 0);
      if (d.value.gps) path.push([d.value.gps.lat, d.value.gps.lng]);
    });

    setChartData(sensors);
    setGpsPath(path);
  }, [command.sensorData]);

  const lastGps =
    gpsPath.length > 0 ? gpsPath[gpsPath.length - 1] : defaultPosition;

  // Seuils depuis la commande
  const thresholds = command.thresholds || {};

  const getThreshold = (sensor) => {
    if (sensor === "temperature")
      return thresholds.temperatureMax || thresholds.temperatureMin || 30;
    if (sensor === "humidity")
      return thresholds.humidityMax || thresholds.humidityMin || 70;
    if (sensor === "light")
      return thresholds.lightMax || thresholds.lightMin || 500;
    return 0;
  };

  const getColors = (sensor) =>
    chartData[sensor].map((val) =>
      val > getThreshold(sensor) ? "red" : "#0d6efd"
    );

  const getUnit = (sensor) => {
    if (sensor === "temperature") return "°C";
    if (sensor === "humidity") return "%";
    return " lux";
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return "";
    const date = new Date(timeStr);
    return date.toLocaleString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* RETOUR */}
      <button
        onClick={onBack}
        style={{
          marginBottom: "20px",
          padding: "10px 20px",
          backgroundColor: "#0d6efd",
          color: "white",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          fontSize: "14px",
        }}
      >
        ← Retour aux commandes
      </button>

      {/* HEADER */}
      <div
        style={{
          background: "white",
          padding: "20px",
          borderRadius: "12px",
          marginBottom: "20px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      >
        <h2 style={{ margin: "0 0 10px 0" }}>
          Commande #{command._id?.substring(0, 8)}...
        </h2>
        <div style={{ display: "flex", gap: "30px", flexWrap: "wrap" }}>
          <p>
            <strong>Status:</strong>{" "}
            <span
              style={{
                padding: "4px 12px",
                borderRadius: "20px",
                background:
                  command.status === "livré"
                    ? "#d4edda"
                    : command.status === "en cours"
                    ? "#fff3cd"
                    : "#f8f9fa",
                color:
                  command.status === "livré"
                    ? "#155724"
                    : command.status === "en cours"
                    ? "#856404"
                    : "#333",
              }}
            >
              {command.status}
            </span>
          </p>
          <p>
            <strong>Lot:</strong> {command.lotId}
          </p>
          <p>
            <strong>Alertes:</strong>{" "}
            {alertHistory.length === 0 ? (
              <span style={{ color: "green" }}>Aucune ✅</span>
            ) : (
              <span style={{ color: "red" }}>
                {alertHistory.length} détectée(s)
              </span>
            )}
          </p>
        </div>
      </div>

      {/* MAP */}
      <div
        style={{
          height: "400px",
          borderRadius: "12px",
          overflow: "hidden",
          marginBottom: "20px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      >
        <MapContainer
          center={lastGps}
          zoom={12}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution="© OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {gpsPath.length > 0 && (
            <Polyline positions={gpsPath} pathOptions={{ color: "blue" }} />
          )}
          {gpsPath.length > 0 && (
            <Marker position={lastGps}>
              <Popup>Dernier point GPS</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>

      {/* CHARTS */}
      <h3 style={{ marginBottom: "15px" }}>Surveillance Environnementale</h3>
      <div
        style={{
          display: "flex",
          gap: "20px",
          flexWrap: "wrap",
          marginBottom: "30px",
        }}
      >
        {["temperature", "humidity", "light"].map((sensor) => (
          <div
            key={sensor}
            style={{
              flex: "1 1 280px",
              background: "white",
              padding: "20px",
              borderRadius: "12px",
              border: "1px solid #e0e0e0",
              boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
            }}
          >
            <h4 style={{ marginBottom: "10px", textTransform: "capitalize" }}>
              {sensor}
            </h4>
            <Line
              data={{
                labels: chartData[sensor].map((_, i) => i + 1),
                datasets: [
                  {
                    data: chartData[sensor],
                    borderColor: getColors(sensor),
                    backgroundColor: "transparent",
                    fill: false,
                    tension: 0.3,
                    pointRadius: 3,
                  },
                ],
              }}
              options={{
                responsive: true,
                plugins: {
                  legend: { display: false },
                },
                scales: {
                  y: { beginAtZero: false },
                },
              }}
            />
            <div style={{ marginTop: "10px", fontWeight: "bold" }}>
              Dernière valeur: {chartData[sensor].slice(-1)[0] ?? 0}
              {getUnit(sensor)}
              {chartData[sensor].slice(-1)[0] > getThreshold(sensor) && (
                <span style={{ color: "red", marginLeft: "8px" }}>
                  ⚠️ Dépassement
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ✅ HISTORIQUE DES ALERTES */}
      <div
        style={{
          background: "white",
          padding: "20px",
          borderRadius: "12px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      >
        <h3 style={{ marginBottom: "15px" }}>
          📋 Historique des Alertes ({alertHistory.length})
        </h3>

        {alertHistory.length === 0 ? (
          <div
            style={{
              padding: "20px",
              textAlign: "center",
              color: "#28a745",
              background: "#d4edda",
              borderRadius: "8px",
            }}
          >
            ✅ Aucune anomalie détectée pour cette commande
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {alertHistory.map((alert, index) => (
              <div
                key={alert.alertKey || index}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "14px 18px",
                  borderRadius: "10px",
                  background: alert.confirmed ? "#d4edda" : "#fff3cd",
                  border: alert.confirmed
                    ? "1px solid #c3e6cb"
                    : "1px solid #ffc107",
                  transition: "all 0.3s ease",
                }}
              >
                {/* LEFT - Info alerte */}
                <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
                  {/* Icône statut */}
                  <span
                    style={{
                      fontSize: "22px",
                      minWidth: "30px",
                      textAlign: "center",
                    }}
                  >
                    {alert.confirmed ? "✅" : "⚠️"}
                  </span>

                  {/* Détails */}
                  <div>
                    <div
                      style={{
                        fontWeight: "bold",
                        fontSize: "14px",
                        color: "#333",
                        textTransform: "capitalize",
                      }}
                    >
                      {alert.sensorType} anormale
                    </div>
                    <div
                      style={{
                        fontSize: "13px",
                        color: "#666",
                        marginTop: "2px",
                      }}
                    >
                      Valeur: <strong>{alert.value}</strong>
                      {getUnit(alert.sensorType)} | Seuil:{" "}
                      <strong>{alert.threshold}</strong>
                      {getUnit(alert.sensorType)}
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#888",
                        marginTop: "2px",
                      }}
                    >
                      📅 {formatTime(alert.time)}
                    </div>
                  </div>
                </div>

                {/* RIGHT - Statut */}
                <div style={{ textAlign: "right", minWidth: "140px" }}>
                  {alert.confirmed ? (
                    <div>
                      <span
                        style={{
                          background: "#28a745",
                          color: "white",
                          padding: "4px 12px",
                          borderRadius: "20px",
                          fontSize: "12px",
                          fontWeight: "bold",
                        }}
                      >
                        Fixée ✅
                      </span>
                      {alert.txHash && (
                        <div
                          style={{
                            fontSize: "11px",
                            color: "#666",
                            marginTop: "4px",
                          }}
                        >
                          TX: {alert.txHash.substring(0, 10)}...
                        </div>
                      )}
                    </div>
                  ) : (
                    <span
                      style={{
                        background: "#ffc107",
                        color: "#333",
                        padding: "4px 12px",
                        borderRadius: "20px",
                        fontSize: "12px",
                        fontWeight: "bold",
                      }}
                    >
                      Non fixée ⚠️
                    </span>
                  )}
                </div>
              </div>
            ))}

            {/* Résumé en bas */}
            <div
              style={{
                marginTop: "10px",
                padding: "12px",
                background: "#f8f9fa",
                borderRadius: "8px",
                display: "flex",
                justifyContent: "space-between",
                fontSize: "13px",
                fontWeight: "bold",
              }}
            >
              <span>Total: {alertHistory.length} alerte(s)</span>
              <span style={{ color: "#28a745" }}>
                ✅ Fixées: {alertHistory.filter((a) => a.confirmed).length}
              </span>
              <span style={{ color: "#dc3545" }}>
                ⚠️ Non fixées:{" "}
                {alertHistory.filter((a) => !a.confirmed).length}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CommandDetails;