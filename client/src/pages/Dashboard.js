import React, { useEffect, useState } from "react";
import socket from "../services/socket";
import api from "../services/api";
import { jwtDecode } from "jwt-decode";

import AdminDashboard from "./AdminDashboard";
import PharmacyDashboard from "./PharmacyDashboard";
import TransporterDashboard from "./TransporterDashboard";

const Dashboard = () => {

  const [data, setData] = useState([]);
  const [role, setRole] = useState(null);

  useEffect(() => {

    const token = localStorage.getItem("token");

    if (token) {
      const decoded = jwtDecode(token);
      console.log("Decoded role:", decoded.role);
      setRole(decoded.role);
    }

    // 🔹 Charger les données existantes
    api.get("/sensordata")
      .then(res => setData(res.data))
      .catch(err => console.error(err));

    // 🔥 Données temps réel
    socket.on("newSensorData", (newData) => {
      setData(prev => [newData, ...prev]);
    });

    return () => {
      socket.off("newSensorData");
    };

  }, []);

  if (!role) return <p>Loading...</p>;

  switch (role) {

    case "DISTRIBUTOR":
      return <AdminDashboard data={data} />;

    case "CLIENT":
      return <PharmacyDashboard data={data} />;

    case "TRANSPORTER":
      return <TransporterDashboard data={data} />;

    default:
      return <p>Unauthorized</p>;
  }

};

export default Dashboard;