
const Lot = require("../models/Lot");
const Product = require("../models/Product");
const { registerBatch } = require("../services/blockchainService");

exports.createLot = async (req, res) => {
  try {

    const { name, quantity, product } = req.body;

    const productData = await Product.findById(product);

    if (!productData) {
      return res.status(404).json({ error: "Produit introuvable" });
    }

    const txHash = await registerBatch(
      name,
      productData.name,
      quantity
    );

    const lot = await Lot.create({
      ...req.body,
      blockchainHash: txHash
    });

    res.status(201).json(lot);

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getLots = async (req, res) => {
  const lots = await Lot.find()
    .populate("product");
  res.json(lots);
};
