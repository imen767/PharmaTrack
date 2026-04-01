const mongoose = require("mongoose");

const commandeSchema = new mongoose.Schema(
  {
    transporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    pharmacy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    products: [
      {
        name: { type: String, required: true },
        quantity: { type: Number, required: true },
      },
    ],
    seuil: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Seuil",
      required: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "IN_TRANSIT", "DELIVERED"],
      default: "PENDING",
    },
    blockchainHash: {
      type: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Commande", commandeSchema);