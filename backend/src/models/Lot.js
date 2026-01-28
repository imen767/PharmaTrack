const mongoose = require("mongoose");

const lotSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
    },
    blockchainHash: {
      type: String,
      required: true,
    },

    
  },
  { timestamps: true }
);

module.exports = mongoose.model("Lot", lotSchema);
