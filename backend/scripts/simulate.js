const mqtt = require("mqtt");

const client = mqtt.connect("mqtt://localhost:1883");

// Pharmacie source — Pharmacie Centrale Sfax
const START = { lat: 34.7406, lng: 10.7603 };
// Pharmacie destination — Pharmacie El Amal Sfax
const END   = { lat: 34.7481, lng: 10.7756 };

const STEPS = 60; // nombre de positions entre les deux pharmacies
let step = 0;
let direction = 1; // 1 = aller, -1 = retour

function lerp(a, b, t) {
  return +(a + (b - a) * t).toFixed(6);
}

function rand(min, max) {
  return +(min + Math.random() * (max - min)).toFixed(2);
}

client.on("connect", () => {
  console.log("✅ Simulateur MQTT connecté — Sfax");
  console.log(`📍 Départ  : Pharmacie Centrale  (${START.lat}, ${START.lng})`);
  console.log(`📍 Arrivée : Pharmacie El Amal   (${END.lat}, ${END.lng})`);
  console.log("─────────────────────────────────────────");

  setInterval(() => {
    // GPS progressif
    const t = step / STEPS;
    const lat = lerp(START.lat, END.lat, t);
    const lng = lerp(START.lng, END.lng, t);

    step += direction;
    if (step >= STEPS || step <= 0) direction *= -1; // aller-retour

    // Température (4–9 °C)
    const temp = rand(4, 9);
    client.publish("pharma/sensor/temp", JSON.stringify({
      value: temp,
      lotId: "000000000000000000000001",
      capteurId: "000000000000000000000001",
      commandeId: "69cabbe746115213614ae91f",
    }));

    // Humidité (45–70 %)
    const hum = rand(45, 70);
    client.publish("pharma/sensor/hum", JSON.stringify({
      value: hum,
      lotId: "000000000000000000000001",
      capteurId: "000000000000000000000002",
      commandeId: "69cabbe746115213614ae91f",
    }));

    // Lumière (80–120 lux)
    const light = rand(80, 120);
    client.publish("pharma/sensor/light", JSON.stringify({
      value: light,
      lotId: "000000000000000000000001",
      capteurId: "000000000000000000000003",
      commandeId: "69cabbe746115213614ae91f",
    }));

    // GPS
    client.publish("pharma/sensor/gps", JSON.stringify({ lat, lng }));

    console.log(`📡 temp=${temp}°C | hum=${hum}% | light=${light}lux | gps=(${lat}, ${lng})`);
  }, 2000);
});

client.on("error", (err) => {
  console.error("❌ Erreur MQTT:", err.message);
  console.log("👉 Lance Mosquitto d'abord : net start mosquitto");
});
