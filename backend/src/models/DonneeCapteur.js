const mongoose = require("mongoose");

const donneeCapteurSchema = new mongoose.Schema(
  {
    capteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Capteur",
      required: true,
    },
    value: mongoose.Schema.Types.Mixed,
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DonneeCapteur", donneeCapteurSchema);
