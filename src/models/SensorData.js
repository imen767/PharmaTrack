const mongoose = require("mongoose");

const SensorDataSchema = new mongoose.Schema(
  {
    // 🔗 Lot concerné
    lotId: {
      type: String, // Si tu veux stocker "ESP32_001" comme identifiant
      required: true
    },

    // 🧪 Valeurs mesurées
    value: {
      temperature: { type: Number },
      humidity: { type: Number },
      light: { type: Number },
      gps: {
        lat: { type: Number },
        lng: { type: Number }
      }
    },

    // ⏱️ Moment de la mesure
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("SensorData", SensorDataSchema);
