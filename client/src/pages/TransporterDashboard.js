import React, { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import { Line } from "react-chartjs-2";
import "leaflet/dist/leaflet.css";
import "../css/DashboardTransporter.css";
import { io } from "socket.io-client";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Fix Leaflet marker icons in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

function TransporterDashboard() {
  const defaultPosition = [36.8065, 10.1815]; // Tunis
  const [commands, setCommands] = useState(() => {
    // Charger les commandes du localStorage si présentes
    const stored = localStorage.getItem("commands");
    return stored ? JSON.parse(stored) : [];
  });
  const [selectedCommand, setSelectedCommand] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    { sender: "admin", message: "Bonjour, votre prochaine livraison est prête." },
    { sender: "transporter", message: "Parfait, je suis en route." },
  ]);
  const [paths, setPaths] = useState({}); // Historique de positions
  const socketRef = useRef(null);

  // Transporteur connecté
  const currentUser = JSON.parse(localStorage.getItem("user"));

  // Fonction pour initialiser les capteurs
  const generateEmptySensors = () => ({
    temperature: [],
    humidity: [],
    light: [],
  });

  // Sauvegarder commands dans localStorage à chaque changement
  useEffect(() => {
    localStorage.setItem("commands", JSON.stringify(commands));
  }, [commands]);

  useEffect(() => {
    socketRef.current = io("http://localhost:5000");

    // Nouvelle commande
    socketRef.current.on("commandAdded", (cmd) => {
      if (cmd.transporterName === currentUser.name) {
        const newCmd = {
          ...cmd,
          lots: [{ lot: cmd.lotId, quantity: cmd.quantity }],
          sensors: generateEmptySensors(),
          lat: cmd.value?.gps?.lat || defaultPosition[0],
          lng: cmd.value?.gps?.lng || defaultPosition[1],
        };
        setCommands((prev) => {
          const exists = prev.find((c) => c._id === cmd._id);
          if (exists) return prev;
          return [...prev, newCmd];
        });
        if (!selectedCommand) setSelectedCommand(newCmd);
      }
    });

    // Nouvelles données de capteurs
    socketRef.current.on("sensorData", ({ lotId, value }) => {
      if (!value) return;

      setCommands((prevCommands) => {
        const updatedCommands = prevCommands.map((cmd) => {
          if (cmd.lots?.some((lot) => lot.lot === lotId)) {
            const newSensors = { ...cmd.sensors };
            ["temperature", "humidity", "light"].forEach((sensor) => {
              if (!newSensors[sensor]) newSensors[sensor] = [];
              newSensors[sensor] = [...newSensors[sensor], value[sensor]];
            });

            const lat = value.gps?.lat ?? cmd.lat;
            const lng = value.gps?.lng ?? cmd.lng;

            return { ...cmd, sensors: newSensors, lat, lng };
          }
          return cmd;
        });

        // Mettre à jour selectedCommand si c'est le même lot
        if (selectedCommand?.lots?.some((lot) => lot.lot === lotId)) {
          const updatedSelected = updatedCommands.find((c) => c._id === selectedCommand._id);
          setSelectedCommand(updatedSelected);
        }

        return updatedCommands;
      });

      // Mettre à jour trajet
      setPaths((prevPaths) => {
        const cmdToUpdate = commands.find((c) =>
          c.lots?.some((lot) => lot.lot === lotId)
        ) || selectedCommand;
        if (!cmdToUpdate || !value.gps) return prevPaths;

        const cmdID = cmdToUpdate._id;
        const newPath = prevPaths[cmdID]
          ? [...prevPaths[cmdID], [value.gps.lat, value.gps.lng]]
          : [[value.gps.lat, value.gps.lng]];

        return { ...prevPaths, [cmdID]: newPath };
      });
    });

    return () => socketRef.current.disconnect();
  }, [currentUser.name, selectedCommand, commands]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    const input = e.target.elements.message;
    if (input.value.trim()) {
      setChatMessages([...chatMessages, { sender: "transporter", message: input.value }]);
      input.value = "";
    }
  };

  return (
    <div className="dashboard">
      {/* LEFT PANEL */}
      <div className="command-list">
        <h2>Commandes</h2>
        {commands.map((cmd) => (
          <div
            key={cmd._id}
            className={`command-item ${selectedCommand?._id === cmd._id ? "active" : ""}`}
            onClick={() => setSelectedCommand(cmd)}
          >
            <h3>{cmd.product}</h3>
            <p>{cmd.clientId}</p>
            <span
              className={`status ${
                cmd.status === "anomalie"
                  ? "anomalie"
                  : cmd.status === "normale"
                  ? "normale"
                  : "livré"
              }`}
            >
              {cmd.status.toUpperCase()}
            </span>
          </div>
        ))}
      </div>

      {/* CENTER PANEL */}
      <div className="command-details">
        <h2>Carte des destinations</h2>
        <div className="map-container">
          <MapContainer
            center={defaultPosition}
            zoom={12}
            style={{ height: "100%", width: "100%" }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution="© OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {commands.map((cmd) => (
              <Marker key={cmd._id} position={[cmd.lat, cmd.lng]}>
                <Popup>
                  {cmd.clientId} - {cmd.product} ({cmd.status})
                </Popup>
              </Marker>
            ))}

            {Object.keys(paths || {}).map((cmdID) => (
              <Polyline key={cmdID} positions={paths[cmdID]} pathOptions={{ color: "blue" }} />
            ))}
          </MapContainer>
        </div>

        {selectedCommand && (
          <div className="lots-container">
            <h3>Détails de la commande {selectedCommand._id}</h3>
            <p>
              <strong>Client:</strong> {selectedCommand.clientId}
            </p>
            <p>
              <strong>Produit:</strong> {selectedCommand.product}
            </p>
            <h4>Lots</h4>
            {selectedCommand.lots?.map((lot, idx) => (
              <div key={idx} className="lot-card">
                <p>Lot: {lot.lot}</p>
                <p>Quantité: {lot.quantity}</p>
              </div>
            ))}

            <h4>Surveillance environnementale</h4>
            <div className="charts-cards">
              {["temperature", "humidity", "light"].map((sensor) => (
                <div key={sensor} className="sensor-card">
                  <h5>{sensor.toUpperCase()}</h5>
                  <Line
                    data={{
                      labels: (selectedCommand.sensors?.[sensor] || []).map((_, i) => i + 1),
                      datasets: [
                        {
                          data: selectedCommand.sensors?.[sensor] || [],
                          borderColor: "blue",
                          fill: false,
                          tension: 0.3,
                        },
                      ],
                    }}
                    options={{ responsive: true, plugins: { legend: { display: false } } }}
                  />
                  <div className="live-value">
                    Dernière valeur: {(selectedCommand.sensors?.[sensor] || []).slice(-1)[0] || 0}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT PANEL */}
      <div className="chat-panel">
        <h2>Chat Admin</h2>
        <div className="chat-messages">
          {chatMessages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.sender}`}>
              {msg.message}
            </div>
          ))}
        </div>
        <form className="chat-input" onSubmit={handleSendMessage}>
          <input name="message" placeholder="Écrire un message..." />
          <button type="submit">Envoyer</button>
        </form>
      </div>
    </div>
  );
}

export default TransporterDashboard;