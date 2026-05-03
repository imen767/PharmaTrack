const mqtt = require("mqtt");
const fs   = require("fs");
const path = require("path");

const Alert    = require("../models/Alert");
const Commande = require("../models/Commande");
const { reportAlertOnChain } = require("../services/blockchainService");

// Cooldown alertes : max 1 alerte par type par commande / 5 min
const lastAlert = {};
const ALERT_COOLDOWN_MS = 30 * 1000; // 30s pour demo (au lieu de 5min)

const CERTS_DIR = path.join(__dirname, "../../certs");

const client = mqtt.connect({
  host:     process.env.AWS_IOT_ENDPOINT,
  port:     parseInt(process.env.AWS_IOT_PORT) || 8883,
  protocol: "mqtts",
  ca:       fs.readFileSync(path.join(CERTS_DIR, "AmazonRootCA1.pem")),
  cert:     fs.readFileSync(path.join(CERTS_DIR, "certificate.pem.crt")),
  key:      fs.readFileSync(path.join(CERTS_DIR, "private.pem.key")),
  clientId: process.env.AWS_IOT_CLIENT_ID || "backend_pharmatrack",
  clean:    true,
});

client.on("connect", () => {
  console.log(`✅ AWS IoT Core connecté — ${process.env.AWS_IOT_ENDPOINT}`);
  const topic = process.env.MQTT_TOPIC || "pharma/sensor/#";
  client.subscribe(topic, (err) => {
    if (err) console.error("❌ Erreur subscribe:", err.message);
    else     console.log(`📡 Abonné à : ${topic}`);
  });
});

client.on("error",   (err) => console.error("❌ AWS IoT error:", err.message));
client.on("offline", ()    => console.warn("⚠️  AWS IoT hors ligne — reconnexion..."));

client.on("message", async (topic, message) => {
  let payload;
  try {
    payload = JSON.parse(message.toString());
  } catch {
    console.error("❌ Payload JSON invalide sur", topic);
    return;
  }

  // ── GPS ───────────────────────────────────────────────────────
  // Stockage : AWS IoT Rule → DynamoDB (PharmaTrack_GpsData)
  // Ici : uniquement mise à jour statut commande + Socket.io
  if (topic.includes("gps")) {
    console.log(`📍 [GPS] lat=${payload.lat} lng=${payload.lng} cmd=${payload.commandeId}`);
    if (global.io) global.io.emit("gpsData", payload);

    if (payload.commandeId) {
      Commande.findById(payload.commandeId).then((cmd) => {
        if (cmd && cmd.status === "PENDING") {
          cmd.status = "IN_TRANSIT";
          cmd.save().then(() => {
            if (global.io) global.io.emit("commandeUpdated", { _id: cmd._id.toString(), status: "IN_TRANSIT" });
            console.log(`🚚 Commande ${cmd._id} → IN_TRANSIT`);
          });
        }
      }).catch(() => {});
    }
    return;
  }

  // ── Capteurs (temp / hum / light) ────────────────────────────
  // Stockage : AWS IoT Rule → DynamoDB (PharmaTrack_SensorData)
  // Ici : uniquement Socket.io temps réel + vérification seuils
  if (payload.value === undefined) return;

  const sensorType = topic.includes("temp")  ? "temp"
    : topic.includes("hum")   ? "hum"
    : "light";

  console.log(`📊 [${sensorType.toUpperCase()}] val=${payload.value} cmd=${payload.commandeId}`);
  if (global.io) {
    global.io.emit("sensorData", {
      type:       sensorType,
      value:      payload.value,
      commandeId: payload.commandeId || null,
      timestamp:  Date.now(),
    });
  }

  if (!payload.commandeId) return;

  // ── Vérification seuils → alertes ────────────────────────────
  try {
    const commande = await Commande.findById(payload.commandeId).populate("seuil");
    if (!commande?.seuil) return;
    const s = commande.seuil;
    const v = payload.value;

    let alertType = null;
    let threshold = null;

    if (sensorType === "temp") {
      if (s.tempHigh !== undefined && v > s.tempHigh)      { alertType = "TEMP_HIGH"; threshold = s.tempHigh; }
      else if (s.tempLow !== undefined && v < s.tempLow)   { alertType = "TEMP_LOW";  threshold = s.tempLow;  }
    } else if (sensorType === "hum") {
      if (s.humHigh !== undefined && v > s.humHigh)        { alertType = "HUM_HIGH";  threshold = s.humHigh;  }
      else if (s.humLow !== undefined && v < s.humLow)     { alertType = "HUM_LOW";   threshold = s.humLow;   }
    } else if (sensorType === "light") {
      if (s.lightHigh !== undefined && v > s.lightHigh)    { alertType = "LIGHT_HIGH"; threshold = s.lightHigh; }
      else if (s.lightLow !== undefined && v < s.lightLow) { alertType = "LIGHT_LOW";  threshold = s.lightLow;  }
    }

    if (!alertType) return;

    const cooldownKey = `${payload.commandeId}_${alertType}`;
    const now = Date.now();
    if (lastAlert[cooldownKey] && now - lastAlert[cooldownKey] < ALERT_COOLDOWN_MS) return;
    lastAlert[cooldownKey] = now;

    const alert = await Alert.create({
      commande:  payload.commandeId,
      type:      alertType,
      value:     v,
      threshold,
      status:    "OPEN",
    });
    console.log(`🚨 ALERTE: ${alertType} val=${v}`);

    reportAlertOnChain(payload.commandeId, alertType).then((txHash) => {
      if (txHash) {
        Alert.findByIdAndUpdate(alert._id, { blockchainHash: txHash }).catch(() => {});
        console.log(`⛓️  Alert [${alertType}] on-chain → ${txHash}`);
      }
    });

    if (global.io) global.io.emit("alertCreated", alert);
  } catch (err) {
    console.error("❌ Seuil check error:", err.message);
  }
});

module.exports = client;
