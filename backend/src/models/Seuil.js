const mongoose = require("mongoose");

const seuilSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    tempHigh: Number,
    tempLow: Number,
    humHigh: Number,   // ← nouveau
    humLow: Number,   
    lightHigh: Number,
    lightLow: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Seuil", seuilSchema);
