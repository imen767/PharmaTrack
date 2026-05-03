/**
 * Script de test MQTT — déclenche des alertes réelles sur la commande
 * Seuils: temp [2-8°C] | hum [30-60%] | light [0-100 lux]
 *
 * Usage: node scripts/test-alert.js
 */
const mqtt = require("mqtt");

const client      = mqtt.connect("mqtt://localhost:1883");
const COMMANDE_ID = "69cabbe746115213614ae91f";

function publish(type, value) {
  const topic   = `pharma/sensor/${type}`;
  const payload = JSON.stringify({ value, commandeId: COMMANDE_ID });
  client.publish(topic, payload);
  console.log(`📡 [${type.toUpperCase()}] ${value} → ${topic}`);
}

client.on("connect", () => {
  console.log("✅ Connecté au broker MQTT\n");

  // ── Étape 1 : valeurs NORMALES (pas d'alerte) ──────────────
  console.log("── Étape 1 : valeurs normales (dans les seuils) ──");
  publish("temp",  5);   // OK : entre 2 et 8
  publish("hum",   50);  // OK : entre 30 et 60
  publish("light", 80);  // OK : entre 0 et 100

  // ── Étape 2 : valeurs ALERTE après 4s ──────────────────────
  setTimeout(() => {
    console.log("\n── Étape 2 : valeurs hors seuils → alertes attendues ──");
    publish("temp",  12);  // 🚨 TEMP_HIGH  (> 8°C)
    publish("hum",   75);  // 🚨 HUM_HIGH   (> 60%)
    publish("light", 150); // 🚨 LIGHT_HIGH (> 100 lux)
  }, 4000);

  // ── Étape 3 : valeur en dessous du seuil bas après 8s ──────
  setTimeout(() => {
    console.log("\n── Étape 3 : valeurs sous le seuil bas ──");
    publish("temp", 0);  // 🚨 TEMP_LOW (< 2°C)
    publish("hum",  20); // 🚨 HUM_LOW  (< 30%)
  }, 8000);

  setTimeout(() => {
    console.log("\n✅ Test terminé — vérifie les alertes dans l'app");
    client.end();
  }, 10000);
});

client.on("error", (err) => {
  console.error("❌ Erreur MQTT:", err.message);
});
