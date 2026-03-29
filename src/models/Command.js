const mongoose = require("mongoose");

const CommandSchema = new mongoose.Schema(
  {
    product: { type: String, required: true },
    lotId: { type: String, required: true },
    clientId: { type: String, required: true },
    quantity: { type: Number, required: true },
    transporterName: { type: String },
    status: {
      type: String,
      enum: ["En cours", "anomalie", "normale", "livré"],
      default: "En cours",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Command", CommandSchema);