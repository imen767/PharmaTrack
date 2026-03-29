// CommandDetails.js
import React from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import { Line } from "react-chartjs-2";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const CommandDetails = ({ command, sensorData, goBack }) => {
  const defaultPosition = [36.8065, 10.1815]; // Tunis

  // Filtrer sensorData pour ce lot
  const lotData = sensorData.filter((d) => d.lotId === command.lotId);

  // Préparer valeurs pour les charts et la carte
  const sensors = { temperature: [], humidity: [], light: [] };
  const path = [];

  lotData.forEach((d) => {
    sensors.temperature.push(d.value.temperature);
    sensors.humidity.push(d.value.humidity);
    sensors.light.push(d.value.light);
    if (d.value.gps) path.push([d.value.gps.lat, d.value.gps.lng]);
  });

  const lastValue = lotData[lotData.length - 1]?.value || {};

  return (
    <div className="bg-white p-6 rounded-xl shadow-md">
      {/* BOUTON RETOUR */}
      <button
        onClick={goBack}
        style={{
          marginBottom: "20px",
          padding: "8px 16px",
          backgroundColor: "#ccc",
          borderRadius: "5px",
          cursor: "pointer",
        }}
      >
        ← Retour aux commandes
      </button>
      <h2 className="text-xl font-semibold mb-4">Commande #{command._id}</h2>
      <p className="mb-2">Status: {command.status}</p>
      <p className="mb-4">Transporteur: {command.transporterName}</p>

      {/* MAP */}
      <div className="mb-6" style={{ height: "400px" }}>
        <MapContainer
          center={lastValue.gps ? [lastValue.gps.lat, lastValue.gps.lng] : defaultPosition}
          zoom={12}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution="© OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {lastValue.gps && (
            <Marker position={[lastValue.gps.lat, lastValue.gps.lng]}>
              <Popup>{command.product}</Popup>
            </Marker>
          )}
          {path.length > 0 && <Polyline positions={path} pathOptions={{ color: "blue" }} />}
        </MapContainer>
      </div>

      {/* CHARTS */}
      <div className="mb-6 charts-cards">
        {["temperature", "humidity", "light"].map((sensor) => (
          <div key={sensor} className="sensor-card">
            <h5>{sensor.toUpperCase()}</h5>
            <Line
              data={{
                labels: sensors[sensor].map((_, i) => i + 1),
                datasets: [
                  {
                    data: sensors[sensor],
                    borderColor: "blue",
                    fill: false,
                    tension: 0.3,
                  },
                ],
              }}
              options={{ responsive: true, plugins: { legend: { display: false } } }}
            />
            <div className="live-value">
              Dernière valeur: {sensors[sensor].slice(-1)[0] || 0}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CommandDetails;