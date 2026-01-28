const mongoose = require("mongoose");

const capteurSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["TEMPERATURE", "HUMIDITY", "GPS"],
      required: true,
    },
    esp32Id: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Capteur", capteurSchema);
