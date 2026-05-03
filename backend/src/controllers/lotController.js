const Lot     = require("../models/Lot");
const Product = require("../models/Product");

exports.createLot = async (req, res) => {
  try {
    const { product } = req.body;
    const productData = await Product.findById(product);
    if (!productData) {
      return res.status(404).json({ error: "Produit introuvable" });
    }
    const lot = await Lot.create(req.body);
    res.status(201).json(lot);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getLots = async (req, res) => {
  try {
    const lots = await Lot.find().populate("product");
    res.json(lots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
