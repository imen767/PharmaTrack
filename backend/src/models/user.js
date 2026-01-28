const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    nameU: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["MANUFACTURER", "DISTRIBUTOR", "REGULATOR", "ADMIN"],
      required: true,
    },
    walletAddress: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
