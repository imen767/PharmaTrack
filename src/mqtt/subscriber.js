// src/mqtt/subscriber.js
const mqtt = require("mqtt");
const SensorData = require("../models/SensorData");
const connectDB = require("../config/db");

// 1️⃣ Connexion MongoDB Atlas
connectDB();

// 2️⃣ Connexion MQTT
const client = mqtt.connect("mqtt://localhost:1883");

client.on("connect", () => {
  console.log("📥 Backend MQTT connecté");
  client.subscribe("pfa/sensor1/filtered"); // même topic que l'ESP32/Edge
});

client.on("message", async (topic, message) => {
  try {
    console.log("Message reçu :", message.toString());
    const data = JSON.parse(message.toString());

    const doc = new SensorData({
      lotId: data.lotId,
      value: data.value,
      timestamp: data.timestamp || new Date()
    });

    await doc.save();
    console.log("💾 Donnée sauvegardée dans MongoDB");
  } catch (err) {
    console.error("❌ Erreur sauvegarde :", err.message);
  }
});
