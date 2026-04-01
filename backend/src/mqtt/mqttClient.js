const mqtt = require("mqtt");
const DonneeCapteur = require("../models/DonneeCapteur");
const Seuil = require("../models/Seuil");
const Lot = require("../models/Lot");
const Alert = require("../models/Alert");

const MQTT_BROKER = "mqtt://localhost:1883";
const MQTT_TOPIC = "pharma/sensor/#";

const client = mqtt.connect(MQTT_BROKER);

client.on("connect", () => {
  console.log("✅ MQTT connected");
  client.subscribe(MQTT_TOPIC);
});

client.on("message", async (topic, message) => {
  console.log("RAW MESSAGE:", message.toString());

  let payload;
  try {
    payload = JSON.parse(message.toString());
  } catch (err) {
    console.error("❌ Invalid JSON payload");
    return;
  }

  // GPS
  if (topic.includes("gps")) {
    if (global.io) global.io.emit("gpsData", payload);
    return;
  }

  // Émettre les données capteur en temps réel
  if (global.io) {
    global.io.emit("sensorData", {
      type: topic.includes("temp") ? "temp" : topic.includes("hum") ? "hum" : "light",
      value: payload.value,
      commandeId: payload.commandeId || null,
      timestamp: Date.now(),
    });
  }

  // 🔴 Vérification minimale
  if (!payload.value || !payload.lotId) {
    console.error("❌ Payload incomplet (value ou lotId manquant)");
    return;
  }

  try {
    // 1️⃣ Sauvegarder la donnée capteur
    const data = await DonneeCapteur.create({
      capteur: payload.capteurId, 
      value: payload.value,
    });

    console.log("✅ DonneeCapteur saved:", data._id);

    // 2️⃣ Récupérer le lot
    const lot = await Lot.findById(payload.lotId).populate("product");

    if (!lot) {
      console.log("ℹ️ Lot introuvable");
      return;
    }

    // 3️⃣ Récupérer le seuil du produit
    const seuil = await Seuil.findOne({ product: lot.product._id });

    if (!seuil) {
      console.log("ℹ️ Aucun seuil défini pour ce produit");
      return;
    }

    // 4️⃣ Vérifier température
    // 4️⃣ Vérifier température
if (topic.includes("temp")) {
  if (
    (seuil.tempLow !== undefined && payload.value < seuil.tempLow) ||
    (seuil.tempHigh !== undefined && payload.value > seuil.tempHigh)
  ) {
    const alert = await Alert.create({
      lot: lot._id,
      type: payload.value > seuil.tempHigh ? "TEMP_HIGH" : "TEMP_LOW",
      value: payload.value,
      threshold: payload.value > seuil.tempHigh ? seuil.tempHigh : seuil.tempLow,
      status: "OPEN",
    });
    console.log("🚨 ALERT TEMP CREATED:", alert._id);

    if (global.io) global.io.emit("alertCreated", alert);
  }
}

// 5️⃣ Vérifier humidité
if (topic.includes("hum")) {
  if (
    (seuil.humLow !== undefined && payload.value < seuil.humLow) ||
    (seuil.humHigh !== undefined && payload.value > seuil.humHigh)
  ) {
    const alert = await Alert.create({
      lot: lot._id,
      type: payload.value > seuil.humHigh ? "HUM_HIGH" : "HUM_LOW",
      value: payload.value,
      threshold: payload.value > seuil.humHigh ? seuil.humHigh : seuil.humLow,
      status: "OPEN",
    });
    console.log("🚨 ALERT HUM CREATED:", alert._id);

    if (global.io) global.io.emit("alertCreated", alert);
  }
}

// 6️⃣ Vérifier lumière
if (topic.includes("light")) {
  if (
    (seuil.lightLow !== undefined && payload.value < seuil.lightLow) ||
    (seuil.lightHigh !== undefined && payload.value > seuil.lightHigh)
  ) {
    const alert = await Alert.create({
      lot: lot._id,
      type: payload.value > seuil.lightHigh ? "LIGHT_HIGH" : "LIGHT_LOW",
      value: payload.value,
      threshold: payload.value > seuil.lightHigh ? seuil.lightHigh : seuil.lightLow,
      status: "OPEN",
    });
    console.log("🚨 ALERT LIGHT CREATED:", alert._id);

    if (global.io) global.io.emit("alertCreated", alert);
  }
}

  } catch (err) {
    console.error("❌ Processing error:", err.message);
  }
});

module.exports = client;
