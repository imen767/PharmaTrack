const express = require("express");
const Product = require("../models/Product"); // CommonJS

const router = express.Router();

// POST /api/products → créer un produit
router.post("/", async (req, res) => {
  try {
    const { name, manufacturer, expiryDate } = req.body;

    const product = new Product({
      name,
      manufacturer,
      expiryDate
    });

    const savedProduct = await product.save();
    const io = req.app.get("io");
    io.emit("productAdded", product);
    res.status(201).json(savedProduct);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/products → lister tous les produits
router.get("/", async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
