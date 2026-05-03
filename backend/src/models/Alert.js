const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
  {
    commande: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Commande",
    required: true,
    },
    type: {
      type: String,
      enum: [
        "TEMP_HIGH",
        "TEMP_LOW",
        "HUM_HIGH",
        "HUM_LOW",
        "LIGHT_HIGH",
        "LIGHT_LOW",
        "GPS_ANOMALY",
      ],
      required: true,
    },
    value: {
      type: Number,
    },

    threshold: {
      type: Number,
    },
    status: {
      type: String,
      enum: ["OPEN", "ACKNOWLEDGED", "RESOLVED"],
      default: "OPEN",
    },
    blockchainHash:      String, // hash auto généré par le backend (détection MQTT)
    adminBlockchainHash: String, // hash signé manuellement par l'admin via MetaMask
    signerAddress:       String, // adresse wallet de l'admin qui a signé
  },
  { timestamps: true }
);

module.exports = mongoose.model("Alert", alertSchema);
