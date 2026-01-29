import mqtt from "mqtt";
import SensorData from "../models/SensorData.js";

const client = mqtt.connect("mqtt://localhost:1883");

client.on("connect", () => {
  console.log("✅ Backend connected to MQTT broker");
  client.subscribe("pfa/sensor1");
});

client.on("message", async (topic, message) => {
  const payload = JSON.parse(message.toString());

  await SensorData.create({
    sensor: payload.sensorId,
    value: payload.value
  });

  console.log("💾 SensorData saved:", payload);
});
