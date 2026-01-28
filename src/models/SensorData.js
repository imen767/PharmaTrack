const mongoose = require("mongoose");

const SensorDataSchema = new mongoose.Schema(
  {
    // 🔗 Lot concerné
    lotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lot",
      required: true
    },

    // 🧪 Type de capteur
    sensorType: {
      type: String,
      enum: ["TEMPERATURE", "HUMIDITY", "LIGHT"],
      required: true
    },

    // 📊 Valeur mesurée
    value: {
      type: Number,
      required: true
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
