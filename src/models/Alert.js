const mongoose = require("mongoose");

const AlertSchema = new mongoose.Schema({
  lotId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Lot",
    required: true
  },
  type: {
    type: String,
    enum: [
      "TEMP_HIGH", "TEMP_LOW",
      "HUM_HIGH", "HUM_LOW",
      "LIGHT_HIGH", "LIGHT_LOW",
      "GPS_ANOMALY"
    ]
  },
  status: {
    type: String,
    enum: ["OPEN", "ACKNOWLEDGED", "RESOLVED"],
    default: "OPEN"
  },
  createdAt: { type: Date, default: Date.now },
  blockchainHash: String
});

module.exports = mongoose.model("Alert", AlertSchema);
