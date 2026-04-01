const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    nameU: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["PHARMACY", "TRANSPORTER", "ADMIN"],
      required: true,
    },
    walletAddress: {
      type: String,
      unique: true,
      sparse: true,
    },
    nonce: {
    type: String,
    required: true,
  },
  },
  
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
