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
    blockchainHash: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Alert", alertSchema);
