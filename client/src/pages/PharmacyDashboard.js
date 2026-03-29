import React, { useEffect, useState } from "react";
import "../css/DashboardPharmacy.css";
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { io } from "socket.io-client";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Fix Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

// Socket.IO
const socket = io("http://localhost:5000");

// 🔹 Recenter map
function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) map.setView([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
}

export default function PharmacyDashboard({ clientId }) {
  const [commands, setCommands] = useState([]);
  const [selectedCommand, setSelectedCommand] = useState(null);
  const [loading, setLoading] = useState(true);

  const defaultPosition = [36.8065, 10.1815];

  // 🔹 Load data
  useEffect(() => {
    const stored = localStorage.getItem(`sensorData_${clientId}`);

    if (stored) {
      const parsed = JSON.parse(stored);
      setCommands(parsed);
      setSelectedCommand(parsed[0] || null);
      setLoading(false);
    } else {
      fetch("http://localhost:5000/api/commands")
        .then(res => res.json())
        .then(data => {
          const initialized = data.map(cmd => ({
            ...cmd,
            temperature: cmd.temperature || [],
            humidity: cmd.humidity || [],
            light: cmd.light || [],
            lat: cmd.lat || null,
            lng: cmd.lng || null,
            positions: cmd.positions || [],
          }));

          setCommands(initialized);
          setSelectedCommand(initialized[0] || null);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [clientId]);

  // 🔹 Socket real-time
  useEffect(() => {
    socket.on("commandAdded", (cmd) => {
      setCommands(prev => {
        if (prev.find(c => c.lotId === cmd.lotId)) return prev;
        return [
          ...prev,
          { ...cmd, temperature: [], humidity: [], light: [], lat: null, lng: null, positions: [] }
        ];
      });
    });

    socket.on("sensorData", (newData) => {
      setCommands(prev => {
        const index = prev.findIndex(c => c.lotId === newData.lotId);
        if (index >= 0) {
          const updated = [...prev];
          const currentPositions = updated[index].positions || [];

          updated[index] = {
            ...updated[index],
            temperature: [...updated[index].temperature, newData.value.temperature].slice(-20),
            humidity: [...updated[index].humidity, newData.value.humidity].slice(-20),
            light: [...updated[index].light, newData.value.light].slice(-20),
            lat: newData.value.gps.lat,
            lng: newData.value.gps.lng,
            positions: [...currentPositions, [newData.value.gps.lat, newData.value.gps.lng]].slice(-50),
          };
          return updated;
        }
        return prev;
      });

      setSelectedCommand(prev => {
        if (prev?.lotId === newData.lotId) {
          const currentPositions = prev.positions || [];
          return {
            ...prev,
            temperature: [...prev.temperature, newData.value.temperature].slice(-20),
            humidity: [...prev.humidity, newData.value.humidity].slice(-20),
            light: [...prev.light, newData.value.light].slice(-20),
            lat: newData.value.gps.lat,
            lng: newData.value.gps.lng,
            positions: [...currentPositions, [newData.value.gps.lat, newData.value.gps.lng]].slice(-50),
          };
        }
        return prev;
      });
    });

    return () => {
      socket.off("sensorData");
      socket.off("commandAdded");
    };
  }, []);

  // 🔹 Save to localStorage
  useEffect(() => {
    if (commands.length > 0) {
      localStorage.setItem(`sensorData_${clientId}`, JSON.stringify(commands));
    }
  }, [commands, clientId]);

  const getSensorData = (sensor) => selectedCommand?.[sensor] || [];
  const getLastValue = (sensor) => getSensorData(sensor).slice(-1)[0] ?? "No data";

  if (loading) return <p>Loading dashboard...</p>;
  if (!commands.length) return <p>No commands available</p>;

  return (
    <div className="dashboard">
      <div className="left-panel">
        <h2>Commandes</h2>

        <div className="command-list-scroll">
          {commands.map((cmd, index) => (
            <div
              key={cmd.lotId || cmd._id}
              className={`order-card ${cmd.status.replace(" ", "-")} ${selectedCommand?.lotId === cmd.lotId ? "active" : ""}`}
              onClick={() => setSelectedCommand(cmd)}
            >
              <h3>Commande {index + 1}</h3>
              <span className={`status ${cmd.status.replace(" ", "-")}`}>
                {cmd.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="center-panel full-width">
        {selectedCommand && (
          <>
            <h2>Commande #{selectedCommand._id || selectedCommand.lotId}</h2>

            <p><strong>Produit:</strong> {selectedCommand.product || "N/A"}</p>

            <p>
              <strong>Status:</strong>{" "}
              <span className={`status ${selectedCommand.status.replace(" ", "-")}`}>
                {selectedCommand.status}
              </span>
            </p>

            <p><strong>Transporteur:</strong> {selectedCommand.transporterName || "Unknown"}</p>

            <div className="map-container">
              <MapContainer
                center={[
                  selectedCommand.lat || defaultPosition[0],
                  selectedCommand.lng || defaultPosition[1],
                ]}
                zoom={12}
                className="leaflet-map"
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {selectedCommand.lat && selectedCommand.lng && (
                  <Marker position={[selectedCommand.lat, selectedCommand.lng]}>
                    <Popup>Transporter Location</Popup>
                  </Marker>
                )}

                {selectedCommand.positions?.length > 1 && (
                  <Polyline
                    positions={selectedCommand.positions}
                    color="blue"
                    weight={3}
                    opacity={0.7}
                    dashArray="5, 10"
                  />
                )}

                <RecenterMap lat={selectedCommand.lat} lng={selectedCommand.lng} />
              </MapContainer>
            </div>

            <div className="environment-monitoring">
              <h2>Surveillance Environnementale</h2>

              <div className="charts-cards">
                {["temperature", "humidity", "light"].map(sensor => {
                  const data = getSensorData(sensor);
                  const lastValue = getLastValue(sensor);

                  const colorMap = {
                    temperature: "red",
                    humidity: "blue",
                    light: "orange",
                  };

                  return (
                    <div key={sensor} className={`sensor-card ${sensor}`}>
                      <h3>{sensor}</h3>

                      <Line
                        data={{
                          labels: data.map((_, i) => i + 1),
                          datasets: [{
                            data,
                            borderColor: colorMap[sensor],
                            fill: false,
                            tension: 0.3,
                          }]
                        }}
                        options={{
                          responsive: true,
                          plugins: { legend: { display: false } }
                        }}
                      />

                      <p>{lastValue}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}