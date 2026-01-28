const mongoose = require("mongoose");

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  manufacturer: { type: String, required: true },
  expiryDate: { type: Date, required: true }
});

module.exports = mongoose.model("Product", ProductSchema);
